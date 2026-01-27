import jwt from "jsonwebtoken";
export class TokenService {
    accessSecret;
    refreshSecret;
    constructor(accessSecret, refreshSecret) {
        this.accessSecret = accessSecret;
        this.refreshSecret = refreshSecret;
    }
    issueAccessToken(payload) {
        return jwt.sign(payload, this.accessSecret, { expiresIn: "15m" });
    }
    issueRefreshToken(payload) {
        return jwt.sign(payload, this.refreshSecret, { expiresIn: "7d" });
    }
    verifyAccessToken(token) {
        return jwt.verify(token, this.accessSecret);
    }
}
//# sourceMappingURL=token-service.js.map