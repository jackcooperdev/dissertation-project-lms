import {Component, OnInit} from '@angular/core';
import {filter, Subscription} from 'rxjs';
import {ModuleService} from '../../../core/services/module.service';
import {HttpClient} from '@angular/common/http';
import {ActivatedRoute, NavigationEnd, Router} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';

@Component({
  selector: 'app-main',
  templateUrl: './main.component.html',
  styleUrl: './main.component.scss'
})
export class MainComponent implements OnInit {

  module: any;
  // @ts-ignore
  private modSub: Subscription;
  courseIdent: any = "";
  startingLoc: any = "";
  markdownContent = ``;
  courseId:any;
   courses:any[] = [];
  // @ts-ignore
  private courseSub: Subscription;

  constructor(private http: HttpClient, private router: Router, private moduleService: ModuleService, private route: ActivatedRoute, private courseService: CourseService) {
  }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      console.log(params);
      this.courseIdent = params.get('id');
    });
   const tabRoute = this.router.url.split('/').pop();
   console.log('INIT')
    console.log(tabRoute)
    this.startingLoc = tabRoute;
    if (this.startingLoc === 'main') {
      this.modSub = this.moduleService.getModuleUpdateListener().subscribe(module => {
      console.log(module);
      this.markdownContent = atob(module.mod.pageContent);
    })
    this.courseSub = this.courseService.getCourseUpdateListener().subscribe((courseData: { courses: any[] }) => {
      this.courses = courseData.courses;
      this.courseId = this.courseService.exchangeIdent(this.courseIdent);
      console.log(this.courseId);
      this.moduleService.getModule(this.courseId,this.startingLoc);
    });
    }




    //this.moduleService.getModule(this.courseIdent,this.courseIdent)
  }


}
