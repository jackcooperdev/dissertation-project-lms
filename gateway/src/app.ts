import express from "express";
import {createProxyMiddleware} from "http-proxy-middleware";
import {createAuthMiddleware} from "./middleware/require-auth.js";
import {requireRole} from "./middleware/require-role.js";
import {createServiceProxy} from "./proxy.js";
import cors from "cors";
import {loadServices} from "./config/services.js"
import morgan from 'morgan';
import {ConfigService} from "./application/config-service.js";

export async function createGatewayApp(cfg: {
    jwtAccessSecret: string;
}) {
    const app = express();
    const services = loadServices();
    const configService = new ConfigService();
    const requireAuth = createAuthMiddleware({
        jwtAccessSecret: cfg.jwtAccessSecret
    });
    app.use(morgan('dev'))
    app.use(cors({
        origin: "http://localhost:4200",
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization","x-user-lang"]
    }));
    app.get("/health", (_req, res) => res.status(200).json({ok: true}));
    app.get("/api/config", async (_req, res) => res.status(200).json(await configService.getSystem()));
// Serve discovery without proxy
    app.get("/.well-known/openid-configuration", (_req, res) => {
        res.setHeader("Access-Control-Allow-Origin", "http://localhost:4200");
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.json({
            issuer: "http://localhost:8080",
            authorization_endpoint: "http://localhost:8080/api/auth/oauth/authorize",
            token_endpoint: "http://localhost:8080/api/auth/oauth/token",
            code_challenge_methods_supported: ["S256"],
            grant_types_supported: ["authorization_code","refresh_token"]
        });
    });

    // Public routes
// In your Gateway proxy

    app.use('/api/auth', createProxyMiddleware({
        target: services.auth,
        changeOrigin: true,
        pathRewrite: { '^/api/auth': '' },
        cookieDomainRewrite: '', // optional: keep cookie domain relative
        on: {
            proxyReq(proxyReq, req, _res) {
                if (req.headers.cookie) {
                    proxyReq.setHeader('Cookie', req.headers.cookie);
                }
            },
            proxyRes(proxyRes, req, res) {
                const setCookie = proxyRes.headers['set-cookie'];
                proxyRes.headers['Access-Control-Allow-Origin'] = 'http://localhost:4200';
                proxyRes.headers['Access-Control-Allow-Credentials'] = 'true';
                if (setCookie) {
                    res.setHeader('Set-Cookie', setCookie);
                }
            }
        }
    }));


    app.use(
        "/api/courses",
        requireAuth,
        //requireRole("instructor", "admin"),
        createServiceProxy({
            mountPath: "/api/courses",
            target: services.course,
            rewritePrefix: "/api/courses",
            serviceName: "course-service",
            serviceSecret: process.env.SERVICE_JWT_SECRET!
        })
    );

    app.use(
        "/api/assignment",
        requireAuth,
        //requireRole("instructor", "admin"),
        createServiceProxy({
            mountPath: "/api/assignment",
            target: services.assignment,
            rewritePrefix: "/api/assignment",
            serviceName: "assignment-service",
            serviceSecret: process.env.SERVICE_JWT_SECRET!
        })
    );

    app.use(
        "/api/submission",
        requireAuth,
        //requireRole("instructor", "admin"),
        createServiceProxy({
            mountPath: "/api/submission",
            target: services.submission,
            rewritePrefix: "/api/submission",
            serviceName: "submission-service",
            serviceSecret: process.env.SERVICE_JWT_SECRET!
        })
    );

    app.use(
        "/api/content",
        requireAuth,
        //requireRole("instructor", "admin"),
        createServiceProxy({
            mountPath: "/api/content",
            target: services.content,
            rewritePrefix: "/api/content",
            serviceName: "content-service",
            serviceSecret: process.env.SERVICE_JWT_SECRET!
        })
    );

    app.use(
        "/api/user",
        requireAuth,
        createServiceProxy({
            mountPath: "/api/user",
            target: services.user,
            rewritePrefix: "/api/user",
            serviceName: "user-service",
            serviceSecret: process.env.SERVICE_JWT_SECRET!
        })
    );
    app.use(
        "/api/translate",
        requireAuth,
        createServiceProxy({
            mountPath: "/api/translate",
            target: services.local,
            rewritePrefix: "/api/translate",
            serviceName: "localization-service",
            serviceSecret: process.env.SERVICE_JWT_SECRET!
        })
    );
    app.use(
        "/api/notify",
        requireAuth,
        createServiceProxy({
            mountPath: "/api/notify",
            target: services.notify,
            rewritePrefix: "/api/notify",
            serviceName: "notification-service",
            serviceSecret: process.env.SERVICE_JWT_SECRET!
        })
    );

    /*  // Example: instructor/admin-only route
      app.use(
        "/api/courses",
        requireAuth,
        requireRole("instructor", "admin"),
        createProxyMiddleware({
          target: "http://course-service:3000",
          changeOrigin: true,
          pathRewrite: { "^/api/courses": "" }
        })
      );

      // Example: any authenticated user
      app.use(
        "/api/submissions",
        requireAuth,
        createProxyMiddleware({
          target: "http://submission-service:3000",
          changeOrigin: true,
          pathRewrite: { "^/api/submissions": "" }
        })
      );*/

    await configService.checkSystem();
    return app;
}
