const { pool } = require('../db/pool');

const SORT_COLUMN_MAP = Object.freeze({
  created_at: 'r.created_at',
  updated_at: 'r.updated_at',
  reference: 'r.reference',
  customer_name: 'LOWER(r.customer_name)',
  order_number: 'LOWER(r.order_number)',
  status: 'r.status',
});

const RETURN_COLUMNS = `
  r.id,
  r.reference,
  r.customer_name,
  r.customer_email,
  r.customer_phone,
  r.order_number,
  r.item_name,
  r.quantity,
  r.reason,
  r.status,
  r.resolution,
  r.refund_amount,
  r.created_at,
  r.updated_at
`;

function escapeLikePattern(str) {
  return str.replace(/[\\%_]/g, '\\$&');
}

async function listRequests({ q, status, reason, sortBy, sortOrder, page, limit }) {
  const conditions = ['r.deleted_at IS NULL'];
  const params = [];

  if (q) {
    params.push(`%${escapeLikePattern(q)}%`);
    const p = `$${params.length}`;
    conditions.push(`(
      r.customer_name ILIKE ${p} ESCAPE '\\'
      OR r.customer_email ILIKE ${p} ESCAPE '\\'
      OR r.order_number ILIKE ${p} ESCAPE '\\'
      OR r.reference ILIKE ${p} ESCAPE '\\'
      OR r.item_name ILIKE ${p} ESCAPE '\\'
    )`);
  }

  if (status) {
    params.push(status);
    conditions.push(`r.status = $${params.length}`);
  }

  if (reason) {
    params.push(reason);
    conditions.push(`r.reason = $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');
  const sortColumn = SORT_COLUMN_MAP[sortBy] || SORT_COLUMN_MAP.created_at;
  const sortDirection = sortOrder === 'asc' ? 'ASC' : 'DESC';
  const offset = (page - 1) * limit;

  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM return_requests r
    WHERE ${whereClause}
  `;

  const dataParams = [...params, limit, offset];
  const limitPlaceholder = `$${params.length + 1}`;
  const offsetPlaceholder = `$${params.length + 2}`;

  const dataQuery = `
    SELECT
      ${RETURN_COLUMNS},
      (
        SELECT COUNT(*)::int
        FROM request_notes n
        WHERE n.request_id = r.id
      ) AS note_count
    FROM return_requests r
    WHERE ${whereClause}
    ORDER BY ${sortColumn} ${sortDirection}, r.id DESC
    LIMIT ${limitPlaceholder}
    OFFSET ${offsetPlaceholder}
  `;

  const statusCountsQuery = `
    SELECT status, COUNT(*)::int AS count
    FROM return_requests
    WHERE deleted_at IS NULL
    GROUP BY status
  `;

  const [countResult, dataResult, statusCountsResult] = await Promise.all([
    pool.query(countQuery, params),
    pool.query(dataQuery, dataParams),
    pool.query(statusCountsQuery),
  ]);

  return {
    rows: dataResult.rows,
    total: countResult.rows[0].total,
    statusCountRows: statusCountsResult.rows,
  };
}

async function findById(id) {
  const { rows } = await pool.query(
    `
    SELECT ${RETURN_COLUMNS}
    FROM return_requests r
    WHERE r.id = $1 AND r.deleted_at IS NULL
    `,
    [id]
  );

  return rows[0] || null;
}

async function findNotesByRequestId(requestId) {
  const { rows } = await pool.query(
    `
    SELECT id, request_id, author_name, body, created_at
    FROM request_notes
    WHERE request_id = $1
    ORDER BY created_at ASC, id ASC
    `,
    [requestId]
  );

  return rows;
}

async function findLiveByOrderAndItem(orderNumber, itemName, excludeId = null) {
  const params = [orderNumber, itemName];
  let excludeClause = '';

  if (excludeId) {
    params.push(excludeId);
    excludeClause = `AND id <> $${params.length}`;
  }

  const { rows } = await pool.query(
    `
    SELECT id, reference, status
    FROM return_requests
    WHERE LOWER(TRIM(order_number)) = LOWER(TRIM($1))
      AND LOWER(TRIM(item_name)) = LOWER(TRIM($2))
      AND status NOT IN ('Rejected', 'Completed')
      AND deleted_at IS NULL
      ${excludeClause}
    LIMIT 1
    `,
    params
  );

  return rows[0] || null;
}

async function createRequest(data) {
  const { rows } = await pool.query(
    `
    INSERT INTO return_requests (
      customer_name,
      customer_email,
      customer_phone,
      order_number,
      item_name,
      quantity,
      reason
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING
      id,
      reference,
      customer_name,
      customer_email,
      customer_phone,
      order_number,
      item_name,
      quantity,
      reason,
      status,
      resolution,
      refund_amount,
      created_at,
      updated_at
    `,
    [
      data.customer_name,
      data.customer_email,
      data.customer_phone ?? null,
      data.order_number,
      data.item_name,
      data.quantity,
      data.reason,
    ]
  );

  return rows[0];
}

const EDITABLE_FIELDS = [
  'customer_name',
  'customer_email',
  'customer_phone',
  'order_number',
  'item_name',
  'quantity',
  'reason',
];

async function updateRequestDetails(id, updates) {
  const setClauses = [];
  const params = [];

  for (const field of EDITABLE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(updates, field)) {
      params.push(updates[field]);
      setClauses.push(`${field} = $${params.length}`);
    }
  }

  setClauses.push('updated_at = NOW()');
  params.push(id);
  const idPlaceholder = `$${params.length}`;

  const { rows } = await pool.query(
    `
    UPDATE return_requests
    SET ${setClauses.join(', ')}
    WHERE id = ${idPlaceholder} AND deleted_at IS NULL
    RETURNING
      id,
      reference,
      customer_name,
      customer_email,
      customer_phone,
      order_number,
      item_name,
      quantity,
      reason,
      status,
      resolution,
      refund_amount,
      created_at,
      updated_at
    `,
    params
  );

  return rows[0] || null;
}
async function updateStatus(id, { status, resolution, refund_amount }) {
  const { rows } = await pool.query(
    `
    UPDATE return_requests
    SET
      status = $1,
      resolution = $2,
      refund_amount = $3,
      updated_at = NOW()
    WHERE id = $4 AND deleted_at IS NULL
    RETURNING
      id,
      reference,
      customer_name,
      customer_email,
      customer_phone,
      order_number,
      item_name,
      quantity,
      reason,
      status,
      resolution,
      refund_amount,
      created_at,
      updated_at
    `,
    [status, resolution, refund_amount, id]
  );

  return rows[0] || null;
}

async function softDeleteRequest(id) {
  const { rows } = await pool.query(
    `
    UPDATE return_requests
    SET
      deleted_at = NOW(),
      updated_at = NOW()
    WHERE id = $1 AND deleted_at IS NULL
    RETURNING id, reference, status, deleted_at
    `,
    [id]
  );

  return rows[0] || null;
}

async function addNote(requestId, { author_name, body }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `
      INSERT INTO request_notes (request_id, author_name, body)
      VALUES ($1, $2, $3)
      RETURNING id, request_id, author_name, body, created_at
      `,
      [requestId, author_name, body]
    );

    await client.query(
      `
      UPDATE return_requests
      SET updated_at = NOW()
      WHERE id = $1 AND deleted_at IS NULL
      `,
      [requestId]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}


module.exports = {
  listRequests,
  findById,
  findNotesByRequestId,
  findLiveByOrderAndItem,
  createRequest,
  updateRequestDetails,
  updateStatus,
  softDeleteRequest,
  addNote,
};