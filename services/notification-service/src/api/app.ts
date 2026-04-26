import express from 'express';
import {requireInternalService} from "../security/require-gateway.js";
import morgan from "morgan";
import { userRouter} from "./routes.js";
import {NotificationService} from "../application/notification-service.js";

export function createApp() {
    const app = express();

    const userService = new NotificationService();

    const requireFromGateway = requireInternalService({
        serviceSecret: process.env.SERVICE_JWT_SECRET!,
        serviceName: "notification-service"
    });

    app.use(requireFromGateway);

    app.use(express.json());
    app.use(morgan("dev"));

    app.use("/", userRouter(userService));
    app.get("/health", (_req, res) => res.json({ok: true}));
    // TEMP DEBUG — show real error instead of silent 500
    app.use((err: any, _req: any, res: any, _next: any) => {
        console.error("API ERROR:", err);
        res.status(500).json({
            message: err?.message || "Internal error",
            name: err?.name
        });
    });


    return app;
}