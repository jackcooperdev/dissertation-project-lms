const mongoose = require('mongoose');
const { appDbConn } = require('@shared/config');

const  assignmentSchema = new mongoose.Schema({
    title: { type: String, required: true },
    course: { type: mongoose.Schema.Types.ObjectId, required: true },
    description: { type: String, required: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    dueDate: { type: Date, required: false },
    maxMarks: { type: Number, required: false },

    content: { type: String, required: false },

    released: { type: Boolean, default: false },
    unlockAt: { type: Date, required: false },

}, { timestamps: true });

module.exports = appDbConn.model('assignment', assignmentSchema);

