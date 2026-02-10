import { describe, it, expect, beforeAll } from "vitest";
// @ts-ignore
import request from "supertest";
import mongoose from "mongoose";
import { createApp } from "../../src/api/app";
import { FakeTranslator } from "../fakes/FakeTranslator.js";
import { LocalizationService } from "../../src/application/localization-service";
import { signServiceToken } from "./helpers";

const SERVICE_SECRET = "test_service_secret";

describe("Localization API (internal)", () => {
  let app: ReturnType<typeof createApp>;
  let token: string;

  beforeAll(() => {
    process.env.SERVICE_JWT_SECRET = SERVICE_SECRET;

    // @ts-ignore
      const svc = new LocalizationService(new FakeTranslator());
    app = createApp({ localizationService: svc });

    token = signServiceToken(SERVICE_SECRET, "localization-service");
  });

  it("translates text", async () => {
    const res = await request(app)
      .post("/")
      .set("Authorization", `Bearer ${token}`)
      .set("x-user-id", new mongoose.Types.ObjectId().toString())
      .set("x-user-roles", "student")
      .send({
        text: Buffer.from("Hello").toString("base64"),
        targetLang: "fr"
      });

    expect(res.status).toBe(200);
    expect(Buffer.from(res.body.text, "base64").toString()).toContain("Hello");
    expect(res.body.language).toBe("fr");
  });

  it("rejects missing service token", async () => {
    const res = await request(app)
      .post("/")
      .send({ text: "Hello", targetLang: "fr" });

    expect(res.status).toBe(401);
  });
});
