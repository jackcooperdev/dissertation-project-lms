const crypto = require("crypto");


// Randomized encryption (AES-GCM)
function encryptRandomized(plaintext, dataKey) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", dataKey, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, ciphertext]);
}

function decryptRandomized(input, key) {
    const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input, "base64"); // 👈 Convert base64 string to Buffer
    const iv = buffer.slice(0, 12);
    const tag = buffer.slice(12, 28);
    const ciphertext = buffer.slice(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

let HMAC_KEYS = [];


async function getHmacKey(vault,HMAC_KEY_PATH) {
  if (HMAC_KEYS[vault]) return HMAC_KEYS[vault];

  const resp = await vault.read(HMAC_KEY_PATH);
  const keyBase64 = resp.data.data.key; // stored in Vault as Base64
  HMAC_KEYS[vault] = Buffer.from(keyBase64, 'base64');
  return HMAC_KEYS[vault];
}

// Compute blind index using Vault HMAC key
async function computeBlindIndexVault(value, vault,HMAC_KEY_PATH) {
  const key = await getHmacKey(vault,HMAC_KEY_PATH);
  return crypto.createHmac("sha256", key).update(value).digest("hex");
}

// Helper functions for DEK envelope encryption
async function encryptDEK(dekBuffer, vault, TRANSIT_KEY) {
    console.log(TRANSIT_KEY);
  const result = await vault.write(`transit/encrypt/${TRANSIT_KEY}`, {
    plaintext: dekBuffer.toString("base64")
  });
  return result.data.ciphertext;
}

async function decryptDEK(ciphertext, vault, TRANSIT_KEY) {
    console.log(TRANSIT_KEY);
  const result = await vault.write(`transit/decrypt/${TRANSIT_KEY}`, { ciphertext });
  return Buffer.from(result.data.plaintext, "base64");
}


module.exports = {encryptRandomized, decryptRandomized,computeBlindIndexVault,encryptDEK,decryptDEK};