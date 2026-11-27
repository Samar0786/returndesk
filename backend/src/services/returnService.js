const { AppError } = require('../errors/AppError');
const {
  STATUSES,
  getAllowedNextStatuses,
  isLockedStatus,
  canRemoveStatus,
} = require('../constants/returnDesk');
const returnRepository = require('../repositories/returnRepository');

function formatReturnRequest(row, notes = undefined) {
  const formatted = {
    id: row.id,
    reference: row.reference,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    customer_phone: row.customer_phone,
    order_number: row.order_number,
    item_name: row.item_name,
    quantity: row.quantity,
    reason: row.reason,
    status: row.status,
    resolution: row.resolution,
    refund_amount:
      row.refund_amount !== null && row.refund_amount !== undefined
        ? Number(row.refund_amount)
        : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    allowed_actions: {
      next_statuses: getAllowedNextStatuses(row.status),
      can_edit: !isLockedStatus(row.status),
      can_remove: canRemoveStatus(row.status),
      can_add_note: true,
    },
  };

  if (row.note_count !== undefined) {
    formatted.note_count = Number(row.note_count);
  }

  if (notes !== undefined) {
    formatted.notes = notes;
  }

  return formatted;
}

async function listReturnRequests(query) {
  const { rows, total, statusCountRows } = await returnRepository.listRequests(query);

  const statusCounts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  let totalActive = 0;
  for (const row of statusCountRows) {
    statusCounts[row.status] = Number(row.count);
    totalActive += Number(row.count);
  }

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    data: rows.map((row) => formatReturnRequest(row)),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      total_pages: totalPages,
      has_next: query.page < totalPages,
      has_prev: query.page > 1 && totalPages > 0,
      sort_by: query.sortBy,
      sort_order: query.sortOrder,
    },
    summary: {
      total_active: totalActive,
      by_status: statusCounts,
    },
  };
}

async function getReturnRequestById(id) {
  const existing = await returnRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Return request not found.', 'RETURN_NOT_FOUND');
  }

  const notes = await returnRepository.findNotesByRequestId(id);
  return formatReturnRequest(existing, notes);
}

async function createReturnRequest(payload) {
  // Rule #3: One live request per order + item
  const liveDuplicate = await returnRepository.findLiveByOrderAndItem(
    payload.order_number,
    payload.item_name
  );

  if (liveDuplicate) {
    throw AppError.conflict(
      `A live return request (${liveDuplicate.reference}, status: ${liveDuplicate.status}) already exists for order "${payload.order_number}" and item "${payload.item_name}". Close or reject it before raising a new one.`,
      {
        existing_request_id: liveDuplicate.id,
        existing_reference: liveDuplicate.reference,
        existing_status: liveDuplicate.status,
      },
      'DUPLICATE_LIVE_REQUEST'
    );
  }

  const created = await returnRepository.createRequest(payload);
  return formatReturnRequest(created, []);
}

async function updateReturnRequest(id, updates) {
  const existing = await returnRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Return request not found.', 'RETURN_NOT_FOUND');
  }

  // Rule #4: Locked once decided (Approved, Rejected, Completed)
  if (isLockedStatus(existing.status)) {
    throw AppError.conflict(
      `Cannot edit details because this request is "${existing.status}" and locked. You may still add notes.`,
      { current_status: existing.status },
      'REQUEST_LOCKED'
    );
  }

  // Rule #3 also applies if an edit changes order_number or item_name into an existing live pair
  const nextOrderNumber = updates.order_number ?? existing.order_number;
  const nextItemName = updates.item_name ?? existing.item_name;

  if (
    nextOrderNumber.trim().toLowerCase() !== existing.order_number.trim().toLowerCase() ||
    nextItemName.trim().toLowerCase() !== existing.item_name.trim().toLowerCase()
  ) {
    const liveDuplicate = await returnRepository.findLiveByOrderAndItem(
      nextOrderNumber,
      nextItemName,
      id
    );

    if (liveDuplicate) {
      throw AppError.conflict(
        `Cannot update order/item because a live return request (${liveDuplicate.reference}, status: ${liveDuplicate.status}) already exists for order "${nextOrderNumber}" and item "${nextItemName}".`,
        {
          existing_request_id: liveDuplicate.id,
          existing_reference: liveDuplicate.reference,
          existing_status: liveDuplicate.status,
        },
        'DUPLICATE_LIVE_REQUEST'
      );
    }
  }

  const updated = await returnRepository.updateRequestDetails(id, updates);
  const notes = await returnRepository.findNotesByRequestId(id);
  return formatReturnRequest(updated, notes);
}

module.exports = {
  formatReturnRequest,
  listReturnRequests,
  getReturnRequestById,
  createReturnRequest,
  updateReturnRequest,
};