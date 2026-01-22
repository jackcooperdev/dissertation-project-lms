const { jwtVerify, importJWK } = require('jose')
const axios = require('axios')
const logger = require('@shared/logger')

/* -----------------------------
   Response Formatter
----------------------------- */
const responseFormatter = (req, res, next) => {
  res.success = (data, metadata = {}, links = {}, statusCode = 200) => {
    let status = 'success'
    if (data.status) {
      status = data.status
      delete data.status
    }
    res.status(statusCode).json({
      status,
      data,
      metadata,
      links
    })
  }

  res.error = (message, code = 400, details = {}) => {
    res.status(code).json({
      status: 'error',
      error: {
        code,
        message,
        details
      },
      metadata: {
        timestamp: new Date().toISOString()
      }
    })
  }

  next()
}

/* -----------------------------
   Error Handler
----------------------------- */
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500
  const message = err.message || 'Internal Server Error'

  res.error(message, statusCode, {
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  })
}

/* -----------------------------
   RBAC (unchanged)
----------------------------- */
const authorizePermissions = (requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user || !Array.isArray(req.user.permissions)) {
      return res
        .status(403)
        .json({ message: 'Access denied. User permissions not found or invalid.' })
    }

    const userPermissions = new Set(req.user.permissions)

    const resolvedPermissions = requiredPermissions.map(permission => {
      return permission.replace(/:([a-zA-Z0-9_]+)/g, (match, paramName) => {
        return req.params[paramName] || match
      })
    })

    const hasAllPermissions = resolvedPermissions.every(permission =>
      userPermissions.has(permission)
    )

    if (!hasAllPermissions) {
      if (process.env.NODE_ENV === 'development') {
        logger.warn('Permission Denied But Allowing Anyway')
      } else {
        return res
          .status(403)
          .json({ message: 'Access denied. You do not have the necessary permissions.' })
      }
    }

    next()
  }
}

/* -----------------------------
   JWKS + JWT Logic
----------------------------- */
let cachedKeys = null
let lastFetch = 0
const CACHE_TTL = 5 * 60 * 1000

async function loadJWKS(authIssuer, httpClient) {
  const { data } = await httpClient.get(
    `${authIssuer}/.well-known/jwks.json`
  )
  cachedKeys = data.keys
  lastFetch = Date.now()
  return cachedKeys
}

async function getKeyByKidAndGroup(
  kid,
  expectedGroups,
  authIssuer,
  httpClient,
  jwkImporter
) {
  const now = Date.now()

  if (!cachedKeys || now - lastFetch > CACHE_TTL) {
    await loadJWKS(authIssuer, httpClient)
  }

  const key = cachedKeys.find(k => k.kid === kid)
  if (!key) throw new Error('Key not found')
  if (!expectedGroups.includes(key.group)) {
    throw new Error('Invalid key group')
  }
  if (key.use !== 'sig' || key.alg !== 'RS256') {
    throw new Error('Invalid key usage or algorithm')
  }

  return jwkImporter(key, key.alg)
}

/* -----------------------------
   VERIFY BEARER (Injectable)
----------------------------- */
function makeVerifyBearer({
  jwtLib = jwtVerify,
  httpClient = axios,
  jwkImporter = importJWK,
  authIssuer = process.env.AUTH_ISSUER,
  audience = process.env.API_AUDIENCE
} = {}) {
  return async function verifyBearer(token, expectedGroups = ['main_keys']) {
    const { payload } = await jwtLib(
      token,
      async (header) => {
        return getKeyByKidAndGroup(
          header.kid,
          expectedGroups,
          authIssuer,
          httpClient,
          jwkImporter
        )
      },
      {
        algorithms: ['RS256'],
        issuer: authIssuer,
        audience
      }
    )

    return payload
  }
}

/* -----------------------------
   AUTH MIDDLEWARE (Injectable)
----------------------------- */
function makeAuthenticate(verifyFn) {
  return function authenticate(options = {}) {
    const { expectedGroup = ['main_keys'] } = options

    return async function (req, res, next) {
      try {
        const auth = req.headers.authorization || ''
        const token = auth.startsWith('Bearer ')
          ? auth.slice(7)
          : null

        if (!token) {
          return res.status(401).json({ error: 'Invalid token (-1)' })
        }

        req.user = await verifyFn(token, expectedGroup)
        req.user._id = req.user.sub
        next()
      } catch (err) {
        if (err.message === 'Invalid key group') {
          res.status(403).json({ error: 'Invalid token (a)' })
        } else {
          res.status(401).json({ error: 'Invalid token (b)' })
        }
      }
    }
  }
}

/* -----------------------------
   PRODUCTION EXPORTS
----------------------------- */
const verifyBearer = makeVerifyBearer()
const authenticate = makeAuthenticate(verifyBearer)

module.exports = {
  responseFormatter,
  errorHandler,
  authorizePermissions,
  makeVerifyBearer,
  makeAuthenticate,
  authenticate
}
