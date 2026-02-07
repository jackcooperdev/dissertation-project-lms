// @ts-ignore
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { createApp } from "../../src/api/app.js";
import { connectTestDb, disconnectTestDb } from "../../test-utils/mongo.js";
import { signServiceToken } from "./helpers.js";
import { CourseModel } from "../../src/infrastructure/models/Course.js";
import { CategoryModel } from "../../src/infrastructure/models/Category.js";

const SERVICE_SECRET = "test_service_secret";

describe("Module API", () => {
  let app: ReturnType<typeof createApp>;
  let token: string;
  let userId: string;
  let courseId: string;
  let categoryId: string;

  beforeAll(async () => {
    process.env.SERVICE_JWT_SECRET = SERVICE_SECRET;

    await connectTestDb();
    app = createApp();

    token = signServiceToken(SERVICE_SECRET, "course-service");
    userId = new mongoose.Types.ObjectId().toString();

    const course = await CourseModel.create({
      _id: new mongoose.Types.ObjectId(),
      title: "API Course",
      description: "Desc",
      internalIdent: "INTERNAL",
      courseCode: "API1",
      joinCode: "JOIN99",
      owner: userId,
      hideFromGlobal: false,
      joinFromCode: true
    });

    courseId = course._id.toString();

    const cat = await CategoryModel.create({
      _id: new mongoose.Types.ObjectId(),
      title: "Week 1",
      course: courseId
    });

    categoryId = cat._id.toString();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  function auth(headers: any = {}) {
    return {
      Authorization: `Bearer ${token}`,
      "x-user-id": userId,
      "x-user-roles": "instructor",
      ...headers
    };
  }

  it("rejects missing gateway token", async () => {
    const res = await request(app).get(`/${courseId}`);
    expect(res.status).toBe(401);
  });

  it("creates a category", async () => {
    const res = await request(app)
      .post("/module/category")
      .set(auth())
      .send({
        course: courseId,
        title: "Week 2"
      });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe("Week 2");
  });

  it("creates a module", async () => {
    const res = await request(app)
      .post("/module")
      .set(auth())
      .send({
        title: "Intro",
        pageContent: "Hello",
        category: categoryId,
        course: courseId
      });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe("Intro");
  });

  it("returns modules by course", async () => {
    const res = await request(app)
      .get(`/module/${courseId}`)
      .set(auth());

    expect(res.status).toBe(200);
    console.log(res.body)
    expect(Array.isArray(res.body.cats)).toBe(true);
  });

  it("blocks student from creating module", async () => {
    const res = await request(app)
      .post("/")
      .set(
        auth({
          "x-user-roles": "student"
        })
      )
      .send({
        title: "Blocked",
        pageContent: "Nope",
        category: categoryId,
        course: courseId
      });

    expect(res.status).toBe(403);
  });
});
