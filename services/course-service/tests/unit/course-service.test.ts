import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { CourseService } from "../../src/application/course-service.js";
import { connectTestDb, disconnectTestDb } from "../../test-utils/mongo.js";
import { CourseModel } from "../../src/infrastructure/models/Course.js";

describe("CourseService (unit)", () => {
  let service: CourseService;
  const userId = new mongoose.Types.ObjectId().toString();

  beforeAll(async () => {
    await connectTestDb();
    service = new CourseService();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  it("generateRandomCode returns uppercase alphanumeric code", () => {
    const code = service.generateRandomCode(6);

    expect(code).toHaveLength(6);
    expect(code).toMatch(/^[A-Z0-9]+$/);
  });

  it("createCourse creates course and default module", async () => {
    // @ts-ignore
    const result = await service.createCourse(
      "Test Course",
      "Desc",
      "CSC3002",
      userId
    );

    const course = await CourseModel.findById(result.course._id);

    expect(course).toBeTruthy();
    expect(course?.owner.toString()).toBe(userId);
    expect(course?.joinCode).toHaveLength(6);
  });

  it("getCourses(all) returns public courses", async () => {
    const res = await service.getCourses("all", userId, null);
    expect(res.courses.length).toBeGreaterThan(0);
  });

  it("editCourse rejects non-owner", async () => {
    // @ts-ignore
    const { course } = await service.createCourse(
      "Private",
      "Desc",
      "PRIV1",
      userId
    );

    const otherUser = new mongoose.Types.ObjectId().toString();

    await expect(
      service.editCourse(course._id, "Hack", undefined, undefined, otherUser)
    ).rejects.toThrow("NO_PERMISSION");
  });

  it("joinCourseByCode adds student to course", async () => {
    const { course } = await service.createCourse(
      "Joinable",
      "Desc",
      "JOIN1",
      userId,
        {}
    );

    const studentId = new mongoose.Types.ObjectId().toString();

    await service.joinCourseByCode(course.joinCode, studentId, "student");

    const updated = await CourseModel.findById(course._id);
    console.log(updated?.students.map(Object))
    expect(updated.students.length).toBe(1);
  });
});
