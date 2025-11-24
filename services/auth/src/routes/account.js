const express = require('express');
const accountManager = require("../controllers/account_management");
const authorizePermissions = require('../middleware/permissionMiddleware');
const Passport = require("passport");
const passport = require("passport");
//const sessionController = require("../controllers/session");


const router = express.Router();

// Verify Email
router.get('/verify-email', accountManager.verifyEmail);
router.post('/verify-email', Passport.authenticate(['jwt'], { session: false }),accountManager.startEmailVerification)

router.post('/promote-to/:role', Passport.authenticate(['jwt'], { session: false }),authorizePermissions(['promote:user']),accountManager.upgradeRole)

module.exports = router;