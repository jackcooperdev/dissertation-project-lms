import {Component, OnInit} from '@angular/core';
import {SharedModule} from '../../shared/shared.module';
import {HttpClient} from '@angular/common/http';
import {CourseService} from '../../core/services/course.service';
import {Subscription} from 'rxjs';
import {Router} from '@angular/router';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {

  courses:any[] = [];
  // @ts-ignore
  private courseSub: Subscription;


  constructor(private http: HttpClient, private courseService: CourseService, private router: Router) {}


  ngOnInit() {
    console.log('Hello World')
     // @ts-ignore
    this.courseSub = this.courseService.getCourseUpdateListener().subscribe((courseData: { courses: any[] }) => {
      this.courses = courseData.courses;
      console.log(this.courses)
    });
    this.courseService.getCourses();

  }

  goToModule(jumpTo:string,ident:string) {
    this.router.navigate(['/course',ident,jumpTo])
  }

}
