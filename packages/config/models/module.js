const mongoose = require('mongoose');
const { appDbConn } = require('../dbConnections');

const  moduleSchema = new mongoose.Schema({
    title: { type: String, required: true },
    pageContent : {type: String, required: true},
    category: { type: mongoose.Schema.Types.ObjectId, required: false },
    orderKey:{type: Number, required: false},
    course: { type: mongoose.Schema.Types.ObjectId, required: true },
    locked: { type: Boolean, required: true, default: false },
}, { timestamps: true });

module.exports = appDbConn.model('module', moduleSchema);

