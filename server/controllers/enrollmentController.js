import prisma from '../config/db.js';
import { cache } from '../utils/cache.js';

export const enrollInCourse = async (req, res, next) => {
  try {
    const { courseId } = req.body;
    if (!courseId) {
      return res.status(400).json({ message: 'courseId is required' });
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course || course.status !== 'PUBLISHED') {
      return res.status(404).json({ message: 'Published course not found' });
    }

    const existing = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: req.user.id,
          courseId,
        },
      },
    });

    if (existing) {
      return res.status(409).json({ message: 'You are already enrolled in this course' });
    }

    const enrollment = await prisma.$transaction(async (tx) => {
      const created = await tx.enrollment.create({
        data: {
          studentId: req.user.id,
          courseId,
          progressPercent: 0,
          status: 'ACTIVE',
        },
      });

      await tx.course.update({
        where: { id: courseId },
        data: { enrolledCount: { increment: 1 } },
      });

      await tx.notification.create({
        data: {
          recipientId: course.instructorId,
          type: 'ENROLLMENT',
          message: `${req.user.name} enrolled in "${course.title}"`,
          link: `/courses/${course.id}`,
        },
      });

      return created;
    });

    cache.invalidatePrefix('courses:');
    res.status(201).json({ enrollment });
  } catch (error) {
    next(error);
  }
};

export const getMyEnrollments = async (req, res, next) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId: req.user.id },
      orderBy: { enrolledAt: 'desc' },
      include: {
        course: {
          include: {
            instructor: { select: { id: true, name: true } },
          },
        },
      },
    });

    res.json({ enrollments });
  } catch (error) {
    next(error);
  }
};

export const markLessonComplete = async (req, res, next) => {
  try {
    const { lessonId } = req.params;

    const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: req.user.id,
          courseId: lesson.courseId,
        },
      },
      include: {
        course: { select: { totalLessons: true } },
      },
    });

    if (!enrollment) {
      return res.status(403).json({ message: 'Enroll in the course first to track progress' });
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.lessonProgress.upsert({
        where: {
          enrollmentId_lessonId: {
            enrollmentId: enrollment.id,
            lessonId,
          },
        },
        update: {},
        create: {
          enrollmentId: enrollment.id,
          lessonId,
        },
      });

      const completedCount = await tx.lessonProgress.count({
        where: { enrollmentId: enrollment.id },
      });

      const total = Math.max(enrollment.course.totalLessons, 1);
      const progressPercent = Math.min(100, Math.round((completedCount / total) * 1000) / 10);
      const isCompleted = progressPercent >= 100;

      const updatedEnrollment = await tx.enrollment.update({
        where: { id: enrollment.id },
        data: {
          progressPercent,
          status: isCompleted ? 'COMPLETED' : 'ACTIVE',
          completedAt: isCompleted ? new Date() : null,
        },
      });

      return { completedCount, enrollment: updatedEnrollment };
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
};