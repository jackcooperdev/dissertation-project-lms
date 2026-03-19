import { Router } from 'express';
import { AuthService } from '../application/auth-service.js';
import {UserModel} from "#src/infrastructure/models/User.js";

import {requireServiceRole} from "#src/security/require-role.js";
import {createAuthMiddleware} from "#src/middleware/require-auth.js";
import {SmtpEmailSender} from "#src/infrastructure/email/SmtpEmailSender.js";
import {registerUser} from "#src/application/register-user.js";

export function authRouter(auth: AuthService) {
    const r = Router();
    const emailSender = new SmtpEmailSender();
    const requireAuth = createAuthMiddleware({
        jwtAccessSecret: process.env.JWT_ACCESS_SECRET!
    });
    r.get('/test', async (req,res) => {
        return res.status(200).json({message:"test"});
    })
    // POST /login
    r.post('/login', async (req, res) => {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Invalid request' });

        try {
            const user = await auth.validateUser(email, password);

            req.session.userId = user._id; // store user in session
            req.session.save(err => {
                if (err) console.error(err);
                res.status(200).json({ message: 'Logged in' });
            });

            //return res.status(200).json({ message: 'Logged in' });
        } catch (err:any) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }
    });

    // GET /oauth/authorize
    r.get('/oauth/authorize', async (req, res) => {
        const {
            client_id,
            redirect_uri,
            code_challenge,
            code_challenge_method,
            state,
            prompt
        } = req.query as any;

        try {
            //@ts-ignore
            console.log(req.session)
            if (!req.session.userId) {
                if (prompt === "none") {

                    const redirect = new URL(redirect_uri);

                    redirect.search = new URLSearchParams({
                        error: "login_required",
                        state: state ?? ""
                    }).toString();

                    return res.redirect(redirect.toString());
                }

                const redirectBack = encodeURIComponent(req.originalUrl);
                return res.redirect(`http://localhost:4200/login?redirect=${redirectBack}`);
            }

            const code = await auth.createAuthorizationCode({
                client_id,
                redirect_uri,
                code_challenge,
                code_challenge_method,
                //@ts-ignore
                user_id: req.session.userId
            });

            const redirect = `${redirect_uri}?code=${code}${state ? `&state=${state}` : ''}`;
            return res.redirect(redirect);

        } catch (err) {
            console.error(err);
            return res.status(400).json({ error: 'authorization_failed' });
        }
    });
    // POST /oauth/token
    r.post('/oauth/token', async (req, res) => {
        try {
            const result = await auth.oauthToken(req.body.grant_type, req.body, req);
            console.log(result);
            return res.json(result);
        } catch (err:any) {
            console.log(err)
            return res.status(400).json({ error: err.message });
        }
    });

    // POST /logout
    r.post('/logout', (req, res) => {

        req.session.destroy(err => {

            if (err) {
                console.error(err);
                return res.status(500).json({ message: "Logout failed" });
            }

            res.clearCookie('connect.sid'); // default express-session cookie

            return res.status(200).json({
                message: "Logged out"
            });
        });

    });


    r.get('/resend', requireAuth, requireServiceRole('unverified'),async (req,res,next) => {
        const user = (req as any).user;

        console.log(user);
        let resend = await auth.resendVerificationEmail(user.sub,emailSender);
        return res.status(200).json({message:"resend"});
    })

    r.get("/verify" , async (req, res) => {

        try {
            const {token} = req.query ?? {};
            if (!token) return res.status(400).json({message: "Invalid request"});
            const result = await auth.verifyEmail(token);
            console.log(result);
            return res.status(200).redirect(`${process.env.PUBLIC_FRONTEND_URL}/verify-complete`)
            //return res.status(200).json({message: "Verification success"});
        } catch (err:any) {
            console.log(err)
            return res.status(400).json({ error: err.message });
        }
    });
    r.post("/register", async (req, res) => {

        const { name, email, password } = req.body ?? {};

        if (!email || !password || !name) {
            return res.status(400).json({ message: "Invalid request" });
        }

        try {

            const result = await registerUser(
                name,
                email,
                password,
                emailSender
            );

            const user = result.user;

            // auto login after registration
            req.session.userId = user._id;

            req.session.save(err => {

                if (err) {
                    console.error(err);
                    return res.status(500).json({ message: "Session error" });
                }

                return res.status(201).json({
                    message: "User created",
                    verified: user.verified
                });

            });

        } catch (err:any) {

            if (err.message === "USER_EXISTS") {
                return res.status(409).json({ message: "User already exists" });
            }

            if (err.message === "INVALID_EMAIL") {
                return res.status(400).json({ message: "Invalid email" });
            }

            console.error(err);

            return res.status(500).json({
                message: "Internal error"
            });

        }

    });



    return r;
}