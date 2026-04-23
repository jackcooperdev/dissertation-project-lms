// @ts-ignore
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { createApp } from "../../src/api/app.js";
import { connectTestDb, disconnectTestDb } from "../../test-utils/mongo.js";
import { signServiceToken } from "./helpers.js";

const SERVICE_SECRET = "test_service_secret";

describe("Course API", () => {
  let app: ReturnType<typeof createApp>;
  let token: string;
  let userId: string;

  beforeAll(async () => {
    process.env.SERVICE_JWT_SECRET = SERVICE_SECRET;

    await connectTestDb();
    app = createApp();

    token = signServiceToken(SERVICE_SECRET, "course-service");
    userId = new mongoose.Types.ObjectId().toString();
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

  it("rejects requests without gateway token", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(401);
  });

  it("creates a course", async () => {
    const res = await request(app)
      .post("/")
      .set(auth())
      .send({
        title: "API Course",
        description: "Created via API",
        courseCode: "API1"
      });

    expect(res.status).toBe(201);
    expect(res.body.out.course.title).toBe("API Course");
  });

/*  it("returns assigned courses", async () => {
    const res = await request(app)
      .get("/assigned")
      .set(auth());

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.courses)).toBe(true);
  });*/

  it("forbids student from creating course", async () => {
    const res = await request(app)
      .post("/")
      .set(
        auth({
          "x-user-roles": "student"
        })
      )
      .send({
        title: "Blocked",
        description: "Nope",
        courseCode: "NOPE"
      });

    expect(res.status).toBe(403);
  });
});
