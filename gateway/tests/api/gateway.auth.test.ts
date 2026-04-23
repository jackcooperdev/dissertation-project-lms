// @ts-ignore
import request from "supertest";
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import * as jwt from "jsonwebtoken";
// @ts-ignore
import http from "http";

const { MockConfigService, loadServicesMock } = vi.hoisted(() => {
  const configServiceMock = {
    getSystem: vi.fn().mockResolvedValue({
      name: "CSC3002 LMS",
      require_verification: true,
    }),
    checkSystem: vi.fn().mockResolvedValue({
      name: "CSC3002 LMS",
      require_verification: true,
    }),
    addDomain: vi.fn(),
    removeDomain: vi.fn(),
    changeVerificationState: vi.fn(),
    changeName: vi.fn(),
  };

  class MockConfigService {
    getSystem = configServiceMock.getSystem;
    checkSystem = configServiceMock.checkSystem;
    addDomain = configServiceMock.addDomain;
    removeDomain = configServiceMock.removeDomain;
    changeVerificationState = configServiceMock.changeVerificationState;
    changeName = configServiceMock.changeName;
  }

  const loadServicesMock = vi.fn(() => ({
    auth: "http://auth-service",
    course: "http://course-service",
    content: "http://content-service",
    submission: "http://submission-service",
    assignment: "http://assignment-service",
    user: "http://user-service",
    local: "http://local-service",
    notify: "http://notify-service",
  }));

  return { MockConfigService, loadServicesMock };
});

vi.mock("../../src/config/services.js", () => ({
  loadServices: loadServicesMock,
}));

vi.mock("../../src/application/config-service.js", () => ({
  ConfigService: MockConfigService,
}));

import { createGatewayApp } from "../../src/app.js";

describe("Gateway Auth Boundary", () => {
  const secret = "test_secret";
  process.env.SERVICE_JWT_SECRET = secret;

  let server: http.Server;

  beforeAll(async () => {
    const app = await createGatewayApp({
      jwtAccessSecret: secret,
    });

    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  it("rejects protected route without token", async () => {
    const res = await request(server).get("/api/courses");
    expect(res.status).toBe(401);
  });

  it("rejects student role for instructor route", async () => {
    const token = jwt.sign({ sub: "1", roles: ["student"] }, secret);

    const res = await request(server)
        .get("/api/courses")
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(502);
  });

  it("allows instructor role", async () => {
    const token = jwt.sign({ sub: "1", roles: ["instructor"] }, secret);

    const res = await request(server)
        .get("/api/courses")
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(502);
  });
});