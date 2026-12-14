import type { ReactNode } from 'react';
import { NavLink, useNavigate, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket as TicketIcon,
  PlusCircle,
  Users,
  Settings,
  LogOut,
  Headset,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

function getNav(role: 'CUSTOMER' | 'ADMIN'): NavItem[] {
  if (role === 'ADMIN') {
    return [
      { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
      { to: '/admin/tickets', label: 'All Tickets', icon: <TicketIcon size={18} /> },
      { to: '/admin/customers', label: 'Customers', icon: <Users size={18} /> },
      { to: '/profile', label: 'Profile', icon: <Settings size={18} /> },
    ];
  }
  return [
    { to: '/customer', label: 'Dashboard', icon: <LayoutDashboard size={18} />, end: true },
    { to: '/customer/tickets', label: 'My Tickets', icon: <TicketIcon size={18} /> },
    { to: '/customer/tickets/new', label: 'New Ticket', icon: <PlusCircle size={18} /> },
    { to: '/profile', label: 'Profile', icon: <Settings size={18} /> },
  ];
}

export function AppLayout({ children }: { children?: ReactNode }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!profile) return null;

  const nav = getNav(profile.role);
  const initials = profile.full_name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
          <Headset size={18} />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900 leading-tight">HelpDesk</p>
          <p className="text-xs text-slate-500">Support Center</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              )
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800">{profile.full_name}</p>
            <p className="truncate text-xs text-slate-500">{profile.email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-red-600"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );

  const isCustomerNewTicket = location.pathname === '/customer/tickets/new';

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl animate-fade-in">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="flex-1" />
          <span className="badge bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200">
            {profile.role === 'ADMIN' ? 'Administrator' : 'Customer'}
          </span>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Floating new-ticket button for customers on mobile */}
      {profile.role === 'CUSTOMER' && !isCustomerNewTicket && (
        <button
          onClick={() => navigate('/customer/tickets/new')}
          className="fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition hover:bg-blue-700 lg:hidden"
          aria-label="Create new ticket"
        >
          <PlusCircle size={24} />
        </button>
      )}
    </div>
  );
}
