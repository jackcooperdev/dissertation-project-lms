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
    auth:  "http://auth:3000",
    course:  "http://course:3000",
    content: "http://content:3000",
    submission:  "http://submission:3000",
    assignment:'http://assignment:3000',
    user:'http://user:3000',
    local:'http://translate:3000',
    notify: 'http://notify:3000',
  };
}
