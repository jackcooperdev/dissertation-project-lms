import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { requireServiceRole } from "../../src/security/require-role.js";

describe("auth requireServiceRole", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let json: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    json = vi.fn();
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json }) } as any;
  });

  it("rejects when user is missing", () => {
    req = {};
    requireServiceRole("admin")(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({ message: "Forbidden" });
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects when roles is not an array", () => {
    req = { user: { roles: "admin" } } as any;
    requireServiceRole("admin")(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects when role is not allowed", () => {
    req = { user: { roles: ["student"] } } as any;
    requireServiceRole("admin", "instructor")(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("calls next when role is allowed", () => {
    req = { user: { roles: ["student", "admin"] } } as any;
    requireServiceRole("admin")(req as Request, res as Response, next);
    expect(next).toHaveBeenCalled();
  });
});

