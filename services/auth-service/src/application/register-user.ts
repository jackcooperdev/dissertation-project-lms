import bcrypt from "bcrypt";
import { UserModel } from "../infrastructure/models/User.js";
import { EmailSender } from "../infrastructure/email/EmailSender.js";
import { generateVerificationToken } from "../domain/verification.js";

export async function registerUser(
    name:string,
  email: string,
  password: string,
  emailSender: EmailSender,
    systemConfig:any
) {
  const existing = await UserModel.findOne({ email });
  if (existing) {
    throw new Error("USER_EXISTS");
  }
console.log(systemConfig)
  // Check if Email is in allowed domains.
  const allowed_emails = systemConfig?.allowed_domains

  const regex = /^([A-Za-z0-9._%+-]+)(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})$/;

  const match = email.match(regex);

  if (match) {
    const domain = match[2];

    if (!allowed_emails.includes(domain)) {
      throw new Error("INVALID_EMAIL");
    }


  } else {
    throw new Error("INVALID_EMAIL");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { token, tokenHash, expiresAt } = generateVerificationToken();

  let verified = false;
  if (!systemConfig.require_verification) {
    verified = true;
  }

  const newUser = new UserModel({
    name,
    email,
    passwordHash,
    verified,
    roles: ["unverified"],
    verifyTokenHash: tokenHash,
    verifyTokenExpiresAt: expiresAt
  })



  // Only plaintext ever leaves the system via email
  if (!verified) {
    emailSender.sendVerificationEmail(email, token).then(r => {
      console.log('Sent verification email '+r);
    });
  } else {
    const userRoles = [];
    // Determine Role
    const admin_accounts = systemConfig.admin_accounts;

    // Check if is admin
    if (admin_accounts.includes(newUser.email)) {
      userRoles.push('admin')
      userRoles.push('instructor')
    }

    // TODO Impment Auto Teacher Sysyten

    // If still blank make student
    if (userRoles.length == 0) {
      userRoles.push('student')
    }

    newUser.roles = userRoles;
  }
  await newUser.save();

  return { verifyToken: token, expiresAt,user:newUser,verified };
}
