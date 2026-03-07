import mongoose from 'mongoose'

const SubmissionSchema = new mongoose.Schema({
 student: {type: mongoose.Schema.Types.ObjectId, required: true},
    assignment: {type: mongoose.Schema.Types.ObjectId, required: true},
    answers: {type: Object, required: false},
    files: [{ type: mongoose.Schema.Types.ObjectId, required: true }],
    grade: {type: Number, default: null},
    graded: {type: Boolean, default: false},
}, { timestamps: true });

export const SubmissionModel = mongoose.model("Submission", SubmissionSchema);