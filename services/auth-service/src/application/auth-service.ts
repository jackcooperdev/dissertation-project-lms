import bcrypt from "bcrypt";
import crypto from "crypto";
import { UserModel } from "../infrastructure/models/User.js";
import { PasswordPolicy } from "../domain/policies/password-policy.js";
import { TokenService } from "./token-service.js";

export class AuthService {
  constructor(
      private tokens: TokenService,
      public exposeVerifyToken: boolean = false
  ) {}

  getGravtarURL(email:any) {
    const trimmedEmail = email.trim().toLowerCase();
    const hash = crypto.createHash('sha256').update(trimmedEmail).digest('hex');
    return `https://www.gravatar.com/avatar/${hash}?s=200&d=identicon`;
}


  async issueTokens(user: any) {
    const accessToken = this.tokens.issueAccessToken({
      sub: user.id,
      roles: user.roles,
      role:user.roles[0],
      avatar:this.getGravtarURL(user.email),
      tv:user.tokenVersion,
    });

    const refreshToken = this.tokens.issueRefreshToken({
      sub: user.id
    });

    user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await user.save();

    // TestCh

    return { accessToken, refreshToken };
  }
}
