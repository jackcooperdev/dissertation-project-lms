import {UserService} from "../application/user-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";

export function userRouter(user:UserService) {
    const r = Router();

    r.get("/get/:id",requireServiceRole('admin','instructor'),async (req: any, res: any) => {
        let userData = await user.getUserData(req.params.id);
        return res.status(200).json(userData);
    })

    return r
}