// noinspection JSDeprecatedSymbols

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';
import { WorkService } from './work.service';

describe('WorkService', () => {
  let service: WorkService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [WorkService]
    });

    service = TestBed.inject(WorkService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // -----------------------------
  // getAssignmentList()
  // -----------------------------
  it('should fetch assignment list for a course', () => {
    const courseId = 'course-1';
    const mockResponse = {
      assignments: [{ id: 'a1' }, { id: 'a2' }]
    };

    service.getAssignmentList(courseId);

    const req = httpMock.expectOne(
      `http://localhost:8080/api/assignment?courseId=${courseId}`
    );
    expect(req.request.method).toBe('GET');

    req.flush(mockResponse);
  });

  // -----------------------------
  // getAssignment()
  // -----------------------------
  it('should fetch a single assignment by ID', () => {
    const assignmentId = 'a1';
    const mockAssignment = { id: 'a1', title: 'Test' };

    service.getAssignment('course-x', assignmentId).subscribe(result => {
      expect(result).toEqual(mockAssignment);
    });

    const req = httpMock.expectOne(
      `http://localhost:8080/api/assignment?assignmentId=${assignmentId}`
    );
    expect(req.request.method).toBe('GET');

    req.flush({ assignment: mockAssignment });
  });

  // -----------------------------
  // updateContent()
  // -----------------------------
  it('should PUT updated assignment content', () => {
    const body = { content: 'Updated' };
    const id = 'a1';

    service.updateContent(body, id).subscribe(res => {
      expect(res.message).toBe('ok');
    });

    const req = httpMock.expectOne(
      `http://localhost:8080/api/assignment/${id}/content`
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);

    req.flush({ message: 'ok' });
  });

  // -----------------------------
  // sendSubmission()
  // -----------------------------
  it('should POST a submission', () => {
    const files = [{ id: 'f1' }];
    const courseId = 'course-1';
    const assignmentId = 'a1';

    service.sendSubmission(files, courseId, assignmentId).subscribe(res => {
      expect(res.message).toBe('submitted');
    });

    const req = httpMock.expectOne(
      `http://localhost:8080/api/submission?courseId=${courseId}&assignmentId=${assignmentId}`
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ files });

    req.flush({ message: 'submitted' });
  });

  // -----------------------------
  // gradeSubmission()
  // -----------------------------
  it('should PUT a grade for a submission', () => {
    const subId = 'sub-1';
    const grade = 85;

    service.gradeSubmission(subId, grade).subscribe(res => {
      expect(res.message).toBe('graded');
    });

    const req = httpMock.expectOne(
      `http://localhost:8080/api/submission/${subId}/grade`
    );

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ grade });

    req.flush({ message: 'graded' });
  });

  // -----------------------------
  // getSubmission() — role-based
  // -----------------------------
  it('should fetch instructor submissions', () => {
    service
      .getSubmission('c1', 'a1', 'instructor')
      .subscribe(res => expect(res.assignment).toBeDefined());

    const req = httpMock.expectOne(
      `http://localhost:8080/api/submission?courseId=c1&assignmentId=a1`
    );

    expect(req.request.method).toBe('GET');
    req.flush({ assignment: {}, submissions: [] });
  });

  it('should fetch student submission (self)', () => {
    service
      .getSubmission('c1', 'a1', 'student')
      .subscribe(res => expect(res.assignment).toBeDefined());

    const req = httpMock.expectOne(
      `http://localhost:8080/api/submission/self?courseId=c1&assignmentId=a1`
    );

    expect(req.request.method).toBe('GET');
    req.flush({ assignment: {}, submissions: [] });
  });

  // -----------------------------
  // createAssignment()
  // -----------------------------
  it('should POST a new assignment', () => {
    const body = {
      title: 'New',
      description: 'Desc',
      course: 'c1',
      dueDate: new Date(),
      unlockDate: new Date()
    };

  /*  service.createAssignment(body).subscribe(res => {
      expect(res.message).toBe('created');
    });*/

    const req = httpMock.expectOne(
      `http://localhost:8080/api/assignment`
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);

    req.flush({ message: 'created', data: {} });
  });
});
