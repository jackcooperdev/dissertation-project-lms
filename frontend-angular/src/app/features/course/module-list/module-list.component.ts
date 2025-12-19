import {Component, OnInit} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {ActivatedRoute, Router} from '@angular/router';
import {ModuleService} from '../../../core/services/module.service';
import {CourseService} from '../../../core/services/course.service';
import {Subscription} from 'rxjs';

@Component({
  selector: 'app-module-list',
  templateUrl: './module-list.component.html',
  styleUrl: './module-list.component.scss'
})
export class ModuleListComponent implements OnInit {
  module: any[];
  // @ts-ignore
  private modSub: Subscription;
  courseIdent: any = "";
  startingLoc: any = "";
  markdownContent = ``;
  courseId: any;
  courses: any[] = [];
  // @ts-ignore
  private courseSub: Subscription;


  constructor(private http: HttpClient, private router: Router, private moduleService: ModuleService, private route: ActivatedRoute, private courseService: CourseService) {
  }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      console.log(params);
      this.courseIdent = params.get('id');
    });
    this.modSub = this.moduleService.getModulesUpdateListener().subscribe(module => {
      this.module = module.mods;
    })
    this.courseSub = this.courseService.getCourseUpdateListener().subscribe((courseData: { courses: any[] }) => {
      this.courses = courseData.courses;
      this.courseId = this.courseService.exchangeIdent(this.courseIdent);
      console.log(this.courseId);
      this.moduleService.getModules(this.courseId);
    });
  }

}
