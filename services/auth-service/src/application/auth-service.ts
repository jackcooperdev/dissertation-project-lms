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

  async issueTokens(user: any) {
    const accessToken = this.tokens.issueAccessToken({
      sub: user.id,
      roles: user.roles,
      tv:user.tokenVersion,
    });

    const refreshToken = this.tokens.issueRefreshToken({
      sub: user.id
    });

    user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await user.save();

    return { accessToken, refreshToken };
  }
}
