import {UserService} from "../application/user-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";

export function userRouter(user:UserService) {
    const r = Router();

    r.get("/get/:id",requireServiceRole('admin','instructor'),async (req: any, res: any) => {
        let userData = await user.getUserData(req.params.id);
        return res.status(200).json(userData);
    })

    r.get("/self",requireServiceRole('admin','instructor','student'),async (req: any, res: any) => {
        let user2 = req.headers['x-user-id'];
        let userData = await user.getUserData(user2);
        return res.status(200).json(userData);
    })

    return r
}