const path = require('path');
require('@dotenvx/dotenvx').config({ path: __dirname + "/.env" })
//require("dotenv").config({ path: __dirname + "/.env" });
const mongoose = require('mongoose');

console.log(process.env.NODE_ENV);
// Database Access

function buildConnectionString(dbName) {
    return `${process.env.MONGO_INITIAL_STRING}/${dbName}${process.env.MONGO_END_STRING}`;
}

const keyVaultConn = mongoose.createConnection(buildConnectionString('lms-keystore'));
const appDbConn = mongoose.createConnection(buildConnectionString('csc3002-lms'));


module.exports = {
    nodeEnv: process.env.NODE_ENV || 'development',
    db: process.env.MONGO_URI,
    port: process.env.PORT || 3000,
    sessionSecret: process.env.SESSION_SECRET,
    buildConnectionString,
    keyVaultConn,
    appDbConn
};