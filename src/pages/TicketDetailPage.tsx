import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Send, Lock, MessageSquare, Ticket as TicketIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { StatusBadge, PriorityBadge, CategoryBadge } from '@/components/Badges';
import { LoadingState, EmptyState } from '@/components/States';
import { Spinner } from '@/components/States';
import {
  ticketDisplayId,
  TICKET_STATUSES,
  TICKET_PRIORITIES,
  type Ticket,
  type TicketComment,
  type TicketStatus,
  type TicketPriority,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatDateTime, timeAgo, sortComments } from '@/lib/utils';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { toast } = useToast();
  const isAdmin = profile?.role === 'ADMIN';

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [comments, setComments] = useState<TicketComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [reply, setReply] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);

  const [status, setStatus] = useState<TicketStatus>('Open');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [assignedAgent, setAssignedAgent] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);

  const fetchComments = useCallback(async (ticketId: string) => {
    const { data, error } = await supabase
      .from('ticket_comments')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });
    if (error) {
      console.error(error);
      setComments([]);
      return;
    }
    setComments((data as TicketComment[]) ?? []);
  }, []);

  useEffect(() => {
    if (!id || !profile) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('tickets')
        .select('*, customer:profiles!tickets_user_id_fkey(id, full_name, email)')
        .eq('id', id)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const t = data as Ticket;
      setTicket(t);
      setStatus(t.status);
      setPriority(t.priority);
      setAssignedAgent(t.assigned_agent ?? '');
      setLoading(false);
      await fetchComments(t.id);
      if (!cancelled) setCommentsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, profile, fetchComments]);

  if (notFound) {
    return (
      <div className="card">
        <EmptyState
          icon={<TicketIcon size={22} />}
          title="Ticket not found"
          description="This ticket doesn't exist or you don't have access to it."
        />
        <div className="flex justify-center pb-8">
          <Link to={isAdmin ? '/admin/tickets' : '/customer/tickets'} className="btn-secondary">
            Back to tickets
          </Link>
        </div>
      </div>
    );
  }

  if (loading || !ticket || !profile) return <LoadingState label="Loading ticket…" />;

  const postReply = async (e: FormEvent) => {
    e.preventDefault();
    const body = reply.trim();
    if (!body) return;
    setSending(true);
    const { error: err } = await supabase.from('ticket_comments').insert({
      ticket_id: ticket.id,
      body,
      is_internal: isAdmin && isInternal,
    });
    setSending(false);
    if (err) {
      console.error(err);
      toast('Could not post your reply. Please try again.', 'error');
      return;
    }
    setReply('');
    await fetchComments(ticket.id);
  };

  const saveAdminChanges = async () => {
    setSavingAdmin(true);
    const { error: err } = await supabase
      .from('tickets')
      .update({
        status,
        priority,
        assigned_agent: assignedAgent.trim() || null,
      })
      .eq('id', ticket.id);
    setSavingAdmin(false);
    if (err) {
      console.error(err);
      toast('Could not update the ticket. Please try again.', 'error');
      return;
    }
    setTicket((t) => (t ? { ...t, status, priority, assigned_agent: assignedAgent.trim() || null } : t));
    toast('Ticket updated successfully.', 'success');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <Link
          to={isAdmin ? '/admin/tickets' : '/customer/tickets'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Back to tickets
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-semibold text-blue-600">{ticketDisplayId(ticket)}</span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <CategoryBadge category={ticket.category} />
            </div>
            <h1 className="mt-2 text-2xl font-semibold text-slate-900">{ticket.subject}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Opened {formatDateTime(ticket.created_at)} · Updated {timeAgo(ticket.updated_at)}
              {isAdmin && ticket.customer ? (
                <>
                  {' '}· by <span className="font-medium text-slate-700">{ticket.customer.full_name}</span>{' '}
                  ({ticket.customer.email})
                </>
              ) : null}
            </p>
          </div>
        </div>
      </div>

      {/* Admin controls */}
      {isAdmin && (
        <div className="card p-5">
          <h2 className="mb-4 font-semibold text-slate-800">Manage Ticket</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="status">Status</label>
              <select
                id="status"
                className="input"
                value={status}
                onChange={(e) => setStatus(e.target.value as TicketStatus)}
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="priority">Priority</label>
              <select
                id="priority"
                className="input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
              >
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="agent">Assigned Agent</label>
              <input
                id="agent"
                type="text"
                className="input"
                placeholder="Agent name"
                value={assignedAgent}
                onChange={(e) => setAssignedAgent(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button onClick={saveAdminChanges} className="btn-primary" disabled={savingAdmin}>
              {savingAdmin ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* Description */}
      <div className="card p-5">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Description</h2>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{ticket.description}</p>
      </div>

      {/* Conversation */}
      <div className="card">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <MessageSquare size={18} className="text-slate-400" />
          <h2 className="font-semibold text-slate-800">Conversation</h2>
          <span className="text-sm text-slate-400">({comments.filter((c) => !c.is_internal).length})</span>
        </div>
        {commentsLoading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : comments.filter((c) => !c.is_internal).length === 0 ? (
          <EmptyState
            icon={<MessageSquare size={22} />}
            title="No replies yet"
            description={isAdmin ? 'Be the first to respond to this customer.' : 'Our support team will reply here as soon as possible.'}
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {sortComments(comments)
              .filter((c) => !c.is_internal)
              .map((c) => {
                const mine = c.user_id === profile.id;
                const isCustomer = c.user_id === ticket.user_id;
                const name = mine
                  ? 'You'
                  : isCustomer
                    ? isAdmin
                      ? ticket.customer?.full_name ?? 'Customer'
                      : 'You'
                    : 'Support Team';
                return (
                  <li key={c.id} className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold text-white',
                          isCustomer ? 'bg-blue-600' : 'bg-violet-500'
                        )}
                      >
                        {name === 'You' ? profile.full_name[0].toUpperCase() : name[0].toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-slate-800">{name}</span>
                      {!isCustomer && <span className="badge bg-blue-50 text-blue-700">Support</span>}
                      <span className="text-xs text-slate-400">{timeAgo(c.created_at)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{c.body}</p>
                  </li>
                );
              })}
          </ul>
        )}

        <form onSubmit={postReply} className="border-t border-slate-200 p-5">
          <textarea
            className="input min-h-[90px] resize-y"
            placeholder={isAdmin ? 'Write a reply to the customer…' : 'Write a reply…'}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            {isAdmin ? (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <Lock size={14} className="text-amber-500" />
                Internal note (admins only)
              </label>
            ) : (
              <span />
            )}
            <button type="submit" className="btn-primary" disabled={sending || !reply.trim()}>
              <Send size={15} />
              {sending ? 'Sending…' : 'Send Reply'}
            </button>
          </div>
        </form>
      </div>

      {/* Internal notes (admins only) */}
      {isAdmin && comments.some((c) => c.is_internal) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60">
          <div className="flex items-center gap-2 border-b border-amber-200 px-5 py-3">
            <Lock size={15} className="text-amber-600" />
            <h2 className="text-sm font-semibold text-amber-800">Internal Notes</h2>
            <span className="text-xs text-amber-600">visible only to admins</span>
          </div>
          <ul className="divide-y divide-amber-100">
            {sortComments(comments)
              .filter((c) => c.is_internal)
              .map((c) => (
                <li key={c.id} className="px-5 py-3">
                  <p className="text-xs font-medium text-amber-700">
                    {c.user_id === profile.id ? 'You' : 'Team'} · {timeAgo(c.created_at)}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-amber-900">{c.body}</p>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
