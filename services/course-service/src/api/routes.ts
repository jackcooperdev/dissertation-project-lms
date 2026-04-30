import {Router} from "express";
import {CourseService} from "../application/course-service.js";
import {requireServiceRole} from "../security/require-role.js";
import {createInternalClient} from "../infrastructure/internal-client.js";
import {TokenService} from "../application/token-service.js";
import {token} from "morgan";


export function courseRouter(course: CourseService) {
    const r = Router();
    const token = new TokenService(process.env.JWT_COURSE_ACCESS_SECRET!)

    const callUserService = createInternalClient({
        serviceName: 'user-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    r.get("/", requireServiceRole('admin', 'student', 'instructor'), async (req, res) => {
        const user = (req as any).user;
        console.log('actual pass')
        console.log(req.headers)
        let paths = JSON.parse(atob(<string>req.headers['x-system-paths']))
        if (req.query.course) {
            let courses = await course.getCourses('spec', req.headers['x-user-id'], req.query.course);
            let specCourse = courses.courses[0];
            if (user.roles.includes('instructor')) {
                const result = specCourse.instructors.find((inst: { instructor: { toString: () => any; }; }) =>
                    inst.instructor.toString() === user.sub
                );
                courses.courses[0].notifs = result.notifications;
            } else {
                console.log(specCourse);
                const result = specCourse.students.find((inst: { student: { toString: () => any; }; }) =>
                    inst.student.toString() === user.sub
                );
                courses.courses[0].notifs = result.notifications;
            }

            if (!user.roles.includes('instructor')) {
                // @ts-ignore
                delete courses.courses[0].students
            } else {
                let studentArray = courses.courses[0].students;
                let replicaStudents = []
                let replicaInt = [];
                for (let student of studentArray) {
                    // @ts-ignore
                    const r = await callUserService(JSON.parse(atob(<string>req.headers['x-system-paths'])).user!, `get/${student?.student.toString()}`, user, {method: 'GET'},req.headers)
                    if (!r.ok) {
                        console.log(r)
                        return res.sendStatus(400);
                    }
                    let data = await r.json();
                    replicaStudents.push({...data,notifications:student.notifications})
                }
                let instructorArray = courses.courses[0].instructors;
                for (let instructor of instructorArray) {
                    const r = await callUserService(JSON.parse(atob(<string>req.headers['x-system-paths'])).user!, `get/${instructor.instructor?.toString()}`, user, {method: 'GET'},req.headers)
                    if (!r.ok) {
                        console.log(r)
                        return res.sendStatus(400);
                    }
                    let data = await r.json();
                    replicaInt.push({...data,notifications:instructor.notifications})
                    console.log('data')
                    console.log(data);
                }

                // @ts-ignore
                courses.courses[0].students = replicaStudents;
                // @ts-ignore
                courses.courses[0].instructors = replicaInt;
            }

            return res.status(200).json(courses.courses[0]);
        } else {
            if (req.headers['x-user-roles'] !== 'instructor') {
                return res.status(401).json({})
            }
            let courses = await course.getCourses('all', req.headers['x-user-id'], null);

            return res.status(200).json(courses);
        }

    })

    r.get("/assigned", requireServiceRole('admin', 'student', 'instructor'), async (req, res) => {
        const user = (req as any).user;
        console.log(req.headers);
        let courses = await course.getCourses('assigned', req.headers['x-user-id'], null);
        let permMap:any = {};
        for (let course of courses.courses) {
            permMap[course._id] = {isOwner: course.isOwner,isInstructor: course.isInstructor};
        }
        let newToken = token.issueCourseAccessToken(permMap)
/*        if (courses.courses.length !== 0) {
            let studentArray = courses.courses[0].students;
            let replicaStudents = []
            for (let student of studentArray) {
                // @ts-ignore
                const r = await callUserService(JSON.parse(atob(<string>req.headers['x-system-paths'])).user!, `get/${student.student.toString()}`, user, {method: 'GET'})
                if (!r.ok) {
                    console.log(r)
                    return res.sendStatus(400);
                }
                let data = await r.json();
                replicaStudents.push({...data, notifications: student.notifications})
                console.log(data);
            }

            // @ts-ignore
            courses.courses[0].students = replicaStudents;

        }*/
        return res.status(200).json({courses:courses.courses,token:newToken});
    })

    r.get("/getAccess", requireServiceRole('admin', 'instructor'), async (req, res) => {
        const user = (req as any).user;
        let courses = await course.getCourses('assigned', req.headers['x-user-id'], null);
        let permMap:any = {};
        for (let course of courses.courses) {
            permMap[course._id] = {isOwner: course.isOwner,isInstructor: course.isInstructor};
        }
        let newToken = token.issueCourseAccessToken(permMap)
        return res.status(200).json({token: newToken});
    })

    r.put("/notifs", requireServiceRole('admin', 'instructor','student'), async (req, res) => {
        const user = (req as any).user;
        let role = 'student'
        if (req.headers['x-user-roles']?.includes('instructor')) {
            role = 'instructor';
        }
        let updateNotifs = await course.updateUserNotifications(req.body.courseId, req.headers['x-user-id'], role, req.body.notifications);
        console.log(updateNotifs);
        return res.status(200).json({message: updateNotifs});
    })

    r.put("/promote", requireServiceRole('admin', 'instructor'), async (req, res) => {
        const user = (req as any).user;
        let updateNotifs = await course.promoteUser(req.body.courseId, req.body.userId);
        console.log(updateNotifs);
        return res.status(200).json({message: updateNotifs});
    })

    r.put("/demote", requireServiceRole('admin', 'instructor'), async (req, res) => {
        const user = (req as any).user;
        let updateNotifs = await course.demoteUser(req.body.courseId, req.body.userId);
        console.log(updateNotifs);
        return res.status(200).json({message: updateNotifs});
    })





    r.post("/join", requireServiceRole('admin', 'student', 'instructor'), async (req, res) => {
        const {code} = req.body;
        let userId = req.headers['x-user-id'];
        let role = req.headers['x-user-roles'];
        console.log(role)
        await course.joinCourseByCode(code, userId, role);

        return res.status(200).json({message: 'OK'})
    })

    r.put("/", requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {title, description, courseCode} = req.body;
        const {id} = req.query;

        try {
            const updatedRecord = await course.editCourse(id, title, description, courseCode, req.headers['x-user-id']);
            return res.status(200).json(updatedRecord);
        } catch (err: any) {
            res.status(500).json({err: err.message});
        }

    })

    r.post("/add-pending", requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {courseId, email, type} = req.body;

        try {
            const updatedRecord = await course.addPending(courseId, type, email);
            return res.status(200).json({message: 'OK'});
        } catch (err: any) {
            res.status(500).json({err: err.message});
        }

    })

    r.delete("/", requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {id} = req.query;

        try {
            const updatedRecord = await course.deleteCourse(id, req.headers['x-user-id']);
            return res.status(200).json({deleted: updatedRecord});
        } catch (err: any) {
            res.status(500).json({err: err.message});
        }

    })

    r.post("/", requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {title, description, courseCode, notifications} = req.body;

        if (!title || !description || !courseCode) {
            return res.status(400).json({message: 'Invalid request'});
        }

        try {
            const result = await course.createCourse(title, description, courseCode, req.headers['x-user-id'], notifications);

            return res.status(201).json({out: result});

        } catch (err: any) {
            return res.status(500).json({message: 'Invalid request'});
        }
    })


    return r;

}