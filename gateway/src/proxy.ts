import { createProxyMiddleware } from "http-proxy-middleware";
import jwt from "jsonwebtoken";

export function createServiceProxy(opts: {
  mountPath: string;
  target: string;
  rewritePrefix: string;
  serviceName: string;
  serviceSecret: string;
}) {
  return createProxyMiddleware({
    target: opts.target,
    changeOrigin: true,
    pathRewrite: { [`^${opts.rewritePrefix}`]: "" },

    on: {
      proxyReq(proxyReq, req) {
        const user = (req as any).user;

        // 1) Forward user context (trusted headers)
        if (user) {
          proxyReq.setHeader("X-User-Id", user.sub);
          proxyReq.setHeader("X-User-Roles", user.roles.join(","));
        }

        // 2) Attach service-to-service token
        const serviceToken = jwt.sign(
          {
            iss: "lms-gateway",
            aud: opts.serviceName,
            svc: "gateway"
          },
          opts.serviceSecret,
          { expiresIn: "60s" }
        );

        proxyReq.setHeader("Authorization", `Bearer ${serviceToken}`);
      },

      error(_err, _req, res) {
        console.log(_err);
        // @ts-ignore
        res.status(502).json({ message: "Upstream service unavailable" });
      }
    }
  });
}
