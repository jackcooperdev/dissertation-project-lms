const mongoose = require('mongoose');
const {appDbConn} = require("@shared/config");

const refreshTokenSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User'
    },
    // Encrypt??
    token: {
        type: String, required: true
    },
    familyId: {
        type: String, required: true
    },
    expiresAt: {
        type: Date, required: true
    },
    createdAt: {
        type: Date, default: Date.now
    },
    rotatedAt: {
        type: Date, default: null
    },
    scopes: {
        type: Array
    },
    revokedAt: {
        type: Date, default: null
    },
    revokeReason: {
        type: String, enum: ['logout', 'rotated', 'compromised'], default: null
    },
    device: {
        type: String, default: null
    },
    associatedJTI: {
        type: String, default: null
    },
    // Encrypt??
    ip: {
        type: String, default: null
    }
});

refreshTokenSchema.index({expiresAt: 1}, {expireAfterSeconds: 0});

module.exports = appDbConn.model('RefreshToken', refreshTokenSchema);
