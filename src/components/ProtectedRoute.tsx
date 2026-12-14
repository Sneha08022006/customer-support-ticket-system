import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AppLayout } from '@/components/AppLayout';
import { LoadingState } from '@/components/States';
import type { Role } from '@/lib/types';

/**
 * Guards a route for signed-in users with one of the allowed roles.
 * `withLayout` renders the app shell around the children (used for the
 * shared ticket detail page which lives outside the role-scoped areas).
 */
export function ProtectedRoute({
  roles,
  withLayout = false,
  children,
}: {
  roles: Role[];
  withLayout?: boolean;
  children: ReactNode;
}) {
  const { profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Checking your session…" />;
  if (!profile) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (!roles.includes(profile.role)) {
    return <Navigate to={profile.role === 'ADMIN' ? '/admin' : '/customer'} replace />;
  }
  if (withLayout) return <AppLayout>{children}</AppLayout>;
  return <>{children}</>;
}
