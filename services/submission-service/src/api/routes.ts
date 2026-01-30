import {SubmissionService} from "../application/submission-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";

export function submissionRouter(sub: SubmissionService) {
    const r = Router();

    r.get('/', requireServiceRole('admin', 'instructor'), async (req, res) => {
        let subs = await sub.getSubmissions(req.query.assignmentId);

        return res.status(200).send(subs);
    })

    r.get('/self', requireServiceRole('student'), async (req, res) => {
        let subs:any = await sub.getStudentSubmission(req.headers['x-user-id'], req.query.assignmentId);
        if (!subs) {
            subs = {};
        }

        return res.status(200).send(subs);
    })

    r.post('/', requireServiceRole('student'), async (req, res) => {
        const {assignmentId} = req.query;
        const {files} = req.body;
        let user = req.headers['x-user-id'];

        let assignment:string | undefined = assignmentId?.toString()

        let createdSub = await sub.createSubmission(files, assignment, user);

        return res.status(201).send(createdSub);
    })

    r.put('/:id/grade', requireServiceRole('admin','instructor'), async (req, res) => {
        const {id} = req.params;
        const {grade} = req.body;
        let user = req.headers['x-user-id'];

        await sub.gradeAssignment(id,grade);

        return res.status(200).json({message:'Graded'});
    })


    return r;
}