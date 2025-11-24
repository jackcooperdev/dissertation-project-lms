const bcrypt = require("bcryptjs");
const {Types} = require("mongoose");
const user_model = require("../models/accountData");
const localAccount = require("../models/local_login_method");
const {createVerificationPayload} = require("./verificationHandler");
const {sendEmail} = require("../utils/mailTransporter");
const {upgradeRoles} = require("../utils/roleUpgrader");


async function createUser(username, name, email, password, isLocal = true) {
    return new Promise(async (resolve, reject) => {
        try {
            // Hash Password
            const hashedPassword = await bcrypt.hash(password, 12);

            // Check Email

            let foundAccount = await user_model.findByEmail(email)

            if (foundAccount) {
                reject({code: 409, message: 'EMAIL_TAKEN'})
                return;
            }

            // Check Username

            if (!username) {
                reject({code: 409, message: 'USERNAME_TAKEN'})
                return;
            }

            // Create Users Unique ID
            let userInfoID = new Types.ObjectId();
            let userAccountInfoID = new Types.ObjectId();
            let verified = false;

            const newLocalUser = new localAccount({
                _id: userAccountInfoID,
                account: userInfoID,
                password: hashedPassword,
                verified,
            });
            await newLocalUser.save();

            // Create User
            const newUser = new user_model({
                _id: userInfoID,
                username,
                name,
                plainEmail: email,
            })

            // Save User
            await newUser.save();

            let user = await upgradeRoles(newUser, email);

            let verificationToken = await createVerificationPayload(newLocalUser, email);
            const currentURL = `${process.env.AUTH_ISSUER}/api/account/verify-email?token=${verificationToken}`;

            // Send Email
            sendEmail(email, username, 'call_to_action', 'Please Verify Your Email', 'In Order to use the LMS please verify you email below.', {
                "cta_link": currentURL, "cta_text": "Verify Email Address",
            }).then(function () {
                //console.log('Email Verification Sent')
            })


            resolve(newUser);
        } catch (e) {
            console.error(e);
            reject(e);
        }
    })
}


module.exports = {createUser}