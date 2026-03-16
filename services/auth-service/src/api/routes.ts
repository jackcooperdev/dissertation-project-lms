import { Router } from 'express';
import { AuthService } from '../application/auth-service.js';

export function authRouter(auth: AuthService) {
    const r = Router();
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
        const { client_id, redirect_uri, code_challenge, code_challenge_method, state } = req.query as any;

        try {
            console.log(req.session)
            //@ts-ignore
            if (!req.session.userId) {
                // redirect to Angular login page
                const redirectBack = encodeURIComponent(req.originalUrl);
                console.log('STILL HERE')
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

        } catch (err:any) {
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

    return r;
}