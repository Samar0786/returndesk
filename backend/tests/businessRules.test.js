process.env.NODE_ENV = 'test';
require('dotenv').config();

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { app } = require('../src/app');
const { pool } = require('../src/db/pool');

let server;
let baseUrl;
const createdIds = [];
const runTag = `TEST-${Date.now()}`;

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  let body = options.body;

  if (body !== undefined && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }

  return { status: res.status, json, text };
}

async function createSampleRequest(overrides = {}) {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  const payload = {
    customer_name: 'Test Customer',
    customer_email: 'test.customer@example.com',
    customer_phone: '+91-9000000000',
    order_number: `ORD-${runTag}-${suffix}`,
    item_name: `Ergonomic Cushion ${suffix}`,
    quantity: 1,
    reason: 'Damaged',
    ...overrides,
  };

  const res = await api('/api/v1/returns', { method: 'POST', body: payload });
  if (res.status === 201 && res.json?.data?.id) {
    createdIds.push(res.json.data.id);
  }
  return { res, payload };
}

describe('ReturnDesk API & Business Rules', () => {
  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (createdIds.length > 0) {
      await pool.query('DELETE FROM request_notes WHERE request_id = ANY($1::uuid[])', [
        createdIds,
      ]);
      await pool.query('DELETE FROM return_requests WHERE id = ANY($1::uuid[])', [
        createdIds,
      ]);
    }
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  });

  it('returns consistent JSON errors for unknown routes, malformed JSON, and bad UUIDs', async () => {
    const unknown = await api('/api/v1/unknown-endpoint');
    assert.equal(unknown.status, 404);
    assert.equal(unknown.json.error.code, 'ROUTE_NOT_FOUND');

    const badJson = await api('/api/v1/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(badJson.status, 400);
    assert.equal(badJson.json.error.code, 'INVALID_JSON');

    const badUuid = await api('/api/v1/returns/not-a-uuid');
    assert.equal(badUuid.status, 400);
    assert.equal(badUuid.json.error.code, 'VALIDATION_ERROR');
  });

  it('supports combined SQL search, filter, sort, and pagination', async () => {
    const uniqueOrder = `ORD-${runTag}-SEARCH`;
    const { res: created } = await createSampleRequest({
      customer_name: 'Unique Searchable User',
      order_number: uniqueOrder,
      reason: 'Wrong Item',
    });
    assert.equal(created.status, 201);
    assert.match(created.json.data.reference, /^RET-\d+$/);

    const list = await api(
      `/api/v1/returns?q=${encodeURIComponent(uniqueOrder)}&status=Open&reason=Wrong%20Item&sortBy=created_at&sortOrder=desc&page=1&limit=5`
    );
    assert.equal(list.status, 200);
    assert.equal(list.json.data.length, 1);
    assert.equal(list.json.data[0].order_number, uniqueOrder);
    assert.equal(list.json.meta.total, 1);
    assert.equal(list.json.meta.page, 1);
  });

  it('Rule #1 & #2: enforces status lifecycle transitions and approval resolution/refund rules', async () => {
    const { res: created } = await createSampleRequest();
    const id = created.json.data.id;

    // Illegal skip: Open -> Completed
    const skipToComplete = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Completed' },
    });
    assert.equal(skipToComplete.status, 409);
    assert.equal(skipToComplete.json.error.code, 'INVALID_STATUS_TRANSITION');

    // Illegal skip: Open -> Approved
    const skipToApprove = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Approved', resolution: 'Store Credit' },
    });
    assert.equal(skipToApprove.status, 409);

    // Legal: Open -> In Review
    const inReview = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'In Review' },
    });
    assert.equal(inReview.status, 200);
    assert.equal(inReview.json.data.status, 'In Review');

    // Rule #2: Missing resolution
    const noResolution = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Approved' },
    });
    assert.equal(noResolution.status, 422);
    assert.equal(noResolution.json.error.code, 'RESOLUTION_REQUIRED');

    // Rule #2: Refund with amount <= 0
    const zeroRefund = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Approved', resolution: 'Refund', refund_amount: 0 },
    });
    assert.equal(zeroRefund.status, 422);
    assert.equal(zeroRefund.json.error.code, 'INVALID_REFUND_AMOUNT');

    // Rule #2: Non-Refund with refund amount
    const extraRefund = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Approved', resolution: 'Replacement', refund_amount: 250 },
    });
    assert.equal(extraRefund.status, 422);
    assert.equal(extraRefund.json.error.code, 'REFUND_AMOUNT_NOT_ALLOWED');

    // Legal: In Review -> Approved (Refund > 0)
    const approved = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Approved', resolution: 'Refund', refund_amount: 799.5 },
    });
    assert.equal(approved.status, 200);
    assert.equal(approved.json.data.resolution, 'Refund');
    assert.equal(approved.json.data.refund_amount, 799.5);

    // Legal: Approved -> Completed
    const completed = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Completed' },
    });
    assert.equal(completed.status, 200);
    assert.equal(completed.json.data.status, 'Completed');

    // Final state check: Completed -> Open refused
    const fromCompleted = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Open' },
    });
    assert.equal(fromCompleted.status, 409);
    assert.equal(fromCompleted.json.error.code, 'INVALID_STATUS_TRANSITION');
  });

  it('Rule #3: allows only one live request per order + item, re-allowing once closed', async () => {
    const order = `ORD-${runTag}-DUP`;
    const item = 'Memory Foam Pillow';

    const { res: first } = await createSampleRequest({
      order_number: order,
      item_name: item,
    });
    assert.equal(first.status, 201);
    const firstId = first.json.data.id;

    // Duplicate while Open (different casing/spaces) must fail with 409
    const { res: dupWhileOpen } = await createSampleRequest({
      order_number: `  ${order.toLowerCase()} `,
      item_name: 'memory foam pillow',
    });
    assert.equal(dupWhileOpen.status, 409);
    assert.equal(dupWhileOpen.json.error.code, 'DUPLICATE_LIVE_REQUEST');

    // Close out first request via In Review -> Rejected
    await api(`/api/v1/returns/${firstId}/status`, {
      method: 'PATCH',
      body: { status: 'In Review' },
    });
    const rejected = await api(`/api/v1/returns/${firstId}/status`, {
      method: 'PATCH',
      body: { status: 'Rejected' },
    });
    assert.equal(rejected.status, 200);

    // Now a new request for the same order + item must succeed
    const { res: second } = await createSampleRequest({
      order_number: order,
      item_name: item,
    });
    assert.equal(second.status, 201);
  });

  it('Rule #4: locks details once decided while allowing append-only notes at any time', async () => {
    const { res: created } = await createSampleRequest({ quantity: 1 });
    const id = created.json.data.id;

    // Editable in Open
    const editOpen = await api(`/api/v1/returns/${id}`, {
      method: 'PATCH',
      body: { quantity: 3 },
    });
    assert.equal(editOpen.status, 200);
    assert.equal(editOpen.json.data.quantity, 3);

    // Move to In Review -> Approved (Store Credit)
    await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'In Review' },
    });
    const approved = await api(`/api/v1/returns/${id}/status`, {
      method: 'PATCH',
      body: { status: 'Approved', resolution: 'Store Credit' },
    });
    assert.equal(approved.status, 200);
    assert.equal(approved.json.data.refund_amount, null);

    // Locked once Approved
    const editLocked = await api(`/api/v1/returns/${id}`, {
      method: 'PATCH',
      body: { quantity: 5 },
    });
    assert.equal(editLocked.status, 409);
    assert.equal(editLocked.json.error.code, 'REQUEST_LOCKED');

    // Notes still allowed after decision
    const note1 = await api(`/api/v1/returns/${id}/notes`, {
      method: 'POST',
      body: { author_name: 'Agent One', body: 'Store credit voucher generated.' },
    });
    assert.equal(note1.status, 201);

    const detail = await api(`/api/v1/returns/${id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.json.data.notes.length, 1);
    assert.equal(detail.json.data.notes[0].body, 'Store credit voucher generated.');
  });

  it('Rule #5: soft-deletes only Open or Rejected requests while preserving DB records', async () => {
    const { res: openReq } = await createSampleRequest();
    const openId = openReq.json.data.id;

    // Move a second request to In Review and verify deletion is refused
    const { res: reviewReq } = await createSampleRequest();
    const reviewId = reviewReq.json.data.id;
    await api(`/api/v1/returns/${reviewId}/status`, {
      method: 'PATCH',
      body: { status: 'In Review' },
    });

    const deleteInReview = await api(`/api/v1/returns/${reviewId}`, {
      method: 'DELETE',
    });
    assert.equal(deleteInReview.status, 409);
    assert.equal(deleteInReview.json.error.code, 'REMOVAL_NOT_ALLOWED');

    // Delete Open request succeeds
    const deleteOpen = await api(`/api/v1/returns/${openId}`, {
      method: 'DELETE',
    });
    assert.equal(deleteOpen.status, 200);
    assert.equal(deleteOpen.json.data.removed, true);

    // No longer fetchable through API
    const fetchDeleted = await api(`/api/v1/returns/${openId}`);
    assert.equal(fetchDeleted.status, 404);

    // Still preserved in PostgreSQL with deleted_at set
    const dbCheck = await pool.query(
      'SELECT id, deleted_at FROM return_requests WHERE id = $1',
      [openId]
    );
    assert.equal(dbCheck.rowCount, 1);
    assert.notEqual(dbCheck.rows[0].deleted_at, null);
  });
});