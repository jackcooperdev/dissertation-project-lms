const express = require('express');
const oauthController = require("../controllers/oauthController");
const Passport = require("passport");
//const sessionController = require("../controllers/session");


const router = express.Router();


// Local Methods
router.post('/login', oauthController.localLogin)
router.post('/signup',oauthController.localSignup)

// Logout
/*router.post('/logout', Passport.authenticate(['jwt'], {session: false}), sessionController.logout);
router.get('/logout-all', Passport.authenticate(['jwt'], {session: false}), sessionController.logoutAllSessions);*/

// Refresh
router.post('/refresh', oauthController.refreshToken);


module.exports = router;