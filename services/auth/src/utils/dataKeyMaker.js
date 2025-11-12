const crypto = require("crypto");
const { encryptRandomized } = require("./dataEncryption");
const keyManager = require("../classes/keyManager");

async function createDataKey() {
    const masterKey = keyManager.getKeys()[keyManager.getCurrentVersion()];
    const dek = crypto.randomBytes(32); // 256-bit AES key

    const wrapped = encryptRandomized(dek.toString("base64"), masterKey);

    return {
        dataKeyEncrypted: wrapped,
        dataKeyVersion: keyManager.getCurrentVersion(),
    };
}

module.exports = { createDataKey };
