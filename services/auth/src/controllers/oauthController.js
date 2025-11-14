const Passport = require("passport");
const {createTokens, refreshTokens} = require("../services/tokenHandler");
const path = require("node:path");
const crypto = require("crypto");
const oAuthTrans = require("../models/transaction")
const axios = require("axios");
const user_model = require("../models/accountData");

require('pug')
const {createUser} = require("../services/userCreator");

// Step One: Authorization
exports.checkAuthorization = async (req, res, next) => {
    try {
        const {redirect_uri, scope} = req.query;
        console.log(req.query);
        const queryString = new URLSearchParams(req.query).toString();
        console.log(req.session)
        if (!req.session || !req.session.passport) {
            console.log('REDIRECTING')
            let queryParams = req.query;
            // Login has not been started redirect to login.
            res.redirect(`/login?` + new URLSearchParams(queryParams).toString());
            return;
        }


        req.user = await user_model.findOne({_id: req.session.passport.user});

        const userPermissions = []


        const code = crypto.randomBytes(32).toString('hex');
        let newAuthTrans = new oAuthTrans({
            code,
            userId: req.user._id,
            redirectUri: redirect_uri,
            scope: userPermissions,
            codeChallenge: req.query.code_challenge,
            codeChallengeMethod: req.query.code_challenge_method,
            expiresAt: new Date(Date.now() + 600000) // 10 min
        })


        await newAuthTrans.save();
        console.log(req.query);
        const redirectUri = new URL(req.query.redirect_uri);
        redirectUri.searchParams.set('code', code);
        if (req.query.state) redirectUri.searchParams.set('state', req.query.state);
        // Hardcode????
        return res.redirect(redirectUri.toString());

    } catch (e) {
        console.error(e);
        res.error('Login Error', 401)
    }

}

// Step Two: Render Login Page

exports.renderLoginPage = async (req, res, next) => {
    try {
        const queryString = new URLSearchParams(req.query).toString();
        res.render(path.join(__dirname, '../assets/templates', "login.pug"), {queryString});
    } catch (e) {
        console.log(e)
        res.error('Login Error', 401)
    }

}



/*
    Local Accounts
 */

exports.localLogin = async (req, res, next) => {
    Passport.authenticate('local', async (err, result, info) => {
        try {
            if (err) return next(err);

            if (!result) {
                // 2FA required
                if (info && info.message === '2FA_REQUIRED' && info.user) {
                    return res.redirect('/api/oauth/authorize?login_error=2FA&' + new URLSearchParams(req.query).toString());
                }
                return res.redirect('/api/oauth/authorize?login_error=NO_ACCCOUNTA&' + new URLSearchParams(req.query).toString());
            }
            console.log('PASS')
            const user = result.user || result;
            // Log in and persist session
            req.login(user, {session: true}, (err) => {
                if (err) return res.status(500).json({message: 'Login failed'});
                console.log(new URLSearchParams(req.query).toString())
                res.redirect('/auth/api/oauth/authorize?' + new URLSearchParams(req.query).toString());
            });

        } catch (e) {
            console.error('Login error:', e);
            res.status(500).json({message: 'Login failed'});
        }
    })(req, res, next);

}


exports.localSignup = async (req, res) => {
    try {
        const {username, name, email, password} = req.body;
        let user = await createUser(username, name, email, password, true);
        console.log(user);
        req.login(user, {session: true}, (err) => {
            if (err) return res.status(500).json({message: 'Login failed'});
            res.redirect('/api/oauth/authorize?' + new URLSearchParams(req.query).toString());
        });
    } catch (e) {
        // Check for duplicate key error (e.g., email or username already exists)
        if (e.code === 11000) {
            res.error('Email Taken', 409, e)
        } else {
            if (e.code) {
                return res.redirect(`/api/oauth/authorize?signup_error=${e.message}&` + new URLSearchParams(req.query).toString());
            } else {
                res.error('Registration Failed', 500, e)
            }
        }
    }
};


// Exchange

exports.exchangeToken = async (req, res, next) => {
    const {
        code,
        redirect_uri,
        code_verifier,
    } = req.body;
    try {
        const authCode = await oAuthTrans.findOne({code: code})

        if (!authCode) {
            console.error('invalid_grant1')
            return res.status(400).json({error: 'invalid_grant'});
        }

        if (authCode.redirectUri !== redirect_uri) {
            console.error('redirect_uri_mismatch')
            return res.status(400).json({error: 'redirect_uri_mismatch'});
        }

        // Verify PKCE
        const hash = crypto.createHash('sha256').update(code_verifier).digest('base64url');
        if (hash !== authCode.codeChallenge) {
            console.error('invalid_grant')
            return res.status(400).json({error: 'invalid_grant'});
        }
        let user = await user_model.findOne({_id: authCode.userId}, undefined, undefined)

        let {
            token, refresh_token, userRole
        } = await createTokens(user, authCode.scope, req)
        res.json({
            success: true,
            access_token: `${token}`,
            refresh_token: refresh_token,
            userId: user.id,
            user: {
                id: user._id, username: user.username, role: userRole
            },
            expires_in: 3600
        });
    } catch (e) {
        console.error(e);
    }

}

// Token refresh
exports.refreshToken = async (req, res) => {
    try {
        const {refresh_token} = req.body;
        let {client_id, audience} = req.headers;

        if (!audience) {
            audience = client_id
        }

        if (!refresh_token) return res.error('Refresh Failed', 401, {missing: ['refreshToken']});
        let {token, refreshToken} = await refreshTokens(refresh_token, audience, req)

        res.json({access_token: token, refresh_token: refreshToken, expires_in: 3600});

    } catch (e) {
        res.error('Refresh failed', 400, e);
    }
};
