const STATUSES = ['Open', 'In Review', 'Approved', 'Rejected', 'Completed'];

const REASONS = [
  'Damaged',
  'Wrong Item',
  'Size Issue',
  'Not As Described',
  'Changed Mind',
];

const RESOLUTIONS = ['Refund', 'Replacement', 'Store Credit'];

const ALLOWED_TRANSITIONS = Object.freeze({
  Open: ['In Review'],
  'In Review': ['Approved', 'Rejected'],
  Approved: ['Completed'],
  Rejected: [],
  Completed: [],
});

const LOCKED_STATUSES = new Set(['Approved', 'Rejected', 'Completed']);
const REMOVABLE_STATUSES = new Set(['Open', 'Rejected']);
const CLOSED_STATUSES = new Set(['Rejected', 'Completed']);

function getAllowedNextStatuses(currentStatus) {
  return ALLOWED_TRANSITIONS[currentStatus] || [];
}

function canTransitionStatus(fromStatus, toStatus) {
  return getAllowedNextStatuses(fromStatus).includes(toStatus);
}

function isLockedStatus(status) {
  return LOCKED_STATUSES.has(status);
}

function canRemoveStatus(status) {
  return REMOVABLE_STATUSES.has(status);
}

module.exports = {
  STATUSES,
  REASONS,
  RESOLUTIONS,
  ALLOWED_TRANSITIONS,
  LOCKED_STATUSES,
  REMOVABLE_STATUSES,
  CLOSED_STATUSES,
  getAllowedNextStatuses,
  canTransitionStatus,
  isLockedStatus,
  canRemoveStatus,
};