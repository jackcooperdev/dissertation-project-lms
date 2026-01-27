import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { createAuthMiddleware } from "../../src/middleware/require-auth.js";

function mockReq(headers: any = {}) {
  return { headers } as any;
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

describe("requireAuth middleware", () => {
  const secret = "test_secret";

  it("allows valid JWT", () => {
    const token = jwt.sign({ sub: "1", roles: ["student"] }, secret);

    const req = mockReq({
      authorization: `Bearer ${token}`
    });
    const res = mockRes();
    let nextCalled = false;

    const mw = createAuthMiddleware({ jwtAccessSecret: secret });
    mw(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect((req as any).user.roles).toContain("student");
  });

  it("rejects missing token", () => {
    const req = mockReq();
    const res = mockRes();
    let nextCalled = false;

    const mw = createAuthMiddleware({ jwtAccessSecret: secret });
    mw(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(false);
    expect((res as any).statusCode).toBe(401);
  });

  it("rejects invalid token", () => {
    const req = mockReq({
      authorization: "Bearer badtoken"
    });
    const res = mockRes();
    let nextCalled = false;

    const mw = createAuthMiddleware({ jwtAccessSecret: secret });
    mw(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(false);
    expect((res as any).statusCode).toBe(401);
  });
});
