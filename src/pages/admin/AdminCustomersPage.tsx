import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Ticket as TicketIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { LoadingState, EmptyState } from '@/components/States';
import { formatDate } from '@/lib/utils';
import type { Profile } from '@/lib/types';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [ticketCounts, setTicketCounts] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [profilesRes, ticketsRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('tickets').select('id, user_id'),
      ]);
      if (cancelled) return;
      if (profilesRes.error) {
        setError('We could not load customers. Please refresh the page.');
      } else {
        setCustomers((profilesRes.data as Profile[]) ?? []);
      }
      if (!ticketsRes.error) {
        const counts = new Map<string, number>();
        ((ticketsRes.data as { user_id: string }[]) ?? []).forEach((t) =>
          counts.set(t.user_id, (counts.get(t.user_id) ?? 0) + 1)
        );
        setTicketCounts(counts);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const ticketCountByUser = ticketCounts;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.full_name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
  }, [customers, query]);

  if (loading) return <LoadingState label="Loading customers…" />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Customers</h1>
        <p className="mt-1 text-sm text-slate-500">Everyone registered for support, including team admins.</p>
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          className="input pl-10"
          placeholder="Search by name or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={22} />}
            title={customers.length === 0 ? 'No registered users yet' : 'No matches found'}
            description={
              customers.length === 0
                ? 'New customer accounts will appear here as people register.'
                : `No users match "${query}". Try a different name or email.`
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Tickets</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                          {c.full_name
                            .split(' ')
                            .map((p) => p[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-800">{c.full_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{c.email}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`badge ${
                          c.role === 'ADMIN'
                            ? 'bg-violet-50 text-violet-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {c.role === 'ADMIN' ? 'Administrator' : 'Customer'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-slate-600 tabular-nums">
                        <TicketIcon size={14} className="text-slate-400" />
                        {ticketCountByUser.get(c.id) ?? 0}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDate(c.created_at)}</td>
                    <td className="px-5 py-3.5 text-right">
                      {c.role === 'CUSTOMER' ? (
                        <Link
                          to={`/admin/tickets?q=${encodeURIComponent(c.email)}`}
                          className="text-sm font-medium text-blue-600 hover:underline"
                        >
                          View tickets
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-400">Showing {filtered.length} of {customers.length} users</p>
    </div>
  );
}
