const mongoose = require('mongoose');
const {appDbConn} = require("@shared/config");

const {
    encryptRandomized,
    decryptRandomized,
    encryptDEK,
    decryptDEK
} = require("../utils/dataEncryption");
const {initVault} = require("../classes/vaultClient");
const crypto = require("crypto");

const TRANSIT_KEY = "local-logins"; // Vault transit key for DEKs

const localLogin = new mongoose.Schema({
    account: {type: mongoose.Schema.Types.ObjectId, required: true},
    twoFactorSecret: {type: Buffer, select: false},
    recoveryCodes: {type: Buffer, select: false},
    password: {type: String, required: true, select: false},
    // 2FA
    twoFactorEnabled: {
        type: Boolean,
        default: false
    },

    verified: {type: Boolean, default: false},

    verificationToken: {type: Buffer, select: false},
    verificationIdentifier: {type: mongoose.Schema.Types.ObjectId},

    // Encryption Information

    dataKeyEncrypted: {type: String, required: false, select: true},
    dataKeyVersion: {type: String, required: false, index: true},

})

localLogin.pre("save", async function () {
    const vault = await initVault();

    // Generate DEK if new
    if (!this.dataKeyEncrypted) {
        const dek = crypto.randomBytes(32); // 256-bit AES key
        this.dataKeyEncrypted = await encryptDEK(dek, vault, TRANSIT_KEY);
        this.dataKeyVersion = 'v1';
    }
    const DATA_KEY = await decryptDEK(this.dataKeyEncrypted, vault, TRANSIT_KEY);

    if (this._plainText2FA) {
        // Encrypt 2FA Secret
        this.twoFactorSecret = encryptRandomized(this._plainText2FA, DATA_KEY);
    }

    if (this._plainRecoveryCodes) {
        // Encrypt 2FA Secret
        this.recoveryCodes = encryptRandomized(this._plainRecoveryCodes, DATA_KEY);
    }

    if (this._plainVerificationToken) {
        this.verificationToken = encryptRandomized(this._plainVerificationToken, DATA_KEY);
    }
});

/*
localLogin.post("init",function () {
    if (!this.dataKeyEncrypted) return;
    const vault = await initVault();
    const DATA_KEY = await decryptDEK(this.dataKeyEncrypted, vault, TRANSIT_KEY);
    if (this.twoFactorSecret) this.twoFactorSecret_dec = decryptRandomized(this.twoFactorSecret, DATA_KEY);
    if (this.recoveryCodes) this.recoveryCodes_dec = decryptRandomized(this.recoveryCodes, DATA_KEY);
    console.log("verificationToken before decrypt:", this.verificationToken);
    if (this.verificationToken) this.verificationToken_dec = decryptRandomized(this.verificationToken, DATA_KEY);
    console.log("verificationToken after decrypt:", this.verificationToken_dec);
});
*/

localLogin.methods.decryptSensitiveFields = async function() {
  if (!this.dataKeyEncrypted) return;

  const vault = await initVault();
  const DATA_KEY = await decryptDEK(this.dataKeyEncrypted, vault, TRANSIT_KEY);

  if (this.twoFactorSecret)
    this.twoFactorSecret_dec = decryptRandomized(this.twoFactorSecret, DATA_KEY);
  if (this.recoveryCodes)
    this.recoveryCodes_dec = decryptRandomized(this.recoveryCodes, DATA_KEY);
  if (this.verificationToken)
    this.verificationToken_dec = decryptRandomized(this.verificationToken, DATA_KEY);
};

localLogin.virtual("plain2FASecret").set(function (v) {
    this._plainText2FA = v;
});
localLogin.virtual("plainRecoveryCodes").set(function (v) {
    this._plainRecoveryCodes = v;
});

localLogin.virtual("plainVerificationToken").set(function (v) {
    this._plainVerificationToken = v;
})


module.exports = appDbConn.model('local_login_method', localLogin);