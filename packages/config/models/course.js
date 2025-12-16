const mongoose = require('mongoose');
const { appDbConn } = require('../dbConnections');

const  courseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    courseCode: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, required: true },
    instructors: [{ type: mongoose.Schema.Types.ObjectId }],
    hideFromGlobal: { type: Boolean, default: false },
    joinFromCode: { type: Boolean, default: false },
    joinCode: { type: String, required: false },
    internalIdent: {type: String, unique:true, required: true },
    students: [{ type: mongoose.Schema.Types.ObjectId }],

}, { timestamps: true });

module.exports = appDbConn.model('course', courseSchema);

