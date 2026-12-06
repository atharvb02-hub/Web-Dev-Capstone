import bcrypt from 'bcryptjs';
import prisma from '../config/db.js';

const normalizeUtcDate = (daysOffset) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset));
};

async function main() {
  const passwordHash = await bcrypt.hash('Demo@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@lms.edu' },
    update: {},
    create: {
      name: 'Platform Admin',
      email: 'admin@lms.edu',
      passwordHash,
      role: 'ADMIN',
      bio: 'University Academic Systems Administrator',
    },
  });

  const instructor = await prisma.user.upsert({
    where: { email: 'instructor@lms.edu' },
    update: {},
    create: {
      name: 'Dr. Kavita Sharma',
      email: 'instructor@lms.edu',
      passwordHash,
      role: 'INSTRUCTOR',
      bio: 'Senior Faculty — Distributed Systems & Web Engineering',
    },
  });

  const student = await prisma.user.upsert({
    where: { email: 'student@lms.edu' },
    update: {},
    create: {
      name: 'Aarav Verma',
      email: 'student@lms.edu',
      passwordHash,
      role: 'STUDENT',
      bio: 'B.Tech Computer Science — Semester 3',
    },
  });

  let primaryCourse = await prisma.course.findFirst({
    where: { title: 'Scalable Full-Stack Web Engineering', instructorId: instructor.id },
    include: { sections: true, assignments: true, quizzes: true },
  });

  if (!primaryCourse) {
    primaryCourse = await prisma.course.create({
      data: {
        title: 'Scalable Full-Stack Web Engineering',
        description:
          'Master REST APIs, relational data modeling, caching, and React architectures built for high concurrency.',
        category: 'CS-301 · Web Engineering',
        level: 'Intermediate',
        status: 'PUBLISHED',
        totalLessons: 3,
        instructorId: instructor.id,
        sections: {
          create: [
            { title: 'Unit 1: High-Concurrency Backend Design', order: 1 },
            { title: 'Unit 2: Frontend State & Caching', order: 2 },
          ],
        },
        assignments: {
          create: [
            {
              title: 'Design a 100K-User Database Schema',
              instructions:
                'Submit a GitHub Gist or PDF link detailing your composite indexes and caching strategy.',
              dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
              maxMarks: 100,
            },
          ],
        },
        quizzes: {
          create: [
            {
              title: 'Backend Scalability Checkpoint',
              timeLimitMinutes: 10,
              questions: [
                {
                  id: 'q1',
                  question:
                    'Why are stateless JWTs preferred over in-memory server sessions for horizontal scaling?',
                  options: [
                    'Any server instance can verify the token without shared session memory',
                    'JWTs encrypt database tables automatically',
                    'They eliminate the need for HTTPS',
                    'They prevent SQL syntax errors',
                  ],
                  correctIndex: 0,
                },
                {
                  id: 'q2',
                  question:
                    'Which database constraint prevents a student from enrolling twice in the same course?',
                  options: [
                    'FOREIGN KEY',
                    'UNIQUE composite constraint on (studentId, courseId)',
                    'NOT NULL',
                    'CHECK (progress >= 0)',
                  ],
                  correctIndex: 1,
                },
              ],
            },
          ],
        },
      },
      include: { sections: true, assignments: true, quizzes: true },
    });

    const sectionOne = primaryCourse.sections.find((s) => s.order === 1);
    const sectionTwo = primaryCourse.sections.find((s) => s.order === 2);

    await prisma.lesson.createMany({
      data: [
        {
          sectionId: sectionOne.id,
          courseId: primaryCourse.id,
          title: 'Stateless JWT Auth & RBAC Middleware',
          type: 'VIDEO',
          resourceUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          content: 'Learn how stateless JWT tokens allow horizontal scaling across multiple Node workers.',
          order: 1,
        },
        {
          sectionId: sectionOne.id,
          courseId: primaryCourse.id,
          title: 'Database Indexing & Connection Pooling',
          type: 'ARTICLE',
          resourceUrl: 'https://www.postgresql.org/docs/current/indexes.html',
          content: 'Composite indexes eliminate full-table scans on enrollment and progress queries.',
          order: 2,
        },
        {
          sectionId: sectionTwo.id,
          courseId: primaryCourse.id,
          title: 'Paginated Catalogues & Optimistic UI',
          type: 'ARTICLE',
          resourceUrl: 'https://react.dev/',
          content: 'Implement paginated feeds and instant lesson completion updates.',
          order: 1,
        },
      ],
    });
  }

  let secondCourse = await prisma.course.findFirst({
    where: { title: 'Database Management & Distributed Systems', instructorId: instructor.id },
    include: { sections: true, assignments: true, quizzes: true },
  });

  if (!secondCourse) {
    secondCourse = await prisma.course.create({
      data: {
        title: 'Database Management & Distributed Systems',
        description:
          'Relational algebra, ACID transactions, B+ tree indexing, replication, and consensus algorithms.',
        category: 'CS-304 · Core Systems',
        level: 'Intermediate',
        status: 'PUBLISHED',
        totalLessons: 2,
        instructorId: instructor.id,
        sections: {
          create: [
            { title: 'Unit 1: Transactions & Concurrency Control', order: 1 },
            { title: 'Unit 2: Replication & Sharding', order: 2 },
          ],
        },
        assignments: {
          create: [
            {
              title: 'ACID Isolation Levels Lab Report',
              instructions:
                'Compare Read Committed, Repeatable Read, and Serializable isolation in PostgreSQL.',
              dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
              maxMarks: 50,
            },
          ],
        },
      },
      include: { sections: true, assignments: true, quizzes: true },
    });

    const sec1 = secondCourse.sections.find((s) => s.order === 1);
    const sec2 = secondCourse.sections.find((s) => s.order === 2);

    await prisma.lesson.createMany({
      data: [
        {
          sectionId: sec1.id,
          courseId: secondCourse.id,
          title: 'MVCC & Lock-Free Reads in PostgreSQL',
          type: 'ARTICLE',
          resourceUrl: 'https://www.postgresql.org/docs/current/mvcc.html',
          content: 'Multi-Version Concurrency Control ensures readers never block writers.',
          order: 1,
        },
        {
          sectionId: sec2.id,
          courseId: secondCourse.id,
          title: 'Consistent Hashing & Partitioning',
          type: 'PDF',
          resourceUrl: 'https://postgresql.org/docs/',
          content: 'Partitioning strategies for petabyte-scale relational workloads.',
          order: 1,
        },
      ],
    });
  }

  for (const targetCourse of [primaryCourse, secondCourse]) {
    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: student.id,
          courseId: targetCourse.id,
        },
      },
    });
    if (!existingEnrollment) {
      await prisma.enrollment.create({
        data: {
          studentId: student.id,
          courseId: targetCourse.id,
          progressPercent: targetCourse.id === primaryCourse.id ? 66.7 : 50,
          status: 'ACTIVE',
        },
      });
      await prisma.course.update({
        where: { id: targetCourse.id },
        data: { enrolledCount: { increment: 1 } },
      });
    }
  }

  const existingExams = await prisma.examSchedule.count({
    where: { courseId: { in: [primaryCourse.id, secondCourse.id] } },
  });

  if (existingExams === 0) {
    const pastTest1 = await prisma.examSchedule.create({
      data: {
        courseId: primaryCourse.id,
        title: 'Class Test 1: REST APIs & JWT',
        examType: 'CLASS TEST',
        examDate: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000),
        durationMins: 45,
        roomOrMode: 'Lecture Hall A-102',
        totalMarks: 20,
        syllabusNotes: 'Unit 1: Express middleware, stateless JWT signing, and RBAC.',
      },
    });

    const pastLab = await prisma.examSchedule.create({
      data: {
        courseId: secondCourse.id,
        title: 'Database Indexing Lab Exam',
        examType: 'LAB',
        examDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        durationMins: 60,
        roomOrMode: 'Systems Lab 3',
        totalMarks: 30,
        syllabusNotes: 'Composite indexes, EXPLAIN ANALYZE, and query optimization.',
      },
    });

    const pastMidterm = await prisma.examSchedule.create({
      data: {
        courseId: primaryCourse.id,
        title: 'Midterm Assessment',
        examType: 'MIDTERM',
        examDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        durationMins: 90,
        roomOrMode: 'Examination Hall B-204',
        totalMarks: 50,
        syllabusNotes: 'Units 1 & 2: Backend architecture, connection pooling, and React state.',
      },
    });

    await prisma.examSchedule.createMany({
      data: [
        {
          courseId: secondCourse.id,
          title: 'Midterm Examination: Transactions & MVCC',
          examType: 'MIDTERM',
          examDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
          durationMins: 90,
          roomOrMode: 'Examination Hall B-204',
          totalMarks: 50,
          syllabusNotes: 'ACID properties, serializability, two-phase locking, and MVCC snapshots.',
        },
        {
          courseId: primaryCourse.id,
          title: 'Full-Stack Practical Viva & Lab',
          examType: 'LAB',
          examDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
          durationMins: 120,
          roomOrMode: 'Cloud Computing Lab 1',
          totalMarks: 40,
          syllabusNotes: 'Live API debugging, Prisma migrations, and role-based UI flows.',
        },
        {
          courseId: primaryCourse.id,
          title: 'End-Semester Comprehensive Exam',
          examType: 'ENDTERM',
          examDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
          durationMins: 180,
          roomOrMode: 'Main Auditorium Block C',
          totalMarks: 100,
          syllabusNotes: 'Complete semester syllabus across Units 1 through 2.',
        },
      ],
    });

    await prisma.markRecord.createMany({
      data: [
        {
          examId: pastTest1.id,
          studentId: student.id,
          courseId: primaryCourse.id,
          marksObtained: 18.5,
          maxMarks: 20,
          remarks: 'Strong grasp of RBAC and JWT verification.',
        },
        {
          examId: pastLab.id,
          studentId: student.id,
          courseId: secondCourse.id,
          marksObtained: 26,
          maxMarks: 30,
          remarks: 'Accurate index selection; minor improvement needed in join plans.',
        },
        {
          examId: pastMidterm.id,
          studentId: student.id,
          courseId: primaryCourse.id,
          marksObtained: 43,
          maxMarks: 50,
          remarks: 'Well-structured system design answers.',
        },
      ],
    });
  }

  const existingAttendance = await prisma.attendanceRecord.count({
    where: { studentId: student.id },
  });

  if (existingAttendance === 0) {
    await prisma.attendanceRecord.createMany({
      data: [
        {
          courseId: primaryCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-14),
          topic: 'REST Architecture & Express Pipelines',
          status: 'PRESENT',
        },
        {
          courseId: primaryCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-11),
          topic: 'Stateless JWT & Role Guards',
          status: 'PRESENT',
        },
        {
          courseId: primaryCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-8),
          topic: 'Prisma Relations & Query Optimization',
          status: 'LATE',
        },
        {
          courseId: primaryCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-5),
          topic: 'React Router & State Context',
          status: 'PRESENT',
        },
        {
          courseId: primaryCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-2),
          topic: 'Caching & Rate Limiting Lab',
          status: 'ABSENT',
        },
        {
          courseId: secondCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-12),
          topic: 'Relational Algebra & Normalization',
          status: 'PRESENT',
        },
        {
          courseId: secondCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-9),
          topic: 'B+ Tree Indexing Internals',
          status: 'PRESENT',
        },
        {
          courseId: secondCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-6),
          topic: 'ACID & Isolation Levels',
          status: 'PRESENT',
        },
        {
          courseId: secondCourse.id,
          studentId: student.id,
          sessionDate: normalizeUtcDate(-3),
          topic: 'Distributed Replication Protocols',
          status: 'PRESENT',
        },
      ],
    });
  }

  if (primaryCourse.assignments?.[0]) {
    const firstAssign = primaryCourse.assignments[0];
    const existingSub = await prisma.submission.findUnique({
      where: {
        assignmentId_studentId: {
          assignmentId: firstAssign.id,
          studentId: student.id,
        },
      },
    });
    if (!existingSub) {
      await prisma.submission.create({
        data: {
          assignmentId: firstAssign.id,
          studentId: student.id,
          contentUrl: 'https://gist.github.com/aarav/schema-design',
          textResponse: 'Implemented composite indexes on studentId and courseId.',
          score: 91,
          feedback: 'Excellent indexing rationale and normalization.',
          status: 'GRADED',
          gradedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        },
      });
    }
  }

  if (primaryCourse.quizzes?.[0]) {
    const firstQuiz = primaryCourse.quizzes[0];
    const existingAttempt = await prisma.quizAttempt.findFirst({
      where: { quizId: firstQuiz.id, studentId: student.id },
    });
    if (!existingAttempt) {
      await prisma.quizAttempt.create({
        data: {
          quizId: firstQuiz.id,
          studentId: student.id,
          answers: { q1: 0, q2: 1 },
          score: 2,
          totalMarks: 2,
          attemptedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        },
      });
    }
  }

  const existingAnnouncements = await prisma.announcement.count({
    where: { courseId: { in: [primaryCourse.id, secondCourse.id] } },
  });

  if (existingAnnouncements === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          courseId: primaryCourse.id,
          authorId: instructor.id,
          title: 'Midterm Answer Scripts & Review Hours',
          content:
            'Graded midterm marks have been published in the Scores portal. Visit Faculty Cabin 204 between 2 PM and 4 PM for script review.',
          priority: 'IMPORTANT',
        },
        {
          courseId: secondCourse.id,
          authorId: instructor.id,
          title: 'Exam Hall Seating & Permitted Materials',
          content:
            'For the upcoming Midterm Examination on Transactions & MVCC, bring your University ID card. No electronic devices permitted.',
          priority: 'URGENT',
        },
      ],
    });
  }

  console.log({
    admin: admin.email,
    instructor: instructor.email,
    student: student.email,
    courses: [primaryCourse.title, secondCourse.title],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
