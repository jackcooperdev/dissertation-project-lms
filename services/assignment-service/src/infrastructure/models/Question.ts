import mongoose from 'mongoose'

const QuestionSchema = new mongoose.Schema({
    quizId: {type: String, required: false, default: null},

    question: {type: String, required: false},
    type: {type: String, required: false},
    autoMark: {type: Boolean, required: true, default: false},
    marks: {type: Number, required: false},
    short_answers: [{type: String, required: false}],
    mcq_answers: {type: Array, required: false},
    mcq_answer: {type: Number, required: false},
}, {timestamps: true});

export const QuestionModel = mongoose.model("Question", QuestionSchema);