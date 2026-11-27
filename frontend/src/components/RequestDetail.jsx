'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  Mail,
  MessageSquare,
  Package,
  Phone,
  RefreshCw,
  Send,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';
import ReturnFormModal from '@/components/ReturnFormModal';
import ApproveModal from '@/components/ApproveModal';
import {
  addReturnNote,
  fetchReturnById,
  removeReturn,
  transitionReturnStatus,
} from '@/lib/api';
import { formatCurrency, formatDateTime } from '@/lib/constants';

function LifecycleStepper({ status }) {
  const isRejected = status === 'Rejected';
  const steps = isRejected
    ? ['Open', 'In Review', 'Rejected']
    : ['Open', 'In Review', 'Approved', 'Completed'];

  const activeIndex = steps.indexOf(status);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Request Lifecycle
        </span>
        {(status === 'Completed' || status === 'Rejected') && (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            <Lock className="h-3 w-3" />
            Final status
          </span>
        )}
      </div>

      <ol className="flex flex-wrap items-center gap-2 sm:gap-3">
        {steps.map((step, index) => {
          const isCompleted = index < activeIndex;
          const isCurrent = index === activeIndex;
          const isRejectedStep = step === 'Rejected' && isCurrent;

          return (
            <li key={step} className="flex items-center gap-2 sm:gap-3">
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  isRejectedStep
                    ? 'bg-rose-100 text-rose-800 ring-1 ring-rose-600/20'
                    : isCurrent
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : isCompleted
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                        : 'bg-slate-100 text-slate-400'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" />
                ) : isRejectedStep ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-black/10 text-[10px]">
                    {index + 1}
                  </span>
                )}
                <span>{step}</span>
              </div>

              {index < steps.length - 1 && (
                <ArrowRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function RequestDetail({ id }) {
  const router = useRouter();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [actionError, setActionError] = useState(null);
  const [actionBanner, setActionBanner] = useState(null);
  const [busyAction, setBusyAction] = useState(null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);

  // Append-only note form state
  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [noteError, setNoteError] = useState(null);

  const loadDetail = useCallback(
    async (signal) => {
      setLoading(true);
      setLoadError(null);
      setNotFound(false);

      try {
        const res = await fetchReturnById(id, signal);
        setRequest(res.data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(err.message || 'Failed to load return request.');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDetail(controller.signal);
    return () => controller.abort();
  }, [loadDetail]);

  async function handleDirectTransition(targetStatus) {
    setActionError(null);
    setActionBanner(null);
    setBusyAction(targetStatus);

    try {
      const res = await transitionReturnStatus(request.id, { status: targetStatus });
      setRequest(res.data);
      setActionBanner(`Status updated to "${targetStatus}".`);
    } catch (err) {
      setActionError(err.message || `Could not move request to ${targetStatus}.`);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleConfirmRemove() {
    setActionError(null);
    setBusyAction('remove');

    try {
      await removeReturn(request.id);
      router.push('/');
    } catch (err) {
      setIsRemoveOpen(false);
      setActionError(err.message || 'Could not remove return request.');
      setBusyAction(null);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    setNoteError(null);

    if (!noteBody.trim()) {
      setNoteError('Please write a note before posting.');
      return;
    }

    setNoteSubmitting(true);
    try {
      const payload = { body: noteBody.trim() };
      if (noteAuthor.trim()) {
        payload.author_name = noteAuthor.trim();
      }
      const res = await addReturnNote(request.id, payload);
      setRequest((prev) => ({
        ...prev,
        updated_at: res.data.created_at,
        notes: [...(prev.notes || []), res.data],
      }));
      setNoteBody('');
    } catch (err) {
      setNoteError(err.message || 'Failed to add note.');
    } finally {
      setNoteSubmitting(false);
    }
  }

  const nextStatuses = request?.allowed_actions?.next_statuses || [];
  const canEdit = Boolean(request?.allowed_actions?.can_edit);
  const canRemove = Boolean(request?.allowed_actions?.can_remove);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        rightSlot={
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Queue</span>
          </Link>
        }
      />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Loading State */}
        {loading && (
          <div className="space-y-4 animate-pulse">
            <div className="h-8 w-56 rounded-lg bg-slate-200" />
            <div className="h-24 rounded-2xl bg-white border border-slate-200" />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="h-64 rounded-2xl bg-white border border-slate-200 lg:col-span-2" />
              <div className="h-64 rounded-2xl bg-white border border-slate-200" />
            </div>
          </div>
        )}

        {/* Not Found State (also reached for soft-deleted requests) */}
        {!loading && notFound && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-slate-900">
              Return request not found
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              This request does not exist or has already been removed from the desk.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Queue
            </Link>
          </div>
        )}

        {/* Load Error State */}
        {!loading && loadError && (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h1 className="text-sm font-semibold text-rose-900">
                  Failed to load return request
                </h1>
                <p className="mt-0.5 text-sm text-rose-700">{loadError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadDetail()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Loaded Request View */}
        {!loading && request && (
          <div className="space-y-5">
            {/* Top Summary Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-mono text-2xl font-bold tracking-tight text-slate-900">
                    {request.reference}
                  </h1>
                  <StatusBadge status={request.status} size="md" />
                  {!canEdit && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      <Lock className="h-3 w-3" />
                      Details Locked
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Created {formatDateTime(request.created_at)}
                  </span>
                  <span>&bull;</span>
                  <span>Updated {formatDateTime(request.updated_at)}</span>
                </div>
              </div>

              {/* Legal Actions Bar */}
              <div className="flex flex-wrap items-center gap-2">
                {nextStatuses.includes('In Review') && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleDirectTransition('In Review')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <ArrowRight className="h-4 w-4" />
                    {busyAction === 'In Review' ? 'Moving...' : 'Start Review'}
                  </button>
                )}

                {nextStatuses.includes('Approved') && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => {
                      setActionError(null);
                      setIsApproveOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </button>
                )}

                {nextStatuses.includes('Rejected') && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleDirectTransition('Rejected')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-60"
                  >
                    <XCircle className="h-4 w-4" />
                    {busyAction === 'Rejected' ? 'Rejecting...' : 'Reject'}
                  </button>
                )}

                {nextStatuses.includes('Completed') && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleDirectTransition('Completed')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Check className="h-4 w-4" />
                    {busyAction === 'Completed' ? 'Completing...' : 'Mark Completed'}
                  </button>
                )}

                {canEdit && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => {
                      setActionError(null);
                      setIsEditOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    <Edit3 className="h-4 w-4" />
                    Edit
                  </button>
                )}

                {canRemove && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => {
                      setActionError(null);
                      setIsRemoveOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </button>
                )}
              </div>
            </div>

            {/* Action Feedback Banners */}
            {actionBanner && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{actionBanner}</span>
              </div>
            )}

            {actionError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Lifecycle Stepper */}
            <LifecycleStepper status={request.status} />

            {/* Two-Column Detail Grid */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {/* Left Column: Order & Customer Details */}
              <div className="space-y-5 lg:col-span-2">
                {/* Order & Item Card */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Package className="h-4 w-4 text-indigo-600" />
                      Order &amp; Return Item
                    </h2>
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {request.reason}
                    </span>
                  </div>

                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium text-slate-500">Item</dt>
                      <dd className="mt-1 text-base font-semibold text-slate-900">
                        {request.item_name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Order Number</dt>
                      <dd className="mt-1 font-mono text-sm font-semibold text-slate-800">
                        {request.order_number}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Quantity</dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-800">
                        {request.quantity} {request.quantity === 1 ? 'unit' : 'units'}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Customer Card */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                    <User className="h-4 w-4 text-indigo-600" />
                    Customer Contact
                  </h2>
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Full Name</dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-900">
                        {request.customer_name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Email</dt>
                      <dd className="mt-1 flex items-center gap-1.5 text-sm text-slate-800 break-all">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {request.customer_email}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Phone</dt>
                      <dd className="mt-1 flex items-center gap-1.5 text-sm text-slate-800">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {request.customer_phone || (
                          <span className="text-slate-400">Not provided</span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Append-Only Notes Timeline */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <MessageSquare className="h-4 w-4 text-indigo-600" />
                      Case Notes ({request.notes?.length || 0})
                    </h2>
                    <span className="text-[11px] font-medium text-slate-400">
                      Chronological &bull; Immutable
                    </span>
                  </div>

                  {!request.notes || request.notes.length === 0 ? (
                    <div className="mb-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-500">
                      No notes recorded yet. Add the first internal note below.
                    </div>
                  ) : (
                    <ol className="mb-5 space-y-3">
                      {request.notes.map((note) => (
                        <li
                          key={note.id}
                          className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-800">
                              {note.author_name}
                            </span>
                            <span className="text-slate-400">
                              {formatDateTime(note.created_at)}
                            </span>
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                            {note.body}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}

                  {/* Add Note Form (always enabled at any status) */}
                  <form
                    onSubmit={handleAddNote}
                    className="space-y-3 border-t border-slate-100 pt-4"
                  >
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Add Note
                    </h3>

                    {noteError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                      >
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span>{noteError}</span>
                      </div>
                    )}

                    <input
                      type="text"
                      value={noteAuthor}
                      onChange={(e) => setNoteAuthor(e.target.value)}
                      maxLength={120}
                      placeholder="Agent name (optional — defaults to Support Agent)"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    />

                    <textarea
                      rows={3}
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      required
                      maxLength={2000}
                      placeholder="Write a note about inspection, customer communication, or payout status..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        Notes cannot be edited or deleted once posted.
                      </span>
                      <button
                        type="submit"
                        disabled={noteSubmitting}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {noteSubmitting ? 'Posting...' : 'Post Note'}
                      </button>
                    </div>
                  </form>
                </section>
              </div>

              {/* Right Column: Resolution & Policy Summary */}
              <aside className="space-y-5">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="mb-3 text-sm font-bold text-slate-900">Resolution</h2>

                  {request.resolution ? (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                        <div className="text-xs font-medium text-emerald-700">
                          Approved Outcome
                        </div>
                        <div className="mt-0.5 text-lg font-bold text-emerald-900">
                          {request.resolution}
                        </div>
                        {request.resolution === 'Refund' && (
                          <div className="mt-2 border-t border-emerald-200/70 pt-2">
                            <span className="text-xs text-emerald-700">Refund Amount</span>
                            <div className="text-base font-bold text-emerald-950">
                              {formatCurrency(request.refund_amount)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
                      {request.status === 'Rejected'
                        ? 'This request was rejected. No refund, replacement, or store credit applies.'
                        : 'No resolution decided yet. Move the request to "In Review" and approve it to record a resolution.'}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="mb-3 text-sm font-bold text-slate-900">
                    Desk Permissions
                  </h2>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li className="flex items-center justify-between">
                      <span>Edit customer/item details</span>
                      <span
                        className={`font-semibold ${
                          canEdit ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {canEdit ? 'Allowed' : 'Locked'}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span>Remove from desk</span>
                      <span
                        className={`font-semibold ${
                          canRemove ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {canRemove ? 'Allowed' : 'Restricted'}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span>Add internal notes</span>
                      <span className="font-semibold text-emerald-700">Always allowed</span>
                    </li>
                  </ul>
                </section>
              </aside>
            </div>
          </div>
        )}
      </main>

      {/* Edit Modal */}
      <ReturnFormModal
        isOpen={isEditOpen}
        mode="edit"
        initialData={request}
        onClose={() => setIsEditOpen(false)}
        onSuccess={(updated) => {
          setRequest(updated);
          setIsEditOpen(false);
          setActionBanner('Request details updated.');
        }}
      />

      {/* Approve Resolution Modal */}
      <ApproveModal
        isOpen={isApproveOpen}
        request={request}
        onClose={() => setIsApproveOpen(false)}
        onSuccess={(updated) => {
          setRequest(updated);
          setIsApproveOpen(false);
          setActionBanner(`Request approved with resolution "${updated.resolution}".`);
        }}
      />

      {/* Soft-Delete Confirmation Modal */}
      {isRemoveOpen && request && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <h2 id="remove-modal-title" className="text-lg font-bold text-slate-900">
              Remove {request.reference} from desk?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              This request will disappear from the active desk and can no longer be opened,
              but its record and notes will remain preserved in the database.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={busyAction === 'remove'}
                onClick={() => setIsRemoveOpen(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction === 'remove'}
                onClick={handleConfirmRemove}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {busyAction === 'remove' ? 'Removing...' : 'Remove from Desk'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}