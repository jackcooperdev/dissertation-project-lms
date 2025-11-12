// noinspection JSCheckFunctionSignatures

const mongoose = require('mongoose');
const {keyVaultConn} = require("@shared/config");

const {
    encryptRandomized,
    decryptRandomized,
    encryptDEK,
    decryptDEK
} = require("../utils/dataEncryption");
const {initVault} = require("../classes/vaultClient");
const crypto = require("crypto");
// Sub-schema for encrypted data
const TRANSIT_KEY = "jwt-signer";

// Sub-schema for the JWK object
const jwkSchema = new mongoose.Schema({
    kid: {type: String, required: true},
    privateJwk: {type: Buffer, select: true},
    publicJwk: {
        kty: {type: String, required: true},
        n: {type: String, required: true},
        e: {type: String, required: true},
        kid: {type: String, required: true},
        use: {type: String, required: true},
        alg: {type: String, required: true},
        createdAt: {type: Number, required: true}
    },
    retiredAt: {type: Date, default: null},

    // Encryption metadata
    dataKeyEncrypted: {type: String, required: false, select: true},
    dataKeyVersion: {type: String, required: false, index: true, select: true},

}, {_id: false});

// Handle encryption before saving
jwkSchema.pre('save', async function () {
    const vault = await initVault();

    // Generate DEK if new
    if (!this.dataKeyEncrypted) {
        const dek = crypto.randomBytes(32); // 256-bit AES key
        this.dataKeyEncrypted = await encryptDEK(dek, vault, TRANSIT_KEY);
        this.dataKeyVersion = 'v1';
    }
    const DATA_KEY = await decryptDEK(this.dataKeyEncrypted, vault, TRANSIT_KEY);

    if (this._plainPrivateJwk) {
        this.privateJwk = encryptRandomized(
            JSON.stringify(this._plainPrivateJwk),
            DATA_KEY
        );
    }
});

// Handle decryption after initialization
jwkSchema.post('init', async function () {
    if (!this.dataKeyEncrypted) return;
    const vault = await initVault();
    const DATA_KEY = await decryptDEK(this.dataKeyEncrypted, vault, TRANSIT_KEY);
    if (this.privateJwk) this.privateJwk_dec = JSON.parse(decryptRandomized(this.privateJwk, DATA_KEY));
});

// Virtuals for clean assignment
jwkSchema.virtual('plainPrivateJwk').set(function (v) {
    this._plainPrivateJwk = v;
});

// Main Keystore schema
const KeystoreSchema = new mongoose.Schema({
    activeKid: {type: String, required: false, select: true},
    friendly: {type: String, required: true, unique: true},
    keys: {type: [jwkSchema], required: false, select: true},
}, {timestamps: true});

module.exports = keyVaultConn.model('jwt_signer', KeystoreSchema);