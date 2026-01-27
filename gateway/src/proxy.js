import { createProxyMiddleware } from "http-proxy-middleware";
export function createServiceProxy(opts) {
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
//# sourceMappingURL=proxy.js.map