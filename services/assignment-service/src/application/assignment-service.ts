import {AssignmentModel} from "../infrastructure/models/Assignment.js";
import mongoose from "mongoose";

export class AssignmentService {
    test() {
        return 'hello'
    }

    async getSingleAssignment(assignmentId: string) {
        return AssignmentModel.findOne({_id: assignmentId});
    }

    async getAssignments(courseId: string) {
        return AssignmentModel.find({course: courseId}).select("_id title dueDate unlockAt").lean();
    }

    async updateAssignmentData(id:any,pageContent:any) {
        const foundAssignment = await AssignmentModel.findOne({_id:id});

        if (!foundAssignment) {
            throw new Error('ASSIGNMENT_NOT_FOUND');
        }

        foundAssignment.description = pageContent;

        await foundAssignment.save();

        return;
    }

    async createAssignment(course:any,title:any,desc:any, dueDate:any,maxMarks:any,content:any,unlockAt:any,subMeta:any, userId:any) {
        if (course.owner.toString() !== userId.toString() && !course.instructors.includes(userId)) {
            throw new Error('NOT_AUTHORIZED')
        }

        const finalUnlock = unlockAt || Date.now();

        if (dueDate < finalUnlock) {
            throw new Error('INVALID_DATES')
        }

        const newAssignment = new AssignmentModel({
            _id: new mongoose.Types.ObjectId(),
            title,
            course:course._id,
            description:desc,
            dueDate,
            maxMarks,
            content,
            createdBy: userId,
            submissionMetaData:subMeta,
        })

        await newAssignment.save();

        return newAssignment;

    }

    //async getAssignments()

}