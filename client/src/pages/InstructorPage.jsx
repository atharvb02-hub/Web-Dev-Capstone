import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function InstructorPage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [courseDetail, setCourseDetail] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [newCourse, setNewCourse] = useState({
    title: '',
    description: '',
    category: 'CS-305 · Computer Science',
    level: 'Intermediate',
  });
  const [sectionTitle, setSectionTitle] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [lessonForm, setLessonForm] = useState({
    title: '',
    type: 'ARTICLE',
    resourceUrl: '',
    content: '',
  });
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    instructions: '',
    dueDate: '',
    maxMarks: 100,
  });
  const [quizForm, setQuizForm] = useState({
    title: '',
    timeLimitMinutes: 15,
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctIndex: 0,
  });
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    priority: 'NORMAL',
  });
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/courses', { params: { all: 'true', limit: 30 } }).then((res) => {
      if (!active) return;
      const list = res.data.courses || [];
      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseId((prev) => prev || list[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    let active = true;

    Promise.all([
      api.get(`/courses/${selectedCourseId}`),
      api.get(`/courses/${selectedCourseId}/extras`),
    ]).then(([courseRes, extrasRes]) => {
      if (!active) return;
      setCourseDetail(courseRes.data.course);
      if (courseRes.data.course?.sections?.[0]) {
        setSelectedSectionId(courseRes.data.course.sections[0].id);
      } else {
        setSelectedSectionId('');
      }
      setAnnouncements(extrasRes.data.announcements || []);
    });

    return () => {
      active = false;
    };
  }, [selectedCourseId]);

  const reloadCourses = async () => {
    const res = await api.get('/courses', { params: { all: 'true', limit: 30 } });
    setCourses(res.data.courses || []);
  };

  const reloadDetail = async (courseId) => {
    const [courseRes, extrasRes] = await Promise.all([
      api.get(`/courses/${courseId}`),
      api.get(`/courses/${courseId}/extras`),
    ]);
    setCourseDetail(courseRes.data.course);
    if (courseRes.data.course?.sections?.[0]) {
      setSelectedSectionId(courseRes.data.course.sections[0].id);
    }
    setAnnouncements(extrasRes.data.announcements || []);
  };

  const showFeedback = (msg) => {
    setErrorMsg('');
    setMessage(msg);
  };

  const showError = (err, fallback) => {
    setMessage('');
    setErrorMsg(err.response?.data?.message || fallback);
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/courses', newCourse);
      setNewCourse({
        title: '',
        description: '',
        category: 'CS-305 · Computer Science',
        level: 'Intermediate',
      });
      setSelectedCourseId(res.data.course.id);
      showFeedback('Draft subject created!');
      await reloadCourses();
    } catch (err) {
      showError(err, 'Failed to create subject.');
    }
  };

  const handleTogglePublish = async (course) => {
    try {
      const nextStatus = course.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
      await api.patch(`/courses/${course.id}`, { status: nextStatus });
      showFeedback(`Subject marked as ${nextStatus}`);
      await reloadCourses();
      if (selectedCourseId === course.id) await reloadDetail(course.id);
    } catch (err) {
      showError(err, 'Failed to update subject status.');
    }
  };

  const handleAddSection = async (e) => {
    e.preventDefault();
    if (!sectionTitle.trim() || !selectedCourseId) return;
    try {
      const nextOrder = (courseDetail?.sections?.length || 0) + 1;
      await api.post(`/courses/${selectedCourseId}/sections`, {
        title: sectionTitle,
        order: nextOrder,
      });
      setSectionTitle('');
      showFeedback('Syllabus unit added!');
      await reloadDetail(selectedCourseId);
    } catch (err) {
      showError(err, 'Failed to add syllabus unit.');
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!selectedSectionId) return;
    try {
      await api.post(`/courses/sections/${selectedSectionId}/lessons`, lessonForm);
      setLessonForm({ title: '', type: 'ARTICLE', resourceUrl: '', content: '' });
      showFeedback('Lecture resource added!');
      await reloadDetail(selectedCourseId);
    } catch (err) {
      showError(err, 'Failed to add lecture.');
    }
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    try {
      await api.post('/faculty/announcements', {
        courseId: selectedCourseId,
        ...noticeForm,
      });
      setNoticeForm({ title: '', content: '', priority: 'NORMAL' });
      showFeedback('Announcement posted and enrolled students notified!');
      await reloadDetail(selectedCourseId);
    } catch (err) {
      showError(err, 'Failed to post announcement.');
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    try {
      await api.post(`/courses/${selectedCourseId}/assignments`, assignmentForm);
      setAssignmentForm({ title: '', instructions: '', dueDate: '', maxMarks: 100 });
      showFeedback('Assignment published!');
    } catch (err) {
      showError(err, 'Failed to create assignment.');
    }
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    try {
      await api.post(`/courses/${selectedCourseId}/quizzes`, {
        title: quizForm.title,
        timeLimitMinutes: Number(quizForm.timeLimitMinutes) || 15,
        questions: [
          {
            id: `q-${Date.now()}`,
            question: quizForm.question,
            options: [quizForm.optionA, quizForm.optionB, quizForm.optionC, quizForm.optionD],
            correctIndex: Number(quizForm.correctIndex),
          },
        ],
      });
      setQuizForm({
        title: '',
        timeLimitMinutes: 15,
        question: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctIndex: 0,
      });
      showFeedback('Quiz published!');
    } catch (err) {
      showError(err, 'Failed to create quiz.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Faculty Control Center</h1>
          <p className="text-sm text-slate-500">
            Manage subjects, syllabus units, announcements, assignments, and quizzes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/instructor/attendance"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Mark Attendance
          </Link>
          <Link
            to="/instructor/marks"
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Marks & Exams
          </Link>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {message}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCourse}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900">Create New Subject</h2>
            <input
              type="text"
              required
              placeholder="Subject title"
              value={newCourse.title}
              onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={3}
              placeholder="Subject syllabus summary"
              value={newCourse.description}
              onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Department / Subject Code"
              value={newCourse.category}
              onChange={(e) => setNewCourse({ ...newCourse, category: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={newCourse.level}
              onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Create Subject
            </button>
          </form>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Your Subjects</h2>
            {courses.map((c) => (
              <div
                key={c.id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                  selectedCourseId === c.id
                    ? 'border-indigo-300 bg-indigo-50/50'
                    : 'border-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedCourseId(c.id)}
                  className="text-left font-medium text-slate-800 hover:text-indigo-600"
                >
                  {c.title}{' '}
                  <span className="text-[10px] text-slate-500">({c.status})</span>
                </button>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(c)}
                    className="rounded bg-slate-100 px-2 py-1 text-[11px] font-medium hover:bg-slate-200"
                  >
                    {c.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                  </button>
                  <Link
                    to={`/courses/${c.id}`}
                    className="rounded bg-indigo-50 px-2 py-1 text-[11px] text-indigo-700"
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          {courseDetail && (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  Syllabus Builder: {courseDetail.title}
                </h2>
                <form onSubmit={handleAddSection} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="New syllabus unit (e.g., Unit 3: Cloud Deployment)"
                    value={sectionTitle}
                    onChange={(e) => setSectionTitle(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add Unit
                  </button>
                </form>

                <form
                  onSubmit={handleAddLesson}
                  className="mt-5 space-y-2 border-t border-slate-100 pt-4"
                >
                  <h3 className="text-xs font-bold uppercase text-slate-500">
                    Add Lecture / Resource
                  </h3>
                  <select
                    value={selectedSectionId}
                    onChange={(e) => setSelectedSectionId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    {(courseDetail.sections || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Lecture title"
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <select
                      value={lessonForm.type}
                      onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      <option value="VIDEO">VIDEO</option>
                      <option value="PDF">PDF</option>
                      <option value="ARTICLE">ARTICLE</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Resource URL (https://...)"
                    value={lessonForm.resourceUrl}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, resourceUrl: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    placeholder="Lecture notes or summary"
                    value={lessonForm.content}
                    onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add Lecture
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  Post Class Announcement / Notice
                </h3>
                <form onSubmit={handlePostAnnouncement} className="mt-3 space-y-2.5">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="Announcement title"
                      value={noticeForm.title}
                      onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
                    />
                    <select
                      value={noticeForm.priority}
                      onChange={(e) => setNoticeForm({ ...noticeForm, priority: e.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      <option value="NORMAL">NORMAL</option>
                      <option value="IMPORTANT">IMPORTANT</option>
                      <option value="URGENT">URGENT</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Notice message for enrolled students..."
                    value={noticeForm.content}
                    onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Post Announcement
                  </button>
                </form>

                {announcements.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                    {announcements.slice(0, 3).map((a) => (
                      <div key={a.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                        <div className="flex items-center justify-between">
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

              <div className="grid gap-6 md:grid-cols-2">
                <form
                  onSubmit={handleCreateAssignment}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h3 className="text-base font-bold text-slate-900">Create Assignment</h3>
                  <input
                    type="text"
                    required
                    placeholder="Assignment title"
                    value={assignmentForm.title}
                    onChange={(e) =>
                      setAssignmentForm({ ...assignmentForm, title: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <textarea
                    required
                    rows={2}
                    placeholder="Instructions"
                    value={assignmentForm.instructions}
                    onChange={(e) =>
                      setAssignmentForm({ ...assignmentForm, instructions: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="date"
                      required
                      value={assignmentForm.dueDate}
                      onChange={(e) =>
                        setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={assignmentForm.maxMarks}
                      onChange={(e) =>
                        setAssignmentForm({ ...assignmentForm, maxMarks: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Publish Assignment
                  </button>
                </form>

                <form
                  onSubmit={handleCreateQuiz}
                  className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h3 className="text-base font-bold text-slate-900">Create Quick Quiz</h3>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      placeholder="Quiz title"
                      value={quizForm.title}
                      onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={5}
                      required
                      placeholder="Mins"
                      value={quizForm.timeLimitMinutes}
                      onChange={(e) =>
                        setQuizForm({ ...quizForm, timeLimitMinutes: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Question text"
                    value={quizForm.question}
                    onChange={(e) => setQuizForm({ ...quizForm, question: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Option A"
                      value={quizForm.optionA}
                      onChange={(e) => setQuizForm({ ...quizForm, optionA: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Option B"
                      value={quizForm.optionB}
                      onChange={(e) => setQuizForm({ ...quizForm, optionB: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Option C"
                      value={quizForm.optionC}
                      onChange={(e) => setQuizForm({ ...quizForm, optionC: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Option D"
                      value={quizForm.optionD}
                      onChange={(e) => setQuizForm({ ...quizForm, optionD: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={quizForm.correctIndex}
                      onChange={(e) =>
                        setQuizForm({ ...quizForm, correctIndex: Number(e.target.value) })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    >
                      <option value={0}>Correct: Option A</option>
                      <option value={1}>Correct: Option B</option>
                      <option value={2}>Correct: Option C</option>
                      <option value={3}>Correct: Option D</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Publish Quiz
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
