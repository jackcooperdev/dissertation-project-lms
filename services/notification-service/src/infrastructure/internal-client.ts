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
        opts?:RequestInit,
        headers?:any
    ) {
        const serviceToken = jwt.sign({
                iss : 'lms-gateway',
                aud: cfg.serviceName,
                svc: 'notification-service'
            },
            cfg.serviceSecret,{expiresIn: '60s'});

        const base = targetUrl.replace(/\/+$/, '');
        const tail = path.replace(/^\/+/, '');
        const paths = headers['x-system-paths'];
        const config = headers['x-system-config']
        const name = headers['x-service-name']
        const verification = headers['x-system-require-verification']
        console.log(headers)
        return fetch(`${base}/${tail}`, {
            ...opts,
            headers: {
                ...(opts?.headers || {}),

                Authorization: `Bearer ${serviceToken}`,
                'x-user-id':user.sub,
                'x-user-roles':user.roles.join(","),
                'x-system-paths':paths,
                'x-system-config': config,
                'x-system-name':name,
                'x-system-require-verification':verification
            }
        })

    }
}