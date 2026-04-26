import {AssignmentModel} from "../infrastructure/models/Assignment.js";
import mongoose from "mongoose";
import {QuestionModel} from "../infrastructure/models/Question.js";

export class AssignmentService {
    test() {
        return 'hello'
    }

    async getSingleAssignment(assignmentId: string, role: string) {
        let assignment = await AssignmentModel.findOne({_id: assignmentId}).lean();
        if (!assignment) {
            throw new Error('Not found');
        }

        if (assignment.type === 'quiz') {
            let select = "";
            if (role === 'student') {
                select = "-mcq_answer -short_answers"
            }

            // @ts-ignore
            assignment['questions'] = await QuestionModel.find({quizId: assignmentId}).select(select).lean();

            let actualMarks = 0;

            // @ts-ignore
            for (let ques of assignment['questions']) {
                actualMarks += ques.marks;
            }

            assignment['maxMarks'] = actualMarks;

        }

        return assignment;
    }

    async getAssignments(courseId: string, role:string) {
        let search = {course: courseId};
        if (role === 'student') {
            // @ts-ignore
            search['locked'] = true;
        }
        return AssignmentModel.find(search).select("_id title dueDate unlockAt type").lean();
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

    async autoMarkQuiz(answerPacket: any, subData: any) {
        let answerKeys = Object.keys(answerPacket);
        let fullyMarked = false;
        for (let answer of answerKeys) {
            let temp = answerPacket[answer].answer;
            let ansData= answerPacket[answer];
            answerPacket[answer] = await QuestionModel.findOne({_id: answer}).lean();

            if (!subData.graded) {
                if (answerPacket[answer].autoMark && !ansData.marked) {
                    let correctAnswer;
                    // Check if answer is correct
                    if (answerPacket[answer].type === 'mcq') {
                        correctAnswer = [answerPacket[answer].mcq_answers[answerPacket[answer].mcq_answer]];
                    } else {
                        correctAnswer = answerPacket[answer].short_answers;
                    }
                    let isAnswerCorrect = correctAnswer.includes(temp);
                    if (isAnswerCorrect) {
                        answerPacket[answer].marksAwarded = answerPacket[answer].marks;
                    } else {
                        answerPacket[answer].marksAwarded = 0
                    }
                } else {
                    answerPacket[answer].marksAwarded = ansData.marks;
                }
            } else {
                fullyMarked = true;
            }

        }

        return {finalPacket:answerPacket, fullyMarked};
    }

    async clearQuestions(quizId: string) {

        await QuestionModel.deleteMany({quizId});
    }

    async addMCQ(id: any, question: string, marks: any, answers: any[], answerIndex: number) {
        let quiz = await AssignmentModel.findOne({_id: id});
        if (!quiz) {
            throw new Error('ASSIGNMENT_NOT_FOUND');
        }

        let newQues = new QuestionModel({
            quizId: id,
            question,
            type: 'mcq',
            autoMark: true,
            marks,
            mcq_answers: answers,
            mcq_answer: answerIndex
        })


        await newQues.save();

        return;
    }

    async lockQuiz(quizId: string) {
        let quiz = await AssignmentModel.findOne({_id:quizId, locked:false});
        if (!quiz) {
            throw new Error('ASSIGNMENT_NOT_FOUND');
        }

        quiz.locked = true
        await quiz.save();

        return;
    }

    async addShort(id: any, question: string, marks: any, autoMark: boolean, answer: string[], type: string) {
        let quiz = await AssignmentModel.findOne({_id: id});
        if (!quiz) {
            throw new Error('ASSIGNMENT_NOT_FOUND');
        }
        let newQues = new QuestionModel({
            quizId: id,
            question,
            type,
            autoMark,
            marks,
            short_answers: answer
        })


        //quiz.questions.push(newQues);

        await newQues.save();

        return;
    }

    async createAssignment(course: any, title: any, desc: any, dueDate: any, maxMarks: any, content: any, unlockAt: any, subMeta: any, userId: any, type: string,timeLimit: number) {
        if (course.owner.toString() !== userId.toString() && !course.instructors.includes(userId)) {
            throw new Error('NOT_AUTHORIZED')
        }

        const finalUnlock = unlockAt || Date.now();

        if (dueDate < finalUnlock) {
            throw new Error('INVALID_DATES')
        }

        let locked = false
        if (type !== 'quiz') {
            locked = true
        }
        const newAssignment = new AssignmentModel({
            _id: new mongoose.Types.ObjectId(),
            title,
            type,
            course: course._id,
            timeLimit: timeLimit,
            description: desc,
            dueDate,
            maxMarks,
            locked,
            content,
            createdBy: userId,
            submissionMetaData: subMeta,
        })

        await newAssignment.save();

        return newAssignment;

    }

    //async getAssignments()

}