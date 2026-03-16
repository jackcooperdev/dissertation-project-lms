import {Router} from "express";
import passport from "passport";
import {AuthService} from "../application/auth-service.js";
import {SmtpEmailSender} from "../infrastructure/email/SmtpEmailSender.js";
import {registerUser} from "../application/register-user.js";
import {UserModel} from "../infrastructure/models/User.js";
import {isVerificationTokenExpired, tokensMatch} from "../domain/verification.js";
import {getClient} from "#src/oauth/oauth-clients.js";


export function authRouter(auth: AuthService) {
    const r = Router();
    const emailSender = new SmtpEmailSender();

    r.post("/register", async (req, res) => {
        const {email, password, name} = req.body ?? {};
        if (!email || !password) {
            return res.status(400).json({message: "Invalid request"});
        }

        try {
            const result = await registerUser(name, email, password, emailSender);

            // TEST MODE ONLY
            if (auth.exposeVerifyToken) {
                return res.status(201).json({verifyToken: result.verifyToken});
            }
            const tokens = await auth.issueTokens(result.user);
            return res.status(201).json({
                access_token: tokens.accessToken,
                refresh_token: tokens.refreshToken,
                expires_in: 3600
            });
        } catch (err: any) {
            if (err.message === "USER_EXISTS") {
                return res.status(409).json({message: "User exists"});
            }
            console.error(err);
            return res.status(500).json({message: "Internal error", error: err.message});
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

        return res.status(200).redirect(`${process.env.PUBLIC_FRONTEND_URL}/verify-complete`)
    });

    r.post(
        "/login-old",
        passport.authenticate("local", {session: false}),
        async (req: any, res) => {
            const tokens = await auth.issueTokens(req.user);
            return res.status(200).json({
                access_token: tokens.accessToken,
                refresh_token: tokens.refreshToken,
                expires_in: 3600
            });
        }
    );

    r.post("/refresh", async (req, res) => {
        const {refresh_token} = req.body ?? {};

        if (!refresh_token) {
            return res.status(400).json({message: "Invalid request"});
        }

        try {
            const result = await auth.refresh(refresh_token);

            return res.status(200).json({
                access_token: result.accessToken,
                refresh_token: result.refreshToken,
                expires_in: 3600
            });
        } catch (err: any) {
            if (err.message === "INVALID_REFRESH_TOKEN") {
                return res.status(401).json({message: "Invalid refresh token"});
            }

            console.error(err);
            return res.status(500).json({message: "Internal error"});
        }
    });


    r.post("/login", async (req, res) => {

        const {email, password} = req.body ?? {};

        if (!email || !password) {
            return res.status(400).json({message: "Invalid request"});
        }

        try {

            const user = await auth.validateUser(email, password);

            const tokens = await auth.issueTokens(user);

            return res.json({
                access_token: tokens.accessToken,
                refresh_token: tokens.refreshToken,
                expires_in: 3600
            });

        } catch {

            return res.status(401).json({message: "Invalid credentials"});

        }

    });

    r.get("/oauth/authorize", async (req,res)=>{

        const {
            client_id,
            redirect_uri,
            code_challenge,
            code_challenge_method,
            state
        } = req.query as any;

        try {

            const authHeader = req.headers.authorization;

            if(!authHeader){

                const redirectBack = encodeURIComponent(req.originalUrl);
                console.log('REDIRECTING BACK')
                return res.redirect(
                    `http://localhost:4200/login?redirect=${redirectBack}`
                );

            }

            const token = authHeader.split(" ")[1];

            const payload = auth.tokens.verifyAccessToken(token);

            const code = await auth.createAuthorizationCode({
                client_id,
                redirect_uri,
                code_challenge,
                code_challenge_method,
                user_id:payload.sub
            });

            const redirect =
                `${redirect_uri}?code=${code}${state ? `&state=${state}` : ""}`;

            return res.redirect(redirect);

        } catch {

            return res.status(400).json({error:"authorization_failed"});

        }

    });

    r.post("/oauth/token", async (req, res) => {

        try {

            const result = await auth.oauthToken(
                req.body.grant_type,
                req.body
            );

            return res.json(result);

        } catch (err: any) {

            return res.status(400).json({
                error: err.message
            });

        }

    });


    return r;
}
