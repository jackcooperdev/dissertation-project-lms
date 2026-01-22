import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Import your real code
// @ts-ignore
import { rolesConfig } from "../../auth/src/config/roles.js"
// @ts-ignore
import { authorizePermissions } from '../../../packages/middleware/index.js'


// Test Helpers

function mockRes() {
  const res: any = {}
  res.status = vi.fn().mockReturnValue(res)
  res.json = vi.fn().mockReturnValue(res)
  return res
}

function mockNext() {
  return vi.fn()
}

function mockReq(overrides: Partial<any> = {}) {
  return {
    user: { permissions: [] },
    params: {},
    ...overrides
  }
}


// Tests

describe('FR1.2 RBAC Middleware', () => {
  const originalEnv = process.env.NODE_ENV

  afterEach(() => {
    process.env.NODE_ENV = originalEnv
    vi.restoreAllMocks()
  })

  
  // Role Config Tests
  
  it('assigns student permissions correctly', () => {
    const perms = rolesConfig.student.permissions

    expect(perms).toContain('test:norm')
    expect(perms).not.toContain('test:teacher')
    expect(perms).not.toContain('test:admin')
  })

  it('assigns teacher permissions correctly', () => {
    const perms = rolesConfig.teacher.permissions

    expect(perms).toContain('test:norm')
    expect(perms).toContain('test:teacher')
    expect(perms).not.toContain('test:admin')
  })

  it('assigns admin permissions correctly', () => {
    const perms = rolesConfig.admin.permissions

    expect(perms).toContain('test:norm')
    expect(perms).toContain('test:teacher')
    expect(perms).toContain('test:admin')
    expect(perms).toContain('promote:user')
  })

  
  // Middleware Behavior
  
  it('returns 403 if user permissions are missing', () => {
    process.env.NODE_ENV = 'production'

    const req = mockReq({ user: null })
    const res = mockRes()
    const next = mockNext()

    const middleware = authorizePermissions(['promote:user'])
    middleware(req, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith({
      message: 'Access denied. User permissions not found or invalid.'
    })
    expect(next).not.toHaveBeenCalled()
  })

  it('allows access when user has required permission', () => {
    process.env.NODE_ENV = 'production'

    const req = mockReq({
      user: { permissions: ['promote:user'] }
    })
    const res = mockRes()
    const next = mockNext()

    const middleware = authorizePermissions(['promote:user'])
    middleware(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res.status).not.toHaveBeenCalled()
  })

  it('denies access in production when permission is missing', () => {
    process.env.NODE_ENV = 'production'

    const req = mockReq({
      user: { permissions: ['test:norm'] }
    })
    const res = mockRes()
    const next = mockNext()

    const middleware = authorizePermissions(['promote:user'])
    middleware(req, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith({
      message: 'Access denied. You do not have the necessary permissions.'
    })
    expect(next).not.toHaveBeenCalled()
  })

  it('allows access in development even when permission is missing', () => {
    process.env.NODE_ENV = 'development'

    const req = mockReq({
      user: { permissions: ['test:norm'] }
    })
    const res = mockRes()
    const next = mockNext()

    const middleware = authorizePermissions(['promote:user'])
    middleware(req, res, next)

    expect(next).toHaveBeenCalled()
  })

  it('resolves route parameters in required permissions', () => {
    process.env.NODE_ENV = 'production'

    const req = mockReq({
      user: { permissions: ['course:123'] },
      params: { id: '123' }
    })

    const res = mockRes()
    const next = mockNext()

    const middleware = authorizePermissions(['course::id'])
    middleware(req, res, next)

    expect(next).toHaveBeenCalled()
  })
})
