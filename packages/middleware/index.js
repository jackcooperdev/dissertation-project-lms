const { jwtVerify, createRemoteJWKSet, importJWK  } = require('jose');
const axios = require('axios')
const logger = require('@shared/logger')

const responseFormatter = (req, res, next) => {
    res.success = (data, metadata = {}, links = {}, statusCode = 200) => {
        let status = 'success'
        if (data.status) {
            status = data.status;
            delete data.status;
        }
        res.status(statusCode).json({
            status,
            data,
            metadata,
            links
        });
    };

    res.error = (message, code = 400, details = {}) => {
        res.status(code).json({
            status: 'error',
            error: {
                code,
                message,
                details
            },
            metadata: {
                timestamp: new Date().toISOString(),
            }
        });
    };

    next();
};


const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.error(message, statusCode, {
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};


const authorizePermissions = (requiredPermissions) => {
    return (req, res, next) => {
        if (!req.user || !Array.isArray(req.user.permissions)) {
            return res.status(403).json({message: 'Access denied. User permissions not found or invalid.'});
        }
        const userPermissions = new Set(req.user.permissions);
        // Replace any placeholders like :id with actual values from req.params
        const resolvedPermissions = requiredPermissions.map(permission => {
            return permission.replace(/:([a-zA-Z0-9_]+)/g, (match, paramName) => {
                return req.params[paramName] || match; // replace with value if exists
            });
        });

        const hasAllPermissions = resolvedPermissions.every(permission =>
            userPermissions.has(permission)
        );
        if (!hasAllPermissions) {
            if (process.env.NODE_ENV === 'development') {
                logger.warn("Permission Denied But Allowing Anyway")
            } else {
                 return res.status(403).json({message: 'Access denied. You do not have the necessary permissions.'});
            }
        }

        next();
    };
};


let cachedKeys = null;
let lastFetch = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function loadJWKS() {
    const { data } = await axios.get(`${process.env.AUTH_ISSUER}/.well-known/jwks.json`);
    cachedKeys = data.keys;
    lastFetch = Date.now();
    return cachedKeys;
}

async function getKeyByKidAndGroup(kid, expectedGroups) {
    const now = Date.now();
    if (!cachedKeys || (now - lastFetch) > CACHE_TTL) {
        await loadJWKS();
    }

    const key = cachedKeys.find(k => k.kid === kid);
    if (!key) throw new Error('Key not found');
    if (!expectedGroups.includes(key.group)) {
        throw new Error(`Invalid key group`);
    }
    if (key.use !== 'sig' || key.alg !== 'RS256') {
        throw new Error('Invalid key usage or algorithm');
    }

    return await importJWK(key, key.alg);
}

async function verifyBearer(token, expectedGroups = ['main_keys']) {
    const { payload } = await jwtVerify(token, async (header) => {
        return await getKeyByKidAndGroup(header.kid, expectedGroups);
    }, {
        algorithms: ['RS256'],
        issuer: process.env.AUTH_ISSUER,
        audience: process.env.API_AUDIENCE
    });
    return payload;
}


function authenticate(options = {}) {
    const { expectedGroup = ['main_keys'] } = options;
    return async function (req, res, next) {
        try {
            const auth = req.headers.authorization || '';
            const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
            if (!token) return res.status(401).json({ error: 'Invalid token (-1)' });
            req.user = await verifyBearer(token, expectedGroup);
            req.user._id = req.user.sub;
            next();
        } catch (err) {
                if (err.message === 'Invalid key group') {
                    res.status(403).json({ error: 'Invalid token (a)' });
                } else {
                    console.error(err);
                    res.status(401).json({ error: 'Invalid token (b)' });
                }
            }
    }
}


module.exports = {authorizePermissions, errorHandler, responseFormatter,authenticate};