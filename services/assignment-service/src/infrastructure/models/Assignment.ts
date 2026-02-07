import mongoose from 'mongoose'

const AssignmentSchema = new mongoose.Schema({
      title: { type: String, required: true, unique: true },
    course: { type: mongoose.Schema.Types.ObjectId, required: true },
    description: { type: String, required: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    dueDate: { type: Date, required: false },
    anonymous: { type: Boolean, required: false, default: false },
    maxMarks: { type: Number, required: false },
    submissionMetaData: {
        mimeTypesAllowed: { type: Array, required: false },
        retainVersions: { type: Boolean, required: false, default: false },
    },
    unlockAt: { type: Date, required: false },
}, { timestamps: true });

export const AssignmentModel = mongoose.model("Assignment", AssignmentSchema);