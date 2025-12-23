const mongoose = require('mongoose');
const { appDbConn } = require('../dbConnections');
const fileSchema = require('./file')
const  submissionSchema = new mongoose.Schema({
    student: {type: mongoose.Schema.Types.ObjectId, required: true},
    assignment: {type: mongoose.Schema.Types.ObjectId, required: true},
    files: [{ type: mongoose.Schema.Types.ObjectId, required: true, ref: fileSchema }],
}, { timestamps: true });

module.exports = appDbConn.model('submission', submissionSchema);

