// @ts-ignore
import request from "supertest";
import { describe, it, expect } from "vitest";
import * as jwt from "jsonwebtoken";
import { createApp } from "../../src/api/app.js";

function makeServiceToken(secret: string) {
  return jwt.sign(
    { iss: "lms-gateway", aud: "notification-service", svc: "gateway" },
    secret,
    { expiresIn: "5m" }
  );
}

describe("notification app api", () => {
  const secret = "notification-test-secret";
  process.env.SERVICE_JWT_SECRET = secret;

  const app = createApp();

  it("rejects /health without gateway token", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(401);
  });

  it("returns ok for /health with valid gateway token", async () => {
    const token = makeServiceToken(secret);

    const res = await request(app)
      .get("/health")
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", "u1")
      .set("x-user-roles", "admin");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
