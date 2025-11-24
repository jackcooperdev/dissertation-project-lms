// config/passport.js
// noinspection JSCheckFunctionSignatures,JSUnresolvedReference

const Passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
const bcrypt = require('bcryptjs');
const speakeasy = require('speakeasy');
const user_model = require('../models/accountData');
const localAccount = require("../models/local_login_method");
const RefreshToken = require('../models/refresh_token');
const jwksRsa = require('jwks-rsa');
const {rolesConfig} = require("./roles");
const {AUTH_ISSUER} = process.env;

// Local Strategy (for username/password login)
Passport.use(new LocalStrategy({
    usernameField: 'email', passwordField: 'password', passReqToCallback: true,
}, async (req, email, password, done) => {
    try {
        let user = await user_model.findByEmail(email, "+email_enc");

        if (!user) {
            console.log('No user found');
            return done(null, false, {message: 'Incorrect Credentials. 22'});
        }

        // Search For User in localAccounts

        let loginInfo = await localAccount.findOne({account: user._id}, undefined, undefined).select("+password +twoFactorSecret +recoveryCodes");


        if (!loginInfo) {
            return done(null, false);
        }
        const isMatch = await bcrypt.compare(password, loginInfo.password);
        if (!isMatch) {
            return done(null, false, {message: 'Incorrect Credentials. 25'});
        }
        if (loginInfo.twoFactorEnabled) {
            const twoFactorCode = req.body.twoFactorCode;
            const backupCodeProvided = req.body.backupCode;
            if (!twoFactorCode && !backupCodeProvided) {
                return done(null, false, {
                    message: '2FA_REQUIRED', user: {user},
                });
            }
            if (twoFactorCode) {
                const verified = speakeasy.totp.verify({
                    secret: loginInfo.twoFactorSecret_dec, encoding: 'base32', token: twoFactorCode, window: 1,
                });

                if (verified) {
                    return done(null, {user});
                } else {
                    if (backupCodeProvided) {
                        return handleBackupCodeLogin(user, backupCodeProvided, done);
                    } else {
                        return done(null, false, {message: 'Invalid 2FA code.'});
                    }
                }
            }
            if (backupCodeProvided) {
                return handleBackupCodeLogin(user, loginInfo, backupCodeProvided, done);
            }
        }
        return done(null, {user});
    } catch (err) {
        console.error(err);
        return done(err);
    }
},),);

Passport.serializeUser((user, done) => done(null, user._id)); // expects user object
Passport.deserializeUser((id, done) => user_model.findById(id).then(u => done(null, u)));


// Helper function to handle backup code login logic
async function handleBackupCodeLogin(user, loginInfo, backupCodeProvided, done) {
    // Find the backup code entry that matches and has not been used
    const backupCodes = JSON.parse(loginInfo.recoveryCodes_dec);
    const backupCodeEntry = backupCodes.find((bc) => bc.code === backupCodeProvided && !bc.used);
    console.log(backupCodeEntry);
    if (backupCodeEntry) {
        backupCodeEntry.used = true;
        loginInfo.plainRecoveryCodes = JSON.stringify(backupCodes);
        await loginInfo.save(); // Save the updated user_meta object
        console.log('accepted backupcode entry')
        return done(null, {user});
    } else {
        console.log('rejected backupcode entry');
        return done(null, false, {message: 'Invalid or used backup code.'});
    }
}

if (process.env.NODE_ENV === 'test') {
    // Use a fixed secret for JWKS replacement in tests
    jwtOptions = {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), algorithms: ['HS256'], // use HS256 for tests
        issuer: AUTH_ISSUER, secretOrKey: process.env.TEST_JWT_SECRET || 'test-secret',
    };
} else {
    // Production / dev: real JWKS RS256
    jwtOptions = {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        algorithms: ['RS256'],
        issuer: AUTH_ISSUER,
        secretOrKeyProvider: jwksRsa.passportJwtSecret({
            cache: true,
            cacheMaxEntries: 5,
            cacheMaxAge: 10 * 60 * 1000,
            jwksRequestsPerMinute: 10,
            jwksUri: `${AUTH_ISSUER}/.well-known/jwks.json`,
        }),
    };
}

Passport.use(new JwtStrategy(jwtOptions, async (jwt_payload, done) => {
    try {
        // Look for the user ID in the 'sub' claim instead of 'userData'
        const user = await user_model.findById(jwt_payload.sub, undefined, undefined);

        if (user) {
            // AutoUpdate Perms if development
            if (process.env.NODE_ENV === "development") {
                jwt_payload.permissions = rolesConfig[user.role]?.permissions || [];
            }
            // Check for Old Refresh Token (Past Issuance Date)

            const revokedToken = await RefreshToken.findOne({
                associatedJTI: jwt_payload.jti, revokedAt: {$ne: null}
            }).select("_id");

            // Check tokenVersion
            if (jwt_payload.tokenVersion !== user.tokenVersion) {
                return done(null, false); // Token invalid because user logged out
            }

            if (revokedToken) {
                return done(null, false);
            } else {
                return done(null, {
                    _id: user._id,
                    aud: jwt_payload.aud,
                    familyId: jwt_payload.familyId,
                    permissions: jwt_payload.permissions,
                });
            }
        } else {
            console.log('No User')
            return done(null, false);
        }
    } catch (err) {
        console.error('JWT verification error:', err);
        return done(err, false);
    }
}),);

module.exports = Passport;
