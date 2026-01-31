import {SubmissionModel} from "../infrastructure/models/Submission.js";
import * as QueryString from "node:querystring";

export class SubmissionService {

        async createSubmission(files: any[], assignment: string | undefined, userId: string | string[] | undefined){
            const newSub = new SubmissionModel({
                files:files,
                assignment:assignment,
                student:userId
            });

            await newSub.save();
            return newSub;
        }

        async getStudentSubmission(userId: string | string[] | undefined, assignment: any) {
            return SubmissionModel.findOne({assignment, student: userId}).lean();
        }


        async getSubmissions(assignment:any) {
            return SubmissionModel.find({assignment}).lean()
        }

        async gradeAssignment(sub:any, grade:any) {
            const foundSub = await SubmissionModel.findOne({_id:sub});

            if (!foundSub) {
                throw new Error('Submission not found');
            }


            foundSub.graded = true
            foundSub.grade = grade;

            await foundSub.save();

            return;

        }

}