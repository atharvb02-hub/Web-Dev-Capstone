import express from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addSection,
  addLesson,
} from '../controllers/courseController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

const attachOptionalUser = async (req, res, next) => {
  if (!req.headers.authorization?.startsWith('Bearer ')) {
    return next();
  }
  return protect(req, res, next);
};

router.get('/', attachOptionalUser, getCourses);
router.get('/:id', attachOptionalUser, getCourseById);
router.post('/', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), createCourse);
router.patch('/:id', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), updateCourse);
router.delete('/:id', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), deleteCourse);
router.post('/:courseId/sections', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), addSection);
router.post('/sections/:sectionId/lessons', protect, authorizeRoles('INSTRUCTOR', 'ADMIN'), addLesson);

export default router;