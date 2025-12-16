const fs = require('fs');

const {S3Client, PutObjectCommand} = require('@aws-sdk/client-s3');
const {getSignedUrl} = require('@aws-sdk/cloudfront-signer');
const {uploadFile, generateURL} = require("../services/s3");



exports.handleContentUpload = async (req, res) => {
    let {key} = req.body;
    console.log(req.body);
    if (!req.file) return res.status(400).json({error: 'No file uploaded'});

    let processedPath = req.file.path;

    try {



        //await uploadFile(key, processedPath,req.file);
        let signedUrl = "";
        //let signedUrl = await generateURL(key);
        // Generate CloudFront signed URL (valid 1 hour)
        res.json({url: signedUrl, path: `${process.env.NODE_ENV}/${key}`});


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
