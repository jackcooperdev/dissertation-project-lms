const express = require('express');
const router = express.Router();
const {authenticate, authorizePermissions} = require('@shared/middleware')
const content = require('../controllers/content');

router.post('/asssignment', authenticate(),authorizePermissions(['create:assignments']), content.createAssignment)

module.exports = router;