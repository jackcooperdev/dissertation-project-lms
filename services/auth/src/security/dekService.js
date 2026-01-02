const {
  GenerateDataKeyCommand,
  DecryptCommand,
} = require("@aws-sdk/client-kms");
const { getKMS } = require("./kmsClient");
const { LRUCache } = require("lru-cache");

const dekCache = new LRUCache({
  max: 500,
  ttl: 1000 * 60 * 5, // 5 minutes
});

async function generateDEK() {
  const kms = getKMS();

  const res = await kms.send(
    new GenerateDataKeyCommand({
      KeyId: process.env.KMS_DEK_KEY_ID,
      KeySpec: "AES_256",
    })
  );

  return {
    plaintext: Buffer.from(res.Plaintext),
    encrypted: Buffer.from(res.CiphertextBlob).toString("base64"),
  };
}

async function decryptDEK(encryptedDEK) {
  if (dekCache.has(encryptedDEK)) {
    return dekCache.get(encryptedDEK);
  }

  const kms = getKMS();

  const res = await kms.send(
    new DecryptCommand({
      CiphertextBlob: Buffer.from(encryptedDEK, "base64"),
    })
  );

  const dek = Buffer.from(res.Plaintext);
  dekCache.set(encryptedDEK, dek);
  return dek;
}

module.exports = {
  generateDEK,
  decryptDEK,
};
