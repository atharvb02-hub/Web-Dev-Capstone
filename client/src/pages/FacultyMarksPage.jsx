import { useEffect, useState } from 'react';
import api from '../services/api';

export default function FacultyMarksPage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [existingMarks, setExistingMarks] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [gradebookRows, setGradebookRows] = useState({});
  const [examForm, setExamForm] = useState({
    title: '',
    examType: 'MIDTERM',
    examDate: '',
    durationMins: 90,
    roomOrMode: 'Examination Hall B-204',
    totalMarks: 50,
    syllabusNotes: '',
  });
  const [savingAll, setSavingAll] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const buildGradebookRows = (examId, rosterStudents, examList, marksList) => {
    const selectedExam = examList.find((ex) => ex.id === examId);
    const defaultMax = selectedExam ? String(selectedExam.totalMarks) : '50';
    const marksForExam = new Map(
      marksList.filter((m) => m.examId === examId).map((m) => [m.studentId, m])
    );

    const rows = {};
    rosterStudents.forEach((st) => {
      const existing = marksForExam.get(st.id);
      rows[st.id] = {
        marksObtained: existing ? String(existing.marksObtained) : '',
        maxMarks: existing ? String(existing.maxMarks) : defaultMax,
        remarks: existing?.remarks || '',
      };
    });
    return rows;
  };

  useEffect(() => {
    let active = true;
    api.get('/courses', { params: { all: 'true', limit: 30 } }).then((res) => {
      if (!active) return;
      const list = res.data.courses || [];
      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseId(list[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    let active = true;
    api
      .get(`/faculty/courses/${selectedCourseId}/roster`)
      .then((res) => {
        if (!active) return;
        setError('');
        const roster = res.data.students || [];
        const examList = res.data.exams || [];
        const markList = res.data.marks || [];
        const firstExamId = examList[0]?.id || '';

        setStudents(roster);
        setExams(examList);
        setExistingMarks(markList);
        setSelectedExamId(firstExamId);
        setGradebookRows(buildGradebookRows(firstExamId, roster, examList, markList));
      })
      .catch((err) => {
        if (!active) return;
        setStudents([]);
        setExams([]);
        setExistingMarks([]);
        setSelectedExamId('');
        setGradebookRows({});
        setError(err.response?.data?.message || 'Unable to load subject exams and roster.');
      });
    return () => {
      active = false;
    };
  }, [selectedCourseId]);

  const reloadRoster = async (courseId, preferredExamId) => {
    const res = await api.get(`/faculty/courses/${courseId}/roster`);
    const roster = res.data.students || [];
    const examList = res.data.exams || [];
    const markList = res.data.marks || [];
    const targetExamId = preferredExamId || examList[0]?.id || '';

    setStudents(roster);
    setExams(examList);
    setExistingMarks(markList);
    setSelectedExamId(targetExamId);
    setGradebookRows(buildGradebookRows(targetExamId, roster, examList, markList));
  };

  const handleExamChange = (examId) => {
    setSelectedExamId(examId);
    setGradebookRows(buildGradebookRows(examId, students, exams, existingMarks));
  };

  const handleScheduleExam = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    setMessage('');
    setError('');
    try {
      const res = await api.post('/faculty/exams', {
        courseId: selectedCourseId,
        ...examForm,
      });
      setExamForm({
        title: '',
        examType: 'MIDTERM',
        examDate: '',
        durationMins: 90,
        roomOrMode: 'Examination Hall B-204',
        totalMarks: 50,
        syllabusNotes: '',
      });
      setMessage('Exam scheduled and students notified!');
      await reloadRoster(selectedCourseId, res.data.exam.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule exam.');
    }
  };

  const handleSaveSingleMark = async (studentId) => {
    const row = gradebookRows[studentId];
    if (!selectedExamId || !row || row.marksObtained === '') {
      setError('Enter marks obtained before saving.');
      return;
    }
    setMessage('');
    setError('');
    try {
      await api.post('/faculty/marks', {
        examId: selectedExamId,
        studentId,
        marksObtained: Number(row.marksObtained),
        maxMarks: Number(row.maxMarks),
        remarks: row.remarks,
      });
      setMessage('Student mark saved and notification sent!');
      await reloadRoster(selectedCourseId, selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save student mark.');
    }
  };

  const handleSaveAllMarks = async (e) => {
    e.preventDefault();
    if (!selectedExamId) return;
    const records = students
      .map((st) => ({
        studentId: st.id,
        ...(gradebookRows[st.id] || {}),
      }))
      .filter((r) => r.marksObtained !== undefined && r.marksObtained !== '');

    if (records.length === 0) {
      setError('Enter marks for at least one student.');
      return;
    }

    setSavingAll(true);
    setMessage('');
    setError('');
    try {
      await api.post('/faculty/marks', {
        examId: selectedExamId,
        records,
      });
      setMessage(`Saved marks for ${records.length} student(s) and sent notifications!`);
      await reloadRoster(selectedCourseId, selectedExamId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save marks.');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exams & Student Gradebook</h1>
          <p className="text-sm text-slate-500">
            Schedule university exams/tests and enter or update marks for enrolled students.
          </p>
        </div>
        <div className="min-w-64">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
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
        onSubmit={handleScheduleExam}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-base font-bold text-slate-900">Schedule New Exam / Test</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Exam title (e.g., Class Test 2)"
            value={examForm.title}
            onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs lg:col-span-2"
          />
          <select
            value={examForm.examType}
            onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="MIDTERM">MIDTERM</option>
            <option value="ENDTERM">ENDTERM</option>
            <option value="CLASS TEST">CLASS TEST</option>
            <option value="LAB">LAB</option>
          </select>
          <input
            type="datetime-local"
            required
            value={examForm.examDate}
            onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Room / Hall"
            value={examForm.roomOrMode}
            onChange={(e) => setExamForm({ ...examForm, roomOrMode: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={10}
            required
            placeholder="Duration (mins)"
            value={examForm.durationMins}
            onChange={(e) => setExamForm({ ...examForm, durationMins: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={1}
            required
            placeholder="Max marks"
            value={examForm.totalMarks}
            onChange={(e) => setExamForm({ ...examForm, totalMarks: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Syllabus notes (optional)"
          value={examForm.syllabusNotes}
          onChange={(e) => setExamForm({ ...examForm, syllabusNotes: e.target.value })}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          Schedule Exam
        </button>
      </form>

      <form
        onSubmit={handleSaveAllMarks}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Student Marks Gradebook</h2>
          {exams.length > 0 && (
            <select
              value={selectedExamId}
              onChange={(e) => handleExamChange(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.examType} · {new Date(ex.examDate).toLocaleDateString()} · Max{' '}
                  {ex.totalMarks})
                </option>
              ))}
            </select>
          )}
        </div>

        {exams.length === 0 || students.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
            Schedule an exam and have enrolled students in this subject to record marks.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Student</th>
                    <th className="py-2.5 pr-4 font-semibold">Marks Obtained</th>
                    <th className="py-2.5 pr-4 font-semibold">Max Marks</th>
                    <th className="py-2.5 pr-4 font-semibold">Faculty Remarks</th>
                    <th className="py-2.5 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((st) => {
                    const row = gradebookRows[st.id] || {
                      marksObtained: '',
                      maxMarks: '',
                      remarks: '',
                    };
                    return (
                      <tr key={st.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900">{st.name}</p>
                          <p className="text-[11px] text-slate-500">{st.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            placeholder="Score"
                            value={row.marksObtained}
                            onChange={(e) =>
                              setGradebookRows((prev) => ({
                                ...prev,
                                [st.id]: { ...row, marksObtained: e.target.value },
                              }))
                            }
                            className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            step="0.5"
                            min={1}
                            value={row.maxMarks}
                            onChange={(e) =>
                              setGradebookRows((prev) => ({
                                ...prev,
                                [st.id]: { ...row, maxMarks: e.target.value },
                              }))
                            }
                            className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="text"
                            placeholder="Remarks for student"
                            value={row.remarks}
                            onChange={(e) =>
                              setGradebookRows((prev) => ({
                                ...prev,
                                [st.id]: { ...row, remarks: e.target.value },
                              }))
                            }
                            className="w-full min-w-48 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => handleSaveSingleMark(st.id)}
                            className="rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                          >
                            Save Row
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingAll}
                className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {savingAll ? 'Saving All Marks...' : 'Save All Marks & Notify Students'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
