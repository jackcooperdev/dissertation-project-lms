import { describe, it, expect } from "vitest";
import { requireRole } from "../../src/middleware/require-role.js";

function mockReq(user?: any) {
  return { user } as any;
}
function mockRes() {
  return {
    status(code: number) {
      (this as any).statusCode = code;
      return this;
    },
    json(payload: any) {
      (this as any).payload = payload;
      return this;
    }
  } as any;
}

describe("requireRole middleware", () => {
  it("allows user with required role", () => {
    const req = mockReq({ roles: ["instructor"] });
    const res = mockRes();
    let nextCalled = false;

    const mw = requireRole("instructor", "admin");
    mw(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
  });

  it("rejects user without role", () => {
    const req = mockReq({ roles: ["student"] });
    const res = mockRes();
    let nextCalled = false;

    const mw = requireRole("instructor");
    mw(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(false);
    expect((res as any).statusCode).toBe(403);
  });
});
