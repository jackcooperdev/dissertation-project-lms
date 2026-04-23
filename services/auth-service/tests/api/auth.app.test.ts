// @ts-ignore
import request from "supertest";
import { describe, it, expect } from "vitest";
import { createApp } from "../../src/api/app.js";

describe("auth app api", () => {
  const app = createApp({
    jwtAccessSecret: "test-access",
    jwtRefreshSecret: "test-refresh",
  });

  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('ok',true);
  });

  it("POST /login returns 400 for invalid request body", async () => {
    const res = await request(app).post("/login").send({});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid request" });
  });
});
