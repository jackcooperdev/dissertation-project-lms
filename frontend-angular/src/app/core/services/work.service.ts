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

  getAssignment(courseId: string,assignmentId: string) {
    return this.http.get<{ assignment: any }>(
      `http://localhost:8080/api/course-content/assignment?courseId=${courseId}&assignmentId=${assignmentId}`
    ).pipe(
      map((res: { assignment: any; }) => res.assignment)
    );
  }

  sendSubmission(files:any,courseId: string,assignmentId: string) {
    let data = {
      files: files,
    }

    return this.http.post<{message:any}>(`http://localhost:8080/api/course-content/assignment/submission?courseId=${courseId}&assignmentId=${assignmentId}`, data);
  }

  getSubmission(courseId: string,assignmentId: string) {
    return this.http.get<{ submission: any }>(
      `http://localhost:8080/api/course-content/assignment/submission?courseId=${courseId}&assignmentId=${assignmentId}`
    ).pipe(
      map((res: { submission: any; }) => res.submission)
    );
  }
}
