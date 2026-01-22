const crypto = require("crypto")

/**
 * Grab users by ID from external list
 */
async function grabUsersFromExternal(users, userModel) {
    const userData = []

    for (let extUser of users) {
        const userInfo = await userModel.findOne({_id: extUser}).select("_id name")
        userData.push(userInfo)
    }

    return userData
}

/**
 * Local signup
 */
async function localSignup(body, query, createUser, createTokens, courseModel) {
    const {username, name, email, password} = body
    const {autoJoin} = query

    const user = await createUser(name, email, password, true)

    const {token, refresh_token, userRole} = await createTokens(user, "admin")

    if (autoJoin) {
        const foundCourse = await courseModel.findOne({_id: autoJoin})
        foundCourse.students.push(user.id)
        await foundCourse.save()
    }

    return {
        success: true, access_token: token, refresh_token, userId: user.id, user: {
            id: user._id, username: user.username, role: userRole
        }, expires_in: 3600
    }
}

/**
 * Exchange OAuth token (PKCE)
 */
async function exchangeToken(body, oAuthTrans, userModel, createTokens) {
    const {code, redirect_uri, code_verifier} = body

    const authCode = await oAuthTrans.findOne({code})

    if (!authCode) {
        return {error: "invalid_grant", status: 400}
    }

    if (authCode.redirectUri !== redirect_uri) {
        return {error: "redirect_uri_mismatch", status: 400}
    }

    // Verify PKCE
    const hash = crypto
        .createHash("sha256")
        .update(code_verifier)
        .digest("base64url")

    if (hash !== authCode.codeChallenge) {
        return {error: "invalid_grant", status: 400}
    }

    const user = await userModel.findOne({_id: authCode.userId})

    const {token, refresh_token, userRole} = await createTokens(user, authCode.scope)

    return {
        success: true, access_token: token, refresh_token, userId: user.id, user: {
            id: user._id, username: user.username, role: userRole
        }, expires_in: 3600
    }
}

/**
 * Refresh token
 */
async function refreshToken(body, refreshTokens) {
    const {refresh_token} = body

    if (!refresh_token) {
        return {
            error: "Refresh Failed", status: 401, details: {missing: ["refreshToken"]}
        }
    }

    const {token, refreshToken} = await refreshTokens(refresh_token)

    return {
        access_token: token, refresh_token: refreshToken, expires_in: 3600
    }
}

module.exports = {
    grabUsersFromExternal, localSignup, exchangeToken, refreshToken
}
