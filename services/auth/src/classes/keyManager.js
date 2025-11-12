class KeyManager {
    constructor() {
        this.HMAC_KEYS = {};
        this.CURRENT_HMAC_KEY_VERSION = null;
    }

    setKeys(keysMap, currentVersion) {
        this.HMAC_KEYS = keysMap;
        this.CURRENT_HMAC_KEY_VERSION = currentVersion;

    }

    getKeys() {
        return this.HMAC_KEYS;
    }

    getCurrentVersion() {
        return this.CURRENT_HMAC_KEY_VERSION;
    }
}

// Export a single instance
module.exports = new KeyManager();
