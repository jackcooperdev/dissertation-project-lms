const crypto = require('crypto');
const localAccount = require('../models/local_login_method');
const {Types} = require("mongoose");

async function createVerificationPayload(localAccount, payload_data) {
    return new Promise(async (resolve, reject) => {
        try {

            const secretKeyString = crypto.randomBytes(32).toString("hex");
            const secretKeyIdent = new Types.ObjectId();

            // Save Secret Key
            localAccount.plainVerificationToken =secretKeyString;
            localAccount.verificationIdentifier = secretKeyIdent;

            await localAccount.save();

            const key = Buffer.from(secretKeyString,'hex');
            const iv = crypto.randomBytes(16);
            const timestamp = Date.now();
            const payload = `${payload_data}|${timestamp}`;
            const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

            let encrypted = cipher.update(payload, 'utf-8', 'hex');
            encrypted += cipher.final('hex');

            const verificationToken = `${iv.toString('hex')}:${encrypted}:${secretKeyIdent}`;

            resolve(verificationToken);

        } catch (e) {
            reject(e);
        }
    })
}



async function verifyVerificationPayload(token) {
    return new Promise(async (resolve, reject) => {
        try {
            const parts = token.split(':');

            if (parts.length !== 3) {
                reject('Invalid token provided');
            }

            const iv_hex = parts[0]
            const encryptedPayload_hex = parts[1];
            const identifier = parts[2];

            let foundAccount = await localAccount.findOne({verificationIdentifier: identifier},undefined,undefined).select("+verificationToken");
            await foundAccount.decryptSensitiveFields();
            if (!foundAccount) {
                reject('Invalid token provided');
                return;
            }

            let secretKeyString = foundAccount.verificationToken_dec;
            const key = Buffer.from(secretKeyString, 'hex');
            const iv = Buffer.from(iv_hex, 'hex');

            let decryptedPayload;

            const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
            let decrypted = decipher.update(encryptedPayload_hex, 'hex', 'utf-8');
            decrypted += decipher.final('utf-8');
            decryptedPayload = decrypted;

            const [payload_data, timestamp] = decryptedPayload.split('|');
            const tokenTimestamp = parseInt(timestamp, 10);

            if (isNaN(tokenTimestamp)) {
                reject('Invalid token provided');
                return
            }

            const fiveMinutesAgo = Date.now() - (5 * 60 * 1000)
            if (tokenTimestamp < fiveMinutesAgo) {
                console.log('')
                reject('Invalid token provided');
            }

            foundAccount.plainVerificationToken = "null";
            foundAccount.verificationIdentifier = null;

            await foundAccount.save();

            let output = {
                userData:foundAccount,
                payload_data,
                timestamp,
            }


            resolve(output);
        } catch (e) {
            console.log(e)
            reject('invalid token provided');
        }
    })
}

module.exports = {createVerificationPayload, verifyVerificationPayload}