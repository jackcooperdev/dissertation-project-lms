const bcrypt = require("bcryptjs");
const {Types} = require("mongoose");
const userItem = require('../models/user_item');

const {createVerificationPayload} = require("./verificationHandler");
const {sendEmail} = require("../utils/mailTransporter");
const {upgradeRoles} = require("../utils/roleUpgrader");


async function createUser(name, email, password, isLocal = true) {
    return new Promise(async (resolve, reject) => {
        try {
            // Hash Password
            const hashedPassword = await bcrypt.hash(password, 12);

            // Check Email

            let foundAccount = await userItem.findByEmail(email)
            if (foundAccount) {
                reject({code: 409, message: 'EMAIL_TAKEN'})
                return;
            }



            // Create Users Unique ID
            let userInfoID = new Types.ObjectId();
            let userAccountInfoID = new Types.ObjectId();
            let verified = false;
            const newUser = new userItem({
                _id: userAccountInfoID,
                account: userInfoID,
                password: hashedPassword,
                name,
                plainEmail: email,
                verified,
            });
            await newUser.save();

            let user = await upgradeRoles(newUser, email);

            let verificationToken = await createVerificationPayload(newUser, email);
            const currentURL = `${process.env.AUTH_ISSUER}/api/account/verify-email?token=${verificationToken}`;

       /*     // Send Email
            sendEmail(email, username, 'call_to_action', 'Please Verify Your Email', 'In Order to use the LMS please verify you email below.', {
                "cta_link": currentURL, "cta_text": "Verify Email Address",
            }).then(function () {
                //console.log('Email Verification Sent')
            })*/


            resolve(newUser);
        } catch (e) {
            console.error(e);
            reject(e);
        }
    })
}


module.exports = {createUser}