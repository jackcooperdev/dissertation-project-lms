const crypto = require("crypto");
const KeyVault = require("../models/KeyVault");
const keyManager = require("./keyManager");
const config = require('@shared/config')
class KeyRotationService {
    /**
     * Generate a new HMAC or AES key (32 bytes for AES-256)
     */
    static generateKey() {
        return crypto.randomBytes(32); // 256-bit key
    }

    /**
     * Create and activate a new key version in the KeyVault
     */
    static async createNewKey(version) {
        const key = this.generateKey();

        // Save in Mongo
        const record = new KeyVault({
            _id: version,
            key,
            active: true,
            createdAt: new Date()
        });

        await record.save();

        // Update in-memory KeyManager
        const keysMap = keyManager.getKeys();
        keysMap[version] = key;
        keyManager.setKeys(keysMap, version);

        console.log(`[KeyRotationService] Created and activated key version: ${version}`);
        return record;
    }

    /**
     * Retire an existing key (mark inactive but keep for decryption)
     */
    static async retireKey(version) {
        await KeyVault.updateOne(
            {_id: version},
            {$set: {active: false, retiredAt: new Date()}}
        );

        console.log(`[KeyRotationService] Retired key version: ${version}`);
    }

    /**
     * Load all keys from KeyVault into memory
     */
    static async loadKeys() {
        let keys = await KeyVault.find({});
        const keyMap = {};
        let currentVersion = null;

        if (keys.length === 0) {
            console.log(`[KeyRotationService] No Keys Found`);
            let newVersion = `v${Date.now()}`
            if (config.nodeEnv !== 'production') {
                newVersion = `v${config.nodeEnv}`
            }

             await KeyRotationService.createNewKey(newVersion);
             keys = await KeyVault.find({});
        }

        for (const record of keys) {
            // Ensure key is a proper Buffer
            const keyBuffer = Buffer.isBuffer(record.key)
                ? record.key
                : Buffer.from(record.key.buffer || record.key.base64 || record.key, "base64");

            if (keyBuffer.length !== 32) {
                throw new Error(`Invalid key length for version ${record._id}: ${keyBuffer.length}`);
            }

            keyMap[record._id] = keyBuffer;
            if (record.active) currentVersion = record._id;
        }

        if (!currentVersion) {
            throw new Error("No active key found in KeyVault!");
        }

        keyManager.setKeys(keyMap, currentVersion);
        console.log(`[KeyRotationService] Loaded keys. Current version: ${currentVersion}`);
    }
}
module.exports = KeyRotationService;
