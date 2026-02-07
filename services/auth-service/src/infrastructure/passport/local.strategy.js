import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcrypt";
import { UserModel } from "../models/User.js";
passport.use(new LocalStrategy({ usernameField: "email", passwordField: "password", session: false }, async (email, password, done) => {
    try {
        const user = await UserModel.findOne({ email });
        if (!user)
            return done(null, false, { message: "Invalid credentials" });
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok)
            return done(null, false, { message: "Invalid credentials" });
        if (!user.verified)
            return done(null, false, { message: "Account not verified" });
        return done(null, user);
    }
    catch (err) {
        return done(err);
    }
}));
//# sourceMappingURL=local.strategy.js.map