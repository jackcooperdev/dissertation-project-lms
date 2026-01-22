const path = require('path');
require('@dotenvx/dotenvx').config({ path: __dirname + "/.env.development" });
//require("dotenv").config({ path: __dirname + "/.env" });
const dbs = require('./dbConnections')
const {keyVaultConn,appDbConn} = dbs
module.exports = {
    nodeEnv: process.env.NODE_ENV || 'development',
    db: process.env.MONGO_URI,
    port: process.env.PORT || 3000,
    sessionSecret: process.env.SESSION_SECRET,
    keyVaultConn, appDbConn
};