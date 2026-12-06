import express from 'express';
import {
  enrollInCourse,
  getMyEnrollments,
  markLessonComplete,
} from '../controllers/enrollmentController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, authorizeRoles('STUDENT'), enrollInCourse);
router.get('/me', protect, authorizeRoles('STUDENT'), getMyEnrollments);
router.post('/lessons/:lessonId/complete', protect, authorizeRoles('STUDENT'), markLessonComplete);

export default router;