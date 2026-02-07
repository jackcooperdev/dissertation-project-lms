export interface EmailSender {
  sendVerificationEmail(to: string, token: string): Promise<void>;
}
