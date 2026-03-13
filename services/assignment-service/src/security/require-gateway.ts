import type { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

export function requireInternalService(cfg: {
  serviceSecret: string;
  serviceName: string;
}) {
  return function (req: Request, res: Response, next: NextFunction) {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing service token" });
    }

    const token = auth.slice(7);

    try {
      const decoded = jwt.verify(token, cfg.serviceSecret, {
        issuer: "lms-gateway",
        audience: cfg.serviceName
      }) as JwtPayload & { svc?: string };

      // User context must be present
      if (!req.headers["x-user-id"]) {
        return res.status(401).json({ message: "Missing user context" });
      }

      // Attach trusted service + user
      (req as any).service = {
        name: decoded.svc || "unknown"
      };

      (req as any).user = {
        sub: req.headers["x-user-id"],
        roles: String(req.headers["x-user-roles"] || "").split(",")
      };

      next();
    } catch (e) {
      console.log('HELLO')
      console.log(e)
      return res.status(409).json({ message: "Invalid service token c" });
    }
  };
}

