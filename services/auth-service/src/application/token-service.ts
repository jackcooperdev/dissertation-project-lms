import jwt from "jsonwebtoken";

export class TokenService {
  constructor(
    private accessSecret: string,
    private refreshSecret: string
  ) {}

  issueAccessToken(payload: object) {
    return jwt.sign(payload, this.accessSecret, { expiresIn: "24h" });
  }

  issueRefreshToken(payload: object) {
    return jwt.sign(payload, this.refreshSecret, { expiresIn: "7d" });
  }

  verifyRefreshToken(token: string) {
    return jwt.verify(token, this.refreshSecret)
  }
}
