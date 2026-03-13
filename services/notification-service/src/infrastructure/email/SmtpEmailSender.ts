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

  async sendSubmissionEmail(email:string, student:string, assignmentName:string, assignment_id:string, course_code:string): Promise<void> {
    let temp = 'http://localhost:4200'
    const viewAssignmentURL = `${temp}/course/${course_code}/assignment/${assignment_id}`;

    await this.transporter.sendMail({
      from: `"LMS " <${process.env.SMTP_FROM}>`,
      to:email,
      subject: `${student} has submitted their assignment.`,
      html: `
      <h2>${student} has submitted their assignment  ${assignmentName}</h2>
      <p>Click the link below to view all submissions</p>
      <a href="${viewAssignmentURL}">${viewAssignmentURL}</a>
      `
    })
  }

  async sendVerificationEmail(to: string, token: string): Promise<void> {
    let temp = 'http://localhost:4200'
    const verifyUrl = `${temp}/api/auth/verify?token=${token}`;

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
