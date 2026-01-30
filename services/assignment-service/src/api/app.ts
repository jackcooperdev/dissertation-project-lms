import express from 'express';
import morgan from 'morgan';


import {assignmentRouter} from "./routes.js";
import { requireInternalService} from "../security/require-gateway.js";
import {AssignmentService} from "../application/assignment-service.js";


export function createApp() {
    const app = express();

    const assignmentService  = new AssignmentService();

    const requireFromGateway = requireInternalService({
        serviceSecret:process.env.SERVICE_JWT_SECRET!,
        serviceName:'assignment-service'
    })

    app.use(requireFromGateway);
    app.use(express.json());
    app.use(morgan('dev'));

    app.use("/",assignmentRouter(assignmentService));
    app.get("/health", (_req, res) => res.json({ok: true}));
    return app;
}