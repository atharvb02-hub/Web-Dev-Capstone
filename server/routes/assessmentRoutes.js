import express from 'express';
import {
  getCourseAssessments,
  createAssignment,
  submitAssignment,
  gradeSubmission,
  createQuiz,
  attemptQuiz,
  getNotifications,
  markNotificationRead,
  getAdminOverview,
  toggleUserStatus,
} from '../controllers/assessmentController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/courses/:courseId/assessments', protect, getCourseAssessments);
router.post('/courses/:courseId/assignments', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), createAssignment);
router.post('/assignments/:assignmentId/submit', protect, authorizeRoles('STUDENT'), submitAssignment);
router.patch('/submissions/:submissionId/grade', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), gradeSubmission);

router.post('/courses/:courseId/quizzes', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), createQuiz);
router.post('/quizzes/:quizId/attempt', protect, authorizeRoles('STUDENT'), attemptQuiz);

router.get('/notifications', protect, getNotifications);
router.patch('/notifications/:id/read', protect, markNotificationRead);

router.get('/admin/overview', protect, authorizeRoles('ADMIN'), getAdminOverview);
router.patch('/admin/users/:userId/toggle-status', protect, authorizeRoles('ADMIN'), toggleUserStatus);

export default router;