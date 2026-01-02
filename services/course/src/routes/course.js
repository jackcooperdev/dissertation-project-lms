const express = require('express');
const router = express.Router();
const {authenticate, authorizePermissions} = require('@shared/middleware')
const courseManager = require('../controllers/course');
const moduleManager = require('../controllers/module');
router.head('/', async (req, res) => {
    res.sendStatus(200);
});


router.get('/',authenticate(),authorizePermissions(['view:global_courses']), courseManager.getCourse('all'));
router.get('/assigned',authenticate(), courseManager.getCourse('assigned'));

router.post('/',authenticate(),authorizePermissions(['create:course']), courseManager.createCourse);
router.put('/',authenticate(),authorizePermissions(['edit:course']), courseManager.editCourse);
router.delete('/',authenticate(),authorizePermissions(['delete:course']), courseManager.deleteCourse);

router.post('/join',authenticate(), courseManager.joinCourseByCode);

router.post('/module',authenticate(),moduleManager.createModule);
router.put('/module/:id/content',authenticate(),moduleManager.updateContent);
router.post('/module/category',authenticate(),moduleManager.createCat);
router.get('/module/:course',authenticate(),moduleManager.getModules);

module.exports = router;