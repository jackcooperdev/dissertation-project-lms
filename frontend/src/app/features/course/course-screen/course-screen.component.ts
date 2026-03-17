import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';
import {range} from 'rxjs';

@Component({
    selector: 'app-course-screen',
    templateUrl: './course-screen.component.html',
    styleUrl: './course-screen.component.scss',
    standalone: false
})
export class CourseScreenComponent implements  OnInit {

  constructor(private route: ActivatedRoute,private courseService:CourseService, private router:Router) {}
  tabRoutes = ['main', 'modules','assignments','quizzes','manage'];
  selectedIndex = 0;

  courseIdent:any = "";
  startingLoc:any = "";

 ngOnInit() {
   this.route.firstChild?.url.subscribe(url => {
    const segment = url[0]?.path;
    const index = this.tabRoutes.indexOf(segment);
    this.selectedIndex = index === -1 ? 0 : index;
  });
  this.courseService.getCourses();
 }

 onTabChange(index: number) {
  const route = this.tabRoutes[index];
  this.selectedIndex = index;
  this.router.navigate([route], {
    relativeTo: this.route,
  });
  this.courseService.getCourses();
}

 mapTabToIndex(tab:string):number {
   switch (tab) {
     case 'main': return 0;
     case 'modules':return 1;
     case 'assignments':return 2;
     case 'quizzes':return 3;
     case 'manage':return 4;
     default:return 0;
   }
 }

}
