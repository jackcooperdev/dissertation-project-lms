import {Component, OnInit} from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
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
  studentSubmission: boolean
  newModule: boolean
  newAssignment: boolean
  submissionMarked: boolean
}

@Component({
  selector: 'app-manage-course',
  templateUrl: './manage-course.component.html',
  styleUrls: ['./manage-course.component.scss'],
  standalone:false
})
export class ManageCourseComponent implements OnInit {

  studentEmail = new FormControl('', [Validators.required, Validators.email])
  instructorEmail = new FormControl('', [Validators.required, Validators.email])

  students: User[] = [
  ]

  instructors: User[] = [
  ]

  notifications: NotificationSettings = {
    studentSubmission: true,
    newModule: true,
    newAssignment: true,
    submissionMarked: true
  }

  courseIdent:any;
  userRole:any;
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

    this.courseService.getCourseData(this.courseId).subscribe(data => {
      this.students = data.students;
      this.instructors = data.instructors;
      console.log(data);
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
    // this.courseService.updateNotifications(courseId, this.notifications)
  }

  /* ---------------- COURSE ---------------- */

  deleteCourse() {
    const confirmed = confirm(
      'Are you sure you want to delete this course? This action cannot be undone.'
    )

    if (!confirmed) return

    console.log('Course deleted')
  }

}
