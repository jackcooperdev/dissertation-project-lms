import {Component, OnInit} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {CourseService} from '../../core/services/course.service';
import {Subscription} from 'rxjs';
import {Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {JoinCourseDialogComponent} from '../join-course-dialog/join-course-dialog.component';
import {CreateCourseData, CreateCourseDialogComponent} from '../create-course-dialog/create-course-dialog.component';
import {OAuthWrapperService} from '../../core/services/oauth.service';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss',
    standalone: false
})
export class DashboardComponent implements OnInit {
  joinCourseText = 'COURSE.JOIN'
  courses:any[] = [];
  userRole:string | null = "student";
  coursePerms:any;
  userId:string | null = null;
  // @ts-ignore
  private courseSub: Subscription;


  constructor(private http: HttpClient, private courseService: CourseService, private router: Router,private dialog: MatDialog, private auth:OAuthWrapperService) {}


  ngOnInit() {
    this.userRole = this.auth.userRole;
    this.userId = this.auth.userId;
    //this.userRole = 'CHANGE_ME'
     // @ts-ignore
    if (this.userRole !== 'student') {
      this.joinCourseText = "COURSE.JOIN_TEACHER"
    }
    this.courseSub = this.courseService.getCourseUpdateListener().subscribe((courseData: { courses: any[] }) => {

      this.courses = courseData.courses;

    });
    this.coursePerms = this.courseService.grabCoursePerms()
    console.log(this.coursePerms);

    this.courseService.getCourses();

  }

  goToModule(jumpTo:string,ident:string) {
    this.router.navigate(['/course', ident, jumpTo]).then(_r  =>{
      console.log('navi')
    })
  }

  openJoinCourse() {
  const dialogRef = this.dialog.open(JoinCourseDialogComponent, {
    width: '400px',
    disableClose: true
  });



  dialogRef.afterClosed().subscribe(code => {
    if (code) {
        this.courseService.joinCourse(code).subscribe(_out => {
          this.courseService.getCourses();
    })
    }
  });
}

  openCreateCourse() {
  const dialogRef = this.dialog.open(CreateCourseDialogComponent, {
    width: '480px',
    disableClose: true
  });
  dialogRef.afterClosed().subscribe((_result?: CreateCourseData) => {
     this.courseService.getCourses();
  });
}

}
