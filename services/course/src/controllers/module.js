const courseSchema = require('@shared/config/models/course')
const categorySchema = require('@shared/config/models/category');
const moduleSchema = require('@shared/config/models/module')
const fileSchema = require('@shared/config/models/file');
const mongoose = require('mongoose');


function generateOrderKey(prev, next) {
    if (prev == null && next == null) return 1000;
    if (prev == null) return next - 1000;
    if (next == null) return prev + 1000;
    return (prev + next) / 2;
}


exports.getModules = async (req, res, next) => {
    const {course} = req.params;
    const {specPage} = req.query;

    if (!course) return res.status(400).json({error: 'Course not found'});
    try {

        let foundCourses = await courseSchema.findOne({_id: course})

        if (!foundCourses) return res.status(400).json({error: 'Course not found'});

        if (specPage) {
            let filter = {};
            if (specPage === 'main') {
                filter = {course: course, locked: true}
            } else {
                filter = {_id: specPage};
            }

            let foundMod = await moduleSchema.findOne(filter).lean();

            foundMod['files'] = await fileSchema.find({module: foundMod._id});

            if (!foundMod) return res.status(400).json({error: 'Module not found'});

            res.status(200).json({found: foundMod});

        } else {


            let cats = await categorySchema.find({course: course}).select("_id title");

            let out = [];

            for (cat of cats) {
                let obj = {
                    categoryInfo: cat,
                    modules: []
                };
                obj.modules = await moduleSchema.find({course: course, category: cat._id}).sort({
                    orderKey: 1,
                    _id: 1
                }).select("_id title");
                out.push(obj);
            }
            res.status(200).json({message: 'modules found', cats: out})
        }
    } catch (e) {
        res.status(200).json({message: 'modules found', cats: {}})
    }


}

exports.updateContent =  async (req, res, next) => {
    let {pageContent} = req.body;
    let {id}  = req.params;

    let foundModule = await moduleSchema.findOne({_id:id});

    if (!foundModule) return res.status(400).json({error: 'Module not found'});

    foundModule.pageContent = pageContent;

    foundModule.save();

    res.status(200).json({message: 'updated'});

}
exports.createModule = async (req, res) => {
    const {title, pageContent, category, afterId, beforeId, course} = req.body;

    if (!title || !pageContent || !category || !course) {
        return res.status(400).json({message: 'Missing Params'})
    }

    let foundCourse = await courseSchema.findOne({_id: course});

    if (!foundCourse) {
        return res.status(404).json({message: 'Course not found'})
    }

    let foundCat = await categorySchema.findOne({_id: category});

    if (!foundCat) {
        return res.status(404).json({message: 'Cat not found'})
    }


    let prev = null;
    let next = null;

    if (afterId) {
        prev = await moduleSchema.findById(afterId).select('orderKey');
        if (!prev) {
            return res.status(400).json({message: 'afterId not found'})
        }
    }

    if (beforeId) {
        next = await moduleSchema.findById(beforeId).select('orderKey');
        if (!next) {
            return res.status(400).json({message: 'beforeId not found'})
        }
    }

    if (!afterId && !beforeId) {
        prev = await moduleSchema.findOne({category: category}).sort({orderKey: -1}).select('orderKey');
    }

    if (afterId && !beforeId) {
        next = await moduleSchema.findOne({orderKey: {$gt: prev?.orderKey}}).sort({orderKey: 1}).select('orderKey');
    }
    if (!afterId && beforeId) {
        prev = await moduleSchema.findOne({orderKey: {$lt: next?.orderKey}}).sort({orderKey: -1}).select('orderKey');
    }

    const orderKey = generateOrderKey(prev?.orderKey ?? null, next?.orderKey ?? null)
    let modID = new mongoose.Types.ObjectId();
    const newMod = new moduleSchema({
        _id: modID,
        title, pageContent, category, course,
        orderKey
    })

    await newMod.save();

    res.status(201).json({message: 'created', module: newMod})

}


exports.createCat = async (req, res) => {
    const {course, title} = req.body;

    if (!course || !title) {
        return res.status(400).json({message: 'Missing Params'})
    }

    let foundCourse = await courseSchema.findOne({_id: course});

    if (!foundCourse) {
        return res.status(404).json({message: 'Course not found'})
    }
    let catID = new mongoose.Types.ObjectId()
    let newCat = new categorySchema({
        _id: catID,
        title, course
    })

    await newCat.save();

    res.status(201).json({message: 'Category created', category: newCat})
}

/*
exports.createCourse = async (req, res) => {}
exports.createCourse = async (req, res) => {}
exports.createCourse = async (req, res) => {}
*/
