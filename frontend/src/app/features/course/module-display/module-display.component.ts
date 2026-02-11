import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {HttpClient} from '@angular/common/http';
import {ModuleService} from '../../../core/services/module.service';
import {CourseService} from '../../../core/services/course.service';
import {Subscription} from 'rxjs';
import {FormControl} from '@angular/forms';
import {AuthService} from '../../../core/services/auth.service';
import {CreateCourseData} from '../../create-course-dialog/create-course-dialog.component';
import {WorkService} from '../../../core/services/work.service';

interface UploadItem {
  file: File;
  progress: number;
  uploading: boolean;
  success?: boolean;
  error?: boolean;
  response?: any;
}

@Component({
  selector: 'app-module-display',
  templateUrl: './module-display.component.html',
  styleUrl: './module-display.component.scss',
  standalone: false
})


export class ModuleDisplayComponent implements OnInit {
  files: UploadItem[] = [];
  isDragging = false;
  uploading = false;
  markdownControl = new FormControl<string>('');
  markdownPreview = '';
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

  markdownContent = ``;
  currentSendValue = ``;
  userRole: string | null = "student";
  courseId: any = "";
  saveUnlocked = false;
  modID: any = "";
  realModId: any = "";
  modInformation: any = {}
  moduleFiles: any[] = [];
  courses: any[] = [];
  // @ts-ignore
  private modSub: Subscription;
  private courseSub: Subscription;

  constructor(private http: HttpClient, private router: Router, private moduleService: ModuleService, private route: ActivatedRoute, private courseService: CourseService, private authService: AuthService, private workService: WorkService) {
  }

  ngOnInit() {
    console.log('INITIT')
    this.userRole = this.authService.userRole;
    this.route.paramMap.subscribe(params => {
      this.courseId = params.get("id");
      this.modID = params.get("modId");
      this.courseId = this.courseService.exchangeIdent(this.courseId);
      if (this.modID === null) {
        // Default to main page (fallback)
        this.modID = "main"
      } else {
        this.courseService.getCourses();
      }
      this.moduleService.getModule(this.courseId, this.modID);
    });

    if (this.modID !== null) {
      this.modSub = this.moduleService.getModuleUpdateListener().subscribe(module => {
        console.log('Value Returned')
        console.log(module);
        if (module.mod) {
          console.log(module.mod);
          this.realModId = module.mod._id;
          let binaryString = atob(module.mod.pageContent);

          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          const decodedText = new TextDecoder().decode(bytes);

          this.markdownContent = decodedText;
          this.markdownPreview = decodedText;
          this.currentSendValue = module.mod.pageContent;

          for (let file of module.mod.files) {
            this.workService.getFileURL(file._id).subscribe({
              next: (url) => {
                file.key = url;
              },
              error: (err: Error) => {
                console.error(err);
              }
            });
          }
          this.moduleFiles = module.mod.files;
          console.log(this.moduleFiles);
          this.modInformation = module.mod;

        }
      })
    }
  }

  openURL(url: string) {
    //console.log(url)
    window.open(url, "_blank");
  }

  onEditorChange(event: any) {
    const value = event.target?.value ?? '';
    this.markdownPreview = value;
    this.currentSendValue = btoa(value);
    this.saveUnlocked = btoa(this.markdownContent) !== this.currentSendValue;
  }

  saveModule() {
    console.log(this.currentSendValue)
    console.log(this.realModId)
    this.moduleService.updateContent({pageContent: this.currentSendValue}, this.realModId)
      .subscribe({
        next: () => {
          console.log('saved')
        },
        error: (err: Error) => {
          console.error(err);
        }
      });
  }


  // SORT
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
    formData.append('course', this.modInformation.course);
    formData.append('type', 'course');
    formData.append('module', this.modInformation._id);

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

    xhr.open('POST', 'http://localhost:8080/api/content/course', true);
    xhr.setRequestHeader('Authorization', `Bearer ${this.authService.token}`);
    xhr.send(formData);
  }
}
