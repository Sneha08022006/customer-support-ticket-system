import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [saving, setSaving] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  if (!profile) return null;

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast('Name cannot be empty.', 'error');
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim() })
      .eq('id', profile.id);
    setSaving(false);
    if (error) {
      toast('Could not save your profile. Please try again.', 'error');
      return;
    }
    await refreshProfile();
    toast('Profile updated successfully.', 'success');
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPw.length < 6) {
      toast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      toast('New passwords do not match.', 'error');
      return;
    }
    setChangingPw(true);
    // verify current password by re-authenticating
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: profile.email,
      password: currentPw,
    });
    if (signInError) {
      setChangingPw(false);
      toast('Your current password is incorrect.', 'error');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setChangingPw(false);
    if (error) {
      toast('Could not change your password. Please try again.', 'error');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    toast('Password changed successfully.', 'success');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Edit Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your personal information and password.</p>
      </div>

      <form onSubmit={handleSaveName} className="card space-y-4 p-6">
        <h2 className="font-semibold text-slate-800">Personal Information</h2>
        <div>
          <label className="label" htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            type="text"
            className="input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="email">Email address</label>
          <input id="email" type="email" className="input bg-slate-50" value={profile.email} disabled />
          <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>
        </div>
        <div>
          <label className="label">Account type</label>
          <p className="text-sm text-slate-700">
            {profile.role === 'ADMIN' ? 'Administrator' : 'Customer'}
          </p>
        </div>
        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>

      <form onSubmit={handleChangePassword} className="card space-y-4 p-6">
        <h2 className="font-semibold text-slate-800">Change Password</h2>
        <div>
          <label className="label" htmlFor="currentPw">Current password</label>
          <input
            id="currentPw"
            type="password"
            className="input"
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="newPw">New password</label>
            <input
              id="newPw"
              type="password"
              className="input"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="label" htmlFor="confirmPw">Confirm new password</label>
            <input
              id="confirmPw"
              type="password"
              className="input"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              autoComplete="new-password"
            />
          </div>
        </div>
        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button type="submit" className="btn-secondary" disabled={changingPw}>
            <KeyRound size={15} />
            {changingPw ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
