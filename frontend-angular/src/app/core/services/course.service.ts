import {Injectable} from '@angular/core';
import {Subject} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {Router} from '@angular/router';
import {StorageService} from './storage.service';


@Injectable({
  providedIn: 'root'
})

export class CourseService {
  private courses: any[] = [];
  private coursesUpdated = new Subject<{courses:any[]}>();


  constructor(private http: HttpClient, private router: Router, private storageService:StorageService) {}


  getCourses() {
    this.http.get<{courses:any}>("http://localhost:8080/api/course/assigned")
      .subscribe(courses => {
        console.log('GET COURSES CALLED')
        for (let course of courses.courses) {
          this.storageService.set(course.internalIdent,  course._id);
        }
        this.courses = courses.courses;
        this.coursesUpdated.next({courses:[...this.courses]})
      })
  }

  getCourseUpdateListener() {
    return this.coursesUpdated.asObservable();
  }


  joinCourse(courseCode:string) {
    let data = {
      code: courseCode,
    }
    return this.http.post<{message:any}>(`http://localhost:8080/api/course/join`, data);
  }


  exchangeIdent(ident:string):any {
    return this.storageService.get(ident);
/*    for (let course of  this.courses) {
      if (course.internalIdent === ident) {
        return course._id;
      }
    }*/
  }


}
