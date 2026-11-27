'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clock,
  Inbox,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';
import { fetchReturns } from '@/lib/api';
import {
  REASONS,
  SORT_OPTIONS,
  STATUSES,
  STATUS_STYLES,
  formatCurrency,
  formatShortDate,
} from '@/lib/constants';

const DEFAULT_LIMIT = 10;

export default function ReturnsDesk({ headerAction = null, refreshKey = 0 }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize desk state from URL query params so refreshes/links preserve filters
  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || '');
  const [reasonFilter, setReasonFilter] = useState(() => searchParams.get('reason') || '');
  const [sortBy, setSortBy] = useState(() => searchParams.get('sortBy') || 'created_at');
  const [sortOrder, setSortOrder] = useState(() => searchParams.get('sortOrder') || 'desc');
  const [page, setPage] = useState(() => {
    const parsed = Number(searchParams.get('page'));
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
  });
  const [limit, setLimit] = useState(() => {
    const parsed = Number(searchParams.get('limit'));
    return [10, 20, 50].includes(parsed) ? parsed : DEFAULT_LIMIT;
  });

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    total_pages: 0,
    has_next: false,
    has_prev: false,
  });
  const [summary, setSummary] = useState({
    total_active: 0,
    by_status: Object.fromEntries(STATUSES.map((s) => [s, 0])),
  });

  const [loading, setLoading] = useState(true);
  const [slowLoading, setSlowLoading] = useState(false);
  const [error, setError] = useState(null);
  const [manualReloadTick, setManualReloadTick] = useState(0);

  const isFirstDebounce = useRef(true);

  // Debounce search input by 350ms so we never fire a request on every keystroke
  useEffect(() => {
    if (isFirstDebounce.current) {
      isFirstDebounce.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedQuery((prev) => {
        if (prev !== trimmed) {
          setPage(1);
        }
        return trimmed;
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Keep URL query parameters synchronized with active desk filters
  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (debouncedQuery) nextParams.set('q', debouncedQuery);
    if (statusFilter) nextParams.set('status', statusFilter);
    if (reasonFilter) nextParams.set('reason', reasonFilter);
    if (sortBy !== 'created_at') nextParams.set('sortBy', sortBy);
    if (sortOrder !== 'desc') nextParams.set('sortOrder', sortOrder);
    if (page > 1) nextParams.set('page', String(page));
    if (limit !== DEFAULT_LIMIT) nextParams.set('limit', String(limit));

    const qs = nextParams.toString();
    router.replace(qs ? `/?${qs}` : '/', { scroll: false });
  }, [debouncedQuery, statusFilter, reasonFilter, sortBy, sortOrder, page, limit, router]);

  // Fetch server-side filtered, sorted, paginated data
  const loadRequests = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      setSlowLoading(false);

      const slowTimer = setTimeout(() => setSlowLoading(true), 3500);

      try {
        const res = await fetchReturns(
          {
            q: debouncedQuery,
            status: statusFilter,
            reason: reasonFilter,
            sortBy,
            sortOrder,
            page,
            limit,
          },
          signal
        );

        setItems(res.data || []);
        setMeta(res.meta || {});
        if (res.summary) {
          setSummary(res.summary);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load return requests.');
      } finally {
        clearTimeout(slowTimer);
        if (!signal?.aborted) {
          setLoading(false);
          setSlowLoading(false);
        }
      }
    },
    [debouncedQuery, statusFilter, reasonFilter, sortBy, sortOrder, page, limit]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadRequests(controller.signal);
    return () => controller.abort();
  }, [loadRequests, manualReloadTick, refreshKey]);

  const hasActiveFilters = Boolean(debouncedQuery || statusFilter || reasonFilter);

  function handleResetFilters() {
    setSearchInput('');
    setDebouncedQuery('');
    setStatusFilter('');
    setReasonFilter('');
    setSortBy('created_at');
    setSortOrder('desc');
    setPage(1);
  }

  function handleStatusSelect(nextStatus) {
    setStatusFilter((current) => (current === nextStatus ? '' : nextStatus));
    setPage(1);
  }

  const startIndex = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const endIndex = Math.min(meta.page * meta.limit, meta.total || 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar rightSlot={headerAction} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Returns Queue
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review customer returns, enforce approval resolutions, and track case notes.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>
              Active on desk:{' '}
              <strong className="font-semibold text-slate-800">
                {summary.total_active}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setManualReloadTick((n) => n + 1)}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
              title="Refresh queue"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Status Overview / Quick Filter Strip */}
        <section
          aria-label="Filter by status"
          className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        >
          <button
            type="button"
            onClick={() => {
              setStatusFilter('');
              setPage(1);
            }}
            className={`flex flex-col rounded-xl border p-3 text-left transition ${statusFilter === ''
                ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
              }`}
          >
            <span className="text-xs font-medium text-slate-500">All Requests</span>
            <span className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {summary.total_active}
            </span>
          </button>

          {STATUSES.map((status) => {
            const isSelected = statusFilter === status;
            const style = STATUS_STYLES[status];
            const count = summary.by_status?.[status] ?? 0;

            return (
              <button
                key={status}
                type="button"
                onClick={() => handleStatusSelect(status)}
                className={`flex flex-col rounded-xl border p-3 text-left transition ${isSelected
                    ? `${style.accent} ring-1 ring-inset ring-slate-900/10`
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                  {status}
                </span>
                <span className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  {count}
                </span>
              </button>
            );
          })}
        </section>

        {/* Search, Filter & Sort Toolbar */}
        <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            {/* Debounced Search Input */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by reference (RET-1001), order, customer, or item..."
                aria-label="Search return requests"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedQuery('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Filter & Sort Controls */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by status"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none lg:w-36"
                >
                  <option value="">All Statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={reasonFilter}
                  onChange={(e) => {
                    setReasonFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by reason"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none lg:w-44"
                >
                  <option value="">All Reasons</option>
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Sort by field"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none lg:w-40"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sort: {opt.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                    setPage(1);
                  }}
                  title={
                    sortOrder === 'desc'
                      ? 'Descending (click for ascending)'
                      : 'Ascending (click for descending)'
                  }
                  aria-label={`Sort order ${sortOrder === 'desc' ? 'descending' : 'ascending'}`}
                  className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50"
                >
                  {sortOrder === 'desc' ? (
                    <ArrowDown className="h-4 w-4" />
                  ) : (
                    <ArrowUp className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Active Filters Strip */}
          {hasActiveFilters && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Active filters:
              </span>
              {debouncedQuery && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                  Search: &ldquo;{debouncedQuery}&rdquo;
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setDebouncedQuery('');
                      setPage(1);
                    }}
                    className="rounded-full p-0.5 hover:bg-indigo-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {statusFilter && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                  Status: {statusFilter}
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('');
                      setPage(1);
                    }}
                    className="rounded-full p-0.5 hover:bg-slate-200"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {reasonFilter && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                  Reason: {reasonFilter}
                  <button
                    type="button"
                    onClick={() => {
                      setReasonFilter('');
                      setPage(1);
                    }}
                    className="rounded-full p-0.5 hover:bg-slate-200"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={handleResetFilters}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                <RotateCcw className="h-3 w-3" />
                Reset all
              </button>
            </div>
          )}
        </section>

        {/* Cold-start notice for free-tier hosted API */}
        {loading && slowLoading && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <Clock className="h-4 w-4 shrink-0 animate-pulse" />
            <span>
              Waking up the ReturnDesk API server—the first request after idle time may take up
              to 30–45 seconds.
            </span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div
            role="alert"
            className="mb-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h2 className="text-sm font-semibold text-rose-900">
                  Could not load return requests
                </h2>
                <p className="mt-0.5 text-sm text-rose-700">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setManualReloadTick((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          </div>
        )}

        {/* Main Queue Container */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {/* Loading Skeleton */}
          {loading ? (
            <div className="divide-y divide-slate-100 p-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 py-3.5 animate-pulse">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-20 rounded bg-slate-200" />
                      <div className="h-5 w-20 rounded-full bg-slate-200" />
                    </div>
                    <div className="h-3.5 w-2/3 rounded bg-slate-100" />
                  </div>
                  <div className="hidden h-4 w-28 rounded bg-slate-200 sm:block" />
                </div>
              ))}
            </div>
          ) : !error && items.length === 0 ? (
            /* Empty State */
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Inbox className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                {hasActiveFilters
                  ? 'No return requests match your filters'
                  : 'No return requests on the desk'}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {hasActiveFilters
                  ? 'Try adjusting your search term, status, or reason filter to see more results.'
                  : 'Raise a new return request to get started.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table (md+) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Order &amp; Item</th>
                      <th className="px-4 py-3">Reason</th>
                      <th className="px-4 py-3">Resolution</th>
                      <th className="px-4 py-3 text-right">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((req) => (
                      <tr
                        key={req.id}
                        className="group transition hover:bg-indigo-50/30"
                      >
                        <td className="px-4 py-3.5 align-top whitespace-nowrap">
                          <Link
                            href={`/returns/${req.id}`}
                            className="font-mono text-xs font-semibold text-indigo-700 underline-offset-2 group-hover:underline"
                          >
                            {req.reference}
                          </Link>
                          <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                            <MessageSquare className="h-3 w-3" />
                            <span>{req.note_count ?? 0}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <Link
                            href={`/returns/${req.id}`}
                            className="font-medium text-slate-900 hover:text-indigo-700"
                          >
                            {req.customer_name}
                          </Link>
                          <div className="mt-0.5 text-xs text-slate-500 truncate max-w-[200px]">
                            {req.customer_email}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="font-medium text-slate-800 line-clamp-1">
                            {req.item_name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono">{req.order_number}</span>
                            <span>&bull;</span>
                            <span>Qty {req.quantity}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top whitespace-nowrap">
                          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {req.reason}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top whitespace-nowrap">
                          {req.resolution ? (
                            <div>
                              <span className="text-xs font-semibold text-slate-800">
                                {req.resolution}
                              </span>
                              {req.resolution === 'Refund' && req.refund_amount !== null && (
                                <div className="text-xs font-medium text-emerald-700">
                                  {formatCurrency(req.refund_amount)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {req.status === 'Rejected' ? '—' : 'Pending'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                          <div className="text-xs text-slate-600">
                            {formatShortDate(req.created_at)}
                          </div>
                          <Link
                            href={`/returns/${req.id}`}
                            className="mt-1 inline-block text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            Open &rarr;
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List (usable cleanly down to 375px) */}
              <div className="divide-y divide-slate-100 md:hidden">
                {items.map((req) => (
                  <Link
                    key={req.id}
                    href={`/returns/${req.id}`}
                    className="block p-4 transition active:bg-slate-50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-700">
                        {req.reference}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>

                    <div className="mt-2 font-semibold text-slate-900">
                      {req.customer_name}
                    </div>
                    <div className="text-xs text-slate-500 break-all">
                      {req.customer_email}
                    </div>

                    <div className="mt-2.5 rounded-xl bg-slate-50 p-2.5">
                      <div className="text-sm font-medium text-slate-800">
                        {req.item_name}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono">{req.order_number}</span>
                        <span>&bull;</span>
                        <span>Qty {req.quantity}</span>
                        <span>&bull;</span>
                        <span>{req.reason}</span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                      <div>
                        {req.resolution ? (
                          <span className="font-medium text-slate-700">
                            {req.resolution}
                            {req.refund_amount !== null
                              ? ` (${formatCurrency(req.refund_amount)})`
                              : ''}
                          </span>
                        ) : (
                          <span>No resolution yet</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {req.note_count ?? 0}
                        </span>
                        <span>{formatShortDate(req.created_at)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row">
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span>
                    Showing{' '}
                    <strong className="font-semibold text-slate-900">
                      {startIndex}&ndash;{endIndex}
                    </strong>{' '}
                    of{' '}
                    <strong className="font-semibold text-slate-900">
                      {meta.total}
                    </strong>
                  </span>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value));
                      setPage(1);
                    }}
                    aria-label="Rows per page"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value={10}>10 / page</option>
                    <option value={20}>20 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={!meta.has_prev || loading}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <span className="px-2 text-xs font-medium text-slate-700">
                    Page {meta.total_pages === 0 ? 0 : meta.page} of {meta.total_pages || 0}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!meta.has_next || loading}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}