import jwt from "jsonwebtoken";

export class TokenService {
  constructor(
    private accessSecret: string,
    private refreshSecret: string
  ) {}

  issueAccessToken(payload: object) {
    return jwt.sign(payload, this.accessSecret, { expiresIn: "1h" });
  }

  issueRefreshToken(payload: object) {
    return jwt.sign(payload, this.refreshSecret, { expiresIn: "7d" });
  }

  verifyAccessToken(token: string) {
    return jwt.verify(token, this.accessSecret);
  }

  verifyRefreshToken(token: string) {
    return jwt.verify(token, this.refreshSecret)
  }
}
