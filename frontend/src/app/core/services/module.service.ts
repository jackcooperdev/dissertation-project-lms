import {Injectable} from '@angular/core';
import {Observable, Subject, throwError} from 'rxjs';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {catchError, tap} from 'rxjs/operators';


@Injectable({
  providedIn: 'root'
})

export class ModuleService {
  private module: any = {};
  private modulesUpdated = new Subject<{ mod: any,isInstructor:boolean, isOwner:boolean }>()

  private modules: any[] = [];
  private moduleListUpdated = new Subject<{ mods: any[],isInstructor:boolean, isOwner:boolean }>()
  private BASE_URL:any = process.env?.['BASE_URL'] || 'http://localhost:8080';
  private api = `${this.BASE_URL}/api/courses`;

  constructor(private http: HttpClient) {
  }


  /*  getCourses() {
      this.http.get<{courses:any}>("${this.BASE_URL}/api/course/assigned")
        .subscribe(courses => {
          this.courses = courses.courses;
          this.coursesUpdated.next({courses:[...this.courses]})
        })
    }

    getCourseUpdateListener() {
      return this.coursesUpdated.asObservable();
    }*/

  getModule(course: string, moduleID: string) {
    this.http.get<{ found: any,isOwner:boolean,isInstructor:boolean }>(`${this.BASE_URL}/api/courses/module/${course}?specPage=${moduleID}`)
      .subscribe(moduleFound => {
        this.module = moduleFound.found;
        console.log(moduleFound);
        this.modulesUpdated.next({mod: this.module,isOwner:moduleFound.isOwner,isInstructor:moduleFound.isInstructor});
      })
  }

  getModules(course: string) {
    this.http.get<{ cats: any[],isInstructor:boolean, isOwner:boolean }>(`${this.BASE_URL}/api/courses/module/${course}`)
      .subscribe(moduleFound => {
        this.modules = [...moduleFound.cats];
        this.moduleListUpdated.next({mods: [...this.modules],isInstructor:moduleFound.isInstructor, isOwner:moduleFound.isOwner});
      })
  }


  getModuleUpdateListener() {
    return this.modulesUpdated.asObservable();
  }


  getModulesUpdateListener() {
    return this.moduleListUpdated.asObservable();
  }

  createCat(body: any): Observable<any> {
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
