import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket as TicketIcon,
  CircleDot,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Users,
  PlusCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { MetricCard } from '@/components/MetricCard';
import { StatusBadge, PriorityBadge } from '@/components/Badges';
import { LoadingState } from '@/components/States';
import { ticketDisplayId, TICKET_STATUSES, type Ticket } from '@/lib/types';
import { timeAgo } from '@/lib/utils';

const statusColors: Record<string, string> = {
  Open: 'bg-blue-500',
  'In Progress': 'bg-amber-500',
  Pending: 'bg-violet-500',
  Resolved: 'bg-green-500',
  Closed: 'bg-slate-400',
};

export function AdminDashboardPage() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (async () => {
      const [ticketsRes, customersRes] = await Promise.all([
        supabase.from('tickets').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'CUSTOMER'),
      ]);
      if (cancelled) return;
      if (!ticketsRes.error) setTickets((ticketsRes.data as Ticket[]) ?? []);
      if (!customersRes.error) setCustomerCount(customersRes.count ?? 0);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [profile]);

  const stats = useMemo(() => {
    const byStatus = Object.fromEntries(TICKET_STATUSES.map((s) => [s, 0])) as Record<string, number>;
    tickets.forEach((t) => {
      byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
    });
    return {
      total: tickets.length,
      open: byStatus['Open'],
      inProgress: byStatus['In Progress'],
      resolved: byStatus['Resolved'],
      critical: tickets.filter((t) => t.priority === 'Critical' && t.status !== 'Closed' && t.status !== 'Resolved').length,
      byStatus,
    };
  }, [tickets]);

  if (loading || !profile) return <LoadingState label="Loading dashboard…" />;

  const maxStatus = Math.max(1, ...TICKET_STATUSES.map((s) => stats.byStatus[s]));
  const recent = tickets.slice(0, 6);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Support operations at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard label="Total Tickets" value={stats.total} tone="blue" icon={<TicketIcon size={20} />} />
        <MetricCard label="Open" value={stats.open} tone="red" icon={<CircleDot size={20} />} />
        <MetricCard label="In Progress" value={stats.inProgress} tone="amber" icon={<Loader2 size={20} />} />
        <MetricCard label="Resolved" value={stats.resolved} tone="green" icon={<CheckCircle2 size={20} />} />
        <MetricCard
          label="Critical (active)"
          value={stats.critical}
          tone="red"
          icon={<AlertTriangle size={20} />}
          hint="Critical priority, not yet resolved"
        />
        <MetricCard label="Total Customers" value={customerCount} tone="violet" icon={<Users size={20} />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Status overview chart */}
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold text-slate-800">Tickets by Status</h2>
          <div className="mt-5 space-y-4">
            {TICKET_STATUSES.map((s) => (
              <div key={s}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-slate-600">{s}</span>
                  <span className="font-medium tabular-nums text-slate-800">{stats.byStatus[s]}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${statusColors[s]}`}
                    style={{ width: `${(stats.byStatus[s] / maxStatus) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent tickets */}
        <div className="card lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-800">Latest Tickets</h2>
            <Link to="/admin/tickets" className="text-sm font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-medium">Ticket</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <Link to={`/tickets/${t.id}`} className="font-medium text-blue-600 hover:underline">
                        {ticketDisplayId(t)}
                      </Link>
                      <p className="max-w-[220px] truncate text-xs text-slate-500">{t.subject}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{t.customer?.full_name ?? '—'}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={t.status} /></td>
                    <td className="px-5 py-3.5"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-5 py-3.5 text-slate-500">{timeAgo(t.created_at)}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                      <TicketIcon size={20} className="mx-auto mb-2 text-slate-300" />
                      No tickets yet. New customer tickets will appear here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
