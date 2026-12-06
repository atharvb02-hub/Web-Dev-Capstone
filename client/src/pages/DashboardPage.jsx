import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .get('/student/dashboard')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load student dashboard');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 text-sm font-medium text-indigo-700">
        Loading academic overview...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {
    latestExamAverage: 0,
    gradedExamsCount: 0,
    overallAttendancePercentage: 0,
    attendedSessions: 0,
    totalAttendanceSessions: 0,
    isEligible: true,
    upcomingExamsCount: 0,
    activeSubjectsCount: 0,
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-lg shadow-indigo-200 md:flex-row md:items-center">
        <div>
          <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold tracking-wide">
            STUDENT ACADEMIC PORTAL
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-indigo-100">
            Check your latest test scores, upcoming exams, and live class attendance at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/scores"
            className="rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-indigo-700 shadow hover:bg-indigo-50"
          >
            Test & Exam Scores
          </Link>
          <Link
            to="/exams"
            className="rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-300"
          >
            Exam Timetable
          </Link>
          <Link
            to="/attendance"
            className="rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow hover:bg-emerald-300"
          >
            Class Attendance
          </Link>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 p-5 text-white shadow-md shadow-indigo-100">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-100">
            Latest Exam Average
          </p>
          <p className="mt-2 text-3xl font-black">{kpis.latestExamAverage}%</p>
          <p className="mt-1 text-xs text-indigo-100">
            Across {kpis.gradedExamsCount} graded exam(s)
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-5 text-white shadow-md shadow-emerald-100">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
              Class Attendance
            </p>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
              {kpis.isEligible ? '75%+ Eligible' : 'Low Attendance'}
            </span>
          </div>
          <p className="mt-2 text-3xl font-black">{kpis.overallAttendancePercentage}%</p>
          <p className="mt-1 text-xs text-emerald-100">
            {kpis.attendedSessions} / {kpis.totalAttendanceSessions} sessions attended
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 p-5 text-slate-950 shadow-md shadow-amber-100">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-950/80">
            Upcoming Exams
          </p>
          <p className="mt-2 text-3xl font-black">{kpis.upcomingExamsCount}</p>
          <p className="mt-1 text-xs font-medium text-amber-950/80">Scheduled this semester</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-fuchsia-500 to-pink-600 p-5 text-white shadow-md shadow-pink-100">
          <p className="text-xs font-bold uppercase tracking-wider text-pink-100">
            Active Subjects
          </p>
          <p className="mt-2 text-3xl font-black">{kpis.activeSubjectsCount}</p>
          <p className="mt-1 text-xs text-pink-100">Enrolled courses this term</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Recent Test & Exam Scores</h2>
            <Link to="/scores" className="text-xs font-bold text-indigo-600 hover:underline">
              View All Scores
            </Link>
          </div>
          {(data?.recentScores || []).length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No graded scores published yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.recentScores.map((sc) => (
                <div
                  key={sc.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/40 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{sc.title}</p>
                    <p className="text-slate-500">
                      {sc.courseTitle} · {sc.category}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 font-extrabold text-emerald-800">
                      {sc.marksObtained}/{sc.maxMarks} ({sc.percentage}%)
                    </span>
                    <p className="mt-0.5 text-[11px] font-bold text-indigo-600">Grade {sc.grade}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-violet-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Next Upcoming Exams</h2>
            <Link to="/exams" className="text-xs font-bold text-violet-600 hover:underline">
              Full Timetable
            </Link>
          </div>
          {(data?.upcomingExams || []).length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No upcoming exams scheduled.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.upcomingExams.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between rounded-xl border border-violet-100 bg-gradient-to-r from-violet-50/60 to-amber-50/50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{ex.title}</p>
                    <p className="text-slate-600">
                      {ex.course?.title} · {ex.roomOrMode}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-violet-600 px-2.5 py-0.5 font-bold text-white">
                      {new Date(ex.examDate).toLocaleDateString()}
                    </span>
                    <p className="mt-0.5 text-[11px] font-semibold text-slate-600">
                      Max {ex.totalMarks} marks
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Enrolled Subjects</h2>
            <Link to="/courses" className="text-xs font-bold text-sky-600 hover:underline">
              Subject Catalog
            </Link>
          </div>
          {(data?.enrollments || []).length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">Not enrolled in any subjects yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.enrollments.map((en) => {
                const pct = Math.min(100, Math.max(0, Number(en.progressPercent) || 0));
                return (
                  <div key={en.id} className="rounded-xl border border-slate-100 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/courses/${en.courseId}`}
                        className="font-bold text-indigo-700 hover:underline"
                      >
                        {en.course?.title}
                      </Link>
                      <span className="font-extrabold text-slate-700">{pct}%</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900">Faculty Notices</h2>
          {(data?.announcements || []).length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No notices posted yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{a.title}</span>
                    <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                      {a.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{a.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}