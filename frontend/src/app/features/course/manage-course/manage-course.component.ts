import { Component } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';

interface User {
  id: string
  email: string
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
export class ManageCourseComponent {

  studentEmail = new FormControl('', [Validators.required, Validators.email])
  instructorEmail = new FormControl('', [Validators.required, Validators.email])

  students: User[] = [
    { id: '1', email: 'student@example.com' }
  ]

  instructors: User[] = [
    { id: '2', email: 'instructor@example.com' }
  ]

  notifications: NotificationSettings = {
    studentSubmission: true,
    newModule: true,
    newAssignment: true,
    submissionMarked: true
  }

  /* ---------------- STUDENTS ---------------- */

  addStudent() {
    if (this.studentEmail.invalid) return

    this.students.push({
      id: crypto.randomUUID(),
      email: this.studentEmail.value!
    })

    this.studentEmail.reset()
  }

  removeStudent(student: User) {
    this.students = this.students.filter(s => s.id !== student.id)
  }

  /* ---------------- INSTRUCTORS ---------------- */

  addInstructor() {
    if (this.instructorEmail.invalid) return

    this.instructors.push({
      id: crypto.randomUUID(),
      email: this.instructorEmail.value!
    })

    this.instructorEmail.reset()
  }

  removeInstructor(instructor: User) {
    this.instructors = this.instructors.filter(i => i.id !== instructor.id)
  }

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
