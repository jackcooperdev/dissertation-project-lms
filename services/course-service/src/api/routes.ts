import {Router} from "express";
import {CourseService} from "../application/course-service.js";
import {requireServiceRole} from "../security/require-role.js";


export function courseRouter(course: CourseService) {
    const r = Router();

    r.get("/", requireServiceRole('admin', 'student', 'instructor'), async (req, res) => {
        if (req.query.course) {
            let courses = await course.getCourses('spec', req.headers['x-user-id'],req.query.course);
            return res.status(200).json(courses.courses[0]);
        } else {
            let courses = await course.getCourses('all', req.headers['x-user-id'],null);
            return res.status(200).json(courses);
        }

    })

    r.get("/assigned", requireServiceRole('admin', 'student', 'instructor'), async (req, res) => {
        let courses = await course.getCourses('assigned', req.headers['x-user-id'],null);

        return res.status(200).json(courses);
    })

    r.post("/join", requireServiceRole('admin', 'student', 'instructor'), async (req, res) => {
        const {code} = req.body;
        let userId = req.headers['x-user-id'];
        let role = req.headers['x-user-roles'];
        console.log(role)
        await course.joinCourseByCode(code, userId, role);

        return res.sendStatus(200)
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
        const {title, description, courseCode} = req.body;

        if (!title || !description || !courseCode) {
            return res.status(400).json({message: 'Invalid request'});
        }

        try {
            const result = await course.createCourse(title, description, courseCode, req.headers['x-user-id']);

            return res.status(201).json({out: result});

        } catch (err: any) {
            return res.status(500).json({message: 'Invalid request'});
        }
    })


    return r;

}