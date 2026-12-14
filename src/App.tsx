import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { AppLayout } from '@/components/AppLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { TicketDetailPage } from '@/pages/TicketDetailPage';
import { CustomerDashboardPage } from '@/pages/customer/CustomerDashboardPage';
import { MyTicketsPage } from '@/pages/customer/MyTicketsPage';
import { NewTicketPage } from '@/pages/customer/NewTicketPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminTicketsPage } from '@/pages/admin/AdminTicketsPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Shared ticket detail, available to both roles inside the app shell */}
      <Route
        path="/tickets/:id"
        element={
          <ProtectedRoute roles={['CUSTOMER', 'ADMIN']} withLayout>
            <TicketDetailPage />
          </ProtectedRoute>
        }
      />

      {/* Shared profile page, any signed-in user */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute roles={['CUSTOMER', 'ADMIN']} withLayout>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Customer area */}
      <Route
        path="/customer"
        element={
          <ProtectedRoute roles={["CUSTOMER"]}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<CustomerDashboardPage />} />
        <Route path="tickets" element={<MyTicketsPage />} />
        <Route path="tickets/new" element={<NewTicketPage />} />
        <Route path="tickets/:id" element={<TicketDetailPage />} />
      </Route>

      {/* Admin area */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={["ADMIN"]}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="tickets" element={<AdminTicketsPage />} />
        <Route path="tickets/:id" element={<TicketDetailPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
      </Route>

      {/* Shared profile page, any signed-in user */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute roles={["CUSTOMER", "ADMIN"]} withLayout>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
