import {Injectable} from '@angular/core';
import {Subject} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {Router} from '@angular/router';


@Injectable({
  providedIn: 'root'
})

export class ModuleService {
  private module: any = {};
  private modulesUpdated = new Subject<{ mod: any }>()

  private modules: any[] = [];
  private moduleListUpdated = new Subject<{ mods: any[] }>()

  private category: any[] = [];
  private catsUpdated = new Subject<{ cats: any[] }>()

  constructor(private http: HttpClient, private router: Router) {
  }


  /*  getCourses() {
      this.http.get<{courses:any}>("http://localhost:8080/api/course/assigned")
        .subscribe(courses => {
          this.courses = courses.courses;
          this.coursesUpdated.next({courses:[...this.courses]})
        })
    }

    getCourseUpdateListener() {
      return this.coursesUpdated.asObservable();
    }*/

  getModule(course:string,moduleID:string){
     this.http.get<{found:any}>(`http://localhost:8080/api/course/module/${course}?specPage=${moduleID}`)
        .subscribe(moduleFound => {
          this.module = moduleFound.found;
          this.modulesUpdated.next({mod:this.module});
        })
  }

    getModules(course:string){
     this.http.get<{cats:any[]}>(`http://localhost:8080/api/course/module/${course}`)
        .subscribe(moduleFound => {
          this.modules = [...moduleFound.cats];
          this.moduleListUpdated.next({mods:[...this.modules]});
        })
  }


  getModuleUpdateListener() {
    return this.modulesUpdated.asObservable();
  }

  getCategoryUpdateListener() {
    return this.catsUpdated.asObservable();
  }

  getModulesUpdateListener() {
    return this.moduleListUpdated.asObservable();
  }

}
