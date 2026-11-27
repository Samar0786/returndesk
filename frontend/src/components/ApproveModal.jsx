'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { transitionReturnStatus } from '@/lib/api';
import { RESOLUTIONS } from '@/lib/constants';

export default function ApproveModal({ isOpen, request, onClose, onSuccess }) {
  const [resolution, setResolution] = useState('Refund');
  const [refundAmount, setRefundAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setResolution('Refund');
      setRefundAmount('');
      setError(null);
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen || !request) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const payload = {
      status: 'Approved',
      resolution,
    };

    if (resolution === 'Refund') {
      const parsed = Number(refundAmount);
      if (!refundAmount.trim() || !Number.isFinite(parsed) || parsed <= 0) {
        setError('Please enter a valid refund amount greater than 0.');
        return;
      }
      payload.refund_amount = Math.round(parsed * 100) / 100;
    }

    setSubmitting(true);
    try {
      const response = await transitionReturnStatus(request.id, payload);
      onSuccess(response.data);
    } catch (err) {
      setError(err.message || 'Could not approve return request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="approve-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="approve-modal-title" className="text-lg font-bold text-slate-900">
              Approve {request.reference}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose a resolution. Once approved, customer &amp; item details are locked.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700">
              Resolution Type <span className="text-rose-500">*</span>
            </span>
            <div className="grid grid-cols-1 gap-2">
              {RESOLUTIONS.map((opt) => {
                const selected = resolution === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setResolution(opt);
                      if (opt !== 'Refund') setRefundAmount('');
                      setError(null);
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 ring-1 ring-emerald-600/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <span className="font-semibold">{opt}</span>
                      <p className="text-xs text-slate-500">
                        {opt === 'Refund' && 'Requires refund amount greater than 0.'}
                        {opt === 'Replacement' && 'Ship a replacement unit; no refund amount recorded.'}
                        {opt === 'Store Credit' && 'Issue store credit; no refund amount recorded.'}
                      </p>
                    </div>
                    {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          {resolution === 'Refund' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Refund Amount (INR) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                required
                min="0.01"
                step="0.01"
                placeholder="e.g. 1499.00"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Approving...' : 'Confirm Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}