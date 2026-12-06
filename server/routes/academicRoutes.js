import express from 'express';
import {
  getStudentDashboard,
  getStudentExamsAndMarks,
  getStudentAttendance,
  scheduleExam,
  getCourseRoster,
  markBulkAttendance,
  upsertStudentMarks,
  createAnnouncement,
  getCourseExtras,
} from '../controllers/academicController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/student/dashboard', protect, authorizeRoles('STUDENT'), getStudentDashboard);
router.get('/student/exams-marks', protect, authorizeRoles('STUDENT'), getStudentExamsAndMarks);
router.get('/student/attendance', protect, authorizeRoles('STUDENT'), getStudentAttendance);

router.post('/faculty/exams', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), scheduleExam);
router.get('/faculty/courses/:courseId/roster', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), getCourseRoster);
router.post('/faculty/attendance', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), markBulkAttendance);
router.post('/faculty/marks', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), upsertStudentMarks);
router.post('/faculty/announcements', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), createAnnouncement);

router.get('/courses/:courseId/extras', protect, getCourseExtras);

export default router;