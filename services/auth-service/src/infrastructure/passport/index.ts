import passport from "passport";
import "./local.strategy.js";

export function initPassport(app: any) {
  app.use(passport.initialize());
}
