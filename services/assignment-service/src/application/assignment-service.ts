import {AssignmentModel} from "../infrastructure/models/Assignment.js";
import mongoose from "mongoose";
import {QuizModel} from "../infrastructure/models/Quiz.js";
import {QuestionModel} from "../infrastructure/models/Question.js";

export class AssignmentService {
    test() {
        return 'hello'
    }

    async getSingleAssignment(assignmentId: string,role:string) {
        let assignment = await AssignmentModel.findOne({_id:assignmentId}).lean();

        if (!assignment) {
            throw new Error('Not found');
        }

        if (assignment.type === 'quiz') {
            let select = "";
            if (role === 'student') {
                select = "-mcq_answer -short_answer"
            }

            // @ts-ignore
            assignment['questions'] = await QuestionModel.find({quizId: assignmentId}).select(select);

        }

        return assignment;
    }

    async getAssignments(courseId: string) {
        return AssignmentModel.find({course: courseId}).select("_id title dueDate unlockAt type").lean();
    }

    async createQuiz(assignmentId: unknown, randomOrder: boolean) {
        try {
            let newQuiz = new QuizModel({
                assignmentId: assignmentId,
                randomOrder: randomOrder,
                questions: []
            })

            await newQuiz.save();

            return newQuiz;
        } catch (error) {
            return error;
        }
    }

    async updateAssignmentData(id: any, pageContent: any) {
        const foundAssignment = await AssignmentModel.findOne({_id: id});

        if (!foundAssignment) {
            throw new Error('ASSIGNMENT_NOT_FOUND');
        }

        foundAssignment.description = pageContent;

        await foundAssignment.save();

        return;
    }

    async addMCQ(id: any, question:string, marks: any, answers: any[], answerIndex: number) {
        let quiz = await AssignmentModel.findOne({_id: id});
        if (!quiz) {
            throw new Error('ASSIGNMENT_NOT_FOUND');
        }

        let newQues = new QuestionModel({
            quizId: id,
            question,
            type:'mcq',
            autoMark:true,
            marks,
            mcq_answers:answers,
            mcq_answer:answerIndex
        })


        await newQues.save();

        return;
    }

       async addShort(id: any, question:string, marks: any, autoMark: boolean, answer:string,type:string) {
        let quiz = await AssignmentModel.findOne({_id: id});
        if (!quiz) {
            throw new Error('ASSIGNMENT_NOT_FOUND');
        }
        let newQues =new QuestionModel( {
            quizId: id,
            question,
            type,
            autoMark,
            marks,
            short_answer:answer
        })


        //quiz.questions.push(newQues);

        await newQues.save();

        return;
    }

    async createAssignment(course: any, title: any, desc: any, dueDate: any, maxMarks: any, content: any, unlockAt: any, subMeta: any, userId: any, type: string) {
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
            type,
            course: course._id,
            description: desc,
            dueDate,
            maxMarks,
            content,
            createdBy: userId,
            submissionMetaData: subMeta,
        })

        await newAssignment.save();

        return newAssignment;

    }

    //async getAssignments()

}