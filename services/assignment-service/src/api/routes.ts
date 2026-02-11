import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";
import {AssignmentService} from "../application/assignment-service.js";
import {createInternalClient} from "../infrastructure/internal-client.js";


export function assignmentRouter(assignment: AssignmentService) {
    const r = Router();
    const callCourseService = createInternalClient({
        serviceName: 'course-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    const callSubmissionService = createInternalClient({
        serviceName: 'submission-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    const callTranslateService = createInternalClient({
        serviceName: 'localization-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })


    r.get('/', requireServiceRole('admin', 'instructor', 'student'), async (req, res) => {
        const user = (req as any).user;
        let role = user.roles[0];

        if (req.query.courseId) {
            let allAssignments = await assignment.getAssignments(req.query.courseId.toString());

            if (role === 'student') {
                for (let ind_assignment of allAssignments) {
                    try {
                        const r = await callSubmissionService(process.env.SVC_SUBMISSION_URL!, `self?assignmentId=${ind_assignment._id}`, user, {method: 'GET'});
                        if (!r.ok) {
                            console.log(r)
                            return res.sendStatus(400);
                        }
                        let data = await r.json();
                        // @ts-ignore
                        ind_assignment['submitted'] = !!data._id;
                    } catch (e: any) {
                        console.log(e)
                    }
                }
            }

            return res.status(200).json({assignments: allAssignments});
            // Grab all
        } else if (req.query.assignmentId) {
            let assignmentInd = await assignment.getSingleAssignment(req.query.assignmentId.toString());
            let original = assignmentInd?.description;

            if (req.headers['x-user-lang'] && req.headers['x-user-lang'] !== 'en') {
                const t = await callTranslateService(process.env.SVC_TRANSLATE_URL!, `/`, user, {
                    method: 'POST', body: JSON.stringify({
                        //@ts-ignore
                        text: original,
                        targetLang: req.headers['x-user-lang']
                    }), headers: {"Content-Type": "application/json"}
                })

                if (!t.ok) {
                    return res.sendStatus(400);
                }
                let tData = await t.json();
                //@ts-ignore
                assignmentInd.description = tData.text;
            }
             console.log(assignmentInd);

            return res.status(200).json({assignment: assignmentInd});
            // Grab Spec
        }


        return res.sendStatus(500);
    })

    r.post('/', requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {course, title, description, dueDate, unlockAt, content, submissionMetaData, maxMarks} = req.body;
        const user = (req as any).user;
        try {
            const userId = user.sub;
            const r = await callCourseService(process.env.SVC_COURSE_URL!, `?course=${course}`, user, {method: 'GET'});

            if (!r.ok) {
                return res.sendStatus(400);
            }

            let data = await r.json()

            // Create Assignment
            let newAssignment = await assignment.createAssignment(data, title, description, dueDate, maxMarks, content, unlockAt, submissionMetaData, userId);

            return res.status(201).json(newAssignment);

        } catch (e) {
            console.log(e)
            return res.sendStatus(400);
        }

        // Grab Course
    })

    r.put('/:id/content', requireServiceRole('admin', 'instructor'), async (req, res) => {
        let {id} = req.params;
        let {pageContent} = req.body;

        await assignment.updateAssignmentData(id, pageContent);

        res.status(200).json({message: 'updated'});
    })


    return r;
}

