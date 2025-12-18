const mongoose = require('mongoose');
const { appDbConn } = require('../dbConnections');

const  fileSchema = new mongoose.Schema({
    key: {type: String, required: true},
    friendlyName: {type: String, required: true},
    course: {type: mongoose.Schema.Types.ObjectId, required: true},
    uploader: {type: mongoose.Schema.Types.ObjectId, required: true},

    // Submission Only Data
    assignment: {type: mongoose.Schema.Types.ObjectId, required: false},
    version:{type: Number, required: false},

}, { timestamps: true });

module.exports = appDbConn.model('file', fileSchema);

