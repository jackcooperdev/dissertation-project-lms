import {SubmissionModel} from "../infrastructure/models/Submission.js";
import {SubmissionQuizModel} from "../infrastructure/models/Submission-Quiz.js";

export class SubmissionService {

    async createSubmission(files: any[], assignment: string | undefined, userId: string | string[] | undefined, answers: any) {
        let subFound = await this.getStudentSubmission(userId, assignment);

        console.log(subFound);
        if (subFound) {
            throw new Error("Submission already exists");
        }

        const newSub = new SubmissionModel({
            files: files,
            assignment: assignment,
            answers: answers,
            student: userId
        });

        //await newSub.save();
        return newSub;
    }

    async updateSubAnswers(subId: any, answers: any) {
        let foundSub = await SubmissionModel.findOne({_id: subId})
        foundSub!.answers = answers;

        //let answerKey = Object.keys(foundSub);

        await foundSub!.save();
    }

    async getStudentSubmission(userId: string | string[] | undefined, assignment: any) {

        return SubmissionModel.findOne({assignment, student: userId}).lean();
    }

    async updateGrade(subId: any, question: any, grade: any) {
        let foundSub = await SubmissionModel.findOne({_id: subId});
        if (!foundSub) {
            return;
        }
        let answers = foundSub!.answers;
        answers[question].marked = true;
        answers[question].marks = grade;
        foundSub!.answers = answers;
        foundSub!.markModified('answers');

        // Check if all are marked
        let answerKeys = Object.keys(answers);
        let amount = answerKeys.length;
        let count = 0;
        let total = 0;
        for (let ans of answerKeys) {
            if (answers[ans].marked) {
                count++;
                total += Number(answers[ans].marks);
            }
        }

        if (count === amount) {
            foundSub.grade = total;
            foundSub.graded = true;

        }
        await foundSub!.save();
    }


    async getSubmissions(assignment: any) {
        console.log('hello')
        return SubmissionModel.find({assignment}).lean()
    }

    async gradeAssignment(sub: any, grade: any) {
        const foundSub = await SubmissionModel.findOne({_id: sub});

        if (!foundSub) {
            throw new Error('Submission not found');
        }


        foundSub.graded = true
        foundSub.grade = grade;

        await foundSub.save();

        return;

    }


    async submitQuiz(quiz: any, questions: any, student: any) {

        // Check that quiz has not been submitted already.
        let isSubAlready = await SubmissionQuizModel.findOne({student: student.sub, quiz});

        if (isSubAlready) {
            throw new Error('Submission already made');
        }
        // Create Quiz Submission
        let newQuizSub = new SubmissionQuizModel({
            quiz,
            student: student.sub,
            answers: questions
        })

        await newQuizSub.save();

        return;


    }

}