import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const requests = [
      api.get('/courses', { params: { search, level, page, limit: 6 } }),
      user?.role === 'STUDENT' ? api.get('/enrollments/me') : Promise.resolve({ data: {} }),
    ];

    Promise.all(requests)
      .then(([coursesRes, enrollRes]) => {
        if (!active) return;
        setCourses(coursesRes.data.courses || []);
        setTotalPages(coursesRes.data.pagination?.totalPages || 1);
        setEnrollments(enrollRes.data.enrollments || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, level, page, user]);

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {user?.role === 'STUDENT' && enrollments.length > 0 && (
        <section className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Enrolled Subjects</h1>
            <p className="text-sm text-slate-500">
              Access syllabus units, lecture notes, assignments, quizzes, and announcements.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {enrollments.map((en) => (
              <div
                key={en.id}
                className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <span className="text-xs font-semibold text-indigo-600">
                    {en.course?.category}
                  </span>
                  <h2 className="mt-1 text-base font-bold text-slate-900">{en.course?.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Faculty: {en.course?.instructor?.name || 'Faculty'}
                  </p>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-xs font-medium text-slate-600">
                    <span>Syllabus Progress</span>
                    <span>{en.progressPercent}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-indigo-600"
                      style={{ width: `${en.progressPercent}%` }}
                    />
                  </div>
                  <Link
                    to={`/courses/${en.courseId}`}
                    className="mt-4 block w-full rounded-xl bg-[#0F172A] py-2 text-center text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Open Subject Workspace
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {user?.role === 'STUDENT' ? 'University Subject Directory' : 'Subject Catalog'}
            </h2>
            <p className="text-sm text-slate-500">
              Browse semester subjects, syllabus units, assignments, and assessments.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Search subjects..."
              value={search}
              onChange={(e) => {
                setLoading(true);
                setSearch(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <select
              value={level}
              onChange={(e) => {
                setLoading(true);
                setLevel(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="ALL">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading subjects...</p>
        ) : courses.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No matching subjects found.</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-indigo-600">
                    <span>{course.category}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                      {course.level}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900">{course.title}</h3>
                  <p className="mt-2 line-clamp-3 text-xs text-slate-600">{course.description}</p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                    <span>Faculty: {course.instructor?.name || 'Instructor'}</span>
                    <span>
                      {course.totalLessons} units · {course.enrolledCount} students
                    </span>
                  </div>
                  <Link
                    to={`/courses/${course.id}`}
                    className={`block w-full rounded-xl py-2 text-center text-xs font-semibold ${
                      enrolledIds.has(course.id)
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {enrolledIds.has(course.id) ? 'Enrolled · Open Subject' : 'View Subject'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setLoading(true);
              setPage((p) => p - 1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setLoading(true);
              setPage((p) => p + 1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
