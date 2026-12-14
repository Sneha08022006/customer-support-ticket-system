import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket as TicketIcon, CircleDot, Loader2, CheckCircle2, PlusCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { MetricCard } from '@/components/MetricCard';
import { StatusBadge, PriorityBadge } from '@/components/Badges';
import { LoadingState, EmptyState } from '@/components/States';
import { ticketDisplayId, type Ticket } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export function CustomerDashboardPage() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('tickets')
        .select('*')
        .order('created_at', { ascending: false });
      if (!cancelled) {
        if (error) {
          console.error(error);
          setTickets([]);
        } else {
          setTickets((data as Ticket[]) ?? []);
        }
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile]);

  if (loading || !profile) return <LoadingState label="Loading your dashboard…" />;

  const counts = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'Open').length,
    inProgress: tickets.filter((t) => t.status === 'In Progress').length,
    resolved: tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length,
  };
  const recent = tickets.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Hello, {profile.full_name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Here&apos;s an overview of your support requests.</p>
        </div>
        <Link to="/customer/tickets/new" className="btn-primary">
          <PlusCircle size={16} />
          New Ticket
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Tickets" value={counts.total} tone="blue" icon={<TicketIcon size={20} />} />
        <MetricCard label="Open" value={counts.open} tone="red" icon={<CircleDot size={20} />} />
        <MetricCard label="In Progress" value={counts.inProgress} tone="amber" icon={<Loader2 size={20} />} />
        <MetricCard label="Resolved" value={counts.resolved} tone="green" icon={<CheckCircle2 size={20} />} />
      </div>

      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-800">Recent Tickets</h2>
          <Link to="/customer/tickets" className="text-sm font-medium text-blue-600 hover:text-blue-700">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={<TicketIcon size={22} />}
            title="No tickets yet"
            description="When you submit a support request, it will show up here. Click New Ticket to get started."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-medium">Ticket</th>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <Link to={`/customer/tickets/${t.id}`} className="font-medium text-blue-600 hover:underline">
                        {ticketDisplayId(t)}
                      </Link>
                    </td>
                    <td className="max-w-xs truncate px-5 py-3.5 text-slate-700">{t.subject}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={t.status} /></td>
                    <td className="px-5 py-3.5"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDate(t.created_at)}</td>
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
