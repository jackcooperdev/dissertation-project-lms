import {Injectable} from '@angular/core';
import {map, Observable, Subject, throwError} from 'rxjs';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {Router} from '@angular/router';
import {StorageService} from './storage.service';
import {catchError, tap} from 'rxjs/operators';
import {AssignmentSubmissionResponse} from './work.service';

export interface CourseCreateRequest {
  title: string;
  description: string;
  courseCode: string;
}

export interface CourseResponse {
  message: string;
  newCourse: object;
}

@Injectable({
  providedIn: 'root'
})

export class CourseService {
  private courses: any[] = [];
  private coursesUpdated = new Subject<{ courses: any[] }>();
  private api = 'http://localhost:8080/api/courses';

  constructor(private http: HttpClient, private router: Router, private storageService: StorageService) {
  }


  getCourses() {
    this.http.get<{ courses: any }>("http://localhost:8080/api/courses/assigned")
      .subscribe(courses => {
        for (let course of courses.courses) {
          this.storageService.set(course.internalIdent, course._id);
        }
        this.courses = courses.courses;
        this.coursesUpdated.next({courses: [...this.courses]})
      })
  }

  getCourseUpdateListener() {
    return this.coursesUpdated.asObservable();
  }


  joinCourse(courseCode: string) {
    let data = {
      code: courseCode,
    }
    return this.http.post<{ message: any }>(`http://localhost:8080/api/courses/join`, data);
  }

  getCourseData(courseId: string) {
    return this.http.get<any>(
      `http://localhost:8080/api/courses?course=${courseId}`
    )
  }


  exchangeIdent(ident: string): any {
    return this.storageService.get(ident);
    /*    for (let course of  this.courses) {
          if (course.internalIdent === ident) {
            return course._id;
          }
        }*/
  }

  createCourse(body: CourseCreateRequest): Observable<CourseResponse> {
    return this.http.post<CourseResponse>(`${this.api}/`, body).pipe(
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
    );
  }


}
