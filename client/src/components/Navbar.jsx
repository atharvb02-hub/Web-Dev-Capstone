import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const navItemClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
    isActive
      ? 'bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-md shadow-indigo-950/40'
      : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [openNotifs, setOpenNotifs] = useState(false);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      setNotifications([]);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  const handleMarkRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    loadNotifications();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-gradient-to-b from-indigo-950 via-slate-900 to-indigo-950 p-4 text-white shadow-xl lg:flex">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-pink-500 to-indigo-500 text-base font-extrabold text-white shadow">
            UP
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight text-white">UniPulse LMS</p>
            <p className="text-[11px] font-medium text-indigo-200">University Academic Hub</p>
          </div>
        </Link>

        <div className="mt-6 flex-1 space-y-1.5 overflow-y-auto">
          <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-indigo-300/70">
            Campus Menu
          </p>

          {user?.role === 'STUDENT' && (
            <>
              <NavLink to="/dashboard" className={navItemClass}>
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                <span>Academic Home</span>
              </NavLink>
              <NavLink to="/scores" className={navItemClass}>
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span>Test & Exam Scores</span>
              </NavLink>
              <NavLink to="/exams" className={navItemClass}>
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span>Exam Timetable</span>
              </NavLink>
              <NavLink to="/attendance" className={navItemClass}>
                <span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
                <span>Class Attendance</span>
              </NavLink>
            </>
          )}

          {user && ['INSTRUCTOR', 'ADMIN'].includes(user.role) && (
            <NavLink to="/instructor" className={navItemClass}>
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span>Faculty & Marks Studio</span>
            </NavLink>
          )}

          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navItemClass}>
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span>Admin Control</span>
            </NavLink>
          )}

          <NavLink to="/courses" className={navItemClass}>
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            <span>Subjects & Courses</span>
          </NavLink>

          {user && (
            <NavLink to="/profile" className={navItemClass}>
              <span className="h-2.5 w-2.5 rounded-full bg-pink-400" />
              <span>Profile & Settings</span>
            </NavLink>
          )}
        </div>

        {user && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3">
            <p className="truncate text-xs font-bold text-white">{user.name}</p>
            <p className="mt-0.5 inline-block rounded-full bg-indigo-500/30 px-2 py-0.5 text-[10px] font-semibold text-indigo-200">
              {user.role}
            </p>
          </div>
        )}
      </aside>

      <header className="sticky top-0 z-20 border-b border-indigo-100 bg-white/90 backdrop-blur lg:pl-64">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/" className="text-base font-extrabold text-indigo-700 lg:hidden">
              UniPulse LMS
            </Link>
            <span className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
              Semester 3 · AY 2026
            </span>
            <Link
              to="/courses"
              className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100 lg:hidden"
            >
              Courses
            </Link>
            {user?.role === 'STUDENT' && (
              <>
                <Link
                  to="/scores"
                  className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 lg:hidden"
                >
                  Scores
                </Link>
                <Link
                  to="/exams"
                  className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100 lg:hidden"
                >
                  Exams
                </Link>
                <Link
                  to="/attendance"
                  className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-100 lg:hidden"
                >
                  Attendance
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => setOpenNotifs((prev) => !prev)}
                    className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                  >
                    Alerts
                    {unreadCount > 0 && (
                      <span className="ml-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {openNotifs && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-indigo-100 bg-white p-3.5 shadow-xl">
                      <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-800">
                        <span>Campus Alerts</span>
                        <button
                          onClick={() => setOpenNotifs(false)}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          Close
                        </button>
                      </div>
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">No alerts right now</p>
                      ) : (
                        <ul className="max-h-64 space-y-2 overflow-y-auto">
                          {notifications.map((n) => (
                            <li
                              key={n.id}
                              className={`rounded-xl p-2.5 text-xs ${
                                n.isRead
                                  ? 'bg-slate-50 text-slate-500'
                                  : 'bg-gradient-to-r from-indigo-50 to-fuchsia-50 text-slate-900 ring-1 ring-indigo-100'
                              }`}
                            >
                              <p>{n.message}</p>
                              {!n.isRead && (
                                <button
                                  onClick={() => handleMarkRead(n.id)}
                                  className="mt-1 font-bold text-indigo-600 hover:underline"
                                >
                                  Mark read
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                <button
                  onClick={handleLogout}
                  className="rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:from-rose-600 hover:to-pink-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}