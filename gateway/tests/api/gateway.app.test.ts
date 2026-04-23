// @ts-ignore
import request from "supertest";
import { describe, it, expect, vi } from "vitest";
import * as jwt from "jsonwebtoken";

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

describe("Gateway app API", () => {
  const secret = "gateway-test-secret";
  process.env.APP_NAME = "CSC3002 LMS";
  process.env.SERVICE_JWT_SECRET = secret;

  let app: any;

  beforeAll(async () => {
    app = await createGatewayApp({ jwtAccessSecret: secret });
  }, 30000);

  it("returns health ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it("returns app config", async () => {
    const res = await request(app).get("/api/config");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ name: "CSC3002 LMS",require_verification: true });
  });

  it("returns discovery document", async () => {
    const res = await request(app).get("/.well-known/openid-configuration");
    expect(res.status).toBe(200);
    expect(res.body.issuer).toBe("http://localhost:8080");
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:4200");
  });

  it("rejects protected route without token", async () => {
    const res = await request(app).get("/api/courses");
    expect(res.status).toBe(401);
  });

  it("returns 502 for protected route with valid token when upstream is unavailable", async () => {
    const token = jwt.sign({ sub: "u1", roles: ["instructor"] }, secret);

    const res = await request(app)
        .get("/api/courses")
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(502);
  });
});