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

    r.post('/quiz', requireServiceRole('admin', 'instructor'), async (req, res) => {
        let {type, id, question, marks, answers, answerIdx, short_answers, autoMark} = req.body;

        if (type === 'mcq') {
            await assignment.addMCQ(id, question, marks, answers, answerIdx);
        } else {
            console.log('hello')
            await assignment.addShort(id, question, marks, autoMark, short_answers, type);
        }

        return res.status(200).json({message: 'added'})
    })

    r.put('/quiz', requireServiceRole('admin', 'instructor'), async (req, res) => {
        let {questions, quizId} = req.body;
        await assignment.clearQuestions(quizId)
        for (let questionIdx of questions) {
            let {type, question, marks, answers, answerIdx, short_answers} = questionIdx;
            if (type === 'mcq') {
                let {mcq_answers, mcq_answer} = questionIdx
                await assignment.addMCQ(quizId, question, marks, mcq_answers, mcq_answer);
            } else {
                let autoMark = false;
                if (type === 'short') {
                    autoMark = true;
                }
                await assignment.addShort(quizId, question, marks, autoMark, short_answers, type);
            }
        }
   /*     let {type, id, question, marks, answers, answerIdx, short_answers, autoMark} = req.body;


*/
        return res.status(200).json({message: 'added'})
    })

    r.post('/quiz/lock',requireServiceRole('admin', 'instructor'), async (req, res) => {
        let quizId = req.body.quizId;

        try {
            await assignment.lockQuiz(quizId);
            return res.status(200).json({message: 'quiz locked'})
        } catch (e) {
            return res.status(500).json({message: 'locked'})
        }
    })

    r.post('/auto-grade/:assignment', requireServiceRole('student'), async (req, res) => {
        const user = (req as any).user;
        const r = await callSubmissionService(JSON.parse(atob(<string>req.headers['x-system-paths'])).submission!, `self?assignmentId=${req.params.assignment}`, user, {method: 'GET'}, req.headers);
        if (!r.ok) {
            console.log(r)
            return res.sendStatus(400);
        }
        let data = await r.json();

        if (!data.submission.answers) {
            return res.sendStatus(400);
        }

        let answerPacket = data.submission.answers;
        let {finalPacket, fullyMarked} = await assignment.autoMarkQuiz(answerPacket, data);

        return res.status(200).json({message: 'added', answers: finalPacket, fullyMarked});
    })


    r.get('/', requireServiceRole('admin', 'instructor', 'student'), async (req, res) => {
        const user = (req as any).user;
        let role = user.roles[0];

        if (req.query.courseId) {
            let allAssignments = await assignment.getAssignments(req.query.courseId.toString(),role);
            console.log(req.query.courseId.toString())
            console.log(allAssignments);
            if (role === 'student') {
                for (let ind_assignment of allAssignments) {
                    try {
                        const r = await callSubmissionService(JSON.parse(atob(<string>req.headers['x-system-paths'])).submission!, `self?assignmentId=${ind_assignment._id}`, user, {method: 'GET'}, req.headers);
                        if (!r.ok) {
                            console.log(r)
                            return res.sendStatus(400);
                        }
                        let data = await r.json();
                        // @ts-ignore
                        ind_assignment['submitted'] = !!data.submission._id;
                    } catch (e: any) {
                        console.log(e)
                    }
                }
            }
            let assignmentList = [];
            let quizList = [];
            for (let index of allAssignments) {
                if (index.type === 'quiz') {
                    quizList.push(index);
                } else {
                    assignmentList.push(index);
                }
            }

            return res.status(200).json({assignments: assignmentList, quizzes: quizList});
            // Grab all
        } else if (req.query.assignmentId) {

            let assignmentInd = await assignment.getSingleAssignment(req.query.assignmentId.toString(), role);
            console.log('start courseinf')
            let specCourseInfo = await callCourseService(JSON.parse(atob(<string>req.headers['x-system-paths'])).course!,`?course=${assignmentInd.course}`,user, {method:'GET'}, req.headers);
            if (!specCourseInfo.ok) {
                return res.sendStatus(400);
            }
            assignmentInd.course = await specCourseInfo.json();
            console.log('end coiurseinf')
            let original = assignmentInd?.description;

            if (req.headers['x-user-lang'] && req.headers['x-user-lang'] !== 'en') {
                const t = await callTranslateService(JSON.parse(atob(<string>req.headers['x-system-paths'])).local!, `/`, user, {
                    method: 'POST', body: JSON.stringify({
                        //@ts-ignore
                        text: original,
                        targetLang: req.headers['x-user-lang']
                    }), headers: {"Content-Type": "application/json"}
                }, req.headers)

                if (!t.ok) {
                    return res.sendStatus(400);
                }
                let tData = await t.json();
                //@ts-ignore
                assignmentInd.description = tData.text;
            }

            if (assignmentInd.type === 'quiz' && role === 'student') {
                const r = await callSubmissionService(JSON.parse(atob(<string>req.headers['x-system-paths'])).submission!, `self?assignmentId=${req.query.assignmentId}`, user, {method: 'GET'}, req.headers);
                if (!r.ok) {
                    console.log(r)
                    return res.sendStatus(400);
                }
                let data = await r.json();

                if (data.submission.answers) {
                    let answerPacket = data.submission.answers;
                    let {finalPacket, fullyMarked} = await assignment.autoMarkQuiz(answerPacket, data);

                    // @ts-ignore
                    assignmentInd['answers'] = finalPacket;
                    //@ts-ignore
                    assignmentInd['fullyMarked'] = fullyMarked;
                }
            }

            return res.status(200).json({assignment: assignmentInd});
            // Grab Spec
        }


        return res.sendStatus(500);
    })

    r.post('/', requireServiceRole('admin', 'instructor'), async (req, res) => {
        let {course, title, description, dueDate, unlockAt, content, submissionMetaData, maxMarks, type,timeLimit} = req.body;
        const user = (req as any).user;
        try {
            const userId = user.sub;

            if (type === 'quiz') {
                maxMarks = 0;
            }

            const r = await callCourseService(JSON.parse(atob(<string>req.headers['x-system-paths'])).course!, `?course=${course}`, user, {method: 'GET'}, req.headers);
            if (!r.ok) {
                return res.sendStatus(402);
            }

            let data = await r.json()

            // Create Assignment
            let newAssignment = await assignment.createAssignment(data, title, description, dueDate, maxMarks, content, unlockAt, submissionMetaData, userId, type,timeLimit);

            return res.status(201).json(newAssignment);

        } catch (e) {
            console.log('dd')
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

