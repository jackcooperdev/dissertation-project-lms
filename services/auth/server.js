// server.js
const mongoose = require('mongoose');
const app = require('./src/app');
const logger = require("@shared/logger");
const config = require("@shared/config");

const {initKMS, getKMS} = require("./src/security/KMSClient");
const {initIfEmpty} = require("./src/services/jwtHandler");
const port = process.env.PORT || 4000;

(async () => {
    try {
        await getKMS();
        await initIfEmpty();
        console.log('Tokens Created')


        app.listen(port, () => {
            logger.info(`Server started on port ${port}`);
        });
    } catch (err) {
        console.log(err)
        process.exit(1);
    }
})();
