import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import { requireInternalService } from "../../src/security/require-gateway.js";

describe("notification requireInternalService", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  const secret = "test-secret";
  const serviceName = "notification-service";

  beforeEach(() => {
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json: vi.fn() }) } as any;
    req = { headers: {} };
  });

  it("returns 401 for missing bearer", () => {
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 401 for invalid token", () => {
    req.headers = { authorization: "Bearer bad" };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("returns 401 for missing user context", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName }, secret);
    req.headers = { authorization: `Bearer ${token}` };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("attaches user and service with valid context", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName, svc: "gateway" }, secret);
    req.headers = {
      authorization: `Bearer ${token}`,
      "x-user-id": "u1",
      "x-user-roles": "admin",
    };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect((req as any).user).toEqual({ sub: "u1", roles: ["admin"] });
    expect(next).toHaveBeenCalled();
  });
});
