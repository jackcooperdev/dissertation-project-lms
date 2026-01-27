import jwt, { JwtPayload } from "jsonwebtoken";

export interface VerifiedToken {
  sub: string;
  roles: string[];
}

export function verifyAccessToken(
  token: string,
  secret: string,
  opts?: { issuer?: string; audience?: string }
): VerifiedToken {
  const decoded = jwt.verify(token, secret, {
    issuer: opts?.issuer,
    audience: opts?.audience
  }) as JwtPayload;

  if (!decoded.sub) {
    throw new Error("MISSING_SUB");
  }

  if (!Array.isArray(decoded.roles)) {
    throw new Error("MISSING_ROLES");
  }

  return {
    sub: decoded.sub as string,
    roles: decoded.roles as string[]
  };
}


export function isTokenRevoked(
  tokenVersion: number,
  userTokenVersion: number
) {
  return tokenVersion !== userTokenVersion;
}
