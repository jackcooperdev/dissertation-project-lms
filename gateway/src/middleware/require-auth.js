import jwt from "jsonwebtoken";
export function createAuthMiddleware(cfg) {
    return function requireAuth(req, res, next) {
        const auth = req.headers.authorization || "";
        if (!auth.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Missing bearer token" });
        }
        const token = auth.slice(7);
        try {
            const decoded = jwt.verify(token, cfg.jwtAccessSecret);
            // Attach claims for downstream handlers
            req.user = decoded;
            next();
        }
        catch {
            return res.status(401).json({ message: "Invalid or expired token" });
        }
    };
}
//# sourceMappingURL=require-auth.js.map