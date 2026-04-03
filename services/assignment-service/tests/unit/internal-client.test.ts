import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createInternalClient } from '../../src/infrastructure/internal-client.js';
// @ts-ignore
import jwt from 'jsonwebtoken';

describe('createInternalClient', () => {
  const cfg = {
    serviceName: 'test-service',
    serviceSecret: 'test-secret-key',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a callable function', () => {
    const client = createInternalClient(cfg);
    expect(typeof client).toBe('function');
  });

  it('should create and sign a JWT token with correct claims', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: 'test' }),
    });
    global.fetch = mockFetch;

    const client = createInternalClient(cfg);
    const user = { sub: 'user-123', roles: ['admin'] };

    await client('http://localhost:3000', '/test-path', user);

    const callArgs = mockFetch.mock.calls[0];
    const url = callArgs[0];
    const options = callArgs[1];

    expect(url).toBe('http://localhost:3000/test-path');

    const authHeader = options.headers.Authorization;
    expect(authHeader).toMatch(/^Bearer /);

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, cfg.serviceSecret) as any;

    expect(decoded.iss).toBe('lms-gateway');
    expect(decoded.aud).toBe(cfg.serviceName);
    expect(decoded.svc).toBe('assignment-service');
  });

  it('should include user context in headers', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch;

    const client = createInternalClient(cfg);
    const user = { sub: 'user-456', roles: ['student', 'admin'] };

    await client('http://localhost:3000', '/api/test', user);

    const options = mockFetch.mock.calls[0][1];
    expect(options.headers['x-user-id']).toBe('user-456');
    expect(options.headers['x-user-roles']).toBe('student,admin');
  });

  it('should merge custom headers with service headers', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch;

    const client = createInternalClient(cfg);
    const user = { sub: 'user-789', roles: ['instructor'] };
    const customOpts = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: 'data' }),
    };

    await client('http://localhost:3000', '/api/create', user, customOpts);

    const options = mockFetch.mock.calls[0][1];
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(options.headers['x-user-id']).toBe('user-789');
    expect(options.body).toBe(JSON.stringify({ test: 'data' }));
  });

  it('should handle empty user roles', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch;

    const client = createInternalClient(cfg);
    const user = { sub: 'user-000', roles: [] };

    await client('http://localhost:3000', '/api/data', user);

    const options = mockFetch.mock.calls[0][1];
    expect(options.headers['x-user-roles']).toBe('');
  });

  it('should construct correct URL with path', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch;

    const client = createInternalClient(cfg);
    const user = { sub: 'user-111', roles: ['viewer'] };

    await client('http://api.example.com:8080', '/v1/assignments?id=123', user);

    const url = mockFetch.mock.calls[0][0];
    expect(url).toBe('http://api.example.com:8080/v1/assignments?id=123');
  });

  it('should return fetch response directly', async () => {
    const mockResponse = {
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    };
    const mockFetch = vi.fn().mockResolvedValue(mockResponse);
    global.fetch = mockFetch;

    const client = createInternalClient(cfg);
    const user = { sub: 'user-222', roles: [] };

    const response = await client('http://localhost:3000', '/test', user);

    expect(response).toBe(mockResponse);
  });

  it('should generate valid token that does not expire within 60 seconds', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch;

    const client = createInternalClient(cfg);
    const user = { sub: 'user-333', roles: ['admin'] };

    await client('http://localhost:3000', '/test', user);

    const authHeader = mockFetch.mock.calls[0][1].headers.Authorization;
    const token = authHeader.split(' ')[1];

    // Verify the token is valid and not expired
    const decoded = jwt.verify(token, cfg.serviceSecret) as any;
    expect(decoded.exp).toBeDefined();
    expect(decoded.exp * 1000 > Date.now()).toBe(true);
  });
});
