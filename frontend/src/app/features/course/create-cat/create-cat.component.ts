import {Component, Inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {FormControl, Validators} from '@angular/forms';
import {CreateCourseData} from '../../create-course-dialog/create-course-dialog.component';
import {ModuleService} from '../../../core/services/module.service';

export interface NameDialogData {
  courseId?: string;
  isMod: boolean;
  cats: any[]
}

@Component({
  selector: 'app-create-cat',
  standalone: false,
  templateUrl: './create-cat.component.html',
  styleUrl: './create-cat.component.scss',
})

export class CreateCatComponent {
  DEFAULT_MODULE_TEXT='IyBXZWxjb21lIHRvIENTQzAwMDEKClRoaXMgaXMgKipNYXJrZG93bioqIGNvbnRlbnQuCgpUaGlzIGlzIGEgZHVtbXkgd2VsY29tZSBwYWdlIHBsZWFzZSBlZGl0IGZvciB5b3VyIGNvdXJzZQ=='
  name = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
    select = new FormControl('', {
    nonNullable: true,
    validators: [],
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: NameDialogData, private dialogRef: MatDialogRef<CreateCatComponent>, private modService: ModuleService) {
     if (data?.cats?.length) {
    this.select.setValue(data.cats[0]._id);
  }
  }

  cancel() {
    this.dialogRef.close();
  }


  submit() {
    console.log('submit');

    if (this.name.invalid) return;
    console.log('valid');
    if (!this.data.isMod) {
      this.modService.createCat({title: this.name.value, course: this.data.courseId})
        .subscribe({
          next: () => {
            this.dialogRef.close(this.name.value);
          },
          error: (err: Error) => {
            console.error(err);
          }
        });
    } else {
       this.modService.createMod({title: this.name.value, course: this.data.courseId,category:this.select.value,pageContent:this.DEFAULT_MODULE_TEXT})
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
}
