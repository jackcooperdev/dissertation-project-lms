import {Component, OnInit, signal} from '@angular/core';
import {Subscription} from 'rxjs';
import {WorkService} from '../../../core/services/work.service';
import {ActivatedRoute} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';

@Component({
  selector: 'app-assignment-list',
  templateUrl: './assignment-list.component.html',
  styleUrl: './assignment-list.component.scss'
})
export class AssignmentListComponent implements OnInit {
  assignments: any[];
  overdue: any[] = [];
  activeAssignments: any[] = [];
  pastAssignments: any[] = [];


  private asSub: Subscription;
  courseIdent: any = "";
  courseId: any;
  startingLoc: any = "";

  constructor(private assignService: WorkService, private route: ActivatedRoute, private courseService: CourseService) {
  }


  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      console.log(params);
      this.courseIdent = params.get('id');
    });
    this.courseId = this.courseService.exchangeIdent(this.courseIdent);

    this.assignService.getAssignmentList(this.courseId);
    this.asSub = this.assignService.getAssignUpdateListener().subscribe(assignment => {
      this.assignments = assignment.assignments;

      for (let ass of this.assignments) {
        let convDate = new Date(ass.dueDate).getTime();
        let currDate = new Date().getTime();
        if (convDate < currDate) {
          if (ass.submitted) {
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
}
