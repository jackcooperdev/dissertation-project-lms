const fs = require('fs');

const {S3Client, PutObjectCommand} = require('@aws-sdk/client-s3');
const {getSignedUrl} = require('@aws-sdk/cloudfront-signer');
const {uploadFile, generateURL} = require("../services/s3");
const mongoose = require('mongoose');
const courseModel = require("@shared/config/models/course");
const assignmentModel = require("@shared/config/models/assignment");
const fileModel = require("@shared/config/models/file");

exports.handleContentUpload = async (req, res) => {

    try {
        let {course, type} = req.body;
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
                return res.status(401).send({message: 'Not Authorized'});
            }
        } else if (type === 'submission') {
            // Assume Assignment Upload
            assignment  =  req.body.assignment;
            version = 1;
            if (!assignment) {
                return res.status(400).json({error: 'No submission'});
            }

            let courseInfo = await courseModel.findOne({_id: course, students:req.user._id});

            if (!courseInfo) {
                return res.sendStatus(401)
            }
            let assignmentInfo = await assignmentModel.findOne({_id:assignment});
            let fileMimeType = req.file.mimetype;

            // Validate Mime Type
            if (assignmentInfo.submissionMetaData.mimeTypesAllowed && !assignmentInfo.submissionMetaData.mimeTypesAllowed.includes(fileMimeType)) {
                return res.status(400).json({error: 'Invalid File Type'});
            }

            let alreadySubbed = await  fileModel.findOne({assignment:assignment,uploader:req.user._id});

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
            _id:fileID,
            key:key,
            friendlyName:req.file.originalname,
            uploader:req.user._id,
            course:course,
            assignment,
            version

        })

        await entryData.save();
        await uploadFile(key, processedPath,req.file);
        //let signedUrl = "";
        let signedUrl = await generateURL(key);
        // Generate CloudFront signed URL (valid 1 hour)
        res.json({url: signedUrl, path: `${process.env.NODE_ENV}/${key}`,meta:entryData});


    } catch (e) {
        console.log('catch')
        return res.error(e)
    }
}

exports.getContent = async (req, res) => {
    let {content} = req.body;


    try {
        let output = [];
        for (let con of content) {
            // S3 Key
            const key = `${process.env.NODE_ENV}/${con}`;

            // Generate CloudFront signed URL (valid 1 hour)
            const signedUrl = getSignedUrl({
                url: `https://${CLOUDFRONT_DOMAIN}/${key}`,
                keyPairId: KEY_PAIR_ID,
                privateKey: PRIVATE_KEY,
                dateLessThan: new Date(Date.now() + 3600 * 1000), // 1 hour
            });

            output.push({url: signedUrl, actualPath: key, path: con});
        }
        if (output.length === 1) {
            output = output[0];
        }

        res.json(output);
    } catch (e) {
        console.error(e);
        return res.status(400).json({error: 'Server Error'});
    }
};
