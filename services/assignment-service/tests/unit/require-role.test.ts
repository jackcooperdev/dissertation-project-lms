import { describe, it, expect, beforeEach, vi } from 'vitest';
import { requireServiceRole } from '../../src/security/require-role.js';
import type { Request, Response, NextFunction } from 'express';

describe('requireServiceRole middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let jsonSpy: any;

  beforeEach(() => {
    jsonSpy = vi.fn().mockReturnValue({});
    // @ts-ignore
    next = vi.fn();
    res = {
      status: vi.fn().mockReturnValue({ json: jsonSpy }),
      json: jsonSpy,
    };
  });

  it('should reject request when user is not present', () => {
    req = { headers: {} } as any;
    const middleware = requireServiceRole('admin');

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(jsonSpy).toHaveBeenCalledWith({ message: 'Forbidden' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject request when user.roles is not an array', () => {
    req = { user: { roles: 'admin' } } as any;
    const middleware = requireServiceRole('admin');

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(jsonSpy).toHaveBeenCalledWith({ message: 'Forbidden' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject request when user roles do not include allowed role', () => {
    req = { user: { roles: ['student'] } } as any;
    const middleware = requireServiceRole('admin', 'instructor');

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(jsonSpy).toHaveBeenCalledWith({ message: 'Forbidden' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should allow request when user has one of the allowed roles', () => {
    req = { user: { roles: ['student', 'instructor'] } } as any;
    const middleware = requireServiceRole('admin', 'instructor');

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should allow request when user has the only allowed role', () => {
    req = { user: { roles: ['admin'] } } as any;
    const middleware = requireServiceRole('admin', 'instructor');

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should allow request with multiple allowed roles', () => {
    req = { user: { roles: ['admin', 'instructor', 'student'] } } as any;
    const middleware = requireServiceRole('admin');

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalled();
  });
});
