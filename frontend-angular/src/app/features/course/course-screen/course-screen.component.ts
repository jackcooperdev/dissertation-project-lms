import {Component, OnInit} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';

@Component({
  selector: 'app-course-screen',
  templateUrl: './course-screen.component.html',
  styleUrl: './course-screen.component.scss'
})
export class CourseScreenComponent implements  OnInit {

  constructor(private route: ActivatedRoute,private courseService:CourseService) {}

  selectedIndex = 0;

  courseIdent:any = "";
  startingLoc:any = "";

 ngOnInit() {
  this.route.paramMap.subscribe(params => {
    this.courseIdent = params.get('id');
    this.startingLoc = params.get('loc');
  });
  this.courseService.getCourses();
  this.selectedIndex = this.mapTabToIndex(this.startingLoc);


  console.log(this.selectedIndex);
 }

 mapTabToIndex(tab:string):number {
   switch (tab) {
     case 'main': return 0;
     case 'announcements':return 1;
     case 'assignments':return 2;
     default:return 0;
   }
 }

}
