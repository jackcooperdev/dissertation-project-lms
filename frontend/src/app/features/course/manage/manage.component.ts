import {Component, NgIterable} from '@angular/core';
import {MatTableDataSource} from '@angular/material/table';
import {HttpClient} from '@angular/common/http';
import {CourseService} from '../../../core/services/course.service';
import {ActivatedRoute, Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {AuthService} from '../../../core/services/auth.service';
import {Subscription} from 'rxjs';
import {AssignmentSubmission} from '../assignment-view/assignment-view.component';

export interface TableColumn<T> {
  key: string;
  header: string;
  type?: 'text' | 'status' | 'files' | 'grade';
}

export interface StudentList {
  _id:string;
  name: string;
  email: string;
}

@Component({
  selector: 'app-manage',
  standalone: false,
  templateUrl: './manage.component.html',
  styleUrl: './manage.component.scss',
})

export class ManageComponent {
  columns: TableColumn<StudentList>[] = [
    {key: '_id', header: 'Student ID', type: 'text'},
    {key: 'name', header: 'Student', type: 'text'},
    {key: 'email', header: 'Email', type: 'text'},
  ];

  get displayedColumns(): string[] {
    return this.columns.map(c => c.key);
  }

  courses: any[] = [];
  userRole: string | null = "student";
  courseIdent:any;
  courseId:string;
  // @ts-ignore
  private courseSub: Subscription;

  // @ts-ignore
  dataSource = new MatTableDataSource<StudentList>([]);

  constructor(private http: HttpClient, private route: ActivatedRoute, private courseService: CourseService, private router: Router, private dialog: MatDialog, private auth: AuthService) {
  }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      console.log(params);
      this.courseIdent = params.get('id');
      this.userRole = this.auth.userRole
    });
    this.courseId = this.courseService.exchangeIdent(this.courseIdent);
    this.courseSub = this.courseService.getCourseUpdateListener().subscribe((courseData: { courses: any[] }) => {
      this.courses = courseData.courses;
      for (let course of this.courses) {
        if (course._id === this.courseId) {
          let students = course.students;
          for (let student of students) {
            this.addStudentRow(student.name,student._id,student.email);
          }
        }
      }
    });

    this.courseService.getCourses()
  }

    addStudentRow(name: string, id: string,email:string): void {
    const exists = this.dataSource.data.some(
      row => row.name === name
    );

    if (exists) return;

    // @ts-ignore
    const newRow: StudentList = {
      name,
      _id: id,
      email: email,
    };

    this.dataSource.data = [
      ...this.dataSource.data,
      newRow
    ];
  }

}
