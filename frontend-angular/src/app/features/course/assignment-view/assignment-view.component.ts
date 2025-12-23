import {Component, OnInit} from '@angular/core';
import {HttpClient, HttpEventType} from '@angular/common/http';
import {CdkDragDrop} from '@angular/cdk/drag-drop';
import {WorkService} from '../../../core/services/work.service';
import {AuthService} from '../../../core/services/auth.service';

interface UploadItem {
  file: File;
  progress: number;
  uploading: boolean;
  success?: boolean;
  error?: boolean;
  response?: any;
}

@Component({
  selector: 'app-assignment-view',
  templateUrl: './assignment-view.component.html',
  styleUrl: './assignment-view.component.scss'
})
export class AssignmentViewComponent implements OnInit {
  markdownContent = ``;
  assignmentData: any = {};
  submissionData: any = null;
  courseId: any = "";
  files: UploadItem[] = [];
  isDragging = false;
  uploading = false;

  constructor(private http: HttpClient, private workService: WorkService, private auth: AuthService) {
  }

  ngOnInit() {
    this.workService.getAssignment().subscribe(data => {
      this.assignmentData = data;
      this.markdownContent = atob(this.assignmentData.description);
    });
    this.workService.getSubmission().subscribe(data => {
      this.submissionData = data;
      console.log(this.submissionData);
    });
  }

  printFiles() {
    console.log(this.files);
  }

  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(e: DragEvent) {
    e.preventDefault();
    this.isDragging = false;
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDragging = false;

    const dropped = Array.from(e.dataTransfer?.files ?? []);
    this.addFiles(dropped);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    this.addFiles(Array.from(input.files));
    input.value = ''; // allow re-selecting same files
  }

  addFiles(files: File[]) {
    for (const file of files) {
      if (file.type !== 'application/pdf') continue;

      this.files.push({
        file,
        progress: 0,
        uploading: false
      });
    }
  }

  removeFile(index: number) {
    this.files.splice(index, 1);
  }

  uploadAll() {
    this.uploading = true;
    this.uploadSequential(0);
  }

  uploadSequential(index: number) {
    if (index >= this.files.length) {
      this.uploading = false;
      return;
    }

    const item = this.files[index];
    item.uploading = true;
    item.progress = 0;

    const formData = new FormData();
    formData.append('content', item.file);
    formData.append('course', '694346bb456dad211cd92a8a');
    formData.append('type', 'submission');
    formData.append('assignment', '694190a321076496edff8cb8');

    const xhr = new XMLHttpRequest();

    xhr.upload.onprogress = (event: ProgressEvent) => {
      if (event.lengthComputable) {
        item.progress = Math.round((event.loaded / event.total) * 100);
      }
    };

    xhr.onload = () => {
      item.uploading = false;

      if (xhr.status >= 200 && xhr.status < 300) {
        item.progress = 100;
        item.success = true;
        item.response = JSON.parse(xhr.responseText);
      } else {
        item.error = true;
      }

      this.uploadSequential(index + 1);
    };

    xhr.onerror = () => {
      item.uploading = false;
      item.error = true;
      this.uploadSequential(index + 1);
    };

    xhr.open('POST', 'http://localhost:8080/api/content', true);
    xhr.setRequestHeader('Authorization', `Bearer ${this.auth.token}`);
    xhr.send(formData);
  }

}
