import jwt from 'jsonwebtoken';

export interface UserContent {
    sub:string;
    roles:string[];
}

export function createInternalClient(cfg: {
    serviceName:string;
    serviceSecret:string;
}) {
    return async function callService(
        targetUrl:string,
        path:string,
        user:UserContent,
        opts?:RequestInit
    ) {
        const serviceToken = jwt.sign({
            iss : 'lms-gateway',
            aud: cfg.serviceName,
            svc: 'assignment-service'
        },
            cfg.serviceSecret,{expiresIn: '60s'});

        const base = targetUrl.replace(/\/+$/, '');
        const tail = path.replace(/^\/+/, '');

        return fetch(`${base}/${tail}`, {
            ...opts,
            headers: {
                ...(opts?.headers || {}),
                Authorization: `Bearer ${serviceToken}`,
                'x-user-id':user.sub,
                'x-user-roles':user.roles.join(",")
            }
        })

    }
}