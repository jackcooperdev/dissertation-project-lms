import mongoose from "mongoose";

const FileSchema = new mongoose.Schema({
    key: {type: String, required: true},
    friendlyName: {type: String, required: true},
    course: {type: mongoose.Schema.Types.ObjectId, required: true},
    module:{type: mongoose.Schema.Types.ObjectId, required: false},
    uploader: {type: mongoose.Schema.Types.ObjectId, required: true},

}, { timestamps: true })

export const FileModel = mongoose.model('File', FileSchema);