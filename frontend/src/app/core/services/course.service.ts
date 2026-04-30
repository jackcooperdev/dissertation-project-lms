import {Injectable} from '@angular/core';
import {Observable, Subject, throwError} from 'rxjs';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {Router} from '@angular/router';
import {StorageService} from './storage.service';
import {catchError, tap} from 'rxjs/operators';
import {jwtDecode} from 'jwt-decode';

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
  private BASE_URL:any ='http://localhost:8080';
  private courses: any[] = [];
  private coursesUpdated = new Subject<{ courses: any[] }>();
  private api = `${this.BASE_URL}/api/courses`;

  constructor(private http: HttpClient, private router: Router, private storageService: StorageService) {
  }


  getCourses() {
    this.http.get<{ courses: any, token:string }>(`${this.BASE_URL}/api/courses/assigned`)
      .subscribe(courses => {
        for (let course of courses.courses) {
          this.storageService.set(course.internalIdent, course._id);
        }
        this.storageService.set('coursePerms',courses.token)
        this.courses = courses.courses;
        this.coursesUpdated.next({courses: [...this.courses]})
      })
  }

  getCourseUpdateListener() {
    return this.coursesUpdated.asObservable();
  }
  get decoded(): any | null {
    const token = this.storageService.get('coursePerms');
    if (!token) return null;

    return jwtDecode<any>(<string>token);
  }


  joinCourse(courseCode: string) {
    let data = {
      code: courseCode,
    }
    return this.http.post<{ message: any }>(`${this.BASE_URL}/api/courses/join`, data);
  }

  getCourseData(courseId: string) {
    return this.http.get<any>(
      `${this.BASE_URL}/api/courses?course=${courseId}`
    )
  }

  updateNotifications(courseId: string,notifs:any) {
    let payload = {
      courseId: courseId,
      notifications: notifs
    }
    return this.http.put<any>(
      `${this.BASE_URL}/api/courses/notifs`,payload
    )
  }

  promoteStudent(courseId: string,id:any) {
    let payload = {
      courseId: courseId,
      userId: id
    }
    return this.http.put<any>(
      `${this.BASE_URL}/api/courses/promote`,payload
    )
  }

  demoteStudent(courseId: string,id:any) {
    let payload = {
      courseId: courseId,
      userId: id
    }
    return this.http.put<any>(
      `${this.BASE_URL}/api/courses/demote`,payload
    )
  }


  exchangeIdent(ident: string): any {
    console.log('EXCHANGING IDENT')
    return this.storageService.get(ident);
    /*    for (let course of  this.courses) {
          if (course.internalIdent === ident) {
            return course._id;
          }
        }*/
  }

  grabCoursePerms() :any {
    return this.decoded;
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
