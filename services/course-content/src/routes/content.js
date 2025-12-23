const express = require('express');
const router = express.Router();
const {authenticate, authorizePermissions} = require('@shared/middleware')
const content = require('../controllers/content');

router.post('/assignment', authenticate(),authorizePermissions(['create:assignments']), content.createAssignment)
router.post('/assignment/submission', authenticate(), authorizePermissions(['upload:content']), content.createSubmission);

router.get('/assignment', authenticate(),authorizePermissions(['create:assignments']), content.getAssignments)
router.get('/assignment/submission', authenticate(),authorizePermissions(['create:assignments']), content.getSubmission)
module.exports = router;