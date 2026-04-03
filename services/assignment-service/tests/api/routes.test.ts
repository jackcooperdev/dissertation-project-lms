import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
// @ts-ignore
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
// @ts-ignore
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/api/app'
import { AssignmentModel } from '../../src/infrastructure/models/Assignment';
import { QuestionModel } from '../../src/infrastructure/models/Question';

let mongod: MongoMemoryServer;
let app: ReturnType<typeof createApp>;
const SERVICE_SECRET = 'test-secret';
const userId = new mongoose.Types.ObjectId();
const courseId = new mongoose.Types.ObjectId();

function createServiceToken() {
  return jwt.sign(
    {
      iss: 'lms-gateway',
      aud: 'assignment-service',
      svc: 'gateway',
    },
    SERVICE_SECRET,
    { expiresIn: '60s' }
  );
}

function createHeaders(roles: string[] = ['instructor']) {
  const token = createServiceToken();
  return {
    Authorization: `Bearer ${token}`,
    'x-user-id': userId.toString(),
    'x-user-roles': roles.join(','),
    'Content-Type': 'application/json',
  };
}

describe('Assignment API Integration Tests', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), {
      dbName: 'assignment_api_test',
    });

    process.env.SERVICE_JWT_SECRET = SERVICE_SECRET;
    process.env.SVC_COURSE_URL = 'http://course-service';
    process.env.SVC_SUBMISSION_URL = 'http://submission-service';
    process.env.SVC_TRANSLATE_URL = 'http://translate-service';

    // Mock global fetch for internal service calls
    global.fetch = vi.fn(async (url: any) => {
      const urlStr = String(url);

      if (urlStr.includes('course-service')) {
        return {
          ok: true,
          json: async () => ({
            _id: courseId,
            owner: userId,
            instructors: [userId.toString()],
          }),
        } as any;
      }

      if (urlStr.includes('submission-service')) {
        return {
          ok: true,
          json: async () => ({
            submission: null,
            submissions: [],
            course: { students: [] },
          }),
        } as any;
      }

      if (urlStr.includes('translate-service')) {
        return {
          ok: true,
          json: async () => ({ text: 'translated content' }),
        } as any;
      }

      return { ok: false } as any;
    });

    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
    vi.clearAllMocks();
  });

  describe('GET /health', () => {
    it('should return health check', async () => {
      const res = await request(app)
        .get('/health')
        .set(createHeaders());

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ok: true });
    });
  });

  describe('POST / (create assignment)', () => {
    it('should reject request without valid service token', async () => {
      const res = await request(app)
        .post('/')
        .set('Authorization', 'Bearer invalid-token')
        .send({ title: 'Test', course: courseId });

      expect(res.status).toBe(409);
    });

    it('should reject student role', async () => {
      const res = await request(app)
        .post('/')
        .set(createHeaders(['student']))
        .send({
          course: courseId,
          title: 'Test Assignment',
          description: 'Description',
          dueDate: new Date(Date.now() + 86400000),
          type: 'submission',
        });

      expect(res.status).toBe(403);
    });

    it('should create submission assignment', async () => {
      const dueDate = new Date(Date.now() + 86400000);

      const res = await request(app)
        .post('/')
        .set(createHeaders(['instructor']))
        .send({
          course: courseId,
          title: 'Test Assignment',
          description: btoa('Test description'),
          dueDate,
          type: 'submission',
          timeLimit: 0,
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Test Assignment');
      expect(res.body.type).toBe('submission');
    });

    it('should create quiz with timeLimit', async () => {
      const dueDate = new Date(Date.now() + 86400000);

      const res = await request(app)
        .post('/')
        .set(createHeaders(['instructor']))
        .send({
          course: courseId,
          title: 'Test Quiz',
          description: btoa('Quiz'),
          dueDate,
          type: 'quiz',
          timeLimit: 3600000,
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Test Quiz');
      expect(res.body.type).toBe('quiz');
      expect(res.body.timeLimit).toBe(3600000);
    });
  });

  describe('GET / (list assignments)', () => {
    let assignmentId: string;

    beforeAll(async () => {
      const assignment = new AssignmentModel({
        title: 'Test Assignment',
        course: courseId,
        createdBy: userId,
        dueDate: new Date(Date.now() + 86400000),
        type: 'submission',
        locked: true,
      });
      await assignment.save();
      assignmentId = assignment._id.toString();
    });

    it('should list assignments for courseId', async () => {
      const res = await request(app)
        .get('/')
        .query({ courseId: courseId.toString() })
        .set(createHeaders(['instructor']));

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.assignments)).toBe(true);
      expect(Array.isArray(res.body.quizzes)).toBe(true);
    });

    it('should return 400 when internal service fails', async () => {
      global.fetch = vi.fn().mockResolvedValue({ ok: false } as any);

      const res = await request(app)
        .get('/')
        .query({ assignmentId })
        .set(createHeaders(['student']));

      expect(res.status).toBe(400);
    });
  });

  describe('POST /quiz (add question)', () => {
    let quizId: string;

    beforeAll(async () => {
      const quiz = new AssignmentModel({
        title: 'Test Quiz',
        course: courseId,
        createdBy: userId,
        type: 'quiz',
        locked: false,
      });
      await quiz.save();
      quizId = quiz._id.toString();
    });

    it('should reject non-instructor', async () => {
      const res = await request(app)
        .post('/quiz')
        .set(createHeaders(['student']))
        .send({ type: 'mcq', id: quizId });

      expect(res.status).toBe(403);
    });

    it('should add MCQ question', async () => {
      const res = await request(app)
        .post('/quiz')
        .set(createHeaders(['instructor']))
        .send({
          type: 'mcq',
          id: quizId,
          question: 'What is 2+2?',
          marks: 5,
          answers: ['3', '4', '5'],
          answerIdx: 1,
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('added');

      const questions = await QuestionModel.find({ quizId });
      expect(questions.length).toBe(1);
      expect(questions[0].type).toBe('mcq');
    });

    it('should add short answer question', async () => {
      const res = await request(app)
        .post('/quiz')
        .set(createHeaders(['instructor']))
        .send({
          type: 'short',
          id: quizId,
          question: 'Explain gravity',
          marks: 10,
          short_answers: ['force', 'attraction'],
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('added');

      const questions = await QuestionModel.find({ quizId });
      const shortQuestion = questions.find((q) => q.type === 'short');
      expect(shortQuestion).toBeDefined();
    });
  });

  describe('PUT /quiz/:id/content (update assignment content)', () => {
    let assignmentId: string;

    beforeAll(async () => {
      const assignment = new AssignmentModel({
        title: 'Content Test',
        course: courseId,
        createdBy: userId,
        description: btoa('original'),
        type: 'submission',
      });
      await assignment.save();
      assignmentId = assignment._id.toString();
    });

    it('should reject non-instructor', async () => {
      const res = await request(app)
        .put(`/${assignmentId}/content`)
        .set(createHeaders(['student']))
        .send({ pageContent: btoa('new content') });

      expect(res.status).toBe(403);
    });

    it('should update assignment content', async () => {
      const res = await request(app)
        .put(`/${assignmentId}/content`)
        .set(createHeaders(['instructor']))
        .send({ pageContent: btoa('updated content') });

      expect(res.status).toBe(200);

      const updated = await AssignmentModel.findById(assignmentId);
      expect(updated?.description).toBe(btoa('updated content'));
    });
  });

  describe('POST /quiz/lock (lock quiz)', () => {
    let quizId: string;

    beforeAll(async () => {
      const quiz = new AssignmentModel({
        title: 'Lockable Quiz',
        course: courseId,
        createdBy: userId,
        type: 'quiz',
        locked: false,
      });
      await quiz.save();
      quizId = quiz._id.toString();
    });

    it('should lock a quiz', async () => {
      const res = await request(app)
        .post('/quiz/lock')
        .set(createHeaders(['instructor']))
        .send({ quizId });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('quiz locked');

      const quiz = await AssignmentModel.findById(quizId);
      expect(quiz?.locked).toBe(true);
    });

    it('should return 500 when trying to lock already locked quiz', async () => {
      const res = await request(app)
        .post('/quiz/lock')
        .set(createHeaders(['instructor']))
        .send({ quizId });

      expect(res.status).toBe(500);
    });
  });
});

