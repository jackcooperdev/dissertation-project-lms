const mongoose = require('mongoose');
const config = require('@shared/config');

const KeyVaultSchema = new mongoose.Schema({
    _id:String,
    key: Buffer,
    active: {type: Boolean, default: true},
    createdAt: {type: Date, default: Date.now},
    retiredAt:Date
})

module.exports = config.keyVaultConn.model("KeyVault", KeyVaultSchema, "__keyVault");
