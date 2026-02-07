import {Component, OnInit} from '@angular/core';
import {SharedModule} from '../../shared/shared.module';
import {HttpClient} from '@angular/common/http';
import {CourseService} from '../../core/services/course.service';
import {Subscription} from 'rxjs';
import {Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {JoinCourseDialogComponent} from '../join-course-dialog/join-course-dialog.component';
import {CreateCourseData, CreateCourseDialogComponent} from '../create-course-dialog/create-course-dialog.component';
import {AuthService} from '../../core/services/auth.service';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss',
    standalone: false
})
export class DashboardComponent implements OnInit {

  courses:any[] = [];
  userRole:string | null = "student";
  // @ts-ignore
  private courseSub: Subscription;


  constructor(private http: HttpClient, private courseService: CourseService, private router: Router,private dialog: MatDialog, private auth: AuthService) {}


  ngOnInit() {
    console.log('Hello World')
    this.userRole = this.auth.userRole;
     // @ts-ignore
    this.courseSub = this.courseService.getCourseUpdateListener().subscribe((courseData: { courses: any[] }) => {
      this.courses = courseData.courses;
      console.log(this.courses)
    });
    this.courseService.getCourses();

  }

  goToModule(jumpTo:string,ident:string) {
    console.log(ident)
    this.router.navigate(['/course',ident,jumpTo])
  }

  openJoinCourse() {
  const dialogRef = this.dialog.open(JoinCourseDialogComponent, {
    width: '400px',
    disableClose: true
  });



  dialogRef.afterClosed().subscribe(code => {
    if (code) {
      console.log('Join course with code:', code);
        this.courseService.joinCourse(code).subscribe(out => {
          this.courseService.getCourses();
    })
    }
  });
}

  openCreateCourse() {
  const dialogRef = this.dialog.open(CreateCourseDialogComponent, {
    width: '400px',
    disableClose: true
  });
  dialogRef.afterClosed().subscribe((result?: CreateCourseData) => {
     this.courseService.getCourses();
  });
}

}
