import {NotificationService} from "../application/notification-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";
import {createInternalClient} from "../infrastructure/internal-client.js";
import {SmtpEmailSender} from "../infrastructure/email/SmtpEmailSender.js";

export function userRouter(user:NotificationService) {
    const r = Router();
    const emailSender = new SmtpEmailSender();

    const callUserService = createInternalClient({
        serviceName:'user-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!,
    })

    const callAssignmentService = createInternalClient({
        serviceName:'assignment-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!,
    })



    r.post("/",requireServiceRole('admin','instructor'),async (req: any, res: any) => {
        console.log(req.body)
        let {type,student,payload} = req.body;
        const user_obj = (req as any).user;
        if (type === 'submission') {
            // Populate Assignment Data
            const asData = await callAssignmentService(JSON.parse(atob(<string>req.headers['x-system-paths'])).assignment!, `?assignmentId=${payload.sub.assignment}`, user_obj, {method: 'GET'},req.headers);
            if (!asData.ok) {
                return res.sendStatus(502);
            }

            let asDataP = await asData.json();
            let courseInfo = asDataP.assignment.course;

            // find student data
            let studentData = null;
            const self = await callUserService(JSON.parse(atob(<string>req.headers['x-system-paths'])).user!, `self`, user_obj, {method: 'GET'},req.headers);
            if (!self.ok) {
                return res.sendStatus(502);
            }
            studentData = await self.json();
            let emails:any[] = [];
            for (let ints of courseInfo.instructors) {
                if (ints.notifications) {
                    let temp = ints.instructor;
                    const userData = await callUserService(JSON.parse(atob(<string>req.headers['x-system-paths'])).user!, `get/${temp}`, user_obj, {method: 'GET'},req.headers);
                    if (!userData.ok) {
                        return res.sendStatus(502);
                    }
                    let userInfo = await userData.json();
                    emails.push(userInfo.email)

                }
            }
            console.log(emails);
            for (let email of emails) {
                console.log(email)
                emailSender.sendSubmissionEmail(email, studentData.name, asDataP.assignment.title, asDataP.assignment._id, courseInfo.internalIdent).then( r =>console.log(r))
            }

            return res.sendStatus(200);
        }


    })

    return r
}