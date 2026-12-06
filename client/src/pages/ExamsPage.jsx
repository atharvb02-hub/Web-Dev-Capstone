import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const formatCountdown = (dateStr) => {
  const diffMs = new Date(dateStr).getTime() - Date.now();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return { label: 'Today', tone: 'bg-rose-50 text-rose-700 border-rose-200' };
  if (diffDays <= 3)
    return { label: `In ${diffDays} day(s)`, tone: 'bg-amber-50 text-amber-800 border-amber-200' };
  return { label: `In ${diffDays} days`, tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
};

export default function ExamsPage() {
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/student/exams-marks')
      .then((res) => {
        if (!active) return;
        setUpcomingExams(res.data.upcomingExams || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load exam timetable.');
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
          <h1 className="text-2xl font-bold text-slate-900">Exam Timetable</h1>
          <p className="text-sm text-slate-500">
            Upcoming midterms, end-semester exams, class tests, lab schedules, and syllabus notes.
          </p>
        </div>
        <Link
          to="/scores"
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          View Graded Scores
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading exam timetable...</p>
      ) : upcomingExams.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-slate-600">
            No upcoming exams are scheduled for your enrolled subjects.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {upcomingExams.map((exam) => {
              const countdown = formatCountdown(exam.examDate);
              return (
                <div
                  key={exam.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                        {exam.examType}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${countdown.tone}`}
                      >
                        {countdown.label}
                      </span>
                    </div>
                    <h2 className="mt-3 text-base font-bold text-slate-900">{exam.title}</h2>
                    <p className="mt-0.5 text-xs font-medium text-indigo-600">
                      {exam.course?.title}
                    </p>
                    {exam.syllabusNotes && (
                      <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">Syllabus: </span>
                        {exam.syllabusNotes}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <div>
                      <p className="text-[10px] uppercase text-slate-400">Date & Time</p>
                      <p className="font-semibold text-slate-800">
                        {new Date(exam.examDate).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-400">Hall / Mode</p>
                      <p className="font-semibold text-slate-800">{exam.roomOrMode}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-400">Duration</p>
                      <p className="font-semibold text-slate-800">{exam.durationMins} mins</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-400">Max Marks</p>
                      <p className="font-semibold text-slate-800">{exam.totalMarks}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Schedule Summary Table</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Subject</th>
                    <th className="py-2.5 pr-4 font-semibold">Exam</th>
                    <th className="py-2.5 pr-4 font-semibold">Type</th>
                    <th className="py-2.5 pr-4 font-semibold">Date & Time</th>
                    <th className="py-2.5 pr-4 font-semibold">Duration</th>
                    <th className="py-2.5 pr-4 font-semibold">Room / Hall</th>
                    <th className="py-2.5 font-semibold">Max Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcomingExams.map((exam) => (
                    <tr key={exam.id} className="text-slate-700">
                      <td className="py-3 pr-4 font-medium text-slate-900">{exam.course?.title}</td>
                      <td className="py-3 pr-4">{exam.title}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {exam.examType}
                        </span>
                      </td>
                      <td className="py-3 pr-4">{new Date(exam.examDate).toLocaleString()}</td>
                      <td className="py-3 pr-4">{exam.durationMins} mins</td>
                      <td className="py-3 pr-4">{exam.roomOrMode}</td>
                      <td className="py-3 font-semibold">{exam.totalMarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
