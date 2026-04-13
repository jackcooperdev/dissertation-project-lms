import type { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

export interface JwtClaims {
  sub: string;
  roles: string[];
  tv?: number; // token version (optional, for revocation)
}

export function createAuthMiddleware(cfg: {
  jwtAccessSecret: string;
  issuer?: string;
  audience?: string;
}) {
  return function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    console.log('starting auth middleware');
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer ")) {
      console.log('Missing Bearer token');
      return res.status(401).json({ message: "Missing bearer token" });
    }

    const token = auth.slice(7);

    try {
      const decoded = jwt.verify(token, cfg.jwtAccessSecret, {
        issuer: cfg.issuer,
        audience: cfg.audience
      }) as JwtPayload;

      // Claim shape validation
      if (!decoded.sub || !Array.isArray(decoded.roles)) {
        console.log('wrong claims')
        return res.status(401).json({ message: "Invalid token claims" });
      }

      const claims: JwtClaims = {
        sub: decoded.sub as string,
        roles: decoded.roles as string[],
        tv: (decoded as any).tv
      };

      (req as any).user = claims;
      console.log('pass')
      next();
    } catch (e) {
      console.log(auth)
      console.log('invalid token')
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
}
