import { describe, it, expect, beforeEach, vi } from "vitest";
import * as jwt from "jsonwebtoken";
import { createInternalClient } from "../../src/infrastructure/internal-client.js";

describe("submission createInternalClient", () => {
  const cfg = { serviceName: "submission-service", serviceSecret: "test-secret" };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs token and injects headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as any;

    const client = createInternalClient(cfg);
    const user = { sub: "u1", roles: ["student"] };
    await client("http://example.com", "v1", user);

    const [, options] = fetchMock.mock.calls[0];
    const token = String(options.headers.Authorization).slice(7);
    const decoded = jwt.verify(token, cfg.serviceSecret) as any;

    expect(decoded.svc).toBe("submission-service");
    expect(options.headers["x-user-id"]).toBe("u1");
  });

  it("appends admin role as implemented", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as any;

    const client = createInternalClient(cfg);
    const user = { sub: "u1", roles: ["student"] };

    await client("http://example.com", "v1", user);

    expect(user.roles).toEqual(["student", "admin"]);
    expect(fetchMock.mock.calls[0][1].headers["x-user-roles"]).toBe("student,admin");
  });
});
