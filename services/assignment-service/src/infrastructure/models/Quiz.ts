import mongoose from 'mongoose'

const QuizSchema = new mongoose.Schema({
    randomOrder: { type: Boolean, required: true, default: false },
    assignmentId: { type: String, required: false, default: null },
}, { timestamps: true });

export const QuizModel = mongoose.model("Quiz", QuizSchema);