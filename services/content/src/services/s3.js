const {S3Client, PutObjectCommand} = require("@aws-sdk/client-s3");
const fs = require("fs");
const {getSignedUrl} = require("@aws-sdk/cloudfront-signer");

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

async function uploadFile(key, path, file) {
    return new Promise(async (resolve, reject) => {
        try {
            const s3_key = `${process.env.NODE_ENV}/${key}`;

            await s3.send(
                new PutObjectCommand({
                    Bucket: BUCKET_NAME,
                    Key: s3_key,
                    Body: fs.createReadStream(path),
                    ContentType: file.mimetype,
                }),
            );
            fs.unlinkSync(path);
            resolve(true);
        } catch (e) {
            reject(e);
        }
    })
}


async function generateURL(key) {
    return new Promise(async (resolve, reject) => {
        try {
            const s3_key = `${process.env.NODE_ENV}/${key}`;

            const signedUrl = getSignedUrl({
                url: `https://${CLOUDFRONT_DOMAIN}/${s3_key}`,
                keyPairId: KEY_PAIR_ID,
                privateKey: PRIVATE_KEY,
                dateLessThan: new Date(Date.now() + 3600 * 1000), // 1 hour
            });
            resolve(signedUrl);
        } catch (e) {
            reject(e);
        }
    })
}


module.exports = {uploadFile,generateURL};