const Passport = require("passport")
const {
    grabUsersFromExternal, localSignup, exchangeToken, refreshToken
} = require("../services/oauth")

const {createTokens, refreshTokens} = require("../services/tokenHandler")
const oAuthTrans = require("../models/transaction")
const userItem = require("../models/user_item")
const {createUser} = require("../services/userCreator")
const courseItem = require("@shared/config/models/course")

exports.grabUsersFromExternal = async (req, res) => {
    const data = await grabUsersFromExternal(req.body.users, userItem)

    res.json({users: data})
}

exports.localLogin = async (req, res, next) => {
    Passport.authenticate("local", async (err, result, info) => {
        try {
            if (err) return next(err)

            if (!result) {
                if (info?.message === "2FA_REQUIRED" && info.user) {
                    return res.redirect("/api/oauth/authorize?login_error=2FA&" + new URLSearchParams(req.query).toString())
                }
                return res.error("Invalid Credentials", 401, info)
            }

            const user = result.user || result

            const {
                token, refresh_token, userRole, expires_in
            } = await createTokens(user, "admin", req)

            res.json({
                success: true, access_token: token, refresh_token, userId: user.id, user: {
                    id: user._id, username: user.username, role: userRole
                }, expires_in
            })
        } catch (e) {
            console.error("Login error:", e)
            res.status(500).json({message: "Login failed"})
        }
    })(req, res, next)
}

exports.localSignup = async (req, res) => {
    try {
        const result = await localSignup(req.body, req.query, createUser, createTokens, courseItem)

        res.json(result)
    } catch (e) {
        if (e.code === 11000) {
            res.error("Email Taken", 409, e)
        } else {
            res.error("Registration Failed", 500, e)
        }
    }
}

exports.exchangeToken = async (req, res) => {
    const result = await exchangeToken(req.body, oAuthTrans, userItem, createTokens)

    if (result.error) {
        return res.status(result.status).json({error: result.error})
    }

    res.json(result)
}

exports.refreshToken = async (req, res) => {
    const result = await refreshToken(req.body, refreshTokens)

    if (result.error) {
        return res.status(result.status).json(result)
    }

    res.json(result)
}
