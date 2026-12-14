import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Ticket as TicketIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { StatusBadge, PriorityBadge, CategoryBadge } from '@/components/Badges';
import { LoadingState, EmptyState } from '@/components/States';
import { ticketDisplayId, type Ticket } from '@/lib/types';
import { formatDate, timeAgo } from '@/lib/utils';

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from('tickets')
        .select('*')
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (err) {
        setError('We could not load your tickets. Please refresh the page.');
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        ticketDisplayId(t).toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q)
    );
  }, [tickets, query]);

  if (loading) return <LoadingState label="Loading your tickets…" />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Tickets</h1>
        <p className="mt-1 text-sm text-slate-500">Search and track the status of your support requests.</p>
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          className="input pl-10"
          placeholder="Search by ticket ID (e.g. TKT-1001) or keyword…"
          value={query}
          onChange={(e) => {
            const next = new URLSearchParams(searchParams);
            if (e.target.value) next.set('q', e.target.value);
            else next.delete('q');
            setSearchParams(next, { replace: true });
          }}
        />
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          tickets.length === 0 ? (
            <EmptyState
              icon={<TicketIcon size={22} />}
              title="No tickets yet"
              description="You haven't submitted any support requests. Create your first ticket to get help."
            />
          ) : (
            <EmptyState
              icon={<Search size={22} />}
              title="No matches found"
              description={`No tickets match "${query}". Try a different ticket ID or keyword.`}
            />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-medium">Ticket ID</th>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <Link to={`/customer/tickets/${t.id}`} className="font-medium text-blue-600 hover:underline">
                        {ticketDisplayId(t)}
                      </Link>
                    </td>
                    <td className="max-w-xs truncate px-5 py-3.5">
                      <Link to={`/customer/tickets/${t.id}`} className="text-slate-700 hover:text-blue-600">
                        {t.subject}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5"><CategoryBadge category={t.category} /></td>
                    <td className="px-5 py-3.5"><StatusBadge status={t.status} /></td>
                    <td className="px-5 py-3.5"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-5 py-3.5 text-slate-500" title={formatDate(t.updated_at)}>
                      {timeAgo(t.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
