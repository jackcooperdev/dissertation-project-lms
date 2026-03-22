import express from "express";
import { initPassport } from "../infrastructure/passport/index.js";
import { authRouter } from "./routes.js";
import { AuthService } from "../application/auth-service.js";
import { TokenService } from "../application/token-service.js";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import session from "express-session";
import {oAuthRouter} from "#src/api/oauth-routes.js";
export function createApp(cfg: {
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  exposeVerifyToken?: boolean;
}) {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser())
  app.set('trust proxy', 1);
  app.use(session({
    secret: process.env.SESSION_SECRET || 'replace-with-strong-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    }
  }));

  initPassport(app);
  const tokenService = new TokenService(
    cfg.jwtAccessSecret,
    cfg.jwtRefreshSecret
  );
  const authService = new AuthService(
    tokenService,
  );
  app.use(morgan('dev'))
  app.use("/", authRouter(authService));
  app.use('/oauth',oAuthRouter(authService))

  app.get("/health", (_req, res) => res.json({ ok: true }));

  return app;
}
