import crypto from "crypto";

type AuthCode = {
    code: string
    client_id: string
    redirect_uri: string
    user_id: string
    code_challenge: string
    expires: number
};

const codes = new Map<string, AuthCode>();

export function createAuthorizationCode(data: Omit<AuthCode,"code"|"expires">) {

    const code = crypto.randomBytes(32).toString("hex");

    codes.set(code,{
        ...data,
        code,
        expires: Date.now() + (60 * 1000)
    });

    return code;
}

export function consumeAuthorizationCode(code:string){

    const record = codes.get(code);

    if(!record) return null;

    codes.delete(code);

    if(record.expires < Date.now()) return null;

    return record;
}