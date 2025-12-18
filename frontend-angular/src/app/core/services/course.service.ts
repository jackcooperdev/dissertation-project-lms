import {Injectable} from '@angular/core';
import {Subject} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {Router} from '@angular/router';


@Injectable({
  providedIn: 'root'
})

export class CourseService {
  private courses: any[] = [];
  private coursesUpdated = new Subject<{courses:any[]}>();


  constructor(private http: HttpClient, private router: Router) {}


  getCourses() {
    this.http.get<{courses:any}>("http://localhost:8080/api/course/assigned")
      .subscribe(courses => {
        this.courses = courses.courses;
        this.coursesUpdated.next({courses:[...this.courses]})
      })
  }

  getCourseUpdateListener() {
    return this.coursesUpdated.asObservable();
  }


  exchangeIdent(ident:string):any {

    for (let course of  this.courses) {
      if (course.internalIdent === ident) {
        return course._id;
      }
    }
  }


}
