import mongoose from 'mongoose';

const CourseSchema = new mongoose.Schema(
   {
    title: { type: String, required: true },
    courseCode: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, required: true },
    instructors: [{
        instructor: {type: mongoose.Schema.Types.ObjectId},
        notifications:{type:Boolean, required:true, default: false},
    }],
    hideFromGlobal: { type: Boolean, default: false },
    joinFromCode: { type: Boolean, default: false },
    joinCode: { type: String, required: false },
       internalIdent: {type: String, unique:true, required: true },
    students: [{ type: mongoose.Schema.Types.ObjectId }],

},
    {timestamps:true}
);

export const CourseModel = mongoose.model("Course", CourseSchema);