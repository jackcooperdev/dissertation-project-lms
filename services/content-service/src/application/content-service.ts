import * as mongoose from "mongoose";
import {FileModel} from "../domain/models/File";
import {S3Service} from "./s3";

export class ContentService {
    constructor(private s3: S3Service){}
    async handleContentUpload(course:any,type:any,module:any,assignment:any,file:any,userId:any) {
        if (!file) {
            throw new Error('No file uploaded');
        }

        let key;
        let version = 1;

        if (type === 'course') {
            const uniqueKey = new mongoose.Types.ObjectId();

            // We need Course
        /*    if (course.owner.toString() !== userId && !course.instructors.includes(userId)) {
                throw new Error('Not Authorized');
            }*/

            key = `${course}/course_content/${uniqueKey}`;
        } else {
            if (!assignment) {
                throw new Error('Not Authorized');
            }

            const alreadySubbed = await FileModel.findOne({
                assignment:assignment,uploader:userId
            })

            if (alreadySubbed) {
                throw new Error('Already Subbed');
            }

            const uniqueKey = new mongoose.Types.ObjectId();

            key = `${course}/assignments/${assignment}/${uniqueKey}`;
        }

        // Create DB Entry

        const fileID = new mongoose.Types.ObjectId();
        const entryData = new FileModel({
            _id:fileID,key,module, friendlyName:file.originalname,uploader:userId,course:course
        })

        await entryData.save();
        await this.s3.uploadFile(key,file.path,file);

        return await this.s3.generateURL(key);
    }

    async getContent(id:any) {
        const foundFile = await FileModel.findOne({_id:id});

        if (!foundFile) {
            throw new Error('No file uploaded');
        }

        return await this.s3.generateURL(foundFile.key);
    }
}