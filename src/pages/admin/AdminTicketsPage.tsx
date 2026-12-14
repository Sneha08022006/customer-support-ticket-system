import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { StatusBadge, PriorityBadge, CategoryBadge } from '@/components/Badges';
import { LoadingState, EmptyState } from '@/components/States';
import {
  ticketDisplayId,
  TICKET_STATUSES,
  TICKET_PRIORITIES,
  TICKET_CATEGORIES,
  type Ticket,
  type TicketStatus,
  type TicketPriority,
  type TicketCategory,
} from '@/lib/types';
import { formatDate, timeAgo } from '@/lib/utils';

export function AdminTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const status = (searchParams.get('status') ?? '') as TicketStatus | '';
  const priority = (searchParams.get('priority') ?? '') as TicketPriority | '';
  const category = (searchParams.get('category') ?? '') as TicketCategory | '';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from('tickets')
        .select('*, customer:profiles!tickets_user_id_fkey(id, full_name, email)')
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (err) {
        setError('We could not load tickets. Please refresh the page.');
        setTickets([]);
      } else {
        setTickets((data as Ticket[]) ?? []);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      if (
        q &&
        !`${ticketDisplayId(t)} ${t.subject} ${t.customer?.full_name ?? ''} ${t.customer?.email ?? ''}`
          .toLowerCase()
          .includes(q)
      )
        return false;
      if (status && t.status !== status) return false;
      if (priority && t.priority !== priority) return false;
      if (category && t.category !== category) return false;
      return true;
    });
  }, [tickets, query, status, priority, category]);

  const hasFilters = Boolean(query || status || priority || category);

  if (loading) return <LoadingState label="Loading tickets…" />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">All Tickets</h1>
        <p className="mt-1 text-sm text-slate-500">
          Search, filter, and manage every support ticket.
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="input pl-10"
            placeholder="Search by ticket ID (e.g. TKT-1001) or subject…"
            value={query}
            onChange={(e) => setParam('q', e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:w-auto">
          <select
            aria-label="Filter by status"
            className="input lg:w-40"
            value={status}
            onChange={(e) => setParam('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Filter by priority"
            className="input lg:w-36"
            value={priority}
            onChange={(e) => setParam('priority', e.target.value)}
          >
            <option value="">All Priorities</option>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            aria-label="Filter by category"
            className="input lg:w-44"
            value={category}
            onChange={(e) => setParam('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {TICKET_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        {hasFilters && (
          <button
            onClick={() => setSearchParams({}, { replace: true })}
            className="btn-secondary shrink-0 text-slate-500"
          >
            <X size={14} />
            Clear
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          tickets.length === 0 ? (
            <EmptyState
              icon={<Search size={22} />}
              title="No tickets in the system yet"
              description="When customers submit support requests, they will appear here for your team to manage."
            />
          ) : (
            <EmptyState
              icon={<Search size={22} />}
              title="No matches found"
              description="No tickets match your current search and filters. Try adjusting or clearing them."
            />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-medium">Ticket ID</th>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Agent</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <Link to={`/tickets/${t.id}`} className="font-medium text-blue-600 hover:underline">
                        {ticketDisplayId(t)}
                      </Link>
                    </td>
                    <td className="max-w-[240px] truncate px-5 py-3.5">
                      <Link to={`/tickets/${t.id}`} className="text-slate-700 hover:text-blue-600">
                        {t.subject}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-700">{t.customer?.full_name ?? '—'}</p>
                      <p className="text-xs text-slate-400">{t.customer?.email}</p>
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={t.status} /></td>
                    <td className="px-5 py-3.5"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-5 py-3.5"><CategoryBadge category={t.category} /></td>
                    <td className="px-5 py-3.5 text-slate-600">{t.assigned_agent ?? <span className="text-slate-300">Unassigned</span>}</td>
                    <td className="px-5 py-3.5 text-slate-500" title={formatDate(t.created_at)}>
                      {timeAgo(t.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-400">
        Showing {filtered.length} of {tickets.length} tickets
      </p>
    </div>
  );
}
