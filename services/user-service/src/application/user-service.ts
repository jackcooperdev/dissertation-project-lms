import {UserModel} from "../infrastructure/models/User.js";

export class UserService {

    async getUserData(id:any) {
        return UserModel.findOne({_id:id}).select("_id name email");
    }

    async getAllUsers(id:any) {
        return UserModel.find({_id:{$ne: id}}).select("_id name email roles");
    }

    async promoteUser(id:any) {
        return UserModel.updateOne({_id:id},{$set:{roles:['instructor']}})
    }
    async demoteUser(id:any) {
        return UserModel.updateOne({_id:id},{$set:{roles:['student']}})
    }
}