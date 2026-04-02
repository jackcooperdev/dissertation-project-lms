import {Component, OnInit} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {WorkService} from '../../../core/services/work.service';
import {ActivatedRoute, Router} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';
import {MatTableDataSource} from '@angular/material/table';
import {OAuthWrapperService} from '../../../core/services/oauth.service';

interface UploadItem {
  file: File;
  progress: number;
  uploading: boolean;
  success?: boolean;
  error?: boolean;
  response?: any;
}

export interface SubmissionFile {
  _id: string;
  key: string;
  friendlyName: string;
}

export interface AssignmentSubmission {
  studentName: string;
  submitted: boolean;
  submittedAt?: Date | null;
  subId?: string;
  grade?: number | null;
  files: SubmissionFile[];
  studentId: string;
  // UI state
  _editingGrade?: boolean;
  _draftGrade?: number | null;
}


export interface TableColumn<T> {
  key: string;
  header: string;
  type?: 'text' | 'status' | 'files' | 'grade';
}


@Component({
  selector: 'app-assignment-view',
  templateUrl: './assignment-view.component.html',
  styleUrl: './assignment-view.component.scss',
  standalone: false
})
export class AssignmentViewComponent implements OnInit {
  markdownContent = ``;
  assignmentData: any = {};
  submissionData: any = null;
  fileList: any[] = [];
  markdownPreview = '';
  courseId: any = "";
  files: UploadItem[] = [];
  userLang:any = localStorage.getItem('lang') || 'en';
  isDragging = false;
  userRole: string | null = "student";
  uploading = false;
  courseIdent: any;
  assignmentId: any;
  currentSendValue = ``;
  saveUnlocked = false;

  toolbarSettings = {
    items: [
      'Bold', 'Italic', 'StrikeThrough',
      '|',
      'Formats',
      'OrderedList', 'UnorderedList',
      '|',
      'CreateLink', 'Image',
      '|',
      'Undo', 'Redo'
    ]
  };

  columns: TableColumn<AssignmentSubmission>[] = [
    {key: 'studentName', header: 'Student', type: 'text'},
    {key: 'submitted', header: 'Submitted', type: 'status'},
    {key: 'grade', header: 'Grade', type: 'grade'},
    {key: 'files', header: 'Files', type: 'files'}
  ];

  get displayedColumns(): string[] {
    return this.columns.map(c => c.key);
  }

  // @ts-ignore
  dataSource = new MatTableDataSource<AssignmentSubmission>([]);

  constructor(private http: HttpClient, private auth: OAuthWrapperService, private workService: WorkService, private router: Router, private route: ActivatedRoute, private courseService: CourseService) {
  }

  ngOnInit() {
    this.route.parent?.paramMap.subscribe(params => {
      this.courseIdent = params.get('id');
      this.userRole = this.auth.userRole;
      //this.userRole = 'CHANGE_ME'
    });
    this.route.paramMap.subscribe(params => {
      this.assignmentId = params.get('assignID');
      this.userRole = this.auth.userRole;
      //this.userRole = 'CHANGE_ME'
    });
    this.courseId = this.courseService.exchangeIdent(this.courseIdent);
    console.log(this.courseId)
    this.workService.getAssignment(this.courseId, this.assignmentId).subscribe(data => {
      this.assignmentData = data;
      this.markdownContent = atob(this.assignmentData.description);
      this.markdownPreview = atob(this.assignmentData.description);
    });
    this.workService.getSubmission(this.courseId, this.assignmentId, this.userRole).subscribe(data => {
      this.submissionData = data.submission;
      if (this.submissionData && !this.submissionData.createdAt) {
        this.submissionData = null;
      }
      console.log(data)
      //this.fileList = data.files;
      if (!this.submissionData && this.userRole === 'student') {
        this.submissionData = null;
      } else {
        console.log('assuming instruc')
        if (this.userRole === 'instructor') {
          // Assume
          let studentList = data.course.students;
          let finalUserList = studentList;
          for (let user of finalUserList) {
            this.addStudentRow(user.name, user._id);

            let foundSub = data.submissions.find(u => u.student === user._id);
            if (foundSub) {
              for (let file of foundSub.files) {
                this.workService.getFileURL(file._id).subscribe(data2 => {
                  file.key = data2;
                })
              }
              this.updateSubmission(user.name, foundSub.files, foundSub.createdAt, foundSub._id);
              if (foundSub.graded) {
                this.updateGrade(user.name, foundSub.grade)
              }
            }
          }
        } else {
          this.fileList = this.submissionData.files;
          if (this.fileList && this.fileList.length > 0) {
            for (let file of this.fileList) {
              this.workService.getFileURL(file._id).subscribe(data2 => {
                file.key = data2;
              })
            }
          }


        }
      }
    });
  }

  updateGrade(
    studentName: string,
    grade: number
  ): void {
    this.dataSource.data = this.dataSource.data.map(row =>
      row.studentName === studentName
        ? {
          ...row,
          grade
        }
        : row
    );
  }

  onRowClick(row: AssignmentSubmission): void {
    // Row click reserved for future actions
    // (inline grading is handled in the grade cell)
    if (this.userRole !== 'instructor') return;
  }


  openURL(url: string) {
    window.open(url, "_blank");
  }


  onEditorChange(event: any) {
    const value = event.target?.value ?? '';
    this.markdownPreview = value;
    this.currentSendValue = btoa(value);
    this.saveUnlocked = btoa(this.markdownContent) !== this.currentSendValue;
  }

  startGradeEdit(row: AssignmentSubmission, event?: Event): void {
    event?.stopPropagation();

    if (this.userRole !== 'instructor') return;
    if (!row.submitted) return;

    row._editingGrade = true;
    row._draftGrade = row.grade;
  }

  saveGradeEdit(row: AssignmentSubmission): void {
    if (!row._editingGrade) return;

    const value = row._draftGrade;

    if (value === null || value === undefined || value < 0 || value > 100) {
      this.cancelGradeEdit(row);
      return;
    }


    this.updateGrade(row.studentName, value);

    this.workService.gradeSubmission(row.subId, value).subscribe(data => {
      console.log(data);
    })

    row._editingGrade = false;
    row._draftGrade = null;
    this.cancelGradeEdit(row)
  }

  cancelGradeEdit(row: AssignmentSubmission): void {
    row._editingGrade = false;
    row._draftGrade = null;
  }


  updateSubmission(
    studentName: string,
    files: SubmissionFile[],
    submittedAt: Date = new Date(),
    subId: string = ''
  ): void {
    this.dataSource.data = this.dataSource.data.map(row =>
      row.studentName === studentName
        ? {
          ...row,
          submitted: true,
          submittedAt,
          subId: subId,
          files
        }
        : row
    );
  }


  addStudentRow(studentName: string, id: string): void {
    const exists = this.dataSource.data.some(
      row => row.studentName === studentName
    );

    if (exists) return;

    // @ts-ignore
    const newRow: AssignmentSubmission = {
      studentName,
      studentId: id,
      submitted: false,
      submittedAt: null,
      grade: null,
      files: []
    };

    this.dataSource.data = [
      ...this.dataSource.data,
      newRow
    ];
  }


  saveModule() {
    this.workService.updateContent({pageContent: this.currentSendValue}, this.assignmentId)
      .subscribe({
        next: () => {
          this.markdownContent = atob(this.currentSendValue);
          this.saveUnlocked = false;
        },
        error: (err: Error) => {
          console.error(err);
        }
      });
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
    console.log('hello!')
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

  sendSubmission() {
    let parsedFiles = [];
    for (let file of this.files) {
      parsedFiles.push(file.response.meta._id);
    }
    this.workService.sendSubmission(parsedFiles, this.courseId, this.assignmentId).subscribe(out => {
      this.reloadRoute()
    })
  }

  reloadRoute() {
    const url = this.router.url;
    this.router.navigateByUrl('/', {skipLocationChange: true}).then(() => {
      this.router.navigate([url]);
    });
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
    formData.append('course', this.courseId);
    formData.append('type', 'submission');
    formData.append('assignment', this.assignmentId);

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

    xhr.open('POST', 'http://localhost:8080/api/content/submission', true);
    xhr.setRequestHeader('Authorization', `Bearer ${this.auth.token}`);
    xhr.send(formData);
  }

}
