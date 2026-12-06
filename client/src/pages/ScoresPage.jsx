import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const computeGrade = (pct) => {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  return 'F';
};

const gradeBadgeStyle = (grade) => {
  if (grade === 'A+' || grade === 'A') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (grade === 'B+' || grade === 'B') return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  if (grade === 'C') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-rose-50 text-rose-700 border-rose-200';
};

export default function ScoresPage() {
  const [marks, setMarks] = useState([]);
  const [assignmentSubmissions, setAssignmentSubmissions] = useState([]);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/student/exams-marks')
      .then((res) => {
        if (!active) return;
        setMarks(res.data.marks || []);
        setAssignmentSubmissions(res.data.assignmentSubmissions || []);
        setQuizAttempts(res.data.quizAttempts || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load scores.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allScores = useMemo(() => {
    const examRows = marks.map((m) => {
      const pct = m.maxMarks > 0 ? Math.round((m.marksObtained / m.maxMarks) * 1000) / 10 : 0;
      return {
        id: `exam-${m.id}`,
        group: 'EXAM',
        subject: m.course?.title || 'Subject',
        title: m.exam?.title || 'Exam',
        type: m.exam?.examType || 'MIDTERM',
        marksObtained: m.marksObtained,
        maxMarks: m.maxMarks,
        percentage: pct,
        grade: computeGrade(pct),
        remarks: m.remarks || '—',
        date: m.updatedAt,
      };
    });

    const assignmentRows = assignmentSubmissions
      .filter((s) => s.score !== null && s.score !== undefined)
      .map((s) => {
        const max = s.assignment?.maxMarks || 100;
        const pct = max > 0 ? Math.round((s.score / max) * 1000) / 10 : 0;
        return {
          id: `assign-${s.id}`,
          group: 'ASSIGNMENT',
          subject: s.assignment?.course?.title || 'Subject',
          title: s.assignment?.title || 'Assignment',
          type: 'ASSIGNMENT',
          marksObtained: s.score,
          maxMarks: max,
          percentage: pct,
          grade: computeGrade(pct),
          remarks: s.feedback || '—',
          date: s.gradedAt || s.submittedAt,
        };
      });

    const quizRows = quizAttempts.map((q) => {
      const pct = q.totalMarks > 0 ? Math.round((q.score / q.totalMarks) * 1000) / 10 : 0;
      return {
        id: `quiz-${q.id}`,
        group: 'QUIZ',
        subject: q.quiz?.course?.title || 'Subject',
        title: q.quiz?.title || 'Quiz',
        type: 'QUIZ',
        marksObtained: q.score,
        maxMarks: q.totalMarks,
        percentage: pct,
        grade: computeGrade(pct),
        remarks: 'Auto-graded online checkpoint',
        date: q.attemptedAt,
      };
    });

    return [...examRows, ...assignmentRows, ...quizRows].sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );
  }, [marks, assignmentSubmissions, quizAttempts]);

  const filteredScores = useMemo(() => {
    if (filter === 'ALL') return allScores;
    return allScores.filter((row) => row.group === filter);
  }, [allScores, filter]);

  const overallAverage =
    allScores.length > 0
      ? Math.round(
          (allScores.reduce((acc, row) => acc + row.percentage, 0) / allScores.length) * 10
        ) / 10
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Test & Exam Scores</h1>
          <p className="text-sm text-slate-500">
            All graded midterms, class tests, lab exams, assignments, and quizzes with faculty remarks.
          </p>
        </div>
        <Link
          to="/exams"
          className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          View Exam Timetable
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Overall Average</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{overallAverage}%</p>
          <p className="mt-1 text-xs text-slate-500">Across {allScores.length} graded items</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Exams & Lab Tests</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{marks.length}</p>
          <p className="mt-1 text-xs text-slate-500">Published by faculty</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Assignments & Quizzes</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {assignmentSubmissions.filter((s) => s.score !== null).length + quizAttempts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Continuous assessment</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: 'All Assessments' },
          { id: 'EXAM', label: 'Midterms, Tests & Labs' },
          { id: 'ASSIGNMENT', label: 'Assignments' },
          { id: 'QUIZ', label: 'Quizzes' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              filter === tab.id
                ? 'bg-[#0F172A] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {loading ? (
          <p className="text-sm text-slate-500">Loading academic scores...</p>
        ) : filteredScores.length === 0 ? (
          <p className="text-sm text-slate-500">No graded scores found for this category.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Subject</th>
                  <th className="py-2.5 pr-4 font-semibold">Assessment</th>
                  <th className="py-2.5 pr-4 font-semibold">Type</th>
                  <th className="py-2.5 pr-4 font-semibold">Marks</th>
                  <th className="py-2.5 pr-4 font-semibold">Percentage</th>
                  <th className="py-2.5 pr-4 font-semibold">Grade</th>
                  <th className="py-2.5 pr-4 font-semibold">Faculty Remarks</th>
                  <th className="py-2.5 font-semibold">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredScores.map((row) => (
                  <tr key={row.id} className="text-slate-700">
                    <td className="py-3 pr-4 font-medium text-slate-900">{row.subject}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-800">{row.title}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {row.type}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-bold text-slate-900">
                      {row.marksObtained} / {row.maxMarks}
                    </td>
                    <td className="py-3 pr-4 font-semibold">{row.percentage}%</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-bold ${gradeBadgeStyle(
                          row.grade
                        )}`}
                      >
                        {row.grade}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{row.remarks}</td>
                    <td className="py-3 text-slate-500">
                      {new Date(row.date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
