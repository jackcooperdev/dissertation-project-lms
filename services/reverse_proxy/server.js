// server.js
const app = require('./src/app');
const logger = require("@shared/logger");
const config = require("@shared/config");
const port = 8080;

(async () => {
    try {
        app.listen(port, () => {
            logger.info(`Server started on port ${port}`);
        });
    } catch (err) {
        process.exit(1);
    }
})();
