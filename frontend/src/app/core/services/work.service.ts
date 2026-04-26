import {Injectable} from '@angular/core';
import {map, Observable, Subject, throwError} from 'rxjs';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {catchError, tap} from 'rxjs/operators';

export interface AssignmentCreateRequest {
  title: string;
  description: string;
  course: string;
  dueDate: Date;
  unlockDate: Date;
  timeLimit: number;
  type:string;
}

export interface AssignmentSubmissionResponse {
  submission: any;
  submissions: any[];
  course: any;
  assignment: any;
}


export interface AssignmentUpdateResponse {
  message: string;
  data: object;
}

@Injectable({
  providedIn: 'root'
})

export class WorkService {
  private BASE_URL:any = process.env?.['BASE_URL'] || 'http://localhost:8080';
  private api = `${this.BASE_URL}/api/assignment`;
  private assignments: any[] = [];
  private quizzes: any[] [];
  private assignUpdated = new Subject<{ assignments: any[], quizzes: any[] }>();

  constructor(private http: HttpClient) {
  }

  getAssignmentList(course: string) {
    this.http.get<{ assignments: any, quizzes: any }>(`${this.BASE_URL}/api/assignment?courseId=${course}`)
      .subscribe(test => {
        this.assignments = test.assignments;
        this.quizzes = test.quizzes
        this.assignUpdated.next({assignments: this.assignments, quizzes: this.quizzes});
      })
  }

  getAssignUpdateListener() {
    return this.assignUpdated.asObservable();
  }

  updateConfig(type:string,data:object) {
    console.log('CALL')
    return this.http.put<{ ok: boolean }>(
      `${this.BASE_URL}/api/config?type=${type}`,data
    ).pipe(
      map((res: { ok: boolean; }) => res.ok)
    );
  }

  getAssignment(courseId: string, assignmentId: string) {
    return this.http.get<{ assignment: any }>(
      `${this.BASE_URL}/api/assignment?assignmentId=${assignmentId}`
    ).pipe(
      map((res: { assignment: any; }) => res.assignment)
    );
  }

  getFileURL(fileID: string) {
    return this.http.get<{ url: any }>(
      `${this.BASE_URL}/api/content/${fileID}`
    ).pipe(
      map((res: { url: any; }) => res.url)
    );
  }

  getPrivConfig() {
    return this.http.get<{ data: any }>(
      `${this.BASE_URL}/api/config/private`
    ).pipe(
      map((res: { data: any; }) => res.data)
    );
  }
  getUserList() {
    return this.http.get<{ users: any }>(
      `${this.BASE_URL}/api/user/getall`
    ).pipe(
      map((res: { users: any; }) => res.users)
    );
  }

  promoteDemote(type:any,id:any) {
    return this.http.post<{ message: any }>(
      `${this.BASE_URL}/api/user/${type}`,{user:id},
    ).pipe(
      map((res: { message: any; }) => res.message)
    );
  }

  updateContent(body: any, id: any): Observable<any> {
    return this.http.put<any>(`${this.api}/${id}/content`, body).pipe(
      tap(res => {
        console.log(res)

      }),
      catchError((error: HttpErrorResponse) => {
        console.log(error)
        let message = 'Update Failed';

        if (error.status === 401) {
          message = 'Incorrect email or password';
        } else if (error.status === 0) {
          message = 'Unable to reach server';
        } else if (error.error?.message) {
          message = error.error.message;
        }

        return throwError(() => new Error(message));
      })
    );
  }

  sendSubmission(files: any, courseId: string, assignmentId: string) {
    let data = {
      files: files,
    }

    return this.http.post<{
      message: any
    }>(`${this.BASE_URL}/api/submission?courseId=${courseId}&assignmentId=${assignmentId}`, data);
  }

  sendQuiz(answers: any, assignmentId: string) {

    let answerKeys = Object.keys(answers);

    let newObj: any = {};

    for (let a of answerKeys) {

      newObj[a] = {
        answer: answers[a]
      };

    }

    let data = {
      answers:newObj
    };
    return this.http.post<{
      message: any
    }>(`${this.BASE_URL}/api/submission?&assignmentId=${assignmentId}`, data);

  }

  gradeSubmission(subId: string | undefined, grade: number) {
    let data = {
      grade: grade,
    }

    return this.http.put<{
      message: any
    }>(`${this.BASE_URL}/api/submission/${subId}/grade`, data);
  }

  gradeQuizQuestion(subId: string | undefined, question: string | undefined, grade: string | null) {
    let data = {
      grade: grade,
    }

    return this.http.put<{
      message: any
    }>(`${this.BASE_URL}/api/submission/changeQMark?id=${subId}&question=${question}`, data);
  }

  getSubmission(courseId: string, assignmentId: string, userRole: string | null) {
    if (userRole === 'instructor') {
      return this.http.get<AssignmentSubmissionResponse>(
        `${this.BASE_URL}/api/submission?courseId=${courseId}&assignmentId=${assignmentId}`
      )
    } else {
      return this.http.get<AssignmentSubmissionResponse>(
        `${this.BASE_URL}/api/submission/self?courseId=${courseId}&assignmentId=${assignmentId}`
      )
    }

  }

  updateQuizQuestions(quizId:string,questions:any[]) {
    let payload = {
      quizId: quizId,
      questions: questions
    }
    return this.http.put<{message:any}>(`${this.api}/quiz`, payload).pipe(
      tap(res => {
        console.log(res)
      }),
      catchError((error: HttpErrorResponse) => {
        console.log(error);
        let message = 'Update Failed';
        return throwError(() => new Error(message));
      })
    )
  }

  lockQuiz(quizId: string) {
    let payload = {
      quizId: quizId,
    }
    return this.http.post<{message:any}>(`${this.api}/quiz/lock`,payload).pipe(
      tap(res => {
        console.log(res)
      }),
    catchError((error: HttpErrorResponse) => {
      console.log(error);
      let message = 'Update Failed';
      return throwError(() => new Error(message));
    })
    )
  }


  createAssignment(body: AssignmentCreateRequest): Observable<AssignmentUpdateResponse> {
    return this.http.post<AssignmentUpdateResponse>(`${this.api}`, body).pipe(
      tap(res => {
        console.log(res)
      }),
      catchError((error: HttpErrorResponse) => {
        console.log(error)
        let message = 'Creation Failed';

        if (error.status === 401) {
          message = 'Incorrect email or password';
        } else if (error.status === 0) {
          message = 'Unable to reach server';
        } else if (error.error?.message) {
          message = error.error.message;
        }

        return throwError(() => new Error(message));
      })
    )
  }
}
