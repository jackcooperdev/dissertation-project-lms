import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";
import { createAuthMiddleware } from "../../src/middleware/require-auth.js";

describe("auth createAuthMiddleware", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let json: ReturnType<typeof vi.fn>;
  const secret = "test-secret";

  beforeEach(() => {
    json = vi.fn();
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json }) } as any;
    req = { headers: {} };
  });

  it("rejects when bearer token is missing", () => {
    const mw = createAuthMiddleware({ jwtAccessSecret: secret });
    mw(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ message: "Missing bearer token" });
  });

  it("rejects when token is invalid", () => {
    req.headers = { authorization: "Bearer bad.token" };
    const mw = createAuthMiddleware({ jwtAccessSecret: secret });
    mw(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ message: "Invalid or expired token" });
  });

  it("rejects when claims shape is invalid", () => {
    const token = jwt.sign({ sub: "u1", roles: "admin" }, secret);
    req.headers = { authorization: `Bearer ${token}` };
    const mw = createAuthMiddleware({ jwtAccessSecret: secret });
    mw(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ message: "Invalid token claims" });
  });

  it("attaches user and calls next when token is valid", () => {
    const token = jwt.sign(
      { sub: "u1", roles: ["admin"], tv: 3, iss: "issuer", aud: "auth-service" },
      secret
    );
    req.headers = { authorization: `Bearer ${token}` };
    const mw = createAuthMiddleware({
      jwtAccessSecret: secret,
      issuer: "issuer",
      audience: "auth-service",
    });

    mw(req as Request, res as Response, next);

    expect((req as any).user).toEqual({ sub: "u1", roles: ["admin"], tv: 3 });
    expect(next).toHaveBeenCalled();
  });
});
