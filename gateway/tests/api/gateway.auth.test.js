import request from "supertest";
import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { createGatewayApp } from "../../src/app.js";
describe("Gateway Auth Boundary", () => {
    const secret = "test_secret";
    const app = createGatewayApp({
        authServiceUrl: "http://127.0.0.1:59999",
        jwtAccessSecret: secret
    });
    it("rejects protected route without token", async () => {
        const res = await request(app).get("/api/courses");
        expect(res.status).toBe(401);
    });
    it("rejects student role for instructor route", async () => {
        const token = jwt.sign({ sub: "1", roles: ["student"] }, secret);
        const res = await request(app)
            .get("/api/courses")
            .set("Authorization", `Bearer ${token}`);
        expect(res.status).toBe(403);
    });
    it("allows instructor role", async () => {
        const token = jwt.sign({ sub: "1", roles: ["instructor"] }, secret);
        const res = await request(app)
            .get("/api/courses")
            .set("Authorization", `Bearer ${token}`);
        // Will fail to reach service → 502 from proxy
        expect(res.status).toBe(502);
    });
});
//# sourceMappingURL=gateway.auth.test.js.map