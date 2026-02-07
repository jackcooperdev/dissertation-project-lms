import {S3Client, PutObjectCommand} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/cloudfront-signer";
import * as fs from "node:fs";
import dotenv from "dotenv";



export class S3Service {
    constructor(
        public s3:any,
        public BUCKET_NAME:string,
        public CLOUDFRONT_DOMAIN:string,
        public KEY_PAIR_ID:any,
        public PRIVATE_KEY:any,
        public NODE_ENV:any

    ) {}
    async uploadFile(key: any, path: any, file: any) {
        return new Promise(async (resolve, reject) => {
            try {
                const s3_key = `${this.NODE_ENV}/${key}`;

                await this.s3.send(
                    new PutObjectCommand({
                        Bucket: this.BUCKET_NAME,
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

    async generateURL(key: any) {
        return new Promise(async (resolve, reject) => {
            try {
                const s3_key = `${this.NODE_ENV}/${key}`;

                const signedUrl = getSignedUrl({
                    url: `https://${this.CLOUDFRONT_DOMAIN}/${s3_key}`,
                    keyPairId: this.KEY_PAIR_ID,
                    privateKey: this.PRIVATE_KEY,
                    dateLessThan: new Date(Date.now() + 3600 * 1000), // 1 hour
                });
                resolve(signedUrl);
            } catch (e) {
                reject(e);
            }
        })
    }

}
