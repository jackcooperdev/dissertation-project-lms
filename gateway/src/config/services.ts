export interface ServiceMap {
  auth: string;
  course: string;
  content: string;
  submission: string;
  assignment: string;
  user:string;
  local:string;
  notify:string;
}

export function loadServices(): ServiceMap {
  return {
    auth: process.env.SVC_AUTH_URL || "http://localhost:3000",
    course: process.env.SVC_COURSE_URL || "http://localhost:4000",
    content: process.env.SVC_CONTENT_URL || "http://localhost:7001",
    submission: process.env.SVC_SUBMISSION_URL || "http://localhost:6001",
    assignment:process.env.SVC_ASSIGNMENT_URL || 'http://localhost:5001',
    user:process.env.SVC_ASSIGNMENT_URL || 'http://localhost:8000',
    local:process.env.SVC_LOCAL_URL || 'http://localhost:9001',
    notify:process.env.SVC_NOTIFY_URL || 'http://localhost:9002',
  };
}
