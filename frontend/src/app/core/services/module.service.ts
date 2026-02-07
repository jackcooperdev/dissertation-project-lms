import {Injectable} from '@angular/core';
import {Observable, Subject, throwError} from 'rxjs';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {Router} from '@angular/router';
import {catchError, tap} from 'rxjs/operators';
import {CourseCreateRequest, CourseResponse} from './course.service';


@Injectable({
  providedIn: 'root'
})

export class ModuleService {
  private module: any = {};
  private modulesUpdated = new Subject<{ mod: any }>()

  private modules: any[] = [];
  private moduleListUpdated = new Subject<{ mods: any[] }>()

  private category: any[] = [];
  private catsUpdated = new Subject<{ cats: any[] }>()
  private api = 'http://localhost:8080/api/courses';

  constructor(private http: HttpClient, private router: Router) {
  }


  /*  getCourses() {
      this.http.get<{courses:any}>("http://localhost:8080/api/course/assigned")
        .subscribe(courses => {
          this.courses = courses.courses;
          this.coursesUpdated.next({courses:[...this.courses]})
        })
    }

    getCourseUpdateListener() {
      return this.coursesUpdated.asObservable();
    }*/

  getModule(course: string, moduleID: string) {
    this.http.get<{ found: any }>(`http://localhost:8080/api/courses/module/${course}?specPage=${moduleID}`)
      .subscribe(moduleFound => {
        console.log(moduleFound);
        this.module = moduleFound.found;
        this.modulesUpdated.next({mod: this.module});
      })
  }

  getModules(course: string) {
    this.http.get<{ cats: any[] }>(`http://localhost:8080/api/courses/module/${course}`)
      .subscribe(moduleFound => {
        console.log(moduleFound);
        this.modules = [...moduleFound.cats];
        this.moduleListUpdated.next({mods: [...this.modules]});
      })
  }


  getModuleUpdateListener() {
    return this.modulesUpdated.asObservable();
  }

  getCategoryUpdateListener() {
    return this.catsUpdated.asObservable();
  }

  getModulesUpdateListener() {
    return this.moduleListUpdated.asObservable();
  }

  createCat(body: any): Observable<any> {
    console.log('sending')
    console.log(body);
    return this.http.post<any>(`${this.api}/module/category`, body).pipe(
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

    createMod(body: any): Observable<any> {
    console.log('sending')
    console.log(body);
    return this.http.post<any>(`${this.api}/module`, body).pipe(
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


  updateContent(body: any, id: any): Observable<any> {
    console.log('sending')
    return this.http.put<any>(`${this.api}/module/${id}/content`, body).pipe(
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

}
