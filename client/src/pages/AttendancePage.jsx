import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const statusBadgeClasses = {
  PRESENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LATE: 'bg-amber-50 text-amber-700 border-amber-200',
  ABSENT: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AttendancePage() {
  const [summary, setSummary] = useState(null);
  const [courseSummary, setCourseSummary] = useState([]);
  const [recentSessions, setRecentSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/student/attendance')
      .then((res) => {
        if (!active) return;
        setSummary(res.data.summary || null);
        setCourseSummary(res.data.courseSummary || []);
        setRecentSessions(res.data.recentSessions || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load attendance data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Class Attendance</h1>
          <p className="text-sm text-slate-500">
            Track overall attendance, 75% university exam eligibility, and date-wise session logs.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Academic Home
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading attendance records...</p>
      ) : (
        <div className="space-y-6">
          {summary && (
            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Overall Attendance
                    </p>
                    <p className="mt-1 text-3xl font-bold text-slate-900">
                      {summary.overallPercentage}%
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                      Present: {summary.presentCount}
                    </span>
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                      Late: {summary.lateCount}
                    </span>
                    <span className="rounded-lg bg-rose-50 px-2.5 py-1 font-medium text-rose-700">
                      Absent: {summary.absentCount}
                    </span>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full transition-all ${
                        summary.totalSessions === 0
                          ? 'bg-slate-400'
                          : summary.isEligible
                          ? 'bg-emerald-600'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${Math.min(100, summary.overallPercentage)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                    <span>
                      {summary.attendedSessions} of {summary.totalSessions} classes attended
                    </span>
                    <span>Minimum University Requirement: {summary.eligibilityThreshold}%</span>
                  </div>
                </div>
              </div>

              <div
                className={`rounded-2xl border p-5 shadow-sm ${
                  summary.totalSessions === 0
                    ? 'border-slate-200 bg-white'
                    : summary.isEligible
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-rose-200 bg-rose-50'
                }`}
              >
                <p className="text-xs font-semibold uppercase text-slate-600">
                  75% Exam Eligibility
                </p>
                {summary.totalSessions === 0 ? (
                  <>
                    <p className="mt-2 text-lg font-bold text-slate-900">Pending Records</p>
                    <p className="mt-1 text-xs text-slate-600">
                      No class sessions have been logged yet.
                    </p>
                  </>
                ) : summary.isEligible ? (
                  <>
                    <p className="mt-2 text-lg font-bold text-emerald-800">Eligible for Exams</p>
                    <p className="mt-1 text-xs text-emerald-700">
                      Your attendance meets the 75% minimum university requirement.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-lg font-bold text-rose-800">Below 75% Threshold</p>
                    <p className="mt-1 text-xs text-rose-700">
                      Attendance is below 75%. Attend upcoming lectures to restore eligibility.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Subject-by-Subject Attendance</h2>
            {courseSummary.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Enroll in subjects to track attendance by subject.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {courseSummary.map((course) => (
                  <div key={course.courseId} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{course.courseTitle}</h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {course.attendedSessions} / {course.totalSessions} classes attended (
                          {course.presentCount} P, {course.lateCount} L, {course.absentCount} A)
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          course.totalSessions === 0
                            ? 'bg-slate-100 text-slate-600'
                            : course.isEligible
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {course.totalSessions === 0 ? 'No logs' : `${course.percentage}%`}
                      </span>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full ${
                          course.totalSessions === 0
                            ? 'bg-slate-400'
                            : course.isEligible
                            ? 'bg-emerald-600'
                            : 'bg-rose-600'
                        }`}
                        style={{ width: `${Math.min(100, course.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Date-Wise Session Log</h2>
            {recentSessions.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No attendance sessions logged yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-4 font-semibold">Date</th>
                      <th className="py-2.5 pr-4 font-semibold">Subject</th>
                      <th className="py-2.5 pr-4 font-semibold">Lecture Topic</th>
                      <th className="py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentSessions.map((session) => (
                      <tr key={session.id} className="text-slate-700">
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {new Date(session.sessionDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 pr-4">{session.course?.title}</td>
                        <td className="py-3 pr-4">{session.topic}</td>
                        <td className="py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              statusBadgeClasses[session.status] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {session.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
