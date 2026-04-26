import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import { requireInternalService } from "../../src/security/require-gateway.js";

describe("user requireInternalService", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  const secret = "test-secret";
  const serviceName = "user-service";

  beforeEach(() => {
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json: vi.fn() }) } as any;
    req = { headers: {} };
  });

  it("rejects missing bearer token", () => {
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects invalid service token", () => {
    req.headers = { authorization: "Bearer invalid" };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects missing user context", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName, svc: "gateway" }, secret);
    req.headers = { authorization: `Bearer ${token}` };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("attaches user/service for valid token", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName, svc: "gateway" }, secret);
    req.headers = {
      authorization: `Bearer ${token}`,
      "x-user-id": "user-1",
      "x-user-roles": "admin,instructor",
    };

    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);

    expect((req as any).service).toEqual({ name: "gateway" });
    expect((req as any).user).toEqual({ sub: "user-1", roles: ["admin", "instructor"] });
    expect(next).toHaveBeenCalled();
  });
});
