// @ts-ignore
import request from "supertest";
import { describe, it, expect } from "vitest";
import * as jwt from "jsonwebtoken";
import { createApp } from "../../src/api/app.js";

function makeServiceToken(secret: string) {
  return jwt.sign(
    { iss: "lms-gateway", aud: "content-service", svc: "gateway" },
    secret,
    { expiresIn: "5m" }
  );
}

describe("content app api", () => {
  const secret = "content-test-secret";

  process.env.SERVICE_JWT_SECRET = secret;
  process.env.AWS_REGION = "us-east-1";
  process.env.AWS_ACCESS_KEY = "x";
  process.env.AWS_ACCESS_SECRET = "y";
  process.env.S3_BUCKET = "bucket";
  process.env.CLOUDFRONT_DOMAIN = "cdn.example.com";
  process.env.CLOUDFRONT_KEY_PAIR_ID = "kp";
  process.env.AWSS3_PRIVATE_KEY = Buffer.from("dummy-key").toString("base64");

  const app = createApp();

  it("rejects protected route without service token", async () => {
    const res = await request(app).get("/any-file-id");
    expect(res.status).toBe(401);
  });

  it("returns 403 when user role is not allowed by route guard", async () => {
    const token = makeServiceToken(secret);
    const res = await request(app)
      .get("/any-file-id")
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", "u1")
      .set("x-user-roles", "admin");

    expect(res.status).toBe(403);
  });
});
