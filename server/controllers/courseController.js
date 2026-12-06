import prisma from '../config/db.js';
import { cache } from '../utils/cache.js';

export const getCourses = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim();
    const level = (req.query.level || '').trim();
    const includeAll = req.query.all === 'true' && req.user && ['ADMIN', 'INSTRUCTOR'].includes(req.user.role);

    const cacheKey = `courses:p=${page}:l=${limit}:s=${search}:c=${category}:lv=${level}:all=${includeAll}:uid=${req.user?.id || 'guest'}`;
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const where = {};

    if (!includeAll) {
      where.status = 'PUBLISHED';
    } else if (req.user.role === 'INSTRUCTOR') {
      where.OR = [{ status: 'PUBLISHED' }, { instructorId: req.user.id }];
    }

    if (search) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        },
      ];
    }

    if (category && category !== 'ALL') {
      where.category = category;
    }

    if (level && level !== 'ALL') {
      where.level = level;
    }

    const [total, courses] = await Promise.all([
      prisma.course.count({ where }),
      prisma.course.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          instructor: { select: { id: true, name: true, avatarUrl: true } },
          _count: { select: { sections: true, enrollments: true } },
        },
      }),
    ]);

    const payload = {
      courses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };

    cache.set(cacheKey, payload, 30);
    res.json(payload);
  } catch (error) {
    next(error);
  }
};

export const getCourseById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        instructor: { select: { id: true, name: true, bio: true, avatarUrl: true } },
        sections: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const isOwnerOrAdmin =
      req.user && (req.user.role === 'ADMIN' || course.instructorId === req.user.id);

    if (course.status !== 'PUBLISHED' && !isOwnerOrAdmin) {
      return res.status(403).json({ message: 'Course is not published' });
    }

    let enrollment = null;
    let completedLessonIds = [];

    if (req.user && req.user.role === 'STUDENT') {
      enrollment = await prisma.enrollment.findUnique({
        where: {
          studentId_courseId: {
            studentId: req.user.id,
            courseId: course.id,
          },
        },
        include: {
          lessonProgress: { select: { lessonId: true } },
        },
      });
      if (enrollment) {
        completedLessonIds = enrollment.lessonProgress.map((lp) => lp.lessonId);
      }
    }

    res.json({ course, enrollment, completedLessonIds });
  } catch (error) {
    next(error);
  }
};

export const createCourse = async (req, res, next) => {
  try {
    const { title, description, category, level, thumbnailUrl } = req.body;
    if (!title || !description || !category) {
      return res.status(400).json({ message: 'Title, description, and category are required' });
    }

    const course = await prisma.course.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        level: level || 'Beginner',
        thumbnailUrl: thumbnailUrl || null,
        status: 'DRAFT',
        instructorId: req.user.id,
      },
    });

    cache.invalidatePrefix('courses:');
    res.status(201).json({ course });
  } catch (error) {
    next(error);
  }
};

export const updateCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (req.user.role !== 'ADMIN' && existing.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to modify this course' });
    }

    const { title, description, category, level, thumbnailUrl, status } = req.body;
    const validStatuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'];

    const updated = await prisma.course.update({
      where: { id },
      data: {
        ...(title && { title: title.trim() }),
        ...(description && { description: description.trim() }),
        ...(category && { category: category.trim() }),
        ...(level && { level }),
        ...(thumbnailUrl !== undefined && { thumbnailUrl }),
        ...(status && validStatuses.includes(status) && { status }),
      },
    });

    cache.invalidatePrefix('courses:');
    res.json({ course: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (req.user.role !== 'ADMIN' && existing.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this course' });
    }

    await prisma.course.delete({ where: { id } });
    cache.invalidatePrefix('courses:');
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const addSection = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { title, order } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'Section title is required' });
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    if (req.user.role !== 'ADMIN' && course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to edit this course' });
    }

    const section = await prisma.section.create({
      data: {
        courseId,
        title: title.trim(),
        order: Number(order) || 1,
      },
    });

    res.status(201).json({ section });
  } catch (error) {
    next(error);
  }
};

export const addLesson = async (req, res, next) => {
  try {
    const { sectionId } = req.params;
    const { title, type, resourceUrl, content, order } = req.body;

    if (!title || !resourceUrl) {
      return res.status(400).json({ message: 'Lesson title and resourceUrl are required' });
    }

    const section = await prisma.section.findUnique({
      where: { id: sectionId },
      include: { course: true },
    });

    if (!section) {
      return res.status(404).json({ message: 'Section not found' });
    }
    if (req.user.role !== 'ADMIN' && section.course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to add lessons to this course' });
    }

    const validTypes = ['VIDEO', 'PDF', 'ARTICLE'];
    const lessonType = validTypes.includes(type) ? type : 'VIDEO';

    const lesson = await prisma.$transaction(async (tx) => {
      const created = await tx.lesson.create({
        data: {
          sectionId,
          courseId: section.courseId,
          title: title.trim(),
          type: lessonType,
          resourceUrl: resourceUrl.trim(),
          content: content || null,
          order: Number(order) || 1,
        },
      });

      await tx.course.update({
        where: { id: section.courseId },
        data: { totalLessons: { increment: 1 } },
      });

      return created;
    });

    cache.invalidatePrefix('courses:');
    res.status(201).json({ lesson });
  } catch (error) {
    next(error);
  }
};