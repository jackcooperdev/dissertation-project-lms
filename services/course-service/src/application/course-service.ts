import mongoose, {Types} from "mongoose";
import {CourseModel} from "../infrastructure/models/Course.js";
import {ModuleModel} from "../infrastructure/models/Module.js";

const DEFAULT_WELCOME_PAGE =
    'IyBXZWxjb21lIHRvIENTQzAwMDEKClRoaXMgaXMgKipNYXJrZG93bioqIGNvbnRlbnQuCgpUaGlzIGlzIGEgZHVtbXkgd2VsY29tZSBwYWdlIHBsZWFzZSBlZGl0IGZvciB5b3VyIGNvdXJzZQ=='

export class CourseService {

    generateRandomCode(length: number = 4) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            const randomIndex = Math.floor(Math.random() * chars.length);
            result += chars[randomIndex];
        }

        return result;
    }

    async test() {
        return {'hello': 'world'}
    }

    async addPending(courseId: string, type: string, email: string) {
        const course = await CourseModel.findOne({_id:courseId});

        if (!course) {
            throw new Error(`${courseId} not found`);
        }

        if (type === 'student') {
            course.pending_students.push(email)
        } else {
            course.pending_instructors.push(email)
        }

        await course.save();

        return true;
    }
    // TODO Implement auto student
    async createCourse(title: string, description: string, courseCode: any, userID: any, wantNotifications: any) {
        const joinCode = this.generateRandomCode(6);
        const internalIdent = this.generateRandomCode(5);
        const cId = new mongoose.Types.ObjectId();

        let instructors = [{
            instructor: userID,
            notifications: {
                submissions:false,
                assignments:false,
                submissions_marked:false,
                modules:false
            }
        }]

        const newCourse = new CourseModel({
            _id: cId,
            title,
            description,
            instructors,
            courseCode,
            joinCode,
            internalIdent,
            owner: userID,
            hideFromGlobal: false,
            joinFromCode: true
        });

        await newCourse.save();

        const defaultPage = new ModuleModel({
            title: 'MAIN_PAGE',
            pageContent: DEFAULT_WELCOME_PAGE,
            course: cId,
            locked: true
        })

        await defaultPage.save();

        return {course: newCourse}


    }

    async getCourses(type: any, userId: any, id: any) {
        const courseGetTypes: any = {
            all: {hideFromGlobal: false},
            spec: {_id: id},
            assigned: {
                $or: [
                    {owner: userId},
                    {"instructors.instructor": userId},
                    {"students.student": userId}
                ]
            }
        }

        if (!courseGetTypes[type]) {
            throw new Error('INVALID_TYPE')
        }

        const courses = await CourseModel.find(courseGetTypes[type]).lean();
        let tempData = [];
        for (let course of courses) {
            let obj:any = {
                ...course
            }
            // @ts-ignore
            obj['isOwner'] = course.owner.toString() === userId;
            // @ts-ignore
            obj['isInstructor'] = !!obj.instructors.find((item: any) => item.instructor.toString() === userId);
            if (!obj.isOwner || !obj.isInstructor) {
                //delete obj.students;
                delete obj.instructors;
            }

            tempData.push(obj);
        }
        return {courses : tempData}
    }
    async updateUserNotifications(courseId:string, userId:any, userRole:any, newNotifs:any) {
        let original = userRole
        userRole += 's'
        const updatePath = `${userRole}.$.notifications`;
        console.log(newNotifs);
        console.log(updatePath)
        return CourseModel.updateOne(
            {
                _id: new Types.ObjectId(courseId),
                [`${userRole}.${original}`]: new Types.ObjectId(userId)
            },
            {
                $set: {[updatePath]: newNotifs}
            }
        );
    }

    async promoteUser(courseId:string, userId:any) {
        const course = await CourseModel.findOne({_id: courseId});
        if (!course) {
            throw new Error(`${courseId} not found`);
        }
        let currentStudents = course.students;
        let currentInstrcutors = course.instructors;

        let cached = {};

        let newStudents = []
        let newInstructors = [...currentInstrcutors]

        for (let student of currentStudents) {
            console.log('be')
            console.log(student.student)
            console.log(userId)
            console.log('ze')
            // @ts-ignore
            if (student.student.toString() === userId) {
                let convert = {
                    instructor:userId,
                    notifications: student.notifications
                };
                console.log('sssss')
                // @ts-ignore
                newInstructors.push(convert);
            } else {
                newStudents.push(student);
            }
        }

        // @ts-ignore
        course.students = newStudents;
        // @ts-ignore
        course.instructors = newInstructors;
        await course.save();
    }

    async demoteUser(courseId:string, userId:any) {
        const course = await CourseModel.findOne({_id: courseId});
        if (!course) {
            throw new Error(`${courseId} not found`);
        }
        let currentStudents = course.students;
        let currentInstrcutors = course.instructors;

        let cached = {};

        let newStudents = [...currentStudents];
        let newInstructors = []

        for (let instructor of currentInstrcutors) {
            // @ts-ignore
            if (instructor.instructor.toString() === userId) {
                let convert = {
                    student:userId,
                    notifications: instructor.notifications
                };
                // @ts-ignore
                newStudents.push(convert);
            } else {
                newInstructors.push(instructor);
            }
        }

        // @ts-ignore
        course.students = newStudents;
        // @ts-ignore
        course.instructors = newInstructors;
        await course.save();
    }


    async editCourse(courseID: any, title: string, description: string, courseCode: any, userID: any) {
        try {

            const course = await CourseModel.findOne({_id: courseID})

            if (!course) {

                throw new Error('NO_COURSE');
            }

            if (String(course.owner) !== String(userID)) {
                throw new Error('NO_PERMISSION');
            }

            if (title !== undefined) course.title = title;
            if (description !== undefined) course.description = description;
            if (courseCode !== undefined) course.courseCode = courseCode;

            await course.save();

            return {course}

        } catch (e: any) {
            throw new Error(e.message);
        }
    }

    async deleteCourse(courseID: any, userID: any) {
        try {
            const course = await CourseModel.findOne({_id: courseID})

            if (!course) {

                throw new Error('NO_COURSE');
            }

            if (String(course.owner) !== String(userID)) {
                throw new Error('NO_PERMISSION');
            }


            await course.deleteOne();

            return {courseID}

        } catch (e: any) {
            throw new Error(e.message);
        }
    }

    async joinCourseByCode(code: any, userID: any, role: any) {
        try {
            await CourseModel.syncIndexes();
            const course = await CourseModel.findOne({joinCode: code})

            if (!course) {
                throw new Error('NO_COURSE');
            }

            if (String(course.owner) === String(userID)) {
                console.log('NO_COURSE');
                throw new Error('NO_PERMISSION');
            }
            if (role === 'admin') {
                if (!course.instructors.includes(userID)) {
                    console.log('heere')
                    course.instructors.push({
                        instructor: userID,
                        notifications: {
                            submissions:false,
                            assignments:false,
                            submissions_marked:false,
                            modules:false
                        }
                    });
                    await course.save();
                }
            } else {
                if (!course.students.includes(userID)) {
                    course.students.push({
                        student: userID,
                        notifications: {
                            submissions:false,
                            assignments:false,
                            submissions_marked:false,
                            modules:false
                        }
                    });
                    await course.save();
                }
            }
            return {}

        } catch (e: any) {
            throw new Error(e.message);
        }
    }

}

