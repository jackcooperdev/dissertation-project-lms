// server.js
const mongoose = require('mongoose');
const app = require('./src/app');
const logger = require("@shared/logger");
const port = process.env.PORT || 4001;

(async () => {
    try {
        app.listen(port, () => {
            logger.info(`Server started on port ${port}`);
        });
    } catch (err) {
        process.exit(1);
    }
})();
