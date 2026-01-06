const fs = require('fs');

const {S3Client, PutObjectCommand} = require('@aws-sdk/client-s3');
const {getSignedUrl} = require('@aws-sdk/cloudfront-signer');
const {uploadFile, generateURL} = require("../services/s3");
const mongoose = require('mongoose');
const axios = require('axios');
const courseModel = require("@shared/config/models/course");
const assignmentModel = require("@shared/config/models/assignment");
const fileModel = require("@shared/config/models/file");

exports.handleContentUpload = async (req, res) => {

    try {
        console.log('STARTING UPLOAD PROC')
        let {course, type, module} = req.body;
        if (!req.file) return res.status(400).json({error: 'No file uploaded'});

        let processedPath = req.file.path;
        let key;
        let assignment;
        let version;
        if (type === 'course') {
            let unique_key = new mongoose.Types.ObjectId();

            // Check if User is allowed to upload course content

            let courseInfo = await courseModel.findOne({_id: course});

            key = `${course}/course_content/${unique_key}`;

            let user = new mongoose.Types.ObjectId(req.user._id);
            if (courseInfo.owner.toString() !== user.toString() && !courseInfo.instructors.includes(user)) {
                console.log('failed at owner')
                return res.status(401).send({message: 'Not Authorized'});
            }
        } else if (type === 'submission') {
            module = new mongoose.Types.ObjectId();
            // Assume Assignment Upload
            assignment = req.body.assignment;
            version = 1;
            if (!assignment) {
                return res.status(400).json({error: 'No submission'});
            }

            let courseInfo = await courseModel.findOne({_id: course, students: req.user._id});

            if (!courseInfo) {
                console.log('failed at course')
                console.log(req.body)
                return res.sendStatus(401)
            }
            let assignmentInfo = await assignmentModel.findOne({_id: assignment});
            let fileMimeType = req.file.mimetype;

            // Validate Mime Type (DEBUG Disabled For Now)
         /*   if (assignmentInfo.submissionMetaData.mimeTypesAllowed && !assignmentInfo.submissionMetaData.mimeTypesAllowed.includes(fileMimeType)) {
                console.log('mime issue')
                return res.status(400).json({error: 'Invalid File Type'});
            }*/

            let alreadySubbed = await fileModel.findOne({assignment: assignment, uploader: req.user._id});

            if (alreadySubbed) {
                console.log(alreadySubbed);
                return res.status(400).json({error: 'Already Submitted'});
            }

            // TODO Submission Versioning
            let unique_key = new mongoose.Types.ObjectId();
            key = `${course}/assignments/${assignment}/${unique_key}`;
        } else {
            return res.sendStatus(404);
        }

        // Add Entry to DB
        let fileID = new mongoose.Types.ObjectId();
        let entryData = new fileModel({
            _id: fileID,
            key: key,
            module: module,
            friendlyName: req.file.originalname,
            uploader: req.user._id,
            course: course
        })

        await entryData.save();
        await uploadFile(key, processedPath, req.file);
        //let signedUrl = "";
        let signedUrl = await generateURL(key);
        // Generate CloudFront signed URL (valid 1 hour)
        res.json({url: signedUrl, path: `${process.env.NODE_ENV}/${key}`, meta: entryData});


    } catch (e) {
        console.log(e)
        console.log('catch')
        return res.error(e)
    }
}

exports.getContent = async (req, res) => {
    let {id} = req.params;


    try {
        let foundFile = await fileModel.findOne({_id: id});
        if (!foundFile) {
            return res.status(404).json({error: 'File not found'});
        }

        const key = `${process.env.NODE_ENV}/${foundFile.key}`;

        const signedUrl = await generateURL(foundFile.key)


        res.json({url:signedUrl, meta: key});

    } catch (err) {
         console.error("Asset proxy error:", err.message);
    res.status(500).json({ error: "Unable to stream asset" });
    }
};
