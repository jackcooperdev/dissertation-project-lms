import mongoose from "mongoose";

const ModuleSchema = new mongoose.Schema(
    {
    title: { type: String, required: true },
    pageContent : {type: String, required: true},
    category: { type: mongoose.Schema.Types.ObjectId, required: false },
    orderKey:{type: Number, required: false},
    course: { type: mongoose.Schema.Types.ObjectId, required: true },
    locked: { type: Boolean, required: true, default: false },
}, { timestamps: true }
);

export const ModuleModel = mongoose.model("Module", ModuleSchema);