import type { Request, Response, NextFunction } from "express";

export function requireServiceRole(...allowed: string[]) {
  return function (req: Request, res: Response, next: NextFunction) {
    const user = (req as any).user;

    if (!user || !Array.isArray(user.roles)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const ok = user.roles.some((r: string) =>
      allowed.includes(r)
    );

    if (!ok) {
      return res.status(403).json({ message: "Forbidden" });
    }

    next();
  };
}
