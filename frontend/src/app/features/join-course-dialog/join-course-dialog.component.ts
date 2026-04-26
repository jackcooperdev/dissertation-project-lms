import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';

@Component({
    selector: 'app-join-course-dialog',
    templateUrl: './join-course-dialog.component.html',
    standalone: false
})
export class JoinCourseDialogComponent {
  courseCode = '';

  constructor(private dialogRef: MatDialogRef<JoinCourseDialogComponent>) {}

  cancel() {
    this.dialogRef.close();
  }

  join() {
    if (!this.courseCode.trim()) return;
    this.dialogRef.close(this.courseCode.trim());
  }
}
