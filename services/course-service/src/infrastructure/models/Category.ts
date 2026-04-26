import mongoose from 'mongoose';

const CategorySchema = new mongoose.Schema({
    title: { type: String, required: true },
    course: { type: mongoose.Schema.Types.ObjectId, required: true },

}, { timestamps: true })

export const CategoryModel = mongoose.model("Category",CategorySchema)