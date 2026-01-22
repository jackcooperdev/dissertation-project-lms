import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  responseFormatter,
  errorHandler,
  makeAuthenticate,
  makeVerifyBearer
} from '../../../packages/middleware'

//Helpers

function mockRes() {
  const res: any = {}
  res.status = vi.fn().mockReturnValue(res)
  res.json = vi.fn().mockReturnValue(res)
  return res
}

//responseFormatter

describe('responseFormatter()', () => {
  it('adds success() to res and formats output', () => {
    const req: any = {}
    const res = mockRes()
    const next = vi.fn()

    responseFormatter(req, res, next)

    res.success({ hello: 'world' })

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({
      status: 'success',
      data: { hello: 'world' },
      metadata: {},
      links: {}
    })
    expect(next).toHaveBeenCalled()
  })

  it('adds error() to res and formats error output', () => {
    const req: any = {}
    const res = mockRes()
    const next = vi.fn()

    responseFormatter(req, res, next)

    res.error('Bad thing', 418, { reason: 'teapot' })

    expect(res.status).toHaveBeenCalledWith(418)
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      error: {
        code: 418,
        message: 'Bad thing',
        details: { reason: 'teapot' }
      },
      metadata: {
        timestamp: expect.any(String)
      }
    })
  })
})

//errorHandler

describe('errorHandler()', () => {
  it('returns formatted error response', () => {
    const err: any = new Error('Boom')
    err.statusCode = 500

    const req: any = {}
    const res = mockRes()
    res.error = vi.fn()

    errorHandler(err, req, res, vi.fn())

    expect(res.error).toHaveBeenCalledWith(
      'Boom',
      500,
      expect.objectContaining({
        stack: expect.any(String)
      })
    )
  })
})

//makeVerifyBearer

describe('makeVerifyBearer()', () => {
  it('returns payload when jwt verification succeeds', async () => {
    const jwtMock = vi.fn().mockResolvedValue({
      payload: { sub: 'user123' }
    })

    const verifyBearer = makeVerifyBearer({
      jwtLib: jwtMock
    })

    const result = await verifyBearer('TOKEN')

    expect(jwtMock).toHaveBeenCalled()
    expect(result.sub).toBe('user123')
  })
})

//authenticate()

describe('authenticate()', () => {
  let verifyMock: any
  let authenticate: any

  beforeEach(() => {
    verifyMock = vi.fn()
    authenticate = makeAuthenticate(verifyMock)()
  })

  it('rejects missing token', async () => {
    const req: any = { headers: {} }
    const res = mockRes()
    const next = vi.fn()

    await authenticate(req, res, next)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('sets req.user and calls next on valid token', async () => {
    verifyMock.mockResolvedValue({ sub: 'abc123' })

    const req: any = {
      headers: {
        authorization: 'Bearer TOKEN'
      }
    }
    const res = mockRes()
    const next = vi.fn()

    await authenticate(req, res, next)

    expect(verifyMock).toHaveBeenCalledWith('TOKEN', ['main_keys'])
    expect(req.user._id).toBe('abc123')
    expect(next).toHaveBeenCalled()
  })

  it('returns 403 for invalid key group', async () => {
    verifyMock.mockRejectedValue(new Error('Invalid key group'))

    const req: any = {
      headers: {
        authorization: 'Bearer TOKEN'
      }
    }
    const res = mockRes()
    const next = vi.fn()

    await authenticate(req, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })

  it('returns 401 for other auth errors', async () => {
    verifyMock.mockRejectedValue(new Error('Something else'))

    const req: any = {
      headers: {
        authorization: 'Bearer TOKEN'
      }
    }
    const res = mockRes()
    const next = vi.fn()

    await authenticate(req, res, next)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })
})
