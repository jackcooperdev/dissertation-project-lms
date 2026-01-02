const crypto = require("crypto");
const {v4: uuidv4} = require('uuid');
const {signJwt} = require("../services/jwtHandler");
const RefreshToken = require("../models/refresh_token");
const userItem = require('../models/user_item')
const {Types} = require("mongoose");
const bcrypt = require('bcryptjs')
const {rolesConfig} = require("../config/roles");
const iss = process.env.AUTH_ISSUER

const DEFAULT_ACCESS_TTL = 60; // 1 hour

async function createTokens(user, scope, req) {
    return new Promise(async (resolve, reject) => {
        try {
            const ttl = Number(process.env.ACCESS_TTL) || DEFAULT_ACCESS_TTL;
            let userPermissions = rolesConfig[user.role].permissions;
            let familyId = uuidv4();
            let {access_jti, token} = await createAccessToken(user.role, userPermissions, user, familyId, ttl)
            let refresh_token = await createRefreshToken(user, access_jti, familyId, null, req, scope)
            console.log(user.role)
            resolve({token, refresh_token, userRole: user.role, expires_in: ttl})
        } catch (e) {
            console.log(e)
            console.log('performing clean exit')
            process.exit(0)
            reject(e);
        }
    })

}


function getGravtarURL(email) {
    const trimmedEmail = email.trim().toLowerCase();
    const hash = crypto.createHash('sha256').update(trimmedEmail).digest('hex');
    return `https://www.gravatar.com/avatar/${hash}?s=200&d=identicon`;
}

async function createAccessToken(userRole, userPermissions, user, familyId, ttl) {
    return new Promise(async (resolve, reject) => {
        try {
            let access_jti = uuidv4();
            console.log(user);
            if (!user.email_enc) {
                throw new Error("Encrypted email not loaded (missing +email_enc)");
            }

            await user.decryptSensitiveFields();


            const token = await signJwt({
                role: userRole,
                permissions: userPermissions,
                avatar: getGravtarURL(user.email),
                jti: access_jti,
                familyId,
                tokenVersion: user.tokenVersion
            }, {aud: 'appId', iss, sub: user._id, expiresInSec: ttl})

            resolve({access_jti, token})
        } catch (e) {
            reject(e);
        }
    })

}


async function createRefreshToken(user, access_jti, familyId, parent, req, scope) {
    return new Promise(async (resolve, reject) => {
        try {
            let refreshTokenID = new Types.ObjectId();
            const rawToken = crypto.randomBytes(64).toString('hex'); // 128-char opaque string
            const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
            await RefreshToken.deleteMany({userId: user._id, expiresAt: {$lt: new Date()}});

            const hashedToken = await bcrypt.hash(rawToken, 10);
            const tokenComplete = `${refreshTokenID}:${rawToken}`
            if (!familyId) {
                familyId = uuidv4();
            }

            const refreshToken = new RefreshToken({
                _id: refreshTokenID,
                token: hashedToken,
                userId: user._id,
                expiresAt,
                scopes: scope,
                parentId: parent,
                device: req.headers['user-agent'] || 'Unknown Device',
                associatedJTI: access_jti,
                ip: req.ip || req.headers['x-forwarded-for'] || '',
                familyId
            });
            await refreshToken.save();

            resolve(tokenComplete);

        } catch (e) {
            console.log(e)
            reject(e);
        }
    })
}

async function refreshTokens(refreshToken, req) {
    return new Promise(async (resolve, reject) => {
        try {
            const splitToken = refreshToken.split(":");
            const ident = splitToken[0];
            const actual_token = splitToken[1];
            const tokenFound = await RefreshToken.findOne({_id: ident}, undefined, undefined);

            let tokenMatch = await bcrypt.compare(actual_token, tokenFound.token);

            if (!tokenMatch) {
                reject({invalid: ['refreshToken(e)']});
            }

            if (!tokenFound) {
                reject({invalid: ['refreshToken(d)']});
            }

            if (tokenFound.revokedAt) {
                await revokeFamily(tokenFound.familyId, 'reuse-detected')
                reject({invalid: ['refreshToken(c)']});
            }

            if (tokenFound.expiresAt < new Date()) {
                reject({invalid: ['refreshToken(b)']});
            }

            let user = await userItem.findOne({_id: tokenFound.userId}, undefined, undefined).select("+email_enc");
            if (!user) {
                reject({invalid: ['refreshToken(a)']});
            }

            let userPermissions = rolesConfig[user.role].permissions;
            await revokeToken(ident, 'rotated');
            const ttl = Number(process.env.ACCESS_TTL) || DEFAULT_ACCESS_TTL;
            let {
                access_jti,
                token
            } = await createAccessToken(user.role, userPermissions, user, tokenFound.familyId, ttl);
            let new_refresh_token = await createRefreshToken(user, access_jti, tokenFound.familyId, tokenFound._id, req, tokenFound.scopes)

            resolve({token, refreshToken: new_refresh_token})


        } catch (e) {
            reject(e);
        }
    })
}

async function revokeFamily(familyID, reason = 'logout') {
    return new Promise(async (resolve, reject) => {
        try {
            await RefreshToken.updateMany(
                {familyId: familyID},
                {revokedAt: new Date(), revokeReason: reason}
            );
            resolve(true)
        } catch (e) {
            reject(e);
        }
    })
}

async function revokeToken(ident, reason = 'logout') {
    return new Promise(async (resolve, reject) => {
        try {

            const tokenDoc = await RefreshToken.findOne({_id: ident, revokeReason: null}, undefined, undefined);
            if (!tokenDoc) {
                reject({invalid: ['refreshToken']});
            }

            // Mark token as revoked (end session)
            tokenDoc.revokedAt = new Date();
            tokenDoc.revokeReason = reason;

            if (reason === 'rotated') {
                tokenDoc.rotatedAt = new Date();
            }

            await tokenDoc.save();

            resolve(true)
        } catch (e) {
            reject(e);
        }
    })

}

module.exports = {createAccessToken, createRefreshToken, createTokens, revokeToken, refreshTokens, revokeFamily};