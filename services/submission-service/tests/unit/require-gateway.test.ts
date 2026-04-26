import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import { requireInternalService } from "../../src/security/require-gateway.js";

describe("submission requireInternalService", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  const secret = "test-secret";
  const serviceName = "submission-service";

  beforeEach(() => {
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json: vi.fn() }) } as any;
    req = { headers: {} };
  });

  it("rejects missing token", () => {
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects invalid token", () => {
    req.headers = { authorization: "Bearer bad" };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects missing user id", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName }, secret);
    req.headers = { authorization: `Bearer ${token}` };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("allows valid gateway token", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName, svc: "gateway" }, secret);
    req.headers = {
      authorization: `Bearer ${token}`,
      "x-user-id": "u1",
      "x-user-roles": "student,instructor",
    };
    requireInternalService({ serviceSecret: secret, serviceName })(req as Request, res as Response, next);
    expect((req as any).user.roles).toEqual(["student", "instructor"]);
    expect(next).toHaveBeenCalled();
  });
});
