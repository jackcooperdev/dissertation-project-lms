import {Injectable} from '@angular/core';
import {map, Subject} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {Router} from '@angular/router';
import {StorageService} from './storage.service';


@Injectable({
  providedIn: 'root'
})

export class WorkService {
  private assignments: any[] = [];
  private assignUpdated = new Subject<{ assignments: any[] }>();

  constructor(private http: HttpClient) {
  }

  getAssignmentList(course: string) {
    this.http.get<{ assignments: any }>(`http://localhost:8080/api/course-content/assignment?courseId=${course}`)
      .subscribe(test => {
        this.assignments = test.assignments;
        this.assignUpdated.next({assignments: this.assignments});
      })
  }

  getAssignUpdateListener() {
    return this.assignUpdated.asObservable();
  }

  getAssignment() {
    return this.http.get<{ assignment: any }>(
      'http://localhost:8080/api/course-content/assignment?courseId=694346bb456dad211cd92a8a&assignmentId=694190a321076496edff8cb8'
    ).pipe(
      map((res: { assignment: any; }) => res.assignment)
    );
  }

  getSubmission() {
    return this.http.get<{ submission: any }>(
      'http://localhost:8080/api/course-content/assignment/submission?courseId=694346bb456dad211cd92a8a&assignmentId=694190a321076496edff8cb8'
    ).pipe(
      map((res: { submission: any; }) => res.submission)
    );
  }
}
