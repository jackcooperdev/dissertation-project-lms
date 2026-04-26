import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { SubmissionService } from "../../src/application/submission-service.js";
import { newId } from "../helpers/ids.js";

let mongod: MongoMemoryServer;
const service = new SubmissionService();

describe("SubmissionService", () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), {
      dbName: "submission_unit"
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it("creates a submission", async () => {
    const studentId = newId();
    const assignmentId = newId();

    const sub = await service.createSubmission(
      [],
      assignmentId,
      studentId
    );

    expect(sub.student.toString()).toBe(studentId);
    expect(sub.assignment.toString()).toBe(assignmentId);
  });

  it("grades a submission", async () => {
    const studentId = newId();
    const assignmentId = newId();

    const sub = await service.createSubmission(
      [],
      assignmentId,
      studentId
    );

    await service.gradeAssignment(sub._id, 92);

    const found = await mongoose
      .model("Submission")
      .findById(sub._id);
    //@ts-ignore
    expect(found?.graded).toBe(true);
    //@ts-ignore
    expect(found?.grade).toBe(92);
  });
});
