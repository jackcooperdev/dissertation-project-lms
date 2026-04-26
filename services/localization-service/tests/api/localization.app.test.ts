// @ts-ignore
import request from "supertest";
import { describe, it, expect, vi } from "vitest";
import * as jwt from "jsonwebtoken";
import { createApp } from "../../src/api/app.js";

describe("localization app api", () => {
    const secret = "localization-test-secret";
    process.env.SERVICE_JWT_SECRET = secret;

    const app = createApp({
        localizationService: {
            translate: vi.fn().mockResolvedValue({
                text: "encoded-result",
                language: "fr",
                cached: false,
            }),
        } as any,
    });

    function makeServiceToken() {
        return jwt.sign(
            { iss: "lms-gateway", aud: "localization-service", svc: "gateway" },
            secret,
            { expiresIn: "5m" }
        );
    }

    it("rejects requests without a service token", async () => {
        const res = await request(app).post("/").send({
            text: "SGVsbG8=",
            targetLang: "fr",
        });

        expect(res.status).toBe(401);
        expect(res.body).toEqual({ message: "Missing service token" });
    });

    it("rejects requests without user context headers", async () => {
        const token = makeServiceToken();

        const res = await request(app)
            .post("/")
            .set("Authorization", `Bearer ${token}`)
            .send({
                text: "SGVsbG8=",
                targetLang: "fr",
            });

        expect(res.status).toBe(401);
        expect(res.body).toEqual({ message: "Missing user context a" });
    });

    it("returns translated content for valid requests", async () => {
        const token = makeServiceToken();

        const res = await request(app)
            .post("/")
            .set("Authorization", `Bearer ${token}`)
            .set("x-user-id", "u1")
            .set("x-user-roles", "student")
            .send({
                text: "SGVsbG8=",
                targetLang: "fr",
            });

        expect(res.status).toBe(200);
        expect(res.body).toEqual({
            text: "encoded-result",
            language: "fr",
            cached: false,
        });
    });
});