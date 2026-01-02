const mongoose = require('mongoose');
const crypto = require('crypto');
//const { rolesConfig } = require("../config/roles");
const {appDbConn} = require("@shared/config");
const {
    generateDEK,
    decryptDEK,
} = require("../security/dekService");
const {computeBlindIndex} = require("../security/blindIndexService");
const {
    encryptRandomized,
    decryptRandomized,
} = require("../security/fieldCrypto");

const userSchema = new mongoose.Schema({
    _id: mongoose.Schema.Types.ObjectId,

    name: String,
    password: {type: String, required: true, select: false},
    email_enc: {type: Buffer, select: false},
    email_bidx: {type: String, index: true},

    role: {type: String, default: "student"},

    dataKeyEncrypted: {type: String, required: true},
    dataKeyVersion: {type: String, default: "v1"},

    version: {type: Number, default: 1},
    tokenVersion: {type: Number, default: 0},
});

userSchema.pre("validate", async function () {
    if (!this.dataKeyEncrypted) {
        const {plaintext, encrypted} = await generateDEK();
        this.dataKeyEncrypted = encrypted;
        this.dataKeyVersion = "v1";
        this._dek = plaintext;
    }
});

userSchema.pre("save", async function () {
    const dek = this._dek || (await decryptDEK(this.dataKeyEncrypted));

    if (this._plainEmail) {
        this.email_bidx = await computeBlindIndex(this._plainEmail);
        this.email_enc = encryptRandomized(this._plainEmail, dek);
    }
});

userSchema.methods.decryptSensitiveFields = async function () {
    const dek = await decryptDEK(this.dataKeyEncrypted);
    this.email = decryptRandomized(this.email_enc, dek);
};

userSchema.virtual("plainEmail").set(function (value) {
    this._plainEmail = value;
});

userSchema.statics.findByEmail = async function (email, select) {
  const bidx = await computeBlindIndex(email);

  let query = this.findOne({ email_bidx: bidx });

  if (select) {
    query = query.select(select);
  }

  return query; // IMPORTANT: return the query, not await here
};

module.exports = appDbConn.model("user_account", userSchema);