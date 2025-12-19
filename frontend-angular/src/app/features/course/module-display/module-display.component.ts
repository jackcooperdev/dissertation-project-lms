import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {HttpClient} from '@angular/common/http';
import {ModuleService} from '../../../core/services/module.service';
import {CourseService} from '../../../core/services/course.service';
import {Subscription} from 'rxjs';

@Component({
  selector: 'app-module-display',
  templateUrl: './module-display.component.html',
  styleUrl: './module-display.component.scss'
})


export class ModuleDisplayComponent implements OnInit {
  markdownContent = ``;
  courseId: any = "";
  modID: any = "";
  courses: any[] = [];
  // @ts-ignore
  private modSub: Subscription;
  private courseSub: Subscription;

  constructor(private http: HttpClient, private router: Router, private moduleService: ModuleService, private route: ActivatedRoute, private courseService: CourseService) {
  }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.courseId = params.get("id");
      this.modID = params.get("modId");
      if (this.modID === null) {
        // Default to main page (fallback)
        this.modID = "main"
      } else {
        this.courseService.getCourses();
      }
    });

    if (this.modID !== null) {
      console.log(this.modID);
      console.log('Passed')
      console.log('Grabbed Courses')
      this.modSub = this.moduleService.getModuleUpdateListener().subscribe(module => {
        this.markdownContent = atob(module.mod.pageContent);
        this.courseSub.unsubscribe();
      })

      this.courseSub = this.courseService.getCourseUpdateListener().subscribe((courseData: { courses: any[] }) => {
        this.courses = courseData.courses;
        this.courseId = this.courseService.exchangeIdent(this.courseId);
        console.log(this.courseId);
        this.moduleService.getModule(this.courseId, this.modID);
      });
    }
  }
}
