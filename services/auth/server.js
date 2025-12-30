// server.js
const mongoose = require('mongoose');
//const app = require('./src/app');
//const logger = require("@shared/logger");
//const config = require("@shared/config");
//const KeyRotationService = require("./src/classes/keyRotater");
//const {rotateKeys, initIfEmpty} = require("./src/services/jwtHandler");
//const {initVault} = require("./src/classes/vaultClient");
const port = process.env.PORT || 4000;

(async () => {
    try {
        console.log('hello')
        if (!process.env.MONGO_URI) {
  throw new Error("MONGO_URI missing");
}
     /*   // HashiCorp Vault Being Used for Secrets Storage
        console.log('Starting HashiCorp Init')
        await initVault();
          console.log('HashiCorp Created Successfully');
        await initIfEmpty();
        console.log('Tokens Created')


        app.listen(port, () => {
            logger.info(`Server started on port ${port}`);
        });*/
    } catch (err) {
        console.log(err)
        process.exit(1);
    }
})();
