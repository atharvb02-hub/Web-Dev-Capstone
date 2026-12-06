import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const NAV_BY_ROLE = {
  STUDENT: [
    { to: '/dashboard', label: 'Academic Home', short: 'HM' },
    { to: '/scores', label: 'Test & Exam Scores', short: 'SC' },
    { to: '/exams', label: 'Exam Timetable', short: 'EX' },
    { to: '/attendance', label: 'Class Attendance', short: 'AT' },
    { to: '/courses', label: 'Enrolled Subjects', short: 'SB' },
    { to: '/profile', label: 'Profile & Settings', short: 'PR' },
  ],
  INSTRUCTOR: [
    { to: '/instructor', label: 'Faculty Overview', short: 'FO', end: true },
    { to: '/instructor/attendance', label: 'Mark Attendance', short: 'AT' },
    { to: '/instructor/marks', label: 'Marks & Exams', short: 'MK' },
    { to: '/courses', label: 'Subject Catalog', short: 'SB' },
    { to: '/profile', label: 'Profile & Settings', short: 'PR' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Admin Console', short: 'AD' },
    { to: '/instructor', label: 'Faculty Studio', short: 'FS', end: true },
    { to: '/instructor/attendance', label: 'Mark Attendance', short: 'AT' },
    { to: '/instructor/marks', label: 'Marks & Exams', short: 'MK' },
    { to: '/courses', label: 'Subject Catalog', short: 'SB' },
    { to: '/profile', label: 'Profile & Settings', short: 'PR' },
  ],
};

const ROLE_BADGE_CLASS = {
  STUDENT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  INSTRUCTOR: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ADMIN: 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function PortalLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [openNotifs, setOpenNotifs] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api
      .get('/notifications')
      .then((res) => {
        if (!active) return;
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {
        if (!active) return;
        setNotifications([]);
        setUnreadCount(0);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleMarkRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    const res = await api.get('/notifications');
    setNotifications(res.data.notifications || []);
    setUnreadCount(res.data.unreadCount || 0);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <header className="border-b border-slate-200 bg-[#0F172A] px-6 py-4 text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <Link to="/login" className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                UL
              </span>
              <div>
                <p className="text-sm font-bold tracking-tight">ScaleLMS University</p>
                <p className="text-[11px] text-slate-400">Student & Faculty Academic Portal</p>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300 sm:inline-block">
                Semester 3 — Academic Year 2026
              </span>
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Register
              </Link>
            </div>
          </div>
        </header>
        <main className="px-4 py-8">{children}</main>
      </div>
    );
  }

  const navItems = NAV_BY_ROLE[user.role] || NAV_BY_ROLE.STUDENT;
  const homePath =
    user.role === 'ADMIN' ? '/admin' : user.role === 'INSTRUCTOR' ? '/instructor' : '/dashboard';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0F172A] text-slate-100 transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <Link to={homePath} className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm">
              UL
            </span>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">ScaleLMS</p>
              <p className="text-[11px] text-indigo-300">University Portal</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            ✕
          </button>
        </div>

        <div className="px-4 pt-4">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Academic Navigation
          </p>
          <nav className="mt-2 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={Boolean(item.end)}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`
                }
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800/80 text-[10px] font-bold text-indigo-200">
                  {item.short}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-800 p-4">
          <div className="rounded-xl bg-slate-800/70 p-3">
            <p className="truncate text-xs font-semibold text-white">{user.name}</p>
            <p className="truncate text-[11px] text-slate-400">{user.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                Menu
              </button>
              <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                Semester 3 — Academic Year 2026
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`hidden rounded-full border px-2.5 py-1 text-[11px] font-bold sm:inline-block ${
                  ROLE_BADGE_CLASS[user.role] || 'border-slate-200 bg-slate-100 text-slate-700'
                }`}
              >
                {user.role}
              </span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenNotifs((prev) => !prev)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Notifications
                  {unreadCount > 0 && (
                    <span className="ml-1.5 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {openNotifs && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Academic Alerts</span>
                      <button
                        type="button"
                        onClick={() => setOpenNotifs(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-5 text-center text-xs text-slate-500">No notifications yet</p>
                    ) : (
                      <ul className="max-h-72 space-y-2 overflow-y-auto">
                        {notifications.map((n) => (
                          <li
                            key={n.id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              n.isRead
                                ? 'border-slate-100 bg-slate-50 text-slate-500'
                                : 'border-indigo-100 bg-indigo-50/70 text-slate-800'
                            }`}
                          >
                            <p>{n.message}</p>
                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              {n.link ? (
                                <Link
                                  to={n.link}
                                  onClick={() => setOpenNotifs(false)}
                                  className="font-semibold text-indigo-600 hover:underline"
                                >
                                  Open
                                </Link>
                              ) : (
                                <span />
                              )}
                              {!n.isRead && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRead(n.id)}
                                  className="font-medium text-indigo-600 hover:underline"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <Link
                to="/profile"
                className="hidden rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 md:inline-block"
              >
                {user.name}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
