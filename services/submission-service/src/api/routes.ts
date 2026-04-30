import {SubmissionService} from "../application/submission-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";
import {createInternalClient} from "../infrastructure/internal-client.js";

export function submissionRouter(sub: SubmissionService) {
    const r = Router();

    const callCourseService = createInternalClient({
        serviceName: 'course-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    const callAssignmentService = createInternalClient({
        serviceName: 'assignment-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    const callUserService = createInternalClient({
        serviceName: 'user-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    const callContentService = createInternalClient({
        serviceName: 'content-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    const callNotifyService = createInternalClient({
        serviceName: 'notification-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })


    r.get('/', requireServiceRole('admin', 'instructor'), async (req, res) => {
        const user = (req as any).user;
        let subs = await sub.getSubmissions(req.query.assignmentId);
        for (let sIdx of subs) {
            let newFiles = []

            for (let idx of sIdx.files) {
                const r = await callContentService(JSON.parse(atob(<string>req.headers['x-system-paths'])).content!, `locate-file/${idx}`, user, {method: 'GET'},req.headers)
                if (!r.ok) {
                    return res.sendStatus(502);
                }
                let data = await r.json();
                newFiles.push(data.file);
            }
            sIdx.files = newFiles;
        }
        const assignmentData = await callAssignmentService(JSON.parse(atob(<string>req.headers['x-system-paths'])).assignment!, `?assignmentId=${req.query.assignmentId}`, user, {method: 'GET'},req.headers)
        if (!assignmentData.ok) {
            return res.sendStatus(503);
        }

        let assignmentDataParsed = await assignmentData.json();
        console.log(assignmentDataParsed);
        const r = await callCourseService(JSON.parse(atob(<string>req.headers['x-system-paths'])).course!, `?course=${assignmentDataParsed.assignment.course._id}`, user, {method: 'GET'},req.headers)


        if (!r.ok) {
            return res.sendStatus(504);
        }

        let data = await r.json();
        console.log(data)
        let newStudentList = [];
        for (let idx of data.students) {
            console.log('STUDENTS')
            console.log(idx)
            const studentData = await callUserService(JSON.parse(atob(<string>req.headers['x-system-paths'])).user!, `get/${idx._id}`, user, {method: 'GET'},req.headers)
            if (!studentData.ok) {
                return res.sendStatus(502);
            }
            let student = await studentData.json();
            newStudentList.push(student);
        }
        data.students = newStudentList;

        return res.status(200).json({submissions: subs, assignment: assignmentDataParsed.assignment, course: data});
    })

    r.get('/self', requireServiceRole('student'), async (req, res) => {
        let subs: any = await sub.getStudentSubmission(req.headers['x-user-id'], req.query.assignmentId);
        const user = (req as any).user;
        if (!subs) {
            subs = {};
        }

        let newFiles = []
        if (subs.files) {
            for (let idx of subs.files) {
                const r = await callContentService(JSON.parse(atob(<string>req.headers['x-system-paths'])).content!, `locate-file/${idx}`, user, {method: 'GET'},req.headers)
                if (!r.ok) {
                    res.sendStatus(500);
                }
                let data = await r.json();
                newFiles.push(data.file);
            }

            subs.files = newFiles;
        }


        return res.status(200).send({submission: subs});
    })

    r.post('/', requireServiceRole('student'), async (req, res) => {
        const {assignmentId} = req.query;
        const {files, answers} = req.body;
        console.log(req.body)
        let user = req.headers['x-user-id'];
        const user_obj = (req as any).user;

        let assignment: string | undefined = assignmentId?.toString()


        let createdSub = await sub.createSubmission(files, assignment, user, answers);

        if (answers) {
            // Handle AutoMark
            const assignmentData = await callAssignmentService(JSON.parse(atob(<string>req.headers['x-system-paths'])).assignment!, `auto-grade/${req.query.assignmentId}`, user_obj, {method: 'POST'},req.headers)

            if (!assignmentData.ok) {
                return res.sendStatus(500);
            }

            let data = await assignmentData.json();
            let answers_marked = data.answers;

            let answerKeys = Object.keys(answers_marked);

            for (let idx of answerKeys) {
                if (answers_marked[idx].autoMark) {
                    answers[idx]['marked'] = true;
                    answers[idx]['marks'] = answers_marked[idx]['marksAwarded'];
                }
            }
            console.log(answers)
            await sub.updateSubAnswers(createdSub._id, answers)

        }

        // Send Notifications

        let notification_data = {
            type: 'submission',
            student: user,
            payload: {
                sub: createdSub,
            }

        }
        try {
            const sendNotifs = await callNotifyService(JSON.parse(atob(<string>req.headers['x-system-paths'])).notfy!, ``, user_obj, {
                method: 'POST',
                body: JSON.stringify(notification_data),
                headers: {"Content-Type": "application/json"}
            },req.headers);

            if (!sendNotifs.ok) {
                console.log('fail')
            }
        } catch (e) {
            console.log('notif failed possible test')
        }


        return res.status(201).send(createdSub);
    })

    r.put('/:id/grade', requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {id} = req.params;
        const {grade} = req.body;
        let user = req.headers['x-user-id'];

        await sub.gradeAssignment(id, grade);

        return res.status(200).json({message: 'Graded'});
    })

    r.put('/changeQMark', requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {id, question} = req.query;
        const {grade} = req.body;

        await sub.updateGrade(id, question, grade);

        return res.status(200).json({message: 'Graded'});
    })


    return r;
}