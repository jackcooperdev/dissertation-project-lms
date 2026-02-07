import { Router } from "express";
import passport from "passport";
import { AuthService } from "../application/auth-service.js";
export function authRouter(auth) {
    const r = Router();
    r.post("/register", async (req, res) => {
        try {
            const { email, password } = req.body ?? {};
            const result = await auth.register(email, password);
            return res.status(201).json(result);
        }
        catch (e) {
            if (e.message === "USER_EXISTS")
                return res.status(409).json({ message: "User exists" });
            if (e.message === "WEAK_PASSWORD")
                return res.status(400).json({ message: "Weak password" });
            return res.status(400).json({ message: "Invalid request" });
        }
    });
    r.post("/verify", async (req, res) => {
        try {
            const { token } = req.body ?? {};
            await auth.verify(token);
            return res.status(200).json({ message: "Verified" });
        }
        catch {
            return res.status(400).json({ message: "Invalid or expired token" });
        }
    });
    r.post("/login", passport.authenticate("local", { session: false }), async (req, res) => {
        const tokens = await auth.issueTokens(req.user);
        return res.status(200).json(tokens);
    });
    r.get("/roles", (req, res) => {
        const authz = req.headers.authorization || "";
        if (!authz.startsWith("Bearer "))
            return res.status(401).json({ message: "Unauthorized" });
        return res.status(200).json({ message: "Token accepted" });
    });
    return r;
}
//# sourceMappingURL=routes.js.map