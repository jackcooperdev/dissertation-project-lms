import { describe, it, expect, beforeEach, vi } from 'vitest';
import { requireInternalService } from '../../src/security/require-gateway.js';
// @ts-ignore
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

describe('requireInternalService middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let jsonSpy: any;
  const serviceSecret = 'test-secret';
  const serviceName = 'test-service';

  beforeEach(() => {
    jsonSpy = vi.fn().mockReturnValue({});
    // @ts-ignore
    next = vi.fn();
    res = {
      status: vi.fn().mockReturnValue({ json: jsonSpy }),
      json: jsonSpy,
    };
    req = {
      headers: {},
    } as any;
  });

  it('should reject request with missing bearer token', () => {
    req.headers = { authorization: 'Basic xyz' };
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(jsonSpy).toHaveBeenCalledWith({ message: 'Missing service token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject request without authorization header', () => {
    req.headers = {};
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(jsonSpy).toHaveBeenCalledWith({ message: 'Missing service token' });
  });

  it('should reject request with invalid token', () => {
    req.headers = { authorization: 'Bearer invalid.token.here' };
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(jsonSpy).toHaveBeenCalledWith({ message: 'Invalid service token c' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject request missing user context (x-user-id)', () => {
    const token = jwt.sign(
      {
        iss: 'lms-gateway',
        aud: serviceName,
        svc: 'assignment-service',
      },
      serviceSecret,
      { expiresIn: '60s' }
    );
    req.headers = {
      authorization: `Bearer ${token}`,
    };
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(jsonSpy).toHaveBeenCalledWith({ message: 'Missing user context' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should accept valid token with correct issuer and audience', () => {
    const token = jwt.sign(
      {
        iss: 'lms-gateway',
        aud: serviceName,
        svc: 'assignment-service',
      },
      serviceSecret,
      { expiresIn: '60s' }
    );
    req.headers = {
      authorization: `Bearer ${token}`,
      'x-user-id': 'user-123',
      'x-user-roles': 'admin,instructor',
    };
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalled();
    expect((req as any).service).toEqual({ name: 'assignment-service' });
    expect((req as any).user).toEqual({
      sub: 'user-123',
      roles: ['admin', 'instructor'],
    });
  });

  it('should parse user roles correctly when empty', () => {
    const token = jwt.sign(
      {
        iss: 'lms-gateway',
        aud: serviceName,
      },
      serviceSecret,
      { expiresIn: '60s' }
    );
    req.headers = {
      authorization: `Bearer ${token}`,
      'x-user-id': 'user-456',
    };
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalled();
    expect((req as any).user.roles).toEqual(['']);
  });

  it('should reject token with wrong issuer', () => {
    const token = jwt.sign(
      {
        iss: 'wrong-issuer',
        aud: serviceName,
      },
      serviceSecret
    );
    req.headers = {
      authorization: `Bearer ${token}`,
      'x-user-id': 'user-123',
    };
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject token with wrong audience', () => {
    const token = jwt.sign(
      {
        iss: 'lms-gateway',
        aud: 'wrong-service',
      },
      serviceSecret
    );
    req.headers = {
      authorization: `Bearer ${token}`,
      'x-user-id': 'user-123',
    };
    const middleware = requireInternalService({ serviceSecret, serviceName });

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(next).not.toHaveBeenCalled();
  });
});

