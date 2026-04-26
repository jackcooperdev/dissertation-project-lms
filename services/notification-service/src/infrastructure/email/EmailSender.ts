export interface EmailSender {
  sendVerificationEmail(to: string, token: string): Promise<void>;
  sendSubmissionEmail(email:string, student:string, assignmentName:string, assignment_id:string, course_code:string): Promise<void>;
}
