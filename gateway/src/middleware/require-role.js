export function requireRole(...allowed) {
    return function (req, res, next) {
        const user = req.user;
        if (!user || !Array.isArray(user.roles)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        const ok = user.roles.some((r) => allowed.includes(r));
        if (!ok) {
            return res.status(403).json({ message: "Forbidden" });
        }
        next();
    };
}
//# sourceMappingURL=require-role.js.map