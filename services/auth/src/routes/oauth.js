const express = require('express');
const oauthController = require("../controllers/oauthController");
const Passport = require("passport");
const {authorizePermissions} = require("@shared/middleware");
//const sessionController = require("../controllers/session");


const router = express.Router();


// Local Methods
router.post('/login', oauthController.localLogin)
router.post('/signup',oauthController.localSignup)

router.post('/grab-users',Passport.authenticate(['jwt'], {session: false}),authorizePermissions(['grab:users']), oauthController.grabUsersFromExternal);

// Logout
/*router.post('/logout', Passport.authenticate(['jwt'], {session: false}), sessionController.logout);
router.get('/logout-all', Passport.authenticate(['jwt'], {session: false}), sessionController.logoutAllSessions);*/

// Refresh
router.post('/refresh', oauthController.refreshToken);


module.exports = router;