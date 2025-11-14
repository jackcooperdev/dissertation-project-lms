const express = require('express');
const oauthController = require("../controllers/oauthController");
const Passport = require("passport");
//const sessionController = require("../controllers/session");


const router = express.Router();

// Authorize Route (Start / End)
router.get('/authorize', oauthController.checkAuthorization);
router.get('/login', oauthController.renderLoginPage);

// Local Methods
router.post('/login/local', oauthController.localLogin)
router.post('/signup/local',oauthController.localSignup)

router.post('/authorize/exchange', oauthController.exchangeToken)

// Social Methods
/*router.get('/login/:strategy', oauthController.social('login'))
router.get('/signup/:strategy', oauthController.social('signup'))
router.get('/redirect/:strategy', oauthController.socialRedirects)*/

// Logout
/*router.post('/logout', Passport.authenticate(['jwt'], {session: false}), sessionController.logout);
router.get('/logout-all', Passport.authenticate(['jwt'], {session: false}), sessionController.logoutAllSessions);*/

// Refresh
router.post('/refresh', oauthController.refreshToken);


module.exports = router;