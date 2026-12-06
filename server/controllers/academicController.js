import prisma from '../config/db.js';

const VALID_ATTENDANCE_STATUSES = ['PRESENT', 'ABSENT', 'LATE'];

const normalizeSessionDate = (input) => {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

const computeLetterGrade = (pct) => {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  return 'F';
};

export const getStudentDashboard = async (req, res, next) => {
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

    const enrolledCourseIds = enrollments.map((e) => e.courseId);
    const now = new Date();

    const [
      upcomingExams,
      totalUpcomingExams,
      marks,
      attendanceRecords,
      quizAttempts,
      gradedSubmissions,
      announcements,
    ] = await Promise.all([
      enrolledCourseIds.length > 0
        ? prisma.examSchedule.findMany({
            where: {
              courseId: { in: enrolledCourseIds },
              examDate: { gte: now },
            },
            orderBy: { examDate: 'asc' },
            take: 5,
            include: {
              course: { select: { id: true, title: true, category: true } },
            },
          })
        : Promise.resolve([]),
      enrolledCourseIds.length > 0
        ? prisma.examSchedule.count({
            where: {
              courseId: { in: enrolledCourseIds },
              examDate: { gte: now },
            },
          })
        : Promise.resolve(0),
      prisma.markRecord.findMany({
        where: { studentId: req.user.id },
        orderBy: { updatedAt: 'desc' },
        include: {
          exam: { select: { id: true, title: true, examType: true, examDate: true } },
          course: { select: { id: true, title: true } },
        },
      }),
      prisma.attendanceRecord.findMany({
        where: { studentId: req.user.id },
      }),
      prisma.quizAttempt.findMany({
        where: { studentId: req.user.id },
        orderBy: { attemptedAt: 'desc' },
        take: 5,
        include: {
          quiz: { select: { id: true, title: true, course: { select: { id: true, title: true } } } },
        },
      }),
      prisma.submission.findMany({
        where: { studentId: req.user.id, status: 'GRADED', score: { not: null } },
        orderBy: { gradedAt: 'desc' },
        take: 5,
        include: {
          assignment: {
            select: {
              id: true,
              title: true,
              maxMarks: true,
              course: { select: { id: true, title: true } },
            },
          },
        },
      }),
      enrolledCourseIds.length > 0
        ? prisma.announcement.findMany({
            where: { courseId: { in: enrolledCourseIds } },
            orderBy: { createdAt: 'desc' },
            take: 5,
            include: {
              course: { select: { id: true, title: true } },
              author: { select: { id: true, name: true } },
            },
          })
        : Promise.resolve([]),
    ]);

    const totalSessions = attendanceRecords.length;
    const attendedSessions = attendanceRecords.filter(
      (r) => r.status === 'PRESENT' || r.status === 'LATE'
    ).length;
    const overallAttendancePercentage =
      totalSessions > 0 ? Math.round((attendedSessions / totalSessions) * 1000) / 10 : 0;

    const latestExamAverage =
      marks.length > 0
        ? Math.round(
            (marks.reduce((sum, m) => sum + (m.maxMarks > 0 ? m.marksObtained / m.maxMarks : 0), 0) /
              marks.length) *
              1000
          ) / 10
        : 0;

    const unifiedScores = [
      ...marks.map((m) => {
        const pct = m.maxMarks > 0 ? Math.round((m.marksObtained / m.maxMarks) * 1000) / 10 : 0;
        return {
          id: `exam-${m.id}`,
          title: m.exam?.title || 'Exam',
          category: m.exam?.examType || 'EXAM',
          courseTitle: m.course?.title || '',
          marksObtained: m.marksObtained,
          maxMarks: m.maxMarks,
          percentage: pct,
          grade: computeLetterGrade(pct),
          remarks: m.remarks || null,
          date: m.updatedAt,
        };
      }),
      ...gradedSubmissions.map((s) => {
        const max = s.assignment?.maxMarks || 100;
        const pct = max > 0 ? Math.round(((s.score || 0) / max) * 1000) / 10 : 0;
        return {
          id: `assign-${s.id}`,
          title: s.assignment?.title || 'Assignment',
          category: 'ASSIGNMENT',
          courseTitle: s.assignment?.course?.title || '',
          marksObtained: s.score,
          maxMarks: max,
          percentage: pct,
          grade: computeLetterGrade(pct),
          remarks: s.feedback || null,
          date: s.gradedAt || s.submittedAt,
        };
      }),
      ...quizAttempts.map((q) => {
        const pct = q.totalMarks > 0 ? Math.round((q.score / q.totalMarks) * 1000) / 10 : 0;
        return {
          id: `quiz-${q.id}`,
          title: q.quiz?.title || 'Quiz',
          category: 'QUIZ',
          courseTitle: q.quiz?.course?.title || '',
          marksObtained: q.score,
          maxMarks: q.totalMarks,
          percentage: pct,
          grade: computeLetterGrade(pct),
          remarks: null,
          date: q.attemptedAt,
        };
      }),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    res.json({
      kpis: {
        latestExamAverage,
        gradedExamsCount: marks.length,
        overallAttendancePercentage,
        totalAttendanceSessions: totalSessions,
        attendedSessions,
        isEligible: totalSessions > 0 ? overallAttendancePercentage >= 75 : true,
        upcomingExamsCount: totalUpcomingExams,
        activeSubjectsCount: enrollments.length,
      },
      recentScores: unifiedScores,
      upcomingExams,
      enrollments,
      announcements,
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentExamsAndMarks = async (req, res, next) => {
  try {
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId: req.user.id },
      select: { courseId: true },
    });

    const enrolledCourseIds = enrollments.map((e) => e.courseId);

    const [upcomingExams, marks, quizAttempts, assignmentSubmissions, announcements] =
      await Promise.all([
        enrolledCourseIds.length > 0
          ? prisma.examSchedule.findMany({
              where: {
                courseId: { in: enrolledCourseIds },
                examDate: { gte: new Date() },
              },
              orderBy: { examDate: 'asc' },
              include: {
                course: { select: { id: true, title: true, category: true } },
              },
            })
          : Promise.resolve([]),
        prisma.markRecord.findMany({
          where: { studentId: req.user.id },
          orderBy: { updatedAt: 'desc' },
          include: {
            exam: {
              select: {
                id: true,
                title: true,
                examType: true,
                examDate: true,
                totalMarks: true,
              },
            },
            course: { select: { id: true, title: true } },
          },
        }),
        prisma.quizAttempt.findMany({
          where: { studentId: req.user.id },
          orderBy: { attemptedAt: 'desc' },
          take: 30,
          include: {
            quiz: {
              select: {
                id: true,
                title: true,
                course: { select: { id: true, title: true } },
              },
            },
          },
        }),
        prisma.submission.findMany({
          where: { studentId: req.user.id },
          orderBy: { submittedAt: 'desc' },
          include: {
            assignment: {
              select: {
                id: true,
                title: true,
                maxMarks: true,
                dueDate: true,
                course: { select: { id: true, title: true } },
              },
            },
          },
        }),
        enrolledCourseIds.length > 0
          ? prisma.announcement.findMany({
              where: { courseId: { in: enrolledCourseIds } },
              orderBy: { createdAt: 'desc' },
              take: 15,
              include: {
                course: { select: { id: true, title: true } },
                author: { select: { id: true, name: true } },
              },
            })
          : Promise.resolve([]),
      ]);

    res.json({
      upcomingExams,
      marks,
      quizAttempts,
      assignmentSubmissions,
      announcements,
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentAttendance = async (req, res, next) => {
  try {
    const [enrollments, records] = await Promise.all([
      prisma.enrollment.findMany({
        where: { studentId: req.user.id },
        include: {
          course: { select: { id: true, title: true, category: true } },
        },
      }),
      prisma.attendanceRecord.findMany({
        where: { studentId: req.user.id },
        orderBy: { sessionDate: 'desc' },
        include: {
          course: { select: { id: true, title: true } },
        },
      }),
    ]);

    const courseMap = new Map();
    for (const en of enrollments) {
      courseMap.set(en.courseId, {
        courseId: en.courseId,
        courseTitle: en.course.title,
        category: en.course.category,
        totalSessions: 0,
        presentCount: 0,
        lateCount: 0,
        absentCount: 0,
        attendedSessions: 0,
        percentage: 0,
        isEligible: true,
      });
    }

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;

    for (const rec of records) {
      if (!courseMap.has(rec.courseId)) {
        courseMap.set(rec.courseId, {
          courseId: rec.courseId,
          courseTitle: rec.course.title,
          category: 'Subject',
          totalSessions: 0,
          presentCount: 0,
          lateCount: 0,
          absentCount: 0,
          attendedSessions: 0,
          percentage: 0,
          isEligible: true,
        });
      }

      const bucket = courseMap.get(rec.courseId);
      bucket.totalSessions += 1;

      if (rec.status === 'PRESENT') {
        presentCount += 1;
        bucket.presentCount += 1;
        bucket.attendedSessions += 1;
      } else if (rec.status === 'LATE') {
        lateCount += 1;
        bucket.lateCount += 1;
        bucket.attendedSessions += 1;
      } else {
        absentCount += 1;
        bucket.absentCount += 1;
      }
    }

    const courseSummary = Array.from(courseMap.values()).map((c) => {
      const percentage =
        c.totalSessions > 0 ? Math.round((c.attendedSessions / c.totalSessions) * 1000) / 10 : 0;
      return {
        ...c,
        percentage,
        isEligible: c.totalSessions > 0 ? percentage >= 75 : true,
      };
    });

    const totalSessions = records.length;
    const attendedSessions = presentCount + lateCount;
    const overallPercentage =
      totalSessions > 0 ? Math.round((attendedSessions / totalSessions) * 1000) / 10 : 0;

    res.json({
      summary: {
        totalSessions,
        attendedSessions,
        presentCount,
        lateCount,
        absentCount,
        overallPercentage,
        eligibilityThreshold: 75,
        isEligible: totalSessions > 0 ? overallPercentage >= 75 : true,
      },
      courseSummary,
      recentSessions: records.slice(0, 50),
    });
  } catch (error) {
    next(error);
  }
};

export const scheduleExam = async (req, res, next) => {
  try {
    const {
      courseId,
      title,
      examType,
      examDate,
      durationMins,
      roomOrMode,
      totalMarks,
      syllabusNotes,
    } = req.body;

    if (!courseId || !title || !examDate) {
      return res.status(400).json({ message: 'courseId, title, and examDate are required' });
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    if (req.user.role !== 'ADMIN' && course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to schedule exams for this course' });
    }

    const parsedDate = new Date(examDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid examDate format' });
    }

    const parsedDuration = Number(durationMins) || 90;
    const parsedTotalMarks = Number(totalMarks) || 50;
    if (parsedDuration <= 0 || parsedTotalMarks <= 0) {
      return res.status(400).json({ message: 'Duration and total marks must be positive numbers' });
    }

    const exam = await prisma.$transaction(async (tx) => {
      const created = await tx.examSchedule.create({
        data: {
          courseId,
          title: title.trim(),
          examType: (examType || 'MIDTERM').trim().toUpperCase(),
          examDate: parsedDate,
          durationMins: parsedDuration,
          roomOrMode: (roomOrMode || 'Hall B-204').trim(),
          totalMarks: parsedTotalMarks,
          syllabusNotes: syllabusNotes?.trim() || null,
        },
      });

      const enrollments = await tx.enrollment.findMany({
        where: { courseId },
        select: { studentId: true },
      });

      if (enrollments.length > 0) {
        await tx.notification.createMany({
          data: enrollments.map((en) => ({
            recipientId: en.studentId,
            type: 'EXAM',
            message: `New ${created.examType} scheduled in ${course.title}: "${created.title}" on ${parsedDate.toLocaleDateString()}`,
            link: '/exams',
          })),
        });
      }

      return created;
    });

    res.status(201).json({ exam });
  } catch (error) {
    next(error);
  }
};

export const getCourseRoster = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const dateParam = req.query.date;

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    if (req.user.role !== 'ADMIN' && course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this course roster' });
    }

    const normalizedDate = dateParam ? normalizeSessionDate(dateParam) : null;

    const [enrollments, exams, marks, announcements, attendanceForDate] = await Promise.all([
      prisma.enrollment.findMany({
        where: { courseId },
        orderBy: { enrolledAt: 'asc' },
        include: {
          student: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.examSchedule.findMany({
        where: { courseId },
        orderBy: { examDate: 'asc' },
      }),
      prisma.markRecord.findMany({
        where: { courseId },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.announcement.findMany({
        where: { courseId },
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: {
          author: { select: { id: true, name: true } },
        },
      }),
      normalizedDate
        ? prisma.attendanceRecord.findMany({
            where: { courseId, sessionDate: normalizedDate },
          })
        : Promise.resolve([]),
    ]);

    res.json({
      course: { id: course.id, title: course.title },
      students: enrollments.map((e) => e.student),
      exams,
      marks,
      announcements,
      attendanceForDate,
    });
  } catch (error) {
    next(error);
  }
};

export const markBulkAttendance = async (req, res, next) => {
  try {
    const { courseId, sessionDate, topic, records } = req.body;

    if (!courseId || !sessionDate || !Array.isArray(records) || records.length === 0) {
      return res
        .status(400)
        .json({ message: 'courseId, sessionDate, and non-empty records array are required' });
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    if (req.user.role !== 'ADMIN' && course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to mark attendance for this course' });
    }

    const normalizedDate = normalizeSessionDate(sessionDate);
    if (!normalizedDate) {
      return res.status(400).json({ message: 'Invalid sessionDate format' });
    }

    for (const item of records) {
      if (!item.studentId || !VALID_ATTENDANCE_STATUSES.includes(item.status)) {
        return res.status(400).json({
          message: 'Each attendance record must include studentId and status (PRESENT, ABSENT, or LATE)',
        });
      }
    }

    const enrolled = await prisma.enrollment.findMany({
      where: { courseId },
      select: { studentId: true },
    });
    const enrolledIds = new Set(enrolled.map((e) => e.studentId));
    const invalidStudent = records.find((r) => !enrolledIds.has(r.studentId));
    if (invalidStudent) {
      return res.status(400).json({ message: 'All attendance records must belong to enrolled students' });
    }

    const sessionTopic = (topic || 'Regular Lecture').trim() || 'Regular Lecture';

    const saved = await prisma.$transaction(
      records.map((item) =>
        prisma.attendanceRecord.upsert({
          where: {
            courseId_studentId_sessionDate: {
              courseId,
              studentId: item.studentId,
              sessionDate: normalizedDate,
            },
          },
          update: {
            status: item.status,
            topic: sessionTopic,
          },
          create: {
            courseId,
            studentId: item.studentId,
            sessionDate: normalizedDate,
            topic: sessionTopic,
            status: item.status,
          },
        })
      )
    );

    res.status(201).json({ count: saved.length, records: saved });
  } catch (error) {
    next(error);
  }
};

export const upsertStudentMarks = async (req, res, next) => {
  try {
    const { examId, studentId, marksObtained, maxMarks, remarks, records } = req.body;

    if (!examId) {
      return res.status(400).json({ message: 'examId is required' });
    }

    const exam = await prisma.examSchedule.findUnique({
      where: { id: examId },
      include: { course: true },
    });
    if (!exam) {
      return res.status(404).json({ message: 'Exam not found' });
    }
    if (req.user.role !== 'ADMIN' && exam.course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update marks for this exam' });
    }

    const enrolled = await prisma.enrollment.findMany({
      where: { courseId: exam.courseId },
      select: { studentId: true },
    });
    const enrolledSet = new Set(enrolled.map((e) => e.studentId));

    const items = Array.isArray(records)
      ? records
      : [{ studentId, marksObtained, maxMarks, remarks }];

    if (items.length === 0) {
      return res.status(400).json({ message: 'At least one mark record is required' });
    }

    const normalizedItems = [];
    for (const item of items) {
      if (!item.studentId || item.marksObtained === undefined || item.marksObtained === '') {
        return res.status(400).json({ message: 'studentId and marksObtained are required' });
      }
      if (!enrolledSet.has(item.studentId)) {
        return res.status(400).json({ message: 'Student is not enrolled in this course' });
      }
      const effectiveMax =
        item.maxMarks !== undefined && item.maxMarks !== ''
          ? Number(item.maxMarks)
          : exam.totalMarks;
      const numericObtained = Number(item.marksObtained);
      if (
        Number.isNaN(effectiveMax) ||
        effectiveMax <= 0 ||
        Number.isNaN(numericObtained) ||
        numericObtained < 0 ||
        numericObtained > effectiveMax
      ) {
        return res
          .status(400)
          .json({ message: `Marks obtained must be between 0 and ${effectiveMax}` });
      }
      normalizedItems.push({
        studentId: item.studentId,
        marksObtained: numericObtained,
        maxMarks: effectiveMax,
        remarks: item.remarks?.trim() || null,
      });
    }

    const savedMarks = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const item of normalizedItems) {
        const saved = await tx.markRecord.upsert({
          where: {
            examId_studentId: {
              examId,
              studentId: item.studentId,
            },
          },
          update: {
            marksObtained: item.marksObtained,
            maxMarks: item.maxMarks,
            remarks: item.remarks,
          },
          create: {
            examId,
            studentId: item.studentId,
            courseId: exam.courseId,
            marksObtained: item.marksObtained,
            maxMarks: item.maxMarks,
            remarks: item.remarks,
          },
        });
        results.push(saved);

        await tx.notification.create({
          data: {
            recipientId: item.studentId,
            type: 'GRADE',
            message: `Marks updated for "${exam.title}" (${exam.course.title}): ${item.marksObtained}/${item.maxMarks}`,
            link: '/scores',
          },
        });
      }
      return results;
    });

    if (Array.isArray(records)) {
      return res.status(201).json({ count: savedMarks.length, marks: savedMarks });
    }
    return res.status(201).json({ mark: savedMarks[0] });
  } catch (error) {
    next(error);
  }
};

export const createAnnouncement = async (req, res, next) => {
  try {
    const { courseId, title, content, priority } = req.body;
    if (!courseId || !title || !content) {
      return res.status(400).json({ message: 'courseId, title, and content are required' });
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    if (req.user.role !== 'ADMIN' && course.instructorId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to post notices for this course' });
    }

    const validPriorities = ['NORMAL', 'IMPORTANT', 'URGENT'];
    const safePriority = validPriorities.includes((priority || '').toUpperCase())
      ? priority.toUpperCase()
      : 'NORMAL';

    const announcement = await prisma.$transaction(async (tx) => {
      const created = await tx.announcement.create({
        data: {
          courseId,
          authorId: req.user.id,
          title: title.trim(),
          content: content.trim(),
          priority: safePriority,
        },
        include: {
          author: { select: { id: true, name: true } },
          course: { select: { id: true, title: true } },
        },
      });

      const enrollments = await tx.enrollment.findMany({
        where: { courseId },
        select: { studentId: true },
      });

      if (enrollments.length > 0) {
        await tx.notification.createMany({
          data: enrollments.map((en) => ({
            recipientId: en.studentId,
            type: 'ANNOUNCEMENT',
            message: `[${course.title}] ${created.title}`,
            link: `/courses/${courseId}`,
          })),
        });
      }

      return created;
    });

    res.status(201).json({ announcement });
  } catch (error) {
    next(error);
  }
};

export const getCourseExtras = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const [announcements, upcomingExams] = await Promise.all([
      prisma.announcement.findMany({
        where: { courseId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          author: { select: { id: true, name: true } },
        },
      }),
      prisma.examSchedule.findMany({
        where: { courseId, examDate: { gte: new Date() } },
        orderBy: { examDate: 'asc' },
      }),
    ]);
    res.json({ announcements, upcomingExams });
  } catch (error) {
    next(error);
  }
};