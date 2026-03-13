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
            svc: 'submission-service'
        },
            cfg.serviceSecret,{expiresIn: '60s'});
        user.roles.push('admin')
        return fetch(`${targetUrl}/${path}`, {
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