import {NotificationService} from "../application/notification-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";

export function userRouter(user:NotificationService) {
    const r = Router();

    r.post("/",requireServiceRole('admin','instructor'),async (req: any, res: any) => {
        return res.status(200).json(req.body);
    })

    return r
}