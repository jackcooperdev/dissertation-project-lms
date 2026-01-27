import { describe, it, expect } from "vitest";
import { PasswordPolicy } from "../../src/domain/policies/password-policy.js";
describe("PasswordPolicy", () => {
    it("accepts strong passwords", () => {
        expect(PasswordPolicy.validate("Strong1!")).toBe(true);
    });
    it("rejects weak passwords", () => {
        expect(PasswordPolicy.validate("weak")).toBe(false);
    });
});
//# sourceMappingURL=password-policy.test.js.map