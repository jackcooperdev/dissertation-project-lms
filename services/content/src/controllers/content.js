const fs = require('fs');

const {S3Client, PutObjectCommand} = require('@aws-sdk/client-s3');
const {getSignedUrl} = require('@aws-sdk/cloudfront-signer');

let s3, BUCKET_NAME, CLOUDFRONT_DOMAIN, KEY_PAIR_ID, PRIVATE_KEY;

try {
    s3 = new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY,
            secretAccessKey: process.env.AWS_ACCESS_SECRET,
        },
    });
    BUCKET_NAME = process.env.S3_BUCKET;
    CLOUDFRONT_DOMAIN = process.env.CLOUDFRONT_DOMAIN;
    KEY_PAIR_ID = process.env.CLOUDFRONT_KEY_PAIR_ID;
    PRIVATE_KEY = Buffer.from(process.env.AWSS3_PRIVATE_KEY, 'base64').toString('utf-8');
} catch (e) {
    if (process.env.NODE_ENV !== 'test') {
        console.error(e);
        process.exit(1);
    }
}

exports.handleContentUpload = async (req, res) => {
    let {key} = req.body;
    if (!req.file) return res.status(400).json({error: 'No file uploaded'});

    let processedPath = req.file.path;

    try {
        const s3_key = `${process.env.NODE_ENV}/${key}`;

        await s3.send(
            new PutObjectCommand({
                Bucket: BUCKET_NAME,
                Key: s3_key,
                Body: fs.createReadStream(processedPath),
                ContentType: req.file.mimetype,
            }),
        );

        fs.unlinkSync(processedPath);

        // Generate CloudFront signed URL (valid 1 hour)
        const signedUrl = getSignedUrl({
            url: `https://${CLOUDFRONT_DOMAIN}/${s3_key}`,
            keyPairId: KEY_PAIR_ID,
            privateKey: PRIVATE_KEY,
            dateLessThan: new Date(Date.now() + 3600 * 1000), // 1 hour
        });

        res.json({url: signedUrl, path: s3_key});


    } catch (e) {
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
