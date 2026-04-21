import {Component, OnInit} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {ActivatedRoute, Router} from '@angular/router';
import {ModuleService} from '../../../core/services/module.service';
import {CourseService} from '../../../core/services/course.service';
import {Subscription} from 'rxjs';
import {CreateCatComponent} from '../create-cat/create-cat.component';
import {MatDialog} from '@angular/material/dialog';
import {OAuthWrapperService} from '../../../core/services/oauth.service';

@Component({
  selector: 'app-module-list',
  templateUrl: './module-list.component.html',
  styleUrl: './module-list.component.scss',
  standalone: false
})
export class ModuleListComponent implements OnInit {
  module: any[];
  // @ts-ignore
  private modSub: Subscription;
  courseIdent: any = "";
  courseId: any;
  userRole: string | null = "student";
  courses: any[] = [];
  coursePerms:any
  isInstructor: boolean = false;
  // @ts-ignore

  constructor(private http: HttpClient,private auth:OAuthWrapperService, private router: Router, private moduleService: ModuleService, public route: ActivatedRoute, private courseService: CourseService, private dialog: MatDialog ) {
  }

  ngOnInit() {
    this.route.parent?.paramMap.subscribe(params => {
      if (params) {
        this.courseIdent = params.get('id');
      } else {
        this.route.paramMap.subscribe(params => {
          this.courseIdent = params.get('id');
        })
      }

    });
    this.courseId = this.courseService.exchangeIdent(this.courseIdent);
    this.coursePerms = this.courseService.grabCoursePerms()
    console.log(this.courseId);

    this.moduleService.getModules(this.courseId);
    this.modSub = this.moduleService.getModulesUpdateListener().subscribe(module => {
      this.module = module.mods;
      this.userRole = this.auth.userRole;
      this.isInstructor = this.courseService.grabCoursePerms()[this.courseId].isInstructor;
      console.log(this.userRole)
      //this.userRole = 'CHANGE_ME'
    })
  }

  openCatDialog() {
    this.dialog
      .open(CreateCatComponent, {
        data: {
          courseId: this.courseId
        },
        width: '400px',
      })
      .afterClosed()
      .subscribe(name => {
        if (name) {
          this.moduleService.getModules(this.courseId);
        }
      });
  }

  openModCreateDialog() {
    let catNames = [];
    for (let mod of this.module) {
      catNames.push({title: mod.categoryInfo.title, _id: mod.categoryInfo._id});
    }
    this.dialog
      .open(CreateCatComponent, {
        data: {
          courseId: this.courseId,
          isMod: true,
          cats: catNames
        },
        width: '400px',
      })
      .afterClosed()
      .subscribe(name => {
        if (name) {
          this.moduleService.getModules(this.courseId);
        }
      });


  }

}
