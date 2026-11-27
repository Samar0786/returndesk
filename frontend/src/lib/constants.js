export const STATUSES = ['Open', 'In Review', 'Approved', 'Rejected', 'Completed'];

export const REASONS = [
  'Damaged',
  'Wrong Item',
  'Size Issue',
  'Not As Described',
  'Changed Mind',
];

export const RESOLUTIONS = ['Refund', 'Replacement', 'Store Credit'];

export const SORT_OPTIONS = [
  { value: 'created_at', label: 'Created Date' },
  { value: 'updated_at', label: 'Last Updated' },
  { value: 'reference', label: 'Reference' },
  { value: 'customer_name', label: 'Customer Name' },
  { value: 'order_number', label: 'Order Number' },
  { value: 'status', label: 'Status' },
];

export const STATUS_STYLES = {
  Open: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    dot: 'bg-sky-500',
    accent: 'border-sky-500 bg-sky-50/60',
  },
  'In Review': {
    badge: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    dot: 'bg-amber-500',
    accent: 'border-amber-500 bg-amber-50/60',
  },
  Approved: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    accent: 'border-emerald-500 bg-emerald-50/60',
  },
  Rejected: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
    accent: 'border-rose-500 bg-rose-50/60',
  },
  Completed: {
    badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-500',
    accent: 'border-slate-500 bg-slate-100/70',
  },
};

export function formatCurrency(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}