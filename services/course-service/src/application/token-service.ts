import jwt from "jsonwebtoken";

export class TokenService {
  constructor(
    private accessSecret: string
  ) {}

  issueCourseAccessToken(payload: object) {
    return jwt.sign(payload, this.accessSecret, { expiresIn: "5m" });
  }
}
