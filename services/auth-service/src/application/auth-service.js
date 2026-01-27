import bcrypt from "bcrypt";
import crypto from "crypto";
import { UserModel } from "../infrastructure/models/User.js";
import { PasswordPolicy } from "../domain/policies/password-policy.js";
import { TokenService } from "./token-service.js";
export class AuthService {
    tokens;
    exposeVerifyToken;
    constructor(tokens, exposeVerifyToken = false) {
        this.tokens = tokens;
        this.exposeVerifyToken = exposeVerifyToken;
    }
    async register(email, password) {
        if (!PasswordPolicy.validate(password)) {
            throw new Error("WEAK_PASSWORD");
        }
        const existing = await UserModel.findOne({ email });
        if (existing)
            throw new Error("USER_EXISTS");
        const passwordHash = await bcrypt.hash(password, 10);
        const verifyToken = crypto.randomBytes(24).toString("hex");
        const verifyTokenHash = await bcrypt.hash(verifyToken, 10);
        await UserModel.create({
            email,
            passwordHash,
            verified: false,
            roles: ["student"],
            verifyTokenHash,
            verifyTokenExpiresAt: new Date(Date.now() + 1000 * 60 * 60) // 1 hour
        });
        if (this.exposeVerifyToken) {
            return { verifyToken };
        }
        return {};
    }
    async verify(token) {
        const users = await UserModel.find({
            verifyTokenExpiresAt: { $gt: new Date() }
        });
        for (const user of users) {
            const ok = await bcrypt.compare(token, user.verifyTokenHash || "");
            if (ok) {
                user.verified = true;
                user.verifyTokenHash = null;
                user.verifyTokenExpiresAt = null;
                await user.save();
                return true;
            }
        }
        throw new Error("INVALID_TOKEN");
    }
    async issueTokens(user) {
        const accessToken = this.tokens.issueAccessToken({
            sub: user.id,
            roles: user.roles
        });
        const refreshToken = this.tokens.issueRefreshToken({
            sub: user.id
        });
        user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
        await user.save();
        return { accessToken, refreshToken };
    }
}
//# sourceMappingURL=auth-service.js.map