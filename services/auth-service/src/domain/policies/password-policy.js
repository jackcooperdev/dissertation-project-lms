export class PasswordPolicy {
    static validate(password) {
        if (!password)
            return false;
        const hasUpper = /[A-Z]/.test(password);
        const hasLower = /[a-z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        const hasSymbol = /[^A-Za-z0-9]/.test(password);
        const longEnough = password.length >= 8;
        return hasUpper && hasLower && hasNumber && hasSymbol && longEnough;
    }
}
//# sourceMappingURL=password-policy.js.map