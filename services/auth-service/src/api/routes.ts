import {Router} from 'express';
import {AuthService} from '../application/auth-service.js';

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
    // POST /login
    r.post('/login', async (req, res) => {
        const {email, password} = req.body;
        if (!email || !password) return res.status(400).json({message: 'Invalid request'});

        try {
            const user = await auth.validateUser(email, password);

            req.session.userId = user._id; // store user in session
            req.session.save(err => {
                if (err) console.error(err);
                res.status(200).json({message: 'Logged in'});
            });

            //return res.status(200).json({ message: 'Logged in' });
        } catch (err: any) {
            return res.status(401).json({message: 'Invalid credentials'});
        }
    });
    // POST /logout
    r.post('/logout', (req, res) => {

        req.session.destroy(err => {

            if (err) {
                console.error(err);
                return res.status(500).json({message: "Logout failed"});
            }

            res.clearCookie('connect.sid'); // default express-session cookie

            return res.status(200).json({
                message: "Logged out"
            });
        });

    });
    r.get('/resend', requireAuth, requireServiceRole('unverified'), async (req, res) => {
        const user = (req as any).user;

        console.log(user);
        await auth.resendVerificationEmail(user.sub, emailSender);
        return res.status(200).json({message: "resend"});
    })

    r.put('/account',requireAuth,async (req,res)=>{
        try {
            let {password,email,new_password} = req.body;
            const user = (req as any).user;
            console.log(user);
            const account = await auth.verifyPassword(user.sub,password);

            if (email && new_password) {
                return res.status(400).json({message: 'Dual Operations not allowed'});
            }

            if (email) {
                // change email
                await auth.changeEmail(account._id.toString(),email);
                await auth.resendVerificationEmail(account._id.toString(),emailSender);
            }

            if (new_password) {
                await auth.changePassword(account._id.toString(),new_password);

            }


            return res.status(200).json({message:'OK'})
        } catch (e:any) {
            if (e.message === 'INVALID_PASSWORD') {
                console.log('INVALID_PASSWORD');
                return res.status(401).json({message: 'Invalid credentials'});
            }
            console.log(e)
            return res.status(500).json({message: 'Internal Server Error', error:e.message});
        }
    })

    r.get("/verify", async (req, res) => {

        try {
            const {token} = req.query ?? {};
            if (!token) return res.status(400).json({message: "Invalid request"});
            const result = await auth.verifyEmail(token);
            console.log(result);
            if  (req.query.inTest) {
                return res.status(200).json({message: "Verification success"});
            } else{
                return res.status(200).redirect(`${process.env.PUBLIC_FRONTEND_URL}/verify-complete`)
            }

            //return res.status(200).json({message: "Verification success"});
        } catch (err: any) {
            console.log(err)
            return res.status(400).json({error: err.message});
        }
    });
    r.post("/register", async (req, res) => {
        const {name, email, password} = req.body ?? {};

        if (!email || !password || !name) {
            return res.status(400).json({message: "Invalid request"});
        }

        try {

            const result = await registerUser(name, email, password, emailSender);

            const user = result.user;

            // auto login after registration
            req.session.userId = user._id;

            req.session.save(err => {

                if (err) {
                    console.error(err);
                    return res.status(500).json({message: "Session error"});
                }

                let returnBody = {
                    message: "User created", verified: user.verified
                }

                if (process.env.NODE_ENV === "development") {
                    // @ts-ignore
                    returnBody['emailToken'] = result.verifyToken;
                }

                    return res.status(201).json(returnBody);

            });

        } catch (err: any) {

            if (err.message === "USER_EXISTS") {
                return res.status(409).json({message: "User already exists"});
            }

            if (err.message === "INVALID_EMAIL") {
                return res.status(400).json({message: "Invalid email"});
            }

            console.error(err);

            return res.status(500).json({
                message: "Internal error"
            });

        }

    });


    return r;
}