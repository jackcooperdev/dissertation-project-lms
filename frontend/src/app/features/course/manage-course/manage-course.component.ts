import {Component, OnInit} from '@angular/core';
import {OAuthWrapperService} from '../../../core/services/oauth.service';
import {CourseService} from '../../../core/services/course.service';
import {TranslateService} from '@ngx-translate/core';
import {ActivatedRoute, Router} from '@angular/router';

interface User {
  _id: string
  email: string
  name:string
}

interface NotificationSettings {
  submissions_marked: boolean
  modules: boolean
  assignments: boolean
  submissions: boolean
}

@Component({
  selector: 'app-manage-course',
  templateUrl: './manage-course.component.html',
  styleUrls: ['./manage-course.component.scss'],
  standalone:false
})
export class ManageCourseComponent implements OnInit {


  students: User[] = [
  ]

  instructors: User[] = [
  ]

  notifications: NotificationSettings = {
    submissions: false,
    submissions_marked: false,
    assignments: false,
    modules: false
  }

  courseIdent:any;
  userRole:any;
  isInstructor: boolean = false;
  isAdmin: boolean = false;
  courseId:any;

  constructor(private auth: OAuthWrapperService,private courseService:CourseService, private translate: TranslateService,private router: Router,private route: ActivatedRoute) {
  }

  ngOnInit() {
    this.route.parent?.paramMap.subscribe(params => {
      this.courseIdent = params.get('id');
      this.userRole = this.auth.userRole;
      //this.userRole = 'CHANGE_ME'
    });
    console.log(this.courseIdent);
    this.courseId = this.courseService.exchangeIdent(this.courseIdent);
    this.isInstructor = this.courseService.grabCoursePerms()[this.courseId].isInstructor;
    this.isAdmin = this.courseService.grabCoursePerms()[this.courseId].isAdmin;
    this.updateCourse();

  }

  updateCourse() {
    this.courseService.getCourseData(this.courseId).subscribe(data => {
      this.students = data.students;
      this.instructors = data.instructors;
      console.log(this.notifications)
      console.log(data.notifs)
      this.notifications = data.notifs;
      console.log(this.notifications);
    })
  }

  promoteStudent(id:any) {
    this.courseService.promoteStudent(this.courseId, id).subscribe(data => {
      this.updateCourse()
    })

  }

  demoteStudent(id:any) {
    this.courseService.demoteStudent(this.courseId, id).subscribe(data => {
      this.updateCourse()
    })

  }

  /* ---------------- STUDENTS ---------------- */
/*
  addStudent() {
    if (this.studentEmail.invalid) return

    this.students.push({
      _id: crypto.randomUUID(),
      email: this.studentEmail.value!
    })

    this.studentEmail.reset()
  }

  /!* ---------------- INSTRUCTORS ---------------- *!/

  addInstructor() {
    if (this.instructorEmail.invalid) return

    this.instructors.push({
      _id: crypto.randomUUID(),
      email: this.instructorEmail.value!
    })

    this.instructorEmail.reset()
  }*/

  /* ---------------- NOTIFICATIONS ---------------- */

  updateNotifications() {
    console.log('Updated notifications', this.notifications)

    // backend call here
    this.courseService.updateNotifications(this.courseId, this.notifications).subscribe()
  }

  /* ---------------- COURSE ---------------- */

  deleteCourse() {
    const confirmed = confirm(
      this.translate.instant('MANAGE.DELETE_WARNING'),
    )

    if (!confirmed) return

    console.log('Course deleted')
  }

}
