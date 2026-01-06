const mongoose = require('mongoose');
const { appDbConn } = require('../dbConnections');
const fileSchema = require('./file')
const  submissionSchema = new mongoose.Schema({
    student: {type: mongoose.Schema.Types.ObjectId, required: true},
    assignment: {type: mongoose.Schema.Types.ObjectId, required: true},
    files: [{ type: mongoose.Schema.Types.ObjectId, required: true, ref: fileSchema }],
    grade: {type: Number, default: null},
    graded: {type: Boolean, default: false},
}, { timestamps: true });

module.exports = appDbConn.model('submission', submissionSchema);

