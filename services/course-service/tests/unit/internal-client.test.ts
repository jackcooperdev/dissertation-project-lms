import { describe, it, expect, beforeEach, vi } from "vitest";
import * as jwt from "jsonwebtoken";
import { createInternalClient } from "../../src/infrastructure/internal-client.js";

describe("course createInternalClient", () => {
  const cfg = { serviceName: "course-service", serviceSecret: "test-secret" };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("adds service/user headers and signed token", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as any;

    const client = createInternalClient(cfg);
    await client("http://example.com", "path", { sub: "u1", roles: ["student"] });

    const [, options] = fetchMock.mock.calls[0];
    const token = String(options.headers.Authorization).slice(7);
    const decoded = jwt.verify(token, cfg.serviceSecret) as any;

    expect(decoded.iss).toBe("lms-gateway");
    expect(decoded.aud).toBe("course-service");
    expect(decoded.svc).toBe("course-service");
    expect(options.headers["x-user-id"]).toBe("u1");
    expect(options.headers["x-user-roles"]).toBe("student");
  });

  it("preserves current URL join behavior", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as any;

    const client = createInternalClient(cfg);
    await client("http://example.com", "/v1", { sub: "u1", roles: [] });

    expect(fetchMock.mock.calls[0][0]).toBe("http://example.com//v1");
  });
});
