import bcrypt from "bcrypt";
import { UserModel } from "../infrastructure/models/User.js";
import { EmailSender } from "../infrastructure/email/EmailSender.js";
import { generateVerificationToken } from "../domain/verification.js";

export async function registerUser(
    name:string,
  email: string,
  password: string,
  emailSender: EmailSender
) {
  const existing = await UserModel.findOne({ email });
  if (existing) {
    throw new Error("USER_EXISTS");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { token, tokenHash, expiresAt } = generateVerificationToken();

  await UserModel.create({
    name,
    email,
    passwordHash,
    verified: false,
    roles: ["student"],
    verifyTokenHash: tokenHash,
    verifyTokenExpiresAt: expiresAt
  });

  // Only plaintext ever leaves the system via email
  await emailSender.sendVerificationEmail(email, token);

  return { verifyToken: token, expiresAt };
}
