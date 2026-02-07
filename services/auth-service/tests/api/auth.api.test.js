import request from "supertest";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { createApp } from "../../src/api/app.js";
let mongod;
describe("Auth API (Passport)", () => {
    let app;
    beforeAll(async () => {
        mongod = await MongoMemoryServer.create();
        await mongoose.connect(mongod.getUri(), { dbName: "auth_test_db" });
        app = createApp({
            jwtAccessSecret: "test_access",
            jwtRefreshSecret: "test_refresh",
            exposeVerifyToken: true
        });
    });
    afterAll(async () => {
        await mongoose.disconnect();
        await mongod.stop();
    });
    it("register → verify → login returns tokens", async () => {
        const reg = await request(app)
            .post("/register")
            .send({ email: "a@b.com", password: "Strong1!" });
        expect(reg.status).toBe(201);
        const token = reg.body.verifyToken;
        expect(token).toBeTruthy();
        const verify = await request(app)
            .post("/verify")
            .send({ token });
        expect(verify.status).toBe(200);
        const login = await request(app)
            .post("/login")
            .send({ email: "a@b.com", password: "Strong1!" });
        expect(login.status).toBe(200);
        expect(login.body.accessToken).toBeTruthy();
        expect(login.body.refreshToken).toBeTruthy();
    });
    it("rejects login if not verified", async () => {
        await request(app)
            .post("/register")
            .send({ email: "b@b.com", password: "Strong1!" });
        const login = await request(app)
            .post("/login")
            .send({ email: "b@b.com", password: "Strong1!" });
        expect(login.status).toBe(401);
    });
});
//# sourceMappingURL=auth.api.test.js.map