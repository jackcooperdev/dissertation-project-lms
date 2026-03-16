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

  // Check if Email is in allowed domains.
  let allowed_emails = process.env.ALLOWED_DOMAINS!.split(",");

  const regex = /^([A-Za-z0-9._%+-]+)(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/;

  const match = email.match(regex);

  if (match) {
    const head = match[1];
    const domain = match[2];

    if (!allowed_emails.includes(domain)) {
      throw new Error("INVALID_EMAIL");
    }


  } else {
    throw new Error("INVALID_EMAIL");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { token, tokenHash, expiresAt } = generateVerificationToken();

  let newUser = new UserModel({
    name,
    email,
    passwordHash,
    verified: false,
    roles: ["unverified"],
    verifyTokenHash: tokenHash,
    verifyTokenExpiresAt: expiresAt
  })

  await newUser.save();

  // Only plaintext ever leaves the system via email
  emailSender.sendVerificationEmail(email, token).then(r => {
    console.log('Sent verification email');
  });

  return { verifyToken: token, expiresAt,user:newUser };
}
