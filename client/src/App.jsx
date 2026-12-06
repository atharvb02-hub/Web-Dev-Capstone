import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import PortalLayout from './components/PortalLayout';
import CoursesPage from './pages/CoursesPage';
import CourseDetailPage from './pages/CourseDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ScoresPage from './pages/ScoresPage';
import ExamsPage from './pages/ExamsPage';
import AttendancePage from './pages/AttendancePage';
import InstructorPage from './pages/InstructorPage';
import FacultyAttendancePage from './pages/FacultyAttendancePage';
import FacultyMarksPage from './pages/FacultyMarksPage';
import AdminPage from './pages/AdminPage';
import ProfilePage from './pages/ProfilePage';

function getRoleHomePath(user) {
  if (!user) return '/login';
  if (user.role === 'ADMIN') return '/admin';
  if (user.role === 'INSTRUCTOR') return '/instructor';
  return '/dashboard';
}

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="p-8 text-sm font-medium text-indigo-700">Checking session...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user)} replace />;
  }
  return children;
}

function RoleHomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="p-8 text-sm font-medium text-indigo-700">Loading portal...</div>;
  }
  return <Navigate to={getRoleHomePath(user)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PortalLayout>
          <Routes>
            <Route path="/" element={<RoleHomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/courses"
              element={
                <ProtectedRoute>
                  <CoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/courses/:id"
              element={
                <ProtectedRoute>
                  <CourseDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={['STUDENT']}>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/scores"
              element={
                <ProtectedRoute roles={['STUDENT']}>
                  <ScoresPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/exams"
              element={
                <ProtectedRoute roles={['STUDENT']}>
                  <ExamsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/attendance"
              element={
                <ProtectedRoute roles={['STUDENT']}>
                  <AttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor"
              element={
                <ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}>
                  <InstructorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor/attendance"
              element={
                <ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}>
                  <FacultyAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor/marks"
              element={
                <ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}>
                  <FacultyMarksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<RoleHomeRedirect />} />
          </Routes>
        </PortalLayout>
      </BrowserRouter>
    </AuthProvider>
  );
}