import {Component, OnInit, signal} from '@angular/core';
import {Subscription} from 'rxjs';
import {WorkService} from '../../../core/services/work.service';
import {ActivatedRoute} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';
import {MatDialog} from '@angular/material/dialog';
import {CreateCatComponent} from '../create-cat/create-cat.component';
import {CreateAssignmentComponent} from '../create-assignment/create-assignment.component';
import {AuthService} from '../../../core/services/auth.service';

@Component({
    selector: 'app-assignment-list',
    templateUrl: './assignment-list.component.html',
    styleUrl: './assignment-list.component.scss',
    standalone: false
})
export class AssignmentListComponent implements OnInit {
  assignments: any[];
  overdue: any[] = [];
  activeAssignments: any[] = [];
  pastAssignments: any[] = [];
  userRole:any = "student"

  private asSub: Subscription;
  courseIdent: any = "";
  courseId: any;
  startingLoc: any = "";

  constructor(private assignService: WorkService, private route: ActivatedRoute, private courseService: CourseService,  private dialog: MatDialog,private auth: AuthService) {
  }


  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      console.log(params);
      this.courseIdent = params.get('id');
      this.userRole = this.auth.userRole
    });
    this.courseId = this.courseService.exchangeIdent(this.courseIdent);

    this.assignService.getAssignmentList(this.courseId);
    this.asSub = this.assignService.getAssignUpdateListener().subscribe(assignment => {
      console.log('REAL')
      console.log(assignment);
      this.assignments = assignment.assignments;
      this.pastAssignments = []
      this.overdue = []
      this.activeAssignments = []
      for (let ass of this.assignments) {
        let convDate = new Date(ass.dueDate).getTime();
        let currDate = new Date().getTime();
        if (convDate < currDate) {
          if (ass.submitted || this.userRole !== 'student') {
            this.pastAssignments.push(ass)
          } else {
             this.overdue.push(ass);
          }
        } else {
          this.activeAssignments.push(ass)
        }
      }

    })

  }

  openCreateDialog() {
        this.dialog
      .open(CreateAssignmentComponent, {
        data: {
          courseId: this.courseId
        },
        width: '400px',
      })
      .afterClosed()
      .subscribe(name => {
        if (name) {
          console.log('User entered:', name);
            this.assignService.getAssignmentList(this.courseId);
        }
      });
  }
}
