import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const res = await api.patch('/auth/profile', { name, bio });
    setUser((prev) => ({ ...prev, ...res.data.user }));
    setMsg('Profile updated!');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    await api.patch('/auth/change-password', { currentPassword, newPassword });
    setCurrentPassword('');
    setNewPassword('');
    setMsg('Password changed!');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Account & Profile</h1>
      {msg && <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{msg}</div>}

      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Profile Details</h2>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
        <textarea
          rows={3}
          placeholder="Short bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
        <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">
          Save Profile
        </button>
      </form>

      <form onSubmit={handleChangePassword} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Change Password</h2>
        <input
          type="password"
          required
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="New password (min 6 chars)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
        <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
          Update Password
        </button>
      </form>
    </div>
  );
}