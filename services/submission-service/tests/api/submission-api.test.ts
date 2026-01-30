// @ts-ignore
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
// @ts-ignore
import jwt from "jsonwebtoken";
import { createApp } from "../../src/api/app.js";
import { newId } from "../helpers/ids.js";

let mongod: MongoMemoryServer;
let app: ReturnType<typeof createApp>;

const SERVICE_SECRET = "test_service_secret";

function makeServiceToken(service = "gateway") {
  return jwt.sign(
    {
      iss: "lms-gateway",
      aud: "submission-service",
      svc: service
    },
    SERVICE_SECRET,
    { expiresIn: "5m" }
  );
}

describe("Submission API (internal service auth)", () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), {
      dbName: "submission_test"
    });

    process.env.SERVICE_JWT_SECRET = SERVICE_SECRET;

    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it("student can create submission", async () => {
    const studentId = newId();
    const assignmentId = newId();

    const token = makeServiceToken();

    const res = await request(app)
      .post(`/?assignmentId=${assignmentId}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", studentId)
      .set("x-user-roles", "student")
      .send({
        files: []
      });

    expect(res.status).toBe(201);
    expect(res.body.student).toBe(studentId);
    expect(res.body.assignment).toBe(assignmentId);
  });

  it("student can fetch own submission", async () => {
    const studentId = newId();
    const assignmentId = newId();
    const token = makeServiceToken();

    await request(app)
      .post(`/?assignmentId=${assignmentId}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", studentId)
      .set("x-user-roles", "student")
      .send({
        files: []
      });

    const res = await request(app)
      .get(`/self?assignmentId=${assignmentId}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", studentId)
      .set("x-user-roles", "student");

    expect(res.status).toBe(200);
    expect(res.body.student).toBe(studentId);
  });

  it("admin can list submissions for assignment", async () => {
    const studentId = newId();
    const assignmentId = newId();
    const token = makeServiceToken();

    await request(app)
      .post(`/?assignmentId=${assignmentId}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", studentId)
      .set("x-user-roles", "student")
      .send({
        files: []
      });

    const res = await request(app)
      .get(`/?assignmentId=${assignmentId}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", newId())
      .set("x-user-roles", "admin");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
  });

  it("instructor can grade submission", async () => {
    const studentId = newId();
    const instructorId = newId();
    const assignmentId = newId();
    const token = makeServiceToken();

    const create = await request(app)
      .post(`/?assignmentId=${assignmentId}`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", studentId)
      .set("x-user-roles", "student")
      .send({
        files: []
      });

    const submissionId = create.body._id;

    const grade = await request(app)
      .put(`/${submissionId}/grade`)
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", instructorId)
      .set("x-user-roles", "instructor")
      .send({
        grade: 85
      });

    expect(grade.status).toBe(200);
  });
});
