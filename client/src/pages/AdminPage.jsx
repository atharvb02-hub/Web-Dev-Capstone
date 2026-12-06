import { useEffect, useState } from 'react';
import api from '../services/api';

export default function AdminPage() {
  const [data, setData] = useState({ stats: {}, users: [], courses: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/overview')
      .then((res) => {
        if (active) setData(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleUser = async (userId) => {
    await api.patch(`/admin/users/${userId}/toggle-status`);
    const res = await api.get('/admin/overview');
    setData(res.data);
  };

  if (loading) {
    return <div className="mx-auto max-w-7xl py-8 text-sm text-slate-500">Loading admin console...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">University Admin Console</h1>
        <p className="text-sm text-slate-500">
          Manage campus users, academic subjects, enrollments, and assessment submissions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Users</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{data.stats.totalUsers ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Subjects</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{data.stats.totalCourses ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Enrollments</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {data.stats.totalEnrollments ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Submissions</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {data.stats.totalSubmissions ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Campus User Directory</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Name</th>
                <th className="py-2.5 pr-4 font-semibold">Email</th>
                <th className="py-2.5 pr-4 font-semibold">Role</th>
                <th className="py-2.5 pr-4 font-semibold">Status</th>
                <th className="py-2.5 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data.users || []).map((u) => (
                <tr key={u.id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-900">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-3 pr-4 font-medium">{u.role}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        u.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => handleToggleUser(u.id)}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
