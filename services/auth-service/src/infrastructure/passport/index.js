import passport from "passport";
import "./local.strategy.js";
export function initPassport(app) {
    app.use(passport.initialize());
}
//# sourceMappingURL=index.js.map