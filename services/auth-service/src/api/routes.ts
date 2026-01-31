import {Router} from "express";
import passport from "passport";
import {AuthService} from "../application/auth-service.js";
import {SmtpEmailSender} from "../infrastructure/email/SmtpEmailSender.js";
import {registerUser} from "../application/register-user.js";
import {UserModel} from "../infrastructure/models/User.js";
import {isVerificationTokenExpired, tokensMatch} from "../domain/verification.js";
import {verifyAccessToken} from "../domain/jwt.js";
import jwt from "jsonwebtoken";

export function authRouter(auth: AuthService) {
    const r = Router();
    const emailSender = new SmtpEmailSender();

    r.post("/register", async (req, res) => {
        const {email, password,name} = req.body ?? {};
        if (!email || !password) {
            return res.status(400).json({message: "Invalid request"});
        }

        try {
            const result = await registerUser(name,email, password, emailSender);

            // TEST MODE ONLY
            if (auth.exposeVerifyToken) {
                return res.status(201).json({verifyToken: result.verifyToken});
            }

            return res.status(201).json({message: "Registered"});
        } catch (err: any) {
            if (err.message === "USER_EXISTS") {
                return res.status(409).json({message: "User exists"});
            }
            console.error(err);
            return res.status(500).json({message: "Internal error"});
        }
    });

    r.get("/verify", async (req, res) => {
        const {token} = req.query ?? {};
        if (!token) return res.status(400).json({message: "Invalid request"});

        const users = await UserModel.find({
            verifyTokenHash: {$exists: true}
        });


        const user = users.find((u) =>
            // @ts-ignore
            u.verifyTokenHash && tokensMatch(token, u.verifyTokenHash)
        );

        if (!user) {
            return res.status(400).json({message: "Invalid token"});
        }

        // @ts-ignore
        if (isVerificationTokenExpired(user.verifyTokenExpiresAt)) {
            return res.status(400).json({message: "Token expired"});
        }

        user.verified = true;
        user.verifyTokenHash = null;
        user.verifyTokenExpiresAt = null;
        await user.save();

        return res.status(200).json({message: "Verified"});
    });

    r.post(
        "/login",
        passport.authenticate("local", {session: false}),
        async (req: any, res) => {
            const tokens = await auth.issueTokens(req.user);
            return res.status(200).json({
                access_token:tokens.accessToken,
                refresh_token:tokens.refreshToken,
                expires_in:3600
            });
        }
    );

    return r;
}
