import mongoose from 'mongoose'

const SubmissionQuizSchema = new mongoose.Schema({
    student: {type: mongoose.Schema.Types.ObjectId, required: true},
    quiz: {type: mongoose.Schema.Types.ObjectId, required: true},

    graded: {type: Boolean, required: true, default: false},
}, { timestamps: true });

export const SubmissionQuizModel = mongoose.model("Quiz", SubmissionQuizSchema);