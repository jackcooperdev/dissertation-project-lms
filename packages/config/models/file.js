const mongoose = require('mongoose');
const { appDbConn } = require('../dbConnections');

const  fileSchema = new mongoose.Schema({
    key: {type: String, required: true},
    friendlyName: {type: String, required: true},
    course: {type: mongoose.Schema.Types.ObjectId, required: true},
    uploader: {type: mongoose.Schema.Types.ObjectId, required: true},

}, { timestamps: true });

module.exports = appDbConn.model('file', fileSchema);

