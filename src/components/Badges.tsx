import type { TicketPriority, TicketStatus, TicketCategory } from '@/lib/types';

const statusStyles: Record<TicketStatus, string> = {
  Open: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200',
  'In Progress': 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  Pending: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
  Resolved: 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-200',
  Closed: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
};

const priorityStyles: Record<TicketPriority, string> = {
  Low: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
  Medium: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  High: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200',
  Critical: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`badge ${statusStyles[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return <span className={`badge ${priorityStyles[priority]}`}>{priority}</span>;
}

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return <span className="badge bg-slate-100 text-slate-600">{category}</span>;
}
