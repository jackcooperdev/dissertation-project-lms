import { describe, it, expect, beforeEach, vi } from "vitest";
import * as jwt from "jsonwebtoken";
import { createInternalClient } from "../../src/infrastructure/internal-client.js";

describe("notification createInternalClient", () => {
  const cfg = { serviceName: "notification-service", serviceSecret: "test-secret" };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates service JWT and forwards user context", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as any;

    const client = createInternalClient(cfg);
    await client("http://api.local", "notify", { sub: "u2", roles: ["instructor"] });

    const [, options] = fetchMock.mock.calls[0];
    const token = String(options.headers.Authorization).slice(7);
    const decoded = jwt.verify(token, cfg.serviceSecret) as any;

    expect(decoded.aud).toBe("notification-service");
    expect(decoded.svc).toBe("notification-service");
    expect(options.headers["x-user-id"]).toBe("u2");
    expect(options.headers["x-user-roles"]).toBe("instructor");
  });

  it("keeps current path join behavior", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as any;

    const client = createInternalClient(cfg);
    await client("http://api.local", "/notify", { sub: "u2", roles: [] });

    expect(fetchMock.mock.calls[0][0]).toBe("http://api.local//notify");
  });
});
