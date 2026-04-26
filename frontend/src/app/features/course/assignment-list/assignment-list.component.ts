import {Component, OnInit} from '@angular/core';
import {Subscription} from 'rxjs';
import {WorkService} from '../../../core/services/work.service';
import {ActivatedRoute} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';
import {MatDialog} from '@angular/material/dialog';
import {CreateAssignmentComponent} from '../create-assignment/create-assignment.component';
import {OAuthWrapperService} from '../../../core/services/oauth.service';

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
  isInstructor: boolean = false;
  private asSub: Subscription;
  courseIdent: any = "";
  courseId: any;


  constructor(private assignService: WorkService, private auth:OAuthWrapperService,private route: ActivatedRoute, private courseService: CourseService,  private dialog: MatDialog) {
  }


  ngOnInit() {
    this.route.parent?.paramMap.subscribe(params => {
      this.courseIdent = params.get('id');
      this.userRole = this.auth.userRole
      //this.userRole = 'CHANGE_ME'
    });
    this.courseId = this.courseService.exchangeIdent(this.courseIdent);

    this.assignService.getAssignmentList(this.courseId);
    this.isInstructor = this.courseService.grabCoursePerms()[this.courseId].isInstructor;
    this.asSub = this.assignService.getAssignUpdateListener().subscribe(assignment => {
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
          courseId: this.courseId,
          type:'submission'
        },
        width: '400px',
      })
      .afterClosed()
      .subscribe(name => {
        if (name) {
            this.assignService.getAssignmentList(this.courseId);
        }
      });
  }
}
