import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { createAuthMiddleware } from "./middleware/require-auth.js";
import { requireRole } from "./middleware/require-role.js";
import { createServiceProxy } from "./proxy.js";
export function createGatewayApp(cfg) {
    const app = express();
    const requireAuth = createAuthMiddleware({
        jwtAccessSecret: cfg.jwtAccessSecret
    });
    app.get("/health", (_req, res) => res.status(200).json({ ok: true }));
    // Public routes
    app.use("/api/auth", createProxyMiddleware({
        target: cfg.authServiceUrl,
        changeOrigin: true,
        pathRewrite: { "^/api/auth": "" },
        on: {
            error(_err, _req, res) {
                // @ts-ignore
                res.status(502).json({ message: "Auth service unavailable" });
            }
        }
    }));
    app.use("/api/courses", requireAuth, requireRole("instructor", "admin"), createServiceProxy({
        mountPath: "/api/courses",
        target: "http://course-service:3000",
        rewritePrefix: "/api/courses"
    }));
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
    return app;
}
//# sourceMappingURL=app.js.map