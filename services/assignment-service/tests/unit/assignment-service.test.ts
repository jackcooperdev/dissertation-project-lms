import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { AssignmentService } from "../../src/application/assignment-service.js";
import { newId } from "../helpers/ids.js";

let mongod: MongoMemoryServer;
const service = new AssignmentService();
const owner = newId();

describe("AssignmentService", () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), {
      dbName: "assignment_unit"
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it("creates assignment when user is owner", async () => {
    const course = {
      _id: newId(),
      owner: owner,
      instructors: []
    };

    const assignment = await service.createAssignment(
      course,
      "Title",
      "Desc",
      Date.now() + 10000,
      100,
      "Content",
      Date.now(),
      {},
      owner,
      "submission",
      0
    );

    expect(assignment.title).toBe("Title");
    expect(assignment.createdBy.toString()).toBe(owner);
  });

  it("rejects unauthorized user", async () => {
    const course = {
      _id: newId(),
      owner: owner,
      instructors: []
    };

    await expect(
      service.createAssignment(
        course,
        "Title",
        "Desc",
        Date.now() + 10000,
        100,
        "Content",
        Date.now(),
        {},
        "student-1",
        "submission",
        0
      )
    ).rejects.toThrow("NOT_AUTHORIZED");
  });

  it("updates assignment content", async () => {
    const course = {
      _id: newId(),
      owner: owner,
      instructors: []
    };

    const assignment = await service.createAssignment(
      course,
      "Update Test",
      "Old",
      Date.now() + 10000,
      100,
      "Body",
      Date.now(),
      {},
      owner,
      "submission",
      0
    );

    await service.updateAssignmentData(assignment._id, "New Content");

    const found = await mongoose
      .model("Assignment")
      .findById(assignment._id);

    // @ts-ignore
      expect(found?.description).toBe("New Content");
  });
});
