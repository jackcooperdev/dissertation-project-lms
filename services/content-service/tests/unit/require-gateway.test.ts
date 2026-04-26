  import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import { requireInternalService } from "../../src/security/require-gateway.js";

describe("content requireInternalService", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let json: ReturnType<typeof vi.fn>;
  const secret = "test-secret";
  const serviceName = "content-service";

  beforeEach(() => {
    json = vi.fn();
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json }) } as any;
    req = { headers: {} };
  });

  it("rejects missing bearer token", () => {
    const mw = requireInternalService({ serviceSecret: secret, serviceName });
    mw(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ message: "Missing service token" });
  });

  it("rejects invalid token", () => {
    req.headers = { authorization: "Bearer bad" };
    const mw = requireInternalService({ serviceSecret: secret, serviceName });
    mw(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("rejects missing user context", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName }, secret);
    req.headers = { authorization: `Bearer ${token}` };
    const mw = requireInternalService({ serviceSecret: secret, serviceName });
    mw(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ message: "Missing user context" });
  });

  it("attaches service and user for valid token", () => {
    const token = jwt.sign({ iss: "lms-gateway", aud: serviceName, svc: "gateway" }, secret);
    req.headers = {
      authorization: `Bearer ${token}`,
      "x-user-id": "u1",
      "x-user-roles": "admin,instructor",
    };
    const mw = requireInternalService({ serviceSecret: secret, serviceName });
    mw(req as Request, res as Response, next);

    expect((req as any).service).toEqual({ name: "gateway" });
    expect((req as any).user).toEqual({ sub: "u1", roles: ["admin", "instructor"] });
    expect(next).toHaveBeenCalled();
  });
});
