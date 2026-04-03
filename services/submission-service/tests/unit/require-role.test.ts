import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { requireServiceRole } from "../../src/security/require-role.js";

describe("submission requireServiceRole", () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    next = vi.fn();
    res = { status: vi.fn().mockReturnValue({ json: vi.fn() }) } as any;
  });

  it("rejects missing user", () => {
    req = {};
    requireServiceRole("admin")(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("rejects unauthorized role", () => {
    req = { user: { roles: ["student"] } } as any;
    requireServiceRole("instructor")(req as Request, res as Response, next);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("allows matching role", () => {
    req = { user: { roles: ["instructor"] } } as any;
    requireServiceRole("instructor")(req as Request, res as Response, next);
    expect(next).toHaveBeenCalled();
  });
});

