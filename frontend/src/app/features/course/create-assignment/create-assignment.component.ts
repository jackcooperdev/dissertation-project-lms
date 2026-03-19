import {Component, Inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {FormControl, Validators} from '@angular/forms';
import {WorkService} from '../../../core/services/work.service';
export interface NameDialogData {
  courseId?: string;
  type?:string;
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
  unlockDate = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });


  constructor(@Inject(MAT_DIALOG_DATA) public data: NameDialogData, private dialogRef: MatDialogRef<CreateAssignmentComponent>, private workService:WorkService) {
  }

  timeLimit = new FormControl<number | null>(null); // stored in ms

  get timeLimitDisplay(): string | null {
    const ms = this.timeLimit.value;
    if (!ms) return null;

    const totalMinutes = Math.floor(ms / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}`;
  }

  onTimeChange(event: Event) {
    const value = (event.target as HTMLInputElement).value;

    if (!value) {
      this.timeLimit.setValue(null);
      return;
    }

    const [h, m] = value.split(':').map(Number);

    const ms = ((h * 60) + m) * 60 * 1000;

    this.timeLimit.setValue(ms);
  }

  cancel() {
    this.dialogRef.close();
  }

  submit() {
     // @ts-ignore
    this.workService.createAssignment({title: this.name.value, course: this.data.courseId, description: this.DEFAULT_ASSIGNMENT_TEXT, dueDate: this.dueDate.value, unlockDate: new Date(),type:this.data.type,timeLimit: this.timeLimit.value})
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
