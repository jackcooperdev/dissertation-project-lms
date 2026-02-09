import { describe, it, expect } from "vitest";
// @ts-ignore
import request from "supertest";
// @ts-ignore
import jwt from "jsonwebtoken";
import { createApp } from "../../src/api/app";

const SERVICE_SECRET = "test-secret";

function serviceToken() {
  return jwt.sign(
    {
      iss: "lms-gateway",
      aud: "localization-service",
      svc: "course-service"
    },
    SERVICE_SECRET,
    { expiresIn: "5m" }
  );
}

describe("Localization API (internal)", () => {
  it("translates text", async () => {
    const app = createApp();

    const res = await request(app)
      .post("/translate")
      .set("Authorization", `Bearer ${serviceToken()}`)
      .set("x-user-id", "507f1f77bcf86cd799439011")
      .set("x-user-roles", "student")
      .send({
        text: "Hello",
        targetLang: "fr"
      });

    expect(res.status).toBe(200);
    expect(res.body.text).toContain("Hello");
    expect(res.body.language).toBe("fr");
  });

  it("rejects missing service token", async () => {
    const app = createApp();

    const res = await request(app)
      .post("/translate")
      .send({ text: "Hello", targetLang: "fr" });

    expect(res.status).toBe(401);
  });
});
