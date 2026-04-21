import express from "express";
import morgan from "morgan"
import {courseRouter} from "./routes.js";
import {CourseService} from "../application/course-service.js";
import {requireInternalService} from "../security/require-gateway.js";
import {moduleRouter} from "./module-routes.js";
import {ModuleService} from "../application/module-service.js";
//import { initPassport } from "../infrastructure/passport/index.js";
//import { authRouter } from "./routes.js";
//import { AuthService } from "../application/auth-service.js";
//import { TokenService } from "../application/token-service.js";

export function createApp() {
    const app = express();

    const courseService = new CourseService();
    const moduleService = new ModuleService();
    const requireFromGateway = requireInternalService({
        serviceSecret: process.env.SERVICE_JWT_SECRET!,
        serviceName: "course-service"
    });

    app.use(requireFromGateway);

    app.use(express.json());
    app.use(morgan('dev'))

    app.use("/", courseRouter(courseService));
    app.use("/module",moduleRouter(moduleService,courseService));

    app.get("/health", (_req, res) => res.json({ok: true}));

    return app;
}
