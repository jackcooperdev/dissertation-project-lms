import {Component} from '@angular/core';
import {MatDialogRef} from '@angular/material/dialog';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {CourseService} from '../../core/services/course.service';

export interface CreateCourseData {
  title: string;
  description: string;
  courseCode: string;
}

@Component({
  selector: 'app-create-course-dialog',
  standalone: false,
  templateUrl: './create-course-dialog.component.html',
  styleUrl: './create-course-dialog.component.scss',
})
export class CreateCourseDialogComponent {
  errorMessage: string;
  error:Error;
  form = new FormGroup({
    title: new FormControl('', [
      Validators.required,
      Validators.maxLength(100),
    ]),
    description: new FormControl('', [
      Validators.required,
      Validators.maxLength(500),
    ]),
    courseCode: new FormControl('', [
      Validators.required,
      Validators.maxLength(20),
      Validators.pattern(/^[A-Z0-9-]+$/),
    ]),
  });

  constructor(private dialogRef: MatDialogRef<CreateCourseDialogComponent>, private courseService: CourseService) {
  }

  submit() {
    console.log('submit');

    if (this.form.invalid) return;
    console.log('valid');
    this.courseService.createCourse(this.form.value as CreateCourseData)
      .subscribe({
        next: () => {
           this.dialogRef.close(this.form.value as CreateCourseData);
        },
        error: (err: Error) => {
          console.error(err);
          this.error = err;
        }
      });
  }

  cancel() {
    this.dialogRef.close();
  }
}
