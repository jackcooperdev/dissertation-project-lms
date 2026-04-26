import { TestBed } from '@angular/core/testing';
import { WorkService } from './work.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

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

  it('should fetch assignments and quizzes and emit update', () => {
    const mockAssignments = [{ id: 'a1' }];
    const mockQuizzes = [{ id: 'q1' }];

    let emitted: any;

    service.getAssignUpdateListener().subscribe(data => {
      emitted = data;
    });

    service.getAssignmentList('course1');

    const req = httpMock.expectOne(
      'http://localhost:8080/api/assignment?courseId=course1'
    );
    expect(req.request.method).toBe('GET');

    req.flush({ assignments: mockAssignments, quizzes: mockQuizzes });

    expect(emitted.assignments).toEqual(mockAssignments);
    expect(emitted.quizzes).toEqual(mockQuizzes);
  });

  it('should return only assignment from response', () => {
    let result: any;

    service.getAssignment('course1', 'a1').subscribe(res => {
      result = res;
    });

    const req = httpMock.expectOne(
      'http://localhost:8080/api/assignment?assignmentId=a1'
    );

    req.flush({ assignment: { id: 'a1' } });

    expect(result).toEqual({ id: 'a1' });
  });

  it('should return only url from response', () => {
    let result: any;

    service.getFileURL('file1').subscribe(res => {
      result = res;
    });

    const req = httpMock.expectOne(
      'http://localhost:8080/api/content/file1'
    );

    req.flush({ url: 'http://file' });

    expect(result).toBe('http://file');
  });

  it('should transform answers correctly before sending', () => {
    const answers = {
      q1: 'A',
      q2: 'B'
    };

    service.sendQuiz(answers, 'quiz1').subscribe();

    const req = httpMock.expectOne(
      'http://localhost:8080/api/submission?&assignmentId=quiz1'
    );

    expect(req.request.method).toBe('POST');

    expect(req.request.body).toEqual({
      answers: {
        q1: { answer: 'A' },
        q2: { answer: 'B' }
      }
    });

    req.flush({});
  });

  it('should POST submission with files', () => {
    const files = ['file1'];

    service.sendSubmission(files, 'course1', 'a1').subscribe();

    const req = httpMock.expectOne(
      'http://localhost:8080/api/submission?courseId=course1&assignmentId=a1'
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ files });

    req.flush({});
  });

  it('should PUT grade submission', () => {
    service.gradeSubmission('sub1', 80).subscribe();

    const req = httpMock.expectOne(
      'http://localhost:8080/api/submission/sub1/grade'
    );

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ grade: 80 });

    req.flush({});
  });

  it('should call instructor endpoint when role is instructor', () => {
    service.getSubmission('course1', 'a1', 'instructor').subscribe();

    const req = httpMock.expectOne(
      'http://localhost:8080/api/submission?courseId=course1&assignmentId=a1'
    );

    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('should call student endpoint when role is not instructor', () => {
    service.getSubmission('course1', 'a1', 'student').subscribe();

    const req = httpMock.expectOne(
      'http://localhost:8080/api/submission/self?courseId=course1&assignmentId=a1'
    );

    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('should handle error in updateContent', () => {
    let errorResponse: any;

    service.updateContent({}, 'id1').subscribe({
      next: () => fail('should fail'),
      error: err => errorResponse = err
    });

    const req = httpMock.expectOne(
      'http://localhost:8080/api/assignment/id1/content'
    );

    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(errorResponse.message).toBe('Incorrect email or password');
  });

  it('should POST assignment creation', () => {
    const body = {
      title: 'Test',
      description: 'Desc',
      course: 'c1',
      dueDate: new Date(),
      unlockDate: new Date(),
      timeLimit: 60,
      type: 'quiz'
    };

    service.createAssignment(body).subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/assignment');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);

    req.flush({ message: 'Created', data: {} });
  });

});
