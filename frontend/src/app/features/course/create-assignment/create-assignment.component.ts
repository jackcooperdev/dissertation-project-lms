import {Component, Inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {FormControl, Validators} from '@angular/forms';
import {WorkService} from '../../../core/services/work.service';
export interface NameDialogData {
  courseId?: string;
}
@Component({
  selector: 'app-create-assignment',
  standalone: false,
  templateUrl: './create-assignment.component.html',
  styleUrl: './create-assignment.component.scss',
})
export class CreateAssignmentComponent {

  DEFAULT_ASSIGNMENT_TEXT = "IyBIZWFkaW5nIE9uZQoKQXNzaWdubWVudCBQREYgY2FuIGJlIGZvdW5kIFtoZXJlXShpbnRlcm5hbDovLzEyMzQ1NikgPGJyPgp0aGlzIGlzIGEgbm9ybWFsIGxpbmsgdG8gdGVzdCBjb3JyZWN0IHNwbGljaW5nIFtoZWxsbyB3b3JsZF0oaHR0cHM6Ly9nb29nbGUuY29tKQoKMS4gVGVzdAoyLiBUZXN0MgozLiBUZXN0MwoKIyMgSGVhZGluZyAyCmBgYGpzCmNvbnNvbGUubG9nKCdleGFtcGxlIGNvZGUgYmxvY2snKQpgYGA=";
  name = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  dueDate = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  dueTime = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  unlockDate = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });


  constructor(@Inject(MAT_DIALOG_DATA) public data: NameDialogData, private dialogRef: MatDialogRef<CreateAssignmentComponent>, private workService:WorkService) {
  }

  cancel() {
    this.dialogRef.close();
  }

  submit() {
    console.log(this.dueDate.value);
    console.log(this.dueDate.value)
     // @ts-ignore
    this.workService.createAssignment({title: this.name.value, course: this.data.courseId, description: this.DEFAULT_ASSIGNMENT_TEXT, dueDate: this.dueDate.value, unlockDate: new Date()})
        .subscribe({
          next: () => {
            this.dialogRef.close(this.name.value);
          },
          error: (err: Error) => {
            console.error(err);
          }
        });

  }
}
