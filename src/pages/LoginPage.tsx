import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, ShieldCheck, UserRound } from 'lucide-react';
import { AuthShell } from '@/components/AuthShell';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';

export function LoginPage() {
  const { refreshProfile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = (role: 'CUSTOMER' | 'ADMIN') => {
    const from = (location.state as { from?: string } | null)?.from;
    if (from) {
      navigate(from, { replace: true });
    } else {
      navigate(role === 'ADMIN' ? '/admin' : '/customer', { replace: true });
    }
  };

  const signIn = async (em: string, pw: string) => {
    setError(null);
    setSubmitting(true);
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: em, password: pw });
    if (err || !data.user) {
      setError(err?.message ?? 'Unable to sign in. Please try again.');
      setSubmitting(false);
      return;
    }
    // wait for profile so route guards know the role
    await refreshProfile();
    const { data: prof } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();
    toast('Signed in successfully.', 'success');
    redirectTo((prof?.role as 'CUSTOMER' | 'ADMIN') ?? 'CUSTOMER');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }
    signIn(email, password);
  };

  const demoAccounts = [
    {
      key: 'admin' as const,
      email: 'admin@test.com',
      password: 'AdminHelpdesk#2026',
      label: 'Admin',
      icon: <ShieldCheck size={16} />,
    },
    {
      key: 'customer' as const,
      email: 'sneha@test.com',
      password: 'SnehaHelpdesk#2026',
      label: 'Customer',
      icon: <UserRound size={16} />,
    },
  ];

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your account to manage support tickets.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          <LogIn size={16} />
          {submitting ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Quick sign in</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {demoAccounts.map((acct) => (
          <button
            key={acct.key}
            onClick={() => {
              setEmail(acct.email);
              setPassword(acct.password);
              signIn(acct.email, acct.password);
            }}
            disabled={submitting}
            className="btn-secondary justify-center border-blue-200 text-blue-700 hover:bg-blue-50"
          >
            {acct.icon}
            {submitting ? 'Signing in…' : `Demo ${acct.label}`}
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-slate-400">
        These buttons fill the demo account credentials and sign you in.
      </p>

      <p className="mt-6 text-center text-sm text-slate-500">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-blue-600 hover:text-blue-700">
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}
