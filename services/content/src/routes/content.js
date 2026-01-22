const express = require('express');
const router = express.Router();
const {authenticate, authorizePermissions} = require('@shared/middleware')
const content = require('../controllers/content-routes');
const multer = require('multer');
const upload = multer({dest: 'uploads/'})

router.post('/', authenticate(), authorizePermissions(['upload:content']),upload.single('content'), content.handleContentUpload);
router.post('/generate-links', authenticate(), authorizePermissions(['get:content']), content.getContent);
router.get('/:id', authenticate(),content.getContent);

module.exports = router;