import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { createAuthMiddleware } from "../../src/middleware/require-auth.js";
function mockReq(headers = {}) {
    return { headers };
}
function mockRes() {
    return {
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.payload = payload;
            return this;
        }
    };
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
        expect(req.user.roles).toContain("student");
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
        expect(res.statusCode).toBe(401);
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
        expect(res.statusCode).toBe(401);
    });
});
//# sourceMappingURL=require-auth.test.js.map