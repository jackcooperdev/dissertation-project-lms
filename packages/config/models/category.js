const mongoose = require('mongoose');
const { appDbConn } = require('../dbConnections');

const  categorySchema = new mongoose.Schema({
    title: { type: String, required: true },
    course: { type: mongoose.Schema.Types.ObjectId, required: true },

}, { timestamps: true });

module.exports = appDbConn.model('category', categorySchema);

