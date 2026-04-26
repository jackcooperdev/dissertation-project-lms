// @ts-ignore
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
// @ts-ignore
import jwt from "jsonwebtoken";
import { createApp } from "../../src/api/app.js";
import { newId } from "../helpers/ids.js";

let mongod: MongoMemoryServer;
let app: ReturnType<typeof createApp>;

const SERVICE_SECRET = "assignment_test_secret";
const owner = newId();

function makeServiceToken() {
  return jwt.sign(
    {
      iss: "lms-gateway",
      aud: "assignment-service",
      svc: "gateway"
    },
    SERVICE_SECRET,
    { expiresIn: "5m" }
  );
}

describe("Assignment API (internal service auth)", () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), {
      dbName: "assignment_api"
    });

    process.env.SERVICE_JWT_SECRET = SERVICE_SECRET;
    process.env.SVC_COURSE_URL = "http://course-service";
    process.env.SVC_SUBMISSION_URL = "http://submission-service";

    // Mock internal services
    global.fetch = vi.fn(async (url: any) => {

      // Course service
      if (String(url).includes("course-service")) {
        return {
          ok: true,
          json: async () => ({
            _id: newId(),
            owner: owner,
            instructors: [owner]
          })
        } as any;
      }

      // Submission service
      if (String(url).includes("submission-service")) {
        return {
          ok: true,
          json: async () => ({ _id: newId() })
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
    vi.restoreAllMocks();
  });

  it("instructor can create assignment", async () => {
    const token = makeServiceToken();
    const courseId = newId();

    const unlockAt = Date.now();
    const dueDate = unlockAt + 100000;

    const res = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", owner)
      .set("x-user-roles", "instructor")
      .send({
        course: courseId,
        title: "Assignment 1",
        description: "Desc",
        unlockAt,
        dueDate,
        content: "Body",
        submissionMetaData: {},
        maxMarks: 100
      });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe("Assignment 1");
  });

  it("student can list assignments and see submitted flag", async () => {
    const token = makeServiceToken();
    const courseId = newId();

    const res = await request(app)
      .get(`/?courseId=${courseId}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", "student-1")
      .set("x-user-roles", "student");

    expect(res.status).toBe(200);
    console.log(res.body)
    expect(Array.isArray(res.body.assignments)).toBe(true);
  });

  it("can fetch single assignment", async () => {
    const token = makeServiceToken();
    const courseId = newId();

    const unlockAt = Date.now();
    const dueDate = unlockAt + 100000;

    const create = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", owner)
      .set("x-user-roles", "instructor")
      .send({
        course: courseId,
        title: "Assignment X",
        description: "Desc",
        unlockAt,
        dueDate,
        content: "Body",
        maxMarks: 100
      });

    const id = create.body._id;

    const res = await request(app)
      .get(`/?assignmentId=${id}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", "student-1")
      .set("x-user-roles", "student");

    expect(res.status).toBe(200);
    expect(res.body.assignment._id).toBe(id);
  });

  it("instructor can update assignment content", async () => {
    const token = makeServiceToken();
    const courseId = newId();

    const unlockAt = Date.now();
    const dueDate = unlockAt + 100000;

    const create = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", owner)
      .set("x-user-roles", "instructor")
      .send({
        course: courseId,
        title: "Assignment Edit",
        description: "Desc",
        unlockAt,
        dueDate,
        content: "Body",
        maxMarks: 100
      });

    const id = create.body._id;

    const res = await request(app)
      .put(`/${id}/content`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", owner)
      .set("x-user-roles", "instructor")
      .send({
        pageContent: "Updated content"
      });

    expect(res.status).toBe(200);
  });
});
