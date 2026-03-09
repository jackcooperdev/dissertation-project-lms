import {UserModel} from "../infrastructure/models/User.js";

export class UserService {

    async getUserData(id:any) {
        return UserModel.findOne({_id:id}).select("_id name email");
    }
}