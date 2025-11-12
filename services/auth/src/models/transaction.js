const mongoose = require("mongoose");
const {keyVaultConn, appDbConn} = require("@shared/config");
const {passportJwtSecret} = require("jwks-rsa");

// Key Vault schema
const transactionSchema = new mongoose.Schema({
    code: String,
    userId: String,
    redirectUri: String,
    scope: Array,
    codeChallenge: String,
    codeChallengeMethod: String,
    expiresAt: Date // 10 min
});
transactionSchema.index({expiresAt: 1}, {expireAfterSeconds: 0});

module.exports = appDbConn.model("oauth_transaction", transactionSchema);
