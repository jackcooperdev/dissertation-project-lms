import mongoose from "mongoose";

const InfoSchema = new mongoose.Schema({
    name: {type: String, required: true},
    allowed_domains: {type: Array, default: false},
    admin_accounts: {type: Array, default: false},
    require_verification: {type: Boolean, default: true},

}, { timestamps: true })

export const InfoModel = mongoose.model('Info', InfoSchema);