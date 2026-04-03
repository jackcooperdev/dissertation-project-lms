// @ts-ignore
import request from "supertest";
import { describe, it, expect } from "vitest";
import * as jwt from "jsonwebtoken";
import { createApp } from "../../src/api/app.js";

function makeServiceToken(secret: string) {
  return jwt.sign(
    { iss: "lms-gateway", aud: "user-service", svc: "gateway" },
    secret,
    { expiresIn: "5m" }
  );
}

describe("user app api", () => {
  const secret = "user-test-secret";
  process.env.SERVICE_JWT_SECRET = secret;

  const app = createApp();

  it("rejects /health without service token", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(401);
  });

  it("returns ok for /health with valid service token", async () => {
    const token = makeServiceToken(secret);

    const res = await request(app)
      .get("/health")
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", "u1")
      .set("x-user-roles", "student");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
