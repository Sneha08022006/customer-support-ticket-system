import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';
import { TICKET_CATEGORIES, TICKET_PRIORITIES, type TicketCategory, type TicketPriority } from '@/lib/types';

export function NewTicketPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Technical Issue');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!subject.trim() || subject.trim().length < 5) {
      setError('Please enter a subject of at least 5 characters.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setError('Please describe your issue in at least 10 characters.');
      return;
    }
    setSubmitting(true);
    const { error: err } = await supabase.from('tickets').insert({
      subject: subject.trim(),
      description: description.trim(),
      category,
      priority,
    });
    setSubmitting(false);
    if (err) {
      console.error(err);
      toast('Could not create the ticket. Please try again.', 'error');
      return;
    }
    toast('Ticket created successfully. Our team will respond shortly.', 'success');
    navigate('/customer/tickets');
  };

  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      <h1 className="text-2xl font-semibold text-slate-900">Create New Ticket</h1>
      <p className="mt-1 text-sm text-slate-500">
        Describe your issue and our support team will get back to you.
      </p>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-5 p-6">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div>
          <label className="label" htmlFor="subject">Subject</label>
          <input
            id="subject"
            type="text"
            className="input"
            placeholder="Brief summary of the issue"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={120}
          />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea
            id="description"
            className="input min-h-[140px] resize-y"
            placeholder="Include any error messages, steps to reproduce, or details that could help us."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select id="category" className="input" value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)}>
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="priority">Priority</label>
            <select id="priority" className="input" value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)}>
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" className="btn-secondary" onClick={() => navigate('/customer/tickets')} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Submit Ticket'}
          </button>
        </div>
      </form>
    </div>
  );
}
