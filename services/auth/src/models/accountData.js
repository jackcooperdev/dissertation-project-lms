const mongoose = require('mongoose');
const crypto = require('crypto');
//const { rolesConfig } = require("../config/roles");
const {appDbConn} = require("@shared/config");
const {
    encryptRandomized,
    decryptRandomized,
    computeBlindIndexVault,
    encryptDEK,
    decryptDEK
} = require("../utils/dataEncryption");
const {initVault} = require("../classes/vaultClient");

const TRANSIT_KEY = "accounts"; // Vault transit key for DEKs
const HMAC_KEY_PATH = "kv/data/hmac_accounts"; // Vault KV path storing HMAC key

const userSchema = new mongoose.Schema({
    _id: {type: mongoose.Schema.Types.ObjectId, required: true},

    // User Info
    username: {type: String, required: true, unique: true},
    name: {type: String, required: true},
    email_enc: {type: Buffer, select: false},
    email_bidx: {type: String, index: true},
    role: {type: String, default: 'user'},

    // Encryption Information
    dataKeyEncrypted: {type: String, required: false, select: true}, // Vault ciphertext
    dataKeyVersion: {type: String, required: false, index: true},    // optional versioning


    // User Meta
    version: {type: Number, default: 1},
    tokenVersion: {type: Number, default: 0},
});


// Pre-save: generate DEK & encrypt fields
userSchema.pre("save", async function () {
    const vault = await initVault();

    // Generate DEK if new
    if (!this.dataKeyEncrypted) {
        const dek = crypto.randomBytes(32); // 256-bit AES key
        this.dataKeyEncrypted = await encryptDEK(dek, vault, TRANSIT_KEY);
        this.dataKeyVersion = 'v1';
    }
    const DATA_KEY = await decryptDEK(this.dataKeyEncrypted, vault, TRANSIT_KEY);

    // Encrypt email with DEK and compute blind index
    if (this._plaintextEmail) {
        this.email_bidx = await computeBlindIndexVault(this._plaintextEmail, vault, HMAC_KEY_PATH);
        this.email_enc = encryptRandomized(this._plaintextEmail, DATA_KEY);
    }

    if (this._plainText2FA) {
        this.twoFactorSecret = encryptRandomized(this._plainText2FA, DATA_KEY);
    }

    if (this._plainRecoveryCodes) {
        this.recoveryCodes = encryptRandomized(this._plainRecoveryCodes, DATA_KEY);
    }
});

// Post-init: decrypt fields
userSchema.post("init", async function () {
    if (!this.dataKeyEncrypted) return;
    const vault = await initVault();
    const DATA_KEY = await decryptDEK(this.dataKeyEncrypted, vault, TRANSIT_KEY);

    if (this.email_enc) this.email = decryptRandomized(this.email_enc, DATA_KEY);
    if (this.twoFactorSecret) this.twoFactorSecret_dec = decryptRandomized(this.twoFactorSecret, DATA_KEY);
    if (this.recoveryCodes) this.recoveryCodes_dec = JSON.parse(decryptRandomized(this.recoveryCodes, DATA_KEY));
});

// Virtuals for plaintext inputs
userSchema.virtual("plainEmail").set(function (v) {
    this._plaintextEmail = v;
});
userSchema.virtual("plain2FASecret").set(function (v) {
    this._plainText2FA = v;
});
userSchema.virtual("plainRecoveryCodes").set(function (v) {
    this._plainRecoveryCodes = v;
});

// Find by email using Vault-backed blind index
userSchema.statics.findByEmail = async function (email, select) {
    const vault = await initVault();
    const bidx = await computeBlindIndexVault(email, vault, HMAC_KEY_PATH);

    let query = this.findOne({email_bidx: bidx});
    if (select) query = query.select(select);

    return query;
};

module.exports = appDbConn.model('account', userSchema);
