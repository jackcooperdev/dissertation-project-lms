// noinspection JSUnusedGlobalSymbols

import { EmailSender } from "../../src/infrastructure/email/EmailSender";

export class FakeEmailSender implements EmailSender {
  sent: { to: string; token: string }[] = [];

  async sendVerificationEmail(to: string, token: string): Promise<void> {
    this.sent.push({ to, token });
  }
}
