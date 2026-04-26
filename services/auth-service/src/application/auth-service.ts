import bcrypt from "bcrypt";
import crypto from "crypto";
import {UserModel} from "../infrastructure/models/User.js";
import {TokenService} from "./token-service.js";
import {getClient} from "../oauth/oauth-clients.js";
import {consumeAuthorizationCode, createAuthorizationCode} from "../oauth/authorization-code-store.js";
import {generateVerificationToken, isVerificationTokenExpired, tokensMatch} from "#src/domain/verification.js";
import {EmailSender} from "#src/infrastructure/email/EmailSender.js";

export class AuthService {
    constructor(
        public tokens: TokenService,
    ) {
    }

    getGravtarURL(email: any) {
        const trimmedEmail = email.trim().toLowerCase();
        const hash = crypto.createHash('sha256').update(trimmedEmail).digest('hex');
        return `https://www.gravatar.com/avatar/${hash}?s=200&d=identicon`;
    }


    async issueTokens(user: any) {
        const accessToken = this.tokens.issueAccessToken({
            sub: user.id,
            roles: user.roles,
            role: user.roles[0],
            avatar: this.getGravtarURL(user.email),
            tv: user.tokenVersion,
        });

        const refreshToken = this.tokens.issueRefreshToken({
            sub: user.id
        });

        user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
        await user.save();

        return {accessToken, refreshToken};
    }

    async refresh(refreshToken: string) {

        const payload = this.tokens.verifyRefreshToken(refreshToken);

        const user = await UserModel.findById(payload.sub);

        if (!user) {
            throw new Error("INVALID_REFRESH_TOKEN");
        }

        const match = await bcrypt.compare(refreshToken, user.refreshTokenHash);

        if (!match) {
            throw new Error("INVALID_REFRESH_TOKEN");
        }

        return this.issueTokens(user);
    }

    async validateUser(email: string, password: string) {

        const user = await UserModel.findOne({email});

        if (!user) {
            throw new Error("INVALID_CREDENTIALS");
        }

        const ok = await bcrypt.compare(password, user.passwordHash);

        if (!ok) {
            throw new Error("INVALID_CREDENTIALS");
        }

        return user;
    }

    async oauthToken(grantType: string, params: any, req?:any) {

        let clientId = params.client_id;
        let clientSecret = params.client_secret;

        // Support Authorization: Basic client_id:secret
        const authHeader = req?.headers?.authorization;

        if (!clientId && authHeader && authHeader.startsWith("Basic ")) {

            const base64 = authHeader.slice(6);
            const decoded = Buffer.from(base64, "base64").toString("utf8");

            const [id, secret] = decoded.split(":");

            clientId = id;
            clientSecret = secret;
        }

        const client = getClient(clientId);

        if (!client) {
            throw new Error("INVALID_CLIENT");
        }

        if (client.secret && client.secret !== clientSecret) {
            throw new Error("INVALID_CLIENT_SECRET");
        }

        if (!client.grants.includes(grantType)) {
            throw new Error("UNAUTHORIZED_CLIENT");
        }

        if (grantType === "authorization_code") {

            const {
                code,
                redirect_uri,
                code_verifier
            } = params;

            const record = consumeAuthorizationCode(code);

            if (!record) {
                throw new Error("INVALID_CODE");
            }

            if (record.client_id !== clientId) {
                throw new Error("INVALID_CLIENT3");
            }

            if (record.redirect_uri !== redirect_uri) {
                throw new Error("INVALID_REDIRECT_URI");
            }


            const expectedChallenge =
                crypto
                    .createHash("sha256")
                    .update(code_verifier)
                    .digest("base64url");

            if (expectedChallenge !== record.code_challenge) {
                throw new Error("INVALID_PKCE");
            }

            const user = await UserModel.findById(record.user_id);

            const tokens = await this.issueTokens(user);

            return {
                access_token: tokens.accessToken,
                refresh_token: tokens.refreshToken,
                token_type: "Bearer",
                expires_in: 3600
            };
        }

        if (grantType === "refresh_token") {

            const tokens = await this.refresh(params.refresh_token);

            return {
                access_token: tokens.accessToken,
                refresh_token: tokens.refreshToken,
                token_type: "Bearer",
                expires_in: 3600
            };
        }

        throw new Error("UNSUPPORTED_GRANT_TYPE");
    }

    async changePassword(userId:string, password:string) {
        const user = await UserModel.findOne({_id:userId})
        if (!user) {
            throw new Error("INVALID_USER");
        }
        user.passwordHash = await bcrypt.hash(password, 10);
        await user.save();
        return true;

    }

    async createAuthorizationCode(data: any) {

        const client = getClient(data.client_id);

        if (!client) throw new Error("INVALID_CLIENT");

        if (!client.redirectUris.includes(data.redirect_uri)) {
            console.log(client.redirectUris);
            console.log(data.redirect_uri);
            throw new Error("INVALID_REDIRECT_URI");
        }

        return createAuthorizationCode(data);
    }

    async resendVerificationEmail(userId:any, emailSender:EmailSender) {
        console.log('CALL')
        const foundUser = await UserModel.findOne({_id:userId});
        if (!foundUser) {
            console.log("INVALID_USER");
            return false;
        }

        const email = foundUser.email;

        const {token ,tokenHash, expiresAt}  = generateVerificationToken();

        foundUser!.verifyTokenHash = tokenHash;
        foundUser!.verifyTokenExpiresAt = expiresAt;

        await foundUser.save();

        emailSender.sendVerificationEmail(email, token).then(r => {
            console.log('Sent verification email ' + r);
        });

        return {verifyToken:token ,expiresAt};

    }

    async changeEmail(userId:string, email:string) {
        const user = await UserModel.findOne({_id:userId})
        if (!user) {
            throw new Error("INVALID_USER");
        }
        user.verified = false;
        user.email = email;

        const existing = await UserModel.findOne({ email });
        if (existing) {
            throw new Error("USER_EXISTS");
        }

        // Check if Email is in allowed domains.
        const allowed_emails = process.env.ALLOWED_DOMAINS!.split(",");

        const regex = /^([A-Za-z0-9._%+-]+)(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/;

        const match = email.match(regex);

        if (match) {
            const domain = match[2];

            if (!allowed_emails.includes(domain)) {
                throw new Error("INVALID_EMAIL");
            }


        } else {
            throw new Error("INVALID_EMAIL");
        }

        await user.save();

        return true;

    }




    async verifyPassword(userId:string,password:string) {
        const user = await UserModel.findOne({_id:userId});
        if (!user) {
            throw new Error("INVALID_USER");
        }
        const passCompare = await bcrypt.compare(password,user.passwordHash);
        console.log("passCompare:", passCompare);

        if (!passCompare) {
            throw new Error("INVALID_PASSWORD");
        }

        return user;
    }

    async verifyEmail(token:any) {
        const users = await UserModel.find({
            verifyTokenHash: {$exists: true}
        });


        const user = users.find((u) =>
            // @ts-ignore
            u.verifyTokenHash && tokensMatch(token, u.verifyTokenHash)
        );

        if (!user) {
            throw new Error("INVALID_TOKEN");
        }

        // @ts-ignore
        if (isVerificationTokenExpired(user.verifyTokenExpiresAt)) {
            throw new Error('TOKEN_EXPIRED');
        }

        user.verified = true;
        user.verifyTokenHash = null;
        user.verifyTokenExpiresAt = null;
        const userRoles = [];
        // Determine Role

        const admin_accounts = process.env.ADMIN_ACCOUNTS!.split(",");

        // Check if is admin
        if (admin_accounts.includes(user.email)) {
            userRoles.push('admin')
            userRoles.push('instructor')
        }

        // TODO Impment Auto Teacher Sysyten

        // If still blank make student
        if (userRoles.length == 0) {
            userRoles.push('student')
        }

        user.roles = userRoles;

        await user.save();

        return true;


    }

}
