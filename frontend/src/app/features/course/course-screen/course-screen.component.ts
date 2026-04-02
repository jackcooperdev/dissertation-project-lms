import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';
import {OAuthWrapperService} from '../../../core/services/oauth.service';

@Component({
    selector: 'app-course-screen',
    templateUrl: './course-screen.component.html',
    styleUrl: './course-screen.component.scss',
    standalone: false
})
export class CourseScreenComponent implements  OnInit {

  constructor(private route: ActivatedRoute,private courseService:CourseService, private router:Router,private auth:OAuthWrapperService) {}
  tabRoutes = ['main', 'modules','assignments','quizzes','manage'];
  selectedIndex = 0;
  courseName: any = '1234';
  courseCode:any = '1234'
 ngOnInit() {
   this.route.firstChild?.url.subscribe(url => {
    const segment = url[0]?.path;
    const index = this.tabRoutes.indexOf(segment);
    this.selectedIndex = index === -1 ? 0 : index;
  });
   this.courseName = this.auth.app_name;
  this.courseService.getCourses();
 }



}
