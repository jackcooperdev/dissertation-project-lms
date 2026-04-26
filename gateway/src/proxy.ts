import {createProxyMiddleware, fixRequestBody} from "http-proxy-middleware";
import jwt from "jsonwebtoken";

export function createServiceProxy(opts: {
  mountPath: string;
  target: string;
  rewritePrefix: string;
  serviceName: string;
  serviceSecret: string;
  services:Object;
}) {
  return createProxyMiddleware({
    target: opts.target,
    changeOrigin: true,
    pathRewrite: { [`^${opts.rewritePrefix}`]: "" },

    on: {
      proxyReq(proxyReq, req) {
        const user = (req as any).user;


       // add user context such as roles and user id
        if (user) {
          proxyReq.setHeader("X-User-Id", user.sub);
          proxyReq.setHeader("X-User-Roles", user.roles.join(","));
        }
        // attach tokens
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
        const gatewayPaths = (req as any).gatewayPaths;
        console.log(gatewayPaths);
          const encoded = Buffer.from(JSON.stringify(opts.services), "utf8").toString("base64url");
          proxyReq.setHeader("X-System-Paths", encoded);

        const systemConfig = (req as any).systemConfig;
        if (systemConfig) {
          // Single compact header for full object
          const encoded = Buffer.from(JSON.stringify(systemConfig), "utf8").toString("base64url");
          proxyReq.setHeader("X-System-Config", encoded);

          // Optional convenience scalar headers
          if (systemConfig.name) {
            proxyReq.setHeader("X-System-Name", String(systemConfig.name));
          }
          if (typeof systemConfig.require_verification === "boolean") {
            proxyReq.setHeader(
                "X-System-Require-Verification",
                String(systemConfig.require_verification)
            );
          }
        }
        fixRequestBody(proxyReq, req);
      },

      error(_err, _req, res) {
        console.log(_err);
        // @ts-ignore
        res.status(502).json({ message: "Upstream service unavailable" });
      }
    }
  });
}
