const mongoose = require('mongoose');
const { appDbConn } = require('@shared/config');

const  courseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    courseCode: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, required: true },
    instructors: [{ type: mongoose.Schema.Types.ObjectId }],
    hideFromGlobal: { type: Boolean, default: false },
    joinFromCode: { type: Boolean, default: false },
    joinCode: { type: String, required: false },

    students: [{ type: mongoose.Schema.Types.ObjectId }],

}, { timestamps: true });

module.exports = appDbConn.model('course', courseSchema);

