import nodemailer from "nodemailer";
import { EmailSender } from "./EmailSender.js";

export class SmtpEmailSender implements EmailSender {
  private transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  async sendVerificationEmail(to: string, token: string): Promise<void> {
    const verifyUrl = `${process.env.PUBLIC_BASE_URL}/api/auth/verify?token=${token}`;

    await this.transporter.sendMail({
      from: `"LMS Auth" <${process.env.SMTP_FROM}>`,
      to,
      subject: "Verify your LMS account",
      html: `
        <h2>Verify Your Account</h2>
        <p>Click the link below to verify your account:</p>
        <a href="${verifyUrl}">${verifyUrl}</a>
      `
    });
  }
}
