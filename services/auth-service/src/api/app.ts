import express from "express";
import { initPassport } from "../infrastructure/passport/index.js";
import { authRouter } from "./routes.js";
import { AuthService } from "../application/auth-service.js";
import { TokenService } from "../application/token-service.js";
import morgan from "morgan";

export function createApp(cfg: {
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  exposeVerifyToken?: boolean;
}) {
  const app = express();
  app.use(express.json());

  initPassport(app);
  const tokenService = new TokenService(
    cfg.jwtAccessSecret,
    cfg.jwtRefreshSecret
  );
  const authService = new AuthService(
    tokenService,
    cfg.exposeVerifyToken
  );
  app.use(morgan('dev'))
  app.use("/", authRouter(authService));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  return app;
}
