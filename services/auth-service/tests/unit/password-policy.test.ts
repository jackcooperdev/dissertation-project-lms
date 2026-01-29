import { describe, it, expect } from "vitest";
import { PasswordPolicy } from "../../src/domain/policies/password-policy";
// @ts-ignore
import fs from "node:fs";

console.log("TEST CWD:", process.cwd());
console.log("APP FILE EXISTS:", fs.existsSync("src/api/app.ts"));

describe("PasswordPolicy", () => {
  it("accepts strong passwords", () => {
    expect(PasswordPolicy.validate("Strong1!")).toBe(true);
  });

  it("rejects weak passwords", () => {
    expect(PasswordPolicy.validate("weak")).toBe(false);
  });
});
