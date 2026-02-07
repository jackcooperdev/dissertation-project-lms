import { describe, it, expect } from "vitest";
import { requireRole } from "../../src/middleware/require-role.js";
function mockReq(user) {
    return { user };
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
        expect(res.statusCode).toBe(403);
    });
});
//# sourceMappingURL=require-role.test.js.map