import { Router } from 'express';
import { AuthService } from '../application/auth-service.js';

export function oAuthRouter(auth: AuthService) {
    const r = Router();

    // GET /oauth/authorize
    r.get('/authorize', async (req, res) => {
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
                if (client_id !== 'apidog') {
                    return res.redirect(`http://localhost:4200/login?redirect=${redirectBack}`);
                } else {
                    return res.status(200).json({redirect:req.originalUrl});
                }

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
    r.post('/token', async (req, res) => {
        try {
            console.log(req.body);
            const result = await auth.oauthToken(req.body.grant_type, req.body, req);
            console.log(result);
            return res.json(result);
        } catch (err:any) {
            console.log(err)
            return res.status(400).json({ error: err.message });
        }
    });


    r.get('/example', async (req, res) => {
        try {
            res.status(200).json(req.query)
        } catch (err:any) {
            console.log(err)
            return res.status(400).json({ error: err.message });
        }
    });
    return r;
}