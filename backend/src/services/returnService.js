const { AppError } = require('../errors/AppError');
const {
  STATUSES,
  getAllowedNextStatuses,
  canTransitionStatus,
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

async function transitionReturnStatus(id, payload) {
  const existing = await returnRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Return request not found.', 'RETURN_NOT_FOUND');
  }

  const currentStatus = existing.status;
  const targetStatus = payload.status;
  const allowedNext = getAllowedNextStatuses(currentStatus);

  // Rule #1: Fixed lifecycle transitions only
  if (targetStatus === currentStatus) {
    throw AppError.conflict(
      `Request is already in status "${currentStatus}".`,
      {
        current_status: currentStatus,
        attempted_status: targetStatus,
        allowed_next_statuses: allowedNext,
      },
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (!canTransitionStatus(currentStatus, targetStatus)) {
    const message =
      allowedNext.length === 0
        ? `Cannot transition from "${currentStatus}" to "${targetStatus}". "${currentStatus}" is a final status.`
        : `Cannot transition from "${currentStatus}" to "${targetStatus}". Legal next status(es): ${allowedNext.join(', ')}.`;

    throw AppError.conflict(
      message,
      {
        current_status: currentStatus,
        attempted_status: targetStatus,
        allowed_next_statuses: allowedNext,
      },
      'INVALID_STATUS_TRANSITION'
    );
  }

  const hasResolutionInput =
    payload.resolution !== undefined && payload.resolution !== null;
  const hasRefundInput =
    payload.refund_amount !== undefined && payload.refund_amount !== null;

  let nextResolution = existing.resolution;
  let nextRefundAmount =
    existing.refund_amount !== null ? Number(existing.refund_amount) : null;

  // Rule #2: Resolution and refund rules
  if (targetStatus === 'Approved') {
    if (!hasResolutionInput) {
      throw AppError.unprocessable(
        'Approving a request requires a resolution: Refund, Replacement, or Store Credit.',
        { field: 'resolution' },
        'RESOLUTION_REQUIRED'
      );
    }

    nextResolution = payload.resolution;

    if (nextResolution === 'Refund') {
      if (!hasRefundInput || payload.refund_amount <= 0) {
        throw AppError.unprocessable(
          'A refund amount greater than 0 is required when resolution is "Refund".',
          { field: 'refund_amount' },
          'INVALID_REFUND_AMOUNT'
        );
      }
      nextRefundAmount = payload.refund_amount;
    } else {
      if (hasRefundInput) {
        throw AppError.unprocessable(
          `Refund amount cannot be recorded when resolution is "${nextResolution}".`,
          { field: 'refund_amount' },
          'REFUND_AMOUNT_NOT_ALLOWED'
        );
      }
      nextRefundAmount = null;
    }
  } else if (targetStatus === 'Completed') {
    if (hasResolutionInput || hasRefundInput) {
      throw AppError.unprocessable(
        'Resolution and refund amount are locked at approval and cannot be modified when completing a request.',
        { current_resolution: existing.resolution },
        'RESOLUTION_LOCKED'
      );
    }
  } else {
    // Open -> In Review, or In Review -> Rejected
    if (hasResolutionInput || hasRefundInput) {
      throw AppError.unprocessable(
        'Resolution and refund amount can only be set when moving a request to "Approved".',
        { attempted_status: targetStatus },
        'RESOLUTION_NOT_ALLOWED'
      );
    }
    nextResolution = null;
    nextRefundAmount = null;
  }

  const updated = await returnRepository.updateStatus(id, {
    status: targetStatus,
    resolution: nextResolution,
    refund_amount: nextRefundAmount,
  });

  const notes = await returnRepository.findNotesByRequestId(id);
  return formatReturnRequest(updated, notes);
}

async function removeReturnRequest(id) {
  const existing = await returnRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Return request not found.', 'RETURN_NOT_FOUND');
  }

  // Rule #5: Only Open or Rejected requests may be removed (soft-deleted)
  if (!canRemoveStatus(existing.status)) {
    throw AppError.conflict(
      `Cannot remove a request in status "${existing.status}". Only "Open" or "Rejected" requests can be removed from the desk.`,
      {
        current_status: existing.status,
        removable_statuses: ['Open', 'Rejected'],
      },
      'REMOVAL_NOT_ALLOWED'
    );
  }

  const removed = await returnRepository.softDeleteRequest(id);
  return {
    id: removed.id,
    reference: removed.reference,
    status: removed.status,
    removed: true,
  };
}

async function addNoteToRequest(id, payload) {
  const existing = await returnRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Return request not found.', 'RETURN_NOT_FOUND');
  }

  return returnRepository.addNote(id, payload);
}

module.exports = {
  formatReturnRequest,
  listReturnRequests,
  getReturnRequestById,
  createReturnRequest,
  updateReturnRequest,
  transitionReturnStatus,
  removeReturnRequest,
  addNoteToRequest,
};