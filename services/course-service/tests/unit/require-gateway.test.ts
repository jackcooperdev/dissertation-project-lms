import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import { requireInternalService } from "../../src/security/require-gateway.js";

describe("course requireInternalService", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  const secret = "test-secret";
  const serviceName = "course-service";

  beforeEach(() => {
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json: vi.fn() }) } as any;
    req = { headers: {} };
  });

  it("rejects when bearer token is missing", () => {
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects when user context is missing", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName }, secret);
    req.headers = { authorization: `Bearer ${token}` };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("accepts valid token and context", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName, svc: "gateway" }, secret);
    req.headers = {
      authorization: `Bearer ${token}`,
      "x-user-id": "u1",
      "x-user-roles": "admin",
    };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect((req as any).user.sub).toBe("u1");
    expect(next).toHaveBeenCalled();
  });
});
