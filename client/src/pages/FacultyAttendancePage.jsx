import { useEffect, useState } from 'react';
import api from '../services/api';

export default function FacultyAttendancePage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('Regular Lecture');
  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/courses', { params: { all: 'true', limit: 30 } })
      .then((res) => {
        if (!active) return;
        const list = res.data.courses || [];
        setCourses(list);
        if (list.length > 0) {
          setSelectedCourseId(list[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    let active = true;
    api
      .get(`/faculty/courses/${selectedCourseId}/roster`, { params: { date: sessionDate } })
      .then((res) => {
        if (!active) return;
        setError('');
        const roster = res.data.students || [];
        const existingForDate = res.data.attendanceForDate || [];
        const existingMap = new Map(existingForDate.map((r) => [r.studentId, r]));

        if (existingForDate[0]?.topic) {
          setTopic(existingForDate[0].topic);
        }

        const nextAttendance = {};
        roster.forEach((student) => {
          nextAttendance[student.id] = existingMap.get(student.id)?.status || 'PRESENT';
        });
        setStudents(roster);
        setAttendanceMap(nextAttendance);
      })
      .catch((err) => {
        if (!active) return;
        setStudents([]);
        setAttendanceMap({});
        setError(err.response?.data?.message || 'Unable to load subject roster.');
      });
    return () => {
      active = false;
    };
  }, [selectedCourseId, sessionDate]);

  const handleMarkAllPresent = () => {
    const updated = {};
    students.forEach((st) => {
      updated[st.id] = 'PRESENT';
    });
    setAttendanceMap(updated);
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    if (!selectedCourseId || students.length === 0) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const records = students.map((st) => ({
        studentId: st.id,
        status: attendanceMap[st.id] || 'PRESENT',
      }));
      await api.post('/faculty/attendance', {
        courseId: selectedCourseId,
        sessionDate,
        topic,
        records,
      });
      setMessage(`Saved attendance for ${records.length} student(s) on ${sessionDate}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mark Class Attendance</h1>
        <p className="text-sm text-slate-500">
          Select a subject, lecture date, and session topic to mark student attendance.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSaveAttendance}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Subject</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Lecture Date</label>
            <input
              type="date"
              required
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Session Topic</label>
            <input
              type="text"
              required
              placeholder="Lecture topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-slate-700">
            Enrolled Roster ({students.length} students)
          </p>
          {students.length > 0 && (
            <button
              type="button"
              onClick={handleMarkAllPresent}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              Mark All Present
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-xs text-slate-500">Loading subject roster...</p>
        ) : students.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
            No enrolled students found for this subject.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">#</th>
                  <th className="py-2.5 pr-4 font-semibold">Student Name</th>
                  <th className="py-2.5 pr-4 font-semibold">University Email</th>
                  <th className="py-2.5 font-semibold">Attendance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student, idx) => (
                  <tr key={student.id}>
                    <td className="py-3 pr-4 text-slate-400">{idx + 1}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{student.name}</td>
                    <td className="py-3 pr-4 text-slate-500">{student.email}</td>
                    <td className="py-3">
                      <div className="flex gap-1.5">
                        {['PRESENT', 'ABSENT', 'LATE'].map((status) => {
                          const active = (attendanceMap[student.id] || 'PRESENT') === status;
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() =>
                                setAttendanceMap((prev) => ({ ...prev, [student.id]: status }))
                              }
                              className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                                active
                                  ? status === 'PRESENT'
                                    ? 'bg-emerald-600 text-white'
                                    : status === 'LATE'
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-rose-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {status}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {students.length > 0 && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Saving Attendance...' : 'Save Class Attendance'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
