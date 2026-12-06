import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CourseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [completedIds, setCompletedIds] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [assessments, setAssessments] = useState({ assignments: [], quizzes: [] });
  const [extras, setExtras] = useState({ announcements: [], upcomingExams: [] });
  const [submissionForm, setSubmissionForm] = useState({});
  const [gradeForm, setGradeForm] = useState({});
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResults, setQuizResults] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const refreshCourse = async () => {
    try {
      setError('');
      const res = await api.get(`/courses/${id}`);
      setCourse(res.data.course);
      setEnrollment(res.data.enrollment);
      setCompletedIds(res.data.completedLessonIds || []);

      const firstLesson =
        res.data.course?.sections?.flatMap((s) => s.lessons || [])[0] || null;
      setActiveLesson((prev) => prev || firstLesson);

      if (user) {
        const [assessRes, extrasRes] = await Promise.all([
          api.get(`/courses/${id}/assessments`),
          api.get(`/courses/${id}/extras`),
        ]);
        setAssessments({
          assignments: assessRes.data.assignments || [],
          quizzes: assessRes.data.quizzes || [],
        });
        setExtras({
          announcements: extrasRes.data.announcements || [],
          upcomingExams: extrasRes.data.upcomingExams || [],
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load subject');
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get(`/courses/${id}`)
      .then(async (res) => {
        if (!active) return;
        setError('');
        setCourse(res.data.course);
        setEnrollment(res.data.enrollment);
        setCompletedIds(res.data.completedLessonIds || []);

        const firstLesson =
          res.data.course?.sections?.flatMap((s) => s.lessons || [])[0] || null;
        setActiveLesson((prev) => prev || firstLesson);

        if (user) {
          const [assessRes, extrasRes] = await Promise.all([
            api.get(`/courses/${id}/assessments`),
            api.get(`/courses/${id}/extras`),
          ]);
          if (!active) return;
          setAssessments({
            assignments: assessRes.data.assignments || [],
            quizzes: assessRes.data.quizzes || [],
          });
          setExtras({
            announcements: extrasRes.data.announcements || [],
            upcomingExams: extrasRes.data.upcomingExams || [],
          });
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load subject');
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  const handleEnroll = async () => {
    try {
      setError('');
      setMessage('');
      await api.post('/enrollments', { courseId: id });
      setMessage('Enrolled in subject successfully!');
      await refreshCourse();
    } catch (err) {
      setError(err.response?.data?.message || 'Enrollment failed');
    }
  };

  const handleCompleteLesson = async (lessonId) => {
    try {
      setError('');
      const res = await api.post(`/enrollments/lessons/${lessonId}/complete`);
      setEnrollment(res.data.enrollment);
      setCompletedIds((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
      setMessage(`Progress updated: ${res.data.enrollment.progressPercent}%`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update lesson progress');
    }
  };

  const handleSubmitAssignment = async (e, assignmentId) => {
    e.preventDefault();
    try {
      setError('');
      const form = submissionForm[assignmentId] || {};
      await api.post(`/assignments/${assignmentId}/submit`, form);
      setMessage('Assignment submitted!');
      await refreshCourse();
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed');
    }
  };

  const handleGradeSubmission = async (e, submissionId) => {
    e.preventDefault();
    try {
      setError('');
      const form = gradeForm[submissionId] || {};
      await api.patch(`/submissions/${submissionId}/grade`, form);
      setMessage('Submission graded!');
      await refreshCourse();
    } catch (err) {
      setError(err.response?.data?.message || 'Grading failed');
    }
  };

  const handleQuizSubmit = async (quiz) => {
    try {
      setError('');
      const answers = quizAnswers[quiz.id] || {};
      const res = await api.post(`/quizzes/${quiz.id}/attempt`, { answers });
      setQuizResults((prev) => ({ ...prev, [quiz.id]: res.data.attempt }));
      setMessage(`Quiz scored ${res.data.attempt.score}/${res.data.attempt.totalMarks}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Quiz submission failed');
    }
  };

  if (error && !course) {
    return <div className="mx-auto max-w-4xl py-10 text-sm text-rose-600">{error}</div>;
  }
  if (!course) {
    return <div className="mx-auto max-w-4xl py-10 text-sm text-slate-500">Loading subject...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="text-xs font-semibold text-indigo-600">
              {course.category} · {course.level}
            </span>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{course.title}</h1>
            <p className="mt-2 text-sm text-slate-600">{course.description}</p>
            <p className="mt-2 text-xs text-slate-500">
              Faculty: {course.instructor?.name} · Status: {course.status}
            </p>
          </div>

          <div className="min-w-56">
            {user?.role === 'STUDENT' && !enrollment && (
              <button
                type="button"
                onClick={handleEnroll}
                className="w-full rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Enroll in Subject
              </button>
            )}
            {enrollment && (
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Syllabus Progress</span>
                  <span>{enrollment.progressPercent}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-indigo-600 transition-all"
                    style={{ width: `${enrollment.progressPercent}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">Status: {enrollment.status}</p>
              </div>
            )}
          </div>
        </div>

        {message && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
      </div>

      {(extras.announcements.length > 0 || extras.upcomingExams.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Subject Announcements</h2>
            {extras.announcements.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No announcements for this subject.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {extras.announcements.map((a) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{a.title}</span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {a.priority}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{a.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Upcoming Subject Exams</h2>
            {extras.upcomingExams.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No upcoming exams scheduled.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {extras.upcomingExams.map((ex) => (
                  <div key={ex.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{ex.title}</span>
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {ex.examType}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {new Date(ex.examDate).toLocaleString()} · {ex.roomOrMode} ({ex.totalMarks} marks)
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <h2 className="text-base font-bold text-slate-900">Syllabus Units & Lectures</h2>
          {(course.sections || []).map((sec) => (
            <div key={sec.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-800">{sec.title}</h3>
              <ul className="mt-3 space-y-1.5">
                {(sec.lessons || []).map((lesson) => {
                  const done = completedIds.includes(lesson.id);
                  const selected = activeLesson?.id === lesson.id;
                  return (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        onClick={() => setActiveLesson(lesson)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs ${
                          selected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="truncate">{lesson.title}</span>
                        <span className="ml-2 shrink-0 text-[10px] opacity-80">
                          {done ? 'Done' : lesson.type}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {activeLesson ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-indigo-600">
                      {activeLesson.type}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900">{activeLesson.title}</h2>
                  </div>
                  {user?.role === 'STUDENT' && enrollment && (
                    <button
                      type="button"
                      onClick={() => handleCompleteLesson(activeLesson.id)}
                      className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      {completedIds.includes(activeLesson.id)
                        ? 'Completed'
                        : 'Mark Unit Complete'}
                    </button>
                  )}
                </div>

                <div className="mt-4">
                  {activeLesson.type === 'VIDEO' && activeLesson.resourceUrl.includes('embed') ? (
                    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                      <iframe
                        src={activeLesson.resourceUrl}
                        title={activeLesson.title}
                        className="h-full w-full"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <a
                      href={activeLesson.resourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 hover:underline"
                    >
                      Open Lecture Resource: {activeLesson.resourceUrl}
                    </a>
                  )}
                </div>

                {activeLesson.content && (
                  <p className="mt-4 whitespace-pre-line text-sm text-slate-700">
                    {activeLesson.content}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500">Select a unit to view lecture resources.</p>
            )}
          </div>

          {user && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Assignments</h2>
              {assessments.assignments.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No assignments posted yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {assessments.assignments.map((a) => (
                    <div key={a.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{a.title}</span>
                        <span>
                          Max Marks: {a.maxMarks} · Due:{' '}
                          {new Date(a.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600">{a.instructions}</p>

                      {user.role === 'STUDENT' && enrollment && (
                        <form
                          onSubmit={(e) => handleSubmitAssignment(e, a.id)}
                          className="mt-3 space-y-2"
                        >
                          <input
                            type="text"
                            placeholder="Submission link (GitHub / Doc URL)"
                            value={submissionForm[a.id]?.contentUrl || ''}
                            onChange={(e) =>
                              setSubmissionForm((prev) => ({
                                ...prev,
                                [a.id]: { ...prev[a.id], contentUrl: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                          />
                          <textarea
                            rows={2}
                            placeholder="Notes or answer text..."
                            value={submissionForm[a.id]?.textResponse || ''}
                            onChange={(e) =>
                              setSubmissionForm((prev) => ({
                                ...prev,
                                [a.id]: { ...prev[a.id], textResponse: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                          >
                            Submit Assignment
                          </button>
                          {a.submissions?.[0] && (
                            <p className="text-xs text-slate-600">
                              Your Status: <strong>{a.submissions[0].status}</strong>
                              {a.submissions[0].score !== null &&
                                ` · Score: ${a.submissions[0].score}/${a.maxMarks}`}
                              {a.submissions[0].feedback &&
                                ` · Feedback: ${a.submissions[0].feedback}`}
                            </p>
                          )}
                        </form>
                      )}

                      {['INSTRUCTOR', 'ADMIN'].includes(user.role) &&
                        (a.submissions || []).length > 0 && (
                          <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                            {a.submissions.map((sub) => (
                              <form
                                key={sub.id}
                                onSubmit={(e) => handleGradeSubmission(e, sub.id)}
                                className="flex flex-wrap items-center gap-2 text-xs"
                              >
                                <span className="font-medium text-slate-700">
                                  {sub.student?.name}:
                                </span>
                                {sub.contentUrl && (
                                  <a
                                    href={sub.contentUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-indigo-600 underline"
                                  >
                                    Link
                                  </a>
                                )}
                                <input
                                  type="number"
                                  min={0}
                                  max={a.maxMarks}
                                  placeholder="Score"
                                  defaultValue={sub.score ?? ''}
                                  onChange={(e) =>
                                    setGradeForm((prev) => ({
                                      ...prev,
                                      [sub.id]: { ...prev[sub.id], score: e.target.value },
                                    }))
                                  }
                                  className="w-20 rounded border border-slate-300 px-2 py-1"
                                />
                                <input
                                  type="text"
                                  placeholder="Feedback"
                                  defaultValue={sub.feedback ?? ''}
                                  onChange={(e) =>
                                    setGradeForm((prev) => ({
                                      ...prev,
                                      [sub.id]: { ...prev[sub.id], feedback: e.target.value },
                                    }))
                                  }
                                  className="flex-1 rounded border border-slate-300 px-2 py-1"
                                />
                                <button
                                  type="submit"
                                  className="rounded bg-emerald-600 px-2.5 py-1 text-white"
                                >
                                  Grade
                                </button>
                              </form>
                            ))}
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {user && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Quizzes</h2>
              {assessments.quizzes.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No quizzes available yet.</p>
              ) : (
                <div className="mt-4 space-y-5">
                  {assessments.quizzes.map((quiz) => (
                    <div key={quiz.id} className="rounded-xl border border-slate-200 p-4">
                      <h3 className="text-sm font-bold text-slate-800">{quiz.title}</h3>
                      <div className="mt-3 space-y-3">
                        {(quiz.questions || []).map((q, idx) => {
                          const qKey = q.id || String(idx);
                          return (
                            <div key={qKey} className="text-xs">
                              <p className="font-medium text-slate-800">
                                {idx + 1}. {q.question}
                              </p>
                              <div className="mt-1.5 space-y-1">
                                {(q.options || []).map((opt, oIdx) => (
                                  <label
                                    key={oIdx}
                                    className="flex items-center gap-2 text-slate-700"
                                  >
                                    <input
                                      type="radio"
                                      name={`${quiz.id}-${qKey}`}
                                      checked={Number(quizAnswers[quiz.id]?.[qKey]) === oIdx}
                                      onChange={() =>
                                        setQuizAnswers((prev) => ({
                                          ...prev,
                                          [quiz.id]: { ...(prev[quiz.id] || {}), [qKey]: oIdx },
                                        }))
                                      }
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {user.role === 'STUDENT' && enrollment && (
                        <button
                          type="button"
                          onClick={() => handleQuizSubmit(quiz)}
                          className="mt-4 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Submit Quiz
                        </button>
                      )}

                      {quizResults[quiz.id] && (
                        <p className="mt-2 text-xs font-semibold text-emerald-700">
                          Latest Result: {quizResults[quiz.id].score} /{' '}
                          {quizResults[quiz.id].totalMarks}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
