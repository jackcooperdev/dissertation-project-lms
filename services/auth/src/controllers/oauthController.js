const Passport = require("passport");
const {createTokens, refreshTokens} = require("../services/tokenHandler");
const path = require("node:path");
const crypto = require("crypto");
const oAuthTrans = require("../models/transaction")
const axios = require("axios");
const userItem = require('../models/user_item');
const {createUser} = require("../services/userCreator");
const courseItem = require("@shared/config/models/course");

/*
    Local Accounts
 */
exports.grabUsersFromExternal = async (req, res, next) => {
    let  {users} = req.body;
    let userData = []
    for (let extUser of users) {
        let userInfo = await userItem.findOne({_id:extUser}).select("_id name")
        userData.push(userInfo)
    }

    res.json({users: userData});
}
exports.localLogin = async (req, res, next) => {
    Passport.authenticate('local', async (err, result, info) => {
        try {
            if (err) return next(err);
            if (!result) {
                // 2FA required
                if (info && info.message === '2FA_REQUIRED' && info.user) {
                    return res.redirect('/api/oauth/authorize?login_error=2FA&' + new URLSearchParams(req.query).toString());
                }
                return res.error('Invalid Credentials', 401, info);
            }
            const user = result.user || result;
            console.log(user)
            let {
                token, refresh_token, userRole, expires_in
            } = await createTokens(user, 'admin', req)
            console.log(userRole)
            res.json({
                success: true,
                access_token: `${token}`,
                refresh_token: refresh_token,
                userId: user.id,
                user: {
                    id: user._id, username: user.username, role: userRole
                },
                expires_in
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
        const { autoJoin } = req.query;
        let user = await createUser(name, email, password, true);
        let {
            token, refresh_token, userRole
        } = await createTokens(user, 'admin', req)

        if (autoJoin) {
            let foundCourse = await courseItem.findOne({_id: autoJoin});
            foundCourse.students.push(user.id);
            await foundCourse.save();
        }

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
        if (e.code === 11000) {
            res.error('Email Taken', 409, e)
        } else {
            if (e.code) {
                res.error('Registration Failed', 500, e)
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
        let user = await userItem.findOne({_id: authCode.userId}, undefined, undefined)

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


        if (!refresh_token) return res.error('Refresh Failed', 401, {missing: ['refreshToken']});
        let {token, refreshToken} = await refreshTokens(refresh_token, req)

        res.json({access_token: token, refresh_token: refreshToken, expires_in: 3600});

    } catch (e) {
        console.log(e)
        res.error('Refresh failed', 400, e);
    }
};
