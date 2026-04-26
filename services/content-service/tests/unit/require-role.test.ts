import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { requireServiceRole } from "../../src/security/require-role.js";

describe("content requireServiceRole", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let json: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    json = vi.fn();
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json }) } as any;
  });

  it("rejects missing user", () => {
    req = {};
    requireServiceRole("admin")(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("rejects disallowed role", () => {
    req = { user: { roles: ["student"] } } as any;
    requireServiceRole("instructor")(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("allows allowed role", () => {
    req = { user: { roles: ["instructor"] } } as any;
    requireServiceRole("instructor")(req as Request, res as Response, next);
    expect(next).toHaveBeenCalled();
  });
});

