const {verifyVerificationPayload, createVerificationPayload} = require("../services/verificationHandler");
const user_model = require("../models/accountData");
const localAccount = require("../models/local_login_method");
const {sendEmail} = require("../utils/mailTransporter");
exports.verifyEmail = async (req, res) => {
    try {
        if (!req.query.token) {
            res.sendStatus(401);
        } else {
            let { userData} = await verifyVerificationPayload(req.query.token);
            userData.verified = true;
            await userData.save();

            res.send("Email Verified");
        }
    } catch (e) {
        res.status(500).send('Invalid Email Verification Link')
    }
}


exports.startEmailVerification = async (req, res) => {
    try {
        let user = await user_model.findOne({_id: req.user._id}, undefined, undefined).select("+email_enc");
        await user.decryptSensitiveFields();
        let {username, email} = user;
        let localAccountInfo = await localAccount.findOne({account: user._id});
        if (localAccountInfo.verified) {
            return res.status(401).json({message: 'User already verified'});
        }
        let verificationToken = await createVerificationPayload(localAccountInfo, email);

        const currentURL = `${req.protocol}://${req.get('host')}/api/account/verify-email?token=${verificationToken}`;
        sendEmail(email, username, 'call_to_action', 'Please Verify Your Email', 'In Order to use the LMS please verify you email below.', {
            "cta_link": currentURL, "cta_text": "Verify Email Address",
        }).then(function () {
            console.log('Email Verification Sent')
        })

        res.sendStatus(200)


    } catch (err) {
        console.error(err);
        res.status(500).json({message: 'Server error'});
    }
};


exports.upgradeRole = async (req, res) => {
    try {
        let {email} = req.body;
        let {role} = req.params;

        // Find User
        let user = await user_model.findByEmail(email);
        if (user) {
            user.role = role;
            user.tokenVersion += 1;
            await user.save();
            res.sendStatus(200);
        } else {
            res.error('User Not Found', 404);
        }
     res.sendStatus(200);
    } catch (e) {
        res.status(401)
    }
}
