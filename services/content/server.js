// server.js
const mongoose = require('mongoose');
const app = require('./src/app');
const rimraf = require('rimraf');
const fs = require('fs');
const logger = require("@shared/logger");
const port = process.env.PORT || 4002;

(async () => {
    try {
        rimraf.sync('uploads');
        fs.mkdirSync('uploads');
        app.listen(port, () => {
            logger.info(`Server started on port ${port}`);
        });
    } catch (err) {
        process.exit(1);
    }
})();
