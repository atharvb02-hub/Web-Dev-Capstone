import prisma from '../config/db.js';
import { cache } from '../utils/cache.js';

export const getCourseAssessments = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const [assignments, quizzes] = await Promise.all([
      prisma.assignment.findMany({
        where: { courseId },
        orderBy: { dueDate: 'asc' },
        include: {
          submissions:
            req.user.role === 'STUDENT'
              ? { where: { studentId: req.user.id } }
              : {
                  include: {
                    student: { select: { id: true, name: true, email: true } },
                  },
                },
        },
      }),
      prisma.quiz.findMany({
        where: { courseId },
        orderBy: { createdAt: 'desc' },
        include: {
          attempts:
            req.user.role === 'STUDENT'
              ? { where: { studentId: req.user.id }, orderBy: { attemptedAt: 'desc' } }
              : { select: { id: true, studentId: true, score: true, totalMarks: true, attemptedAt: true } },
        },
      }),
    ]);

    const sanitizedQuizzes = quizzes.map((quiz) => {
      const questions = Array.isArray(quiz.questions)
        ? quiz.questions.map(({ correctIndex, ...rest }) =>
            ['INSTRUCTOR', 'ADMIN'].includes(req.user.role) ? { ...rest, correctIndex } : rest
          )
        : [];
      return { ...quiz, questions };
    });

    res.json({ assignments, quizzes: sanitizedQuizzes });
  } catch (error) {
    next(error);
  }
};

export const createAssignment = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { title, instructions, dueDate, maxMarks } = req.body;

    if (!title || !instructions || !dueDate) {
      return res.status(400).json({ message: 'Title, instructions, and dueDate are required' });
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    if (req.user.role !== 'ADMIN' && course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to add assignments to this course' });
    }

    const parsedDate = new Date(dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid dueDate format' });
    }

    const assignment = await prisma.assignment.create({
      data: {
        courseId,
        title: title.trim(),
        instructions: instructions.trim(),
        dueDate: parsedDate,
        maxMarks: Number(maxMarks) || 100,
      },
    });

    res.status(201).json({ assignment });
  } catch (error) {
    next(error);
  }
};

export const submitAssignment = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const { contentUrl, textResponse } = req.body;

    if (!contentUrl && !textResponse) {
      return res.status(400).json({ message: 'Provide either a submission URL or text response' });
    }

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: { course: true },
    });
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: req.user.id,
          courseId: assignment.courseId,
        },
      },
    });
    if (!enrollment) {
      return res.status(403).json({ message: 'Enroll in the course to submit this assignment' });
    }

    const submission = await prisma.$transaction(async (tx) => {
      const saved = await tx.submission.upsert({
        where: {
          assignmentId_studentId: {
            assignmentId,
            studentId: req.user.id,
          },
        },
        update: {
          contentUrl: contentUrl?.trim() || null,
          textResponse: textResponse?.trim() || null,
          status: 'SUBMITTED',
          submittedAt: new Date(),
        },
        create: {
          assignmentId,
          studentId: req.user.id,
          contentUrl: contentUrl?.trim() || null,
          textResponse: textResponse?.trim() || null,
          status: 'SUBMITTED',
        },
      });

      await tx.notification.create({
        data: {
          recipientId: assignment.course.instructorId,
          type: 'SUBMISSION',
          message: `${req.user.name} submitted "${assignment.title}"`,
          link: `/courses/${assignment.courseId}`,
        },
      });

      return saved;
    });

    res.status(201).json({ submission });
  } catch (error) {
    next(error);
  }
};

export const gradeSubmission = async (req, res, next) => {
  try {
    const { submissionId } = req.params;
    const { score, feedback } = req.body;

    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: { include: { course: true } },
      },
    });
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    if (req.user.role !== 'ADMIN' && submission.assignment.course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to grade this submission' });
    }

    const numericScore = Number(score);
    if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > submission.assignment.maxMarks) {
      return res.status(400).json({
        message: `Score must be between 0 and ${submission.assignment.maxMarks}`,
      });
    }

    const graded = await prisma.$transaction(async (tx) => {
      const updated = await tx.submission.update({
        where: { id: submissionId },
        data: {
          score: numericScore,
          feedback: feedback?.trim() || null,
          status: 'GRADED',
          gradedAt: new Date(),
        },
      });

      await tx.notification.create({
        data: {
          recipientId: submission.studentId,
          type: 'GRADE',
          message: `Your submission for "${submission.assignment.title}" was graded (${numericScore}/${submission.assignment.maxMarks})`,
          link: `/courses/${submission.assignment.courseId}`,
        },
      });

      return updated;
    });

    res.json({ submission: graded });
  } catch (error) {
    next(error);
  }
};

export const createQuiz = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { title, timeLimitMinutes, questions } = req.body;

    if (!title || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Quiz title and at least one question are required' });
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    if (req.user.role !== 'ADMIN' && course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to create quizzes for this course' });
    }

    const quiz = await prisma.quiz.create({
      data: {
        courseId,
        title: title.trim(),
        timeLimitMinutes: Number(timeLimitMinutes) || 15,
        questions,
      },
    });

    res.status(201).json({ quiz });
  } catch (error) {
    next(error);
  }
};

export const attemptQuiz = async (req, res, next) => {
  try {
    const { quizId } = req.params;
    const { answers } = req.body;

    const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: req.user.id,
          courseId: quiz.courseId,
        },
      },
    });
    if (!enrollment) {
      return res.status(403).json({ message: 'Enroll in the course to attempt this quiz' });
    }

    const questionList = Array.isArray(quiz.questions) ? quiz.questions : [];
    const totalMarks = questionList.length;
    let score = 0;

    const answerMap = answers && typeof answers === 'object' ? answers : {};
    questionList.forEach((q, idx) => {
      const key = q.id || String(idx);
      if (answerMap[key] !== undefined && Number(answerMap[key]) === Number(q.correctIndex)) {
        score += 1;
      }
    });

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId,
        studentId: req.user.id,
        answers: answerMap,
        score,
        totalMarks,
      },
    });

    res.status(201).json({ attempt });
  } catch (error) {
    next(error);
  }
};

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { recipientId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    if (existing.recipientId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
    res.json({ notification: updated });
  } catch (error) {
    next(error);
  }
};

export const getAdminOverview = async (req, res, next) => {
  try {
    const [users, courses, enrollmentCount, submissionCount] = await Promise.all([
      prisma.user.findMany({
        select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.course.findMany({
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          enrolledCount: true,
          instructor: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.enrollment.count(),
      prisma.submission.count(),
    ]);

    res.json({
      stats: {
        totalUsers: users.length,
        totalCourses: courses.length,
        totalEnrollments: enrollmentCount,
        totalSubmissions: submissionCount,
      },
      users,
      courses,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleUserStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (target.id === req.user.id) {
      return res.status(400).json({ message: 'Cannot deactivate your own admin account' });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isActive: !target.isActive },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    cache.invalidatePrefix('courses:');
    res.json({ user: updated });
  } catch (error) {
    next(error);
  }
};