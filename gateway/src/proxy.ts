import { createProxyMiddleware } from "http-proxy-middleware";

export function createServiceProxy(opts: {
  mountPath: string;
  target: string;
  rewritePrefix: string;
}) {
  return createProxyMiddleware({
    target: opts.target,
    changeOrigin: true,
    pathRewrite: { [`^${opts.rewritePrefix}`]: "" },

    // Make downstream failure contract consistent
    on: {
      error(_err, _req, res) {
        // @ts-ignore
          res.status(502).json({ message: "Upstream service unavailable" });
      }
    }
  });
}
