import express from 'express';
import {ContentService} from "../application/content-service.js";
import {requireInternalService} from "../security/require-gateway.js";
import morgan from "morgan";
import {S3Client, PutObjectCommand} from "@aws-sdk/client-s3";
import {contentRouter} from "./routes.js";
import {S3Service} from "../application/s3.js";
import fs from "node:fs";

export function createApp() {
    let s3: any, BUCKET_NAME: any, CLOUDFRONT_DOMAIN: any, KEY_PAIR_ID: any, PRIVATE_KEY: any;
    try {
        // @ts-ignore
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
        // @ts-ignore
        PRIVATE_KEY = Buffer.from(process.env.AWSS3_PRIVATE_KEY, 'base64').toString('utf-8');
    } catch (e) {
        if (process.env.NODE_ENV !== 'test') {
            console.error(e);
            process.exit(1);
        }
    }
    const app = express();
    const s3Service = new S3Service(s3,BUCKET_NAME,CLOUDFRONT_DOMAIN, KEY_PAIR_ID, PRIVATE_KEY,process.env.NODE_ENV);
    const contentService = new ContentService(s3Service);

    const requireFromGateway = requireInternalService({
        serviceSecret: process.env.SERVICE_JWT_SECRET!,
        serviceName: 'content-service'
    });

    app.use(requireFromGateway);

    app.use(express.json());
    app.use(morgan('dev'));

    app.use("/", contentRouter(contentService));
    app.get("/health", (_req, res) => res.json({ok: true}));

    return app;

}