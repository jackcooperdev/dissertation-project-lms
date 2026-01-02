// noinspection JSCheckFunctionSignatures
const mongoose = require("mongoose");
const { keyVaultConn } = require("@shared/config");

const {
  encryptRandomized,
  decryptRandomized,
} = require("../security/fieldCrypto");

const {
  generateDEK,
  decryptDEK,
} = require("../security/dekService");

const jwkSchema = new mongoose.Schema(
  {
    kid: { type: String, required: true },

    privateJwk: { type: Buffer, select: true },

    publicJwk: {
      kty: { type: String, required: true },
      n: { type: String, required: true },
      e: { type: String, required: true },
      kid: { type: String, required: true },
      use: { type: String, required: true },
      alg: { type: String, required: true },
      createdAt: { type: Number, required: true },
    },

    retiredAt: { type: Date, default: null },

    // Envelope encryption metadata
    dataKeyEncrypted: { type: String, required: true, select: true },
    dataKeyVersion: { type: String, default: "v1", index: true },
  },
  { _id: false }
);

jwkSchema.pre("validate", async function () {
  if (!this.dataKeyEncrypted) {
    const { plaintext, encrypted } = await generateDEK();
    this.dataKeyEncrypted = encrypted;
    this._dek = plaintext; // cache for save
  }
});


jwkSchema.pre("save", async function () {
  const dek = this._dek || (await decryptDEK(this.dataKeyEncrypted));

  if (this._plainPrivateJwk) {
    this.privateJwk = encryptRandomized(
      JSON.stringify(this._plainPrivateJwk),
      dek
    );
  }
});


jwkSchema.methods.decryptPrivate = async function () {
  if (!this.privateJwk) return;

  const dek = await decryptDEK(this.dataKeyEncrypted);
  this.privateJwk_dec = JSON.parse(
    decryptRandomized(this.privateJwk, dek)
  );
};


jwkSchema.virtual("plainPrivateJwk").set(function (v) {
  this._plainPrivateJwk = v;
});


const KeystoreSchema = new mongoose.Schema(
  {
    activeKid: { type: String, required: false },

    friendly: { type: String, required: true, unique: true },

    keys: { type: [jwkSchema], select: false },
  },
  { timestamps: true }
);


KeystoreSchema.methods.getActiveSigningKey = async function () {
  const key = this.keys.find(k => k.kid === this.activeKid);
  if (!key) return null;

  await key.decryptPrivate();
  return key;
};

module.exports = keyVaultConn.model("jwt_signer", KeystoreSchema);
