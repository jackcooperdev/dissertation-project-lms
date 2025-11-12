// server.js
const mongoose = require('mongoose');
const app = require('./src/app');
const logger = require("@shared/logger");
const config = require("@shared/config");
const KeyRotationService = require("./src/classes/keyRotater");
const {rotateKeys, initIfEmpty} = require("./src/services/jwtHandler");
const {initVault} = require("./src/classes/vaultClient");
const port = process.env.PORT || 4000;

(async () => {
    try {

        // HashiCorp Vault Being Used for Secrets Storage

        await initVault();
        await initIfEmpty();


        app.listen(port, () => {
            logger.info(`Server started on port ${port}`);
        });
    } catch (err) {
        process.exit(1);
    }
})();
