const mongoose = require('mongoose');
// Database Access

function buildConnectionString(dbName) {
    return `${process.env.MONGO_INITIAL_STRING}/${dbName}${process.env.MONGO_END_STRING}`;
}

const keyVaultConn = mongoose.createConnection(buildConnectionString('lms-keystore'));
const appDbConn = mongoose.createConnection(buildConnectionString('csc3002-lms'));


module.exports = {keyVaultConn, appDbConn};