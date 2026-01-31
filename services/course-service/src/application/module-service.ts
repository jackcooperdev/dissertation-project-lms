import {CourseModel} from "../infrastructure/models/Course.js";
import {ModuleModel} from "../infrastructure/models/Module.js";
import {CategoryModel} from "../infrastructure/models/Category.js";
import mongoose from "mongoose";

export class ModuleService {

    generateOrderKey(prev: any, next: any) {
        if (prev == null && next == null) return 1000;
        if (prev == null) return next - 1000;
        if (next == null) return prev + 1000;
        return (prev + next) / 2;
    }

    async getModules(courseId: string | string[], specPage: any) {
        try {
            let foundCourse = await CourseModel.findOne({_id: courseId});
            if (!foundCourse) {
                throw new Error('NO_COURSE')
            }

            if (specPage) {
                let filter = {}
                if (specPage === 'main') {
                    filter = {course: courseId, locked: true};
                } else {
                    filter = {_id: specPage}
                }

                let foundMod = await ModuleModel.findOne(filter).lean();

                // TODO Reimplement Files
                // @ts-ignore
                foundMod.files = [];

                if (!foundMod) throw new Error('NO_MODULE');

                return {found:foundMod};
            } else {
                let cars = await CategoryModel.find({course: courseId}).select("_id title")

                let out = [];

                for (let cat of cars) {
                    let obj = {
                        categoryInfo: cat,
                        modules: []
                    };

                    obj.modules = await ModuleModel.find({course: courseId, category: cat._id}).sort({
                        orderKey: 1,
                        _id: 1
                    }).select("_id title");
                    out.push(obj);
                }

                return {cats:out};

            }
        } catch (e: any) {
            throw new Error(e.message);
        }
    }


    async createCat(courseId: string, title: any) {
        try {
            if (!courseId || !title) {
                throw new Error('NO_COURSE')
            }

            let foundCourse = await CourseModel.findOne({_id: courseId})

            if (!foundCourse) throw new Error('NO_COURSE')

            let catID = new mongoose.Types.ObjectId();

            let newCat = new CategoryModel({
                _id: catID,
                title: title,
                course: courseId,
            })

            await newCat.save();

            return newCat;

        } catch (e: any) {
            throw new Error(e.message);
        }
    }

    async createModule(title: string, pageContent: string, category: string, afterId: any, beforeId: any, course: any) {
        try {
            if (!title || !pageContent || !category || !course) {
                throw new Error('NO_COURSE1')
            }

            let foundCourse = await CourseModel.findOne({_id: course});

            if (!foundCourse) {
                throw new Error('NO_COURSE2')
            }

            let foundCat = await CategoryModel.findOne({_id: category});

            if (!foundCat) {
               throw new Error('NO_COURSE3')
            }


            let prev = null;
            let next = null;

            if (afterId) {
                prev = await ModuleModel.findById(afterId).select('orderKey');
                if (!prev) {
                   throw new Error('NO_COURSE4')
                }
            }

            if (beforeId) {
                next = await ModuleModel.findById(beforeId).select('orderKey');
                if (!next) {
                     throw new Error('NO_COURSE5')
                }
            }

            if (!afterId && !beforeId) {
                prev = await ModuleModel.findOne({category: category}).sort({orderKey: -1}).select('orderKey');
            }

            if (afterId && !beforeId) {
                next = await ModuleModel.findOne({orderKey: {$gt: prev?.orderKey}}).sort({orderKey: 1}).select('orderKey');
            }
            if (!afterId && beforeId) {
                prev = await ModuleModel.findOne({orderKey: {$lt: next?.orderKey}}).sort({orderKey: -1}).select('orderKey');
            }

            const orderKey = this.generateOrderKey(prev?.orderKey ?? null, next?.orderKey ?? null)
            let modID = new mongoose.Types.ObjectId();
            const newMod = new ModuleModel({
                _id: modID,
                title, pageContent, category, course,
                orderKey
            })

            await newMod.save();

            return newMod;

        } catch (e: any) {
            throw new Error(e.message);
        }
    }


    async updateContent(pageContent: string, modId: string | string[]) {
        try {
            let foundModule = await ModuleModel.findOne({_id: modId})
            if (!foundModule) throw new Error('NO_COURSE')

            foundModule.pageContent = pageContent;

            await foundModule.save();

            return {foundModule};
        } catch (e: any) {
            throw new Error(e.message);
        }
    }


}