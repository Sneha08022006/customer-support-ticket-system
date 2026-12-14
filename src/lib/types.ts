export type Role = 'CUSTOMER' | 'ADMIN';

export type TicketStatus = 'Open' | 'In Progress' | 'Pending' | 'Resolved' | 'Closed';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TicketCategory =
  | 'Technical Issue'
  | 'Login Problem'
  | 'Payment Issue'
  | 'Account Problem'
  | 'Website Bug'
  | 'Other';

export const TICKET_STATUSES: TicketStatus[] = ['Open', 'In Progress', 'Pending', 'Resolved', 'Closed'];
export const TICKET_PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Critical'];
export const TICKET_CATEGORIES: TicketCategory[] = [
  'Technical Issue',
  'Login Problem',
  'Payment Issue',
  'Account Problem',
  'Website Bug',
  'Other',
];

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: number;
  user_id: string;
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assigned_agent: string | null;
  created_at: string;
  updated_at: string;
  // joined / expanded client-side
  customer?: Pick<Profile, 'id' | 'full_name' | 'email'> | null;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  user_id: string;
  body: string;
  is_internal: boolean;
  created_at: string;
  author_name?: string;
  author_role?: Role;
}

export function ticketDisplayId(t: Pick<Ticket, 'ticket_number'>): string {
  return `TKT-${t.ticket_number}`;
}
