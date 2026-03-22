// noinspection JSUnusedGlobalSymbols

import 'express-session';

declare module 'express-session' {
    import ObjectId = module

    interface SessionData {
        userId?: ObjectId; // or number if your user ID is a number
    }
}