import 'express-session';
import {Types} from "mongoose";

declare module 'express-session' {
    import ObjectId = module

    interface SessionData {
        userId?: ObjectId; // or number if your user ID is a number
    }
}