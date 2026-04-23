import { describe, it, expect, vi, beforeEach } from "vitest";
import * as jwt from "jsonwebtoken";

const { mockCreateProxyMiddleware, fixRequestBody, setHeader } = vi.hoisted(() => ({
  mockCreateProxyMiddleware: vi.fn((cfg: any) => cfg),
  fixRequestBody: vi.fn(),
  setHeader: vi.fn(),
}));

vi.mock("http-proxy-middleware", () => ({
  createProxyMiddleware: mockCreateProxyMiddleware,
  fixRequestBody,
}));

import { createServiceProxy } from "../../src/proxy.js";

describe("createServiceProxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setHeader.mockReset();
    fixRequestBody.mockReset();
  });

  it("forwards user headers and signs a gateway token", () => {
    const mw = createServiceProxy({
      mountPath: "/api/courses",
      target: "http://course-service",
      rewritePrefix: "/api/courses",
      serviceName: "course-service",
      serviceSecret: "test-secret",
    }) as any;

    expect(mockCreateProxyMiddleware).toHaveBeenCalledTimes(1);

    const proxyReq = { setHeader };
    const req = { user: { sub: "u1", roles: ["student", "instructor"] } };

    mw.on.proxyReq(proxyReq, req);

    expect(setHeader).toHaveBeenCalledWith("X-User-Id", "u1");
    expect(setHeader).toHaveBeenCalledWith("X-User-Roles", "student,instructor");

    const authCall = setHeader.mock.calls.find(([k]) => k === "Authorization");
    expect(authCall).toBeTruthy();

    const token = String(authCall?.[1]).replace("Bearer ", "");
    const decoded = jwt.verify(token, "test-secret") as any;
    expect(decoded.iss).toBe("lms-gateway");
    expect(decoded.aud).toBe("course-service");
    expect(decoded.svc).toBe("gateway");
  });

  it("sends 502 when proxy errors", () => {
    const mw = createServiceProxy({
      mountPath: "/api/courses",
      target: "http://course-service",
      rewritePrefix: "/api/courses",
      serviceName: "course-service",
      serviceSecret: "test-secret",
    }) as any;

    const res = { status: vi.fn().mockReturnValue({ json: vi.fn() }) } as any;

    mw.on.error(new Error("boom"), {}, res);

    expect(res.status).toHaveBeenCalledWith(502);
  });
});