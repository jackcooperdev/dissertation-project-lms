import { TestBed } from '@angular/core/testing';
import { CourseService } from './course.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { StorageService } from './storage.service';
import { Router } from '@angular/router';

describe('CourseService', () => {
  let service: CourseService;
  let httpMock: HttpTestingController;
  let storageServiceSpy: jasmine.SpyObj<StorageService>;

  beforeEach(() => {
    const storageSpy = jasmine.createSpyObj('StorageService', ['set', 'get']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        CourseService,
        { provide: StorageService, useValue: storageSpy },
        { provide: Router, useValue: {} }
      ]
    });

    service = TestBed.inject(CourseService);
    httpMock = TestBed.inject(HttpTestingController);
    storageServiceSpy = TestBed.inject(StorageService) as jasmine.SpyObj<StorageService>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch courses and update internal state + storage', () => {
    const mockCourses = [
      { internalIdent: 'abc', _id: '1' },
      { internalIdent: 'def', _id: '2' }
    ];

    let emittedCourses: any;

    service.getCourseUpdateListener().subscribe(data => {
      emittedCourses = data.courses;
    });

    service.getCourses();

    const req = httpMock.expectOne('http://localhost:8080/api/courses/assigned');
    expect(req.request.method).toBe('GET');

    req.flush({ courses: mockCourses });

    expect(storageServiceSpy.set).toHaveBeenCalledWith('abc', '1');
    expect(storageServiceSpy.set).toHaveBeenCalledWith('def', '2');

    expect(emittedCourses.length).toBe(2);
    expect(emittedCourses).toEqual(mockCourses);
  });

  it('should POST join course request', () => {
    service.joinCourse('JOIN123').subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/courses/join');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ code: 'JOIN123' });

    req.flush({ message: 'Joined' });
  });

  it('should GET course data by ID', () => {
    service.getCourseData('course123').subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/courses?course=course123');
    expect(req.request.method).toBe('GET');

    req.flush({});
  });

  it('should return value from storageService', () => {
    storageServiceSpy.get.and.returnValue('realId');

    const result = service.exchangeIdent('abc');

    expect(storageServiceSpy.get).toHaveBeenCalledWith('abc');
    expect(result).toBe('realId');
  });

  it('should create course successfully', () => {
    const body = {
      title: 'Test',
      description: 'Desc',
      courseCode: 'CODE123'
    };

    let response: any;

    service.createCourse(body).subscribe(res => {
      response = res;
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/');
    expect(req.request.method).toBe('POST');

    req.flush({ message: 'Created', newCourse: {} });

    expect(response.message).toBe('Created');
  });

  it('should handle 401 error correctly', () => {
    const body = {
      title: 'Test',
      description: 'Desc',
      courseCode: 'CODE123'
    };

    let errorResponse: any;

    service.createCourse(body).subscribe({
      next: () => fail('should have failed'),
      error: err => errorResponse = err
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(errorResponse.message).toBe('Incorrect email or password');
  });

  it('should handle network error correctly', () => {
    const body = {
      title: 'Test',
      description: 'Desc',
      courseCode: 'CODE123'
    };

    let errorResponse: any;

    service.createCourse(body).subscribe({
      next: () => fail('should have failed'),
      error: err => errorResponse = err
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/');
    req.error(new ProgressEvent('error'));

    expect(errorResponse.message).toBe('Unable to reach server');
  });

  it('should return backend error message if provided', () => {
    const body = {
      title: 'Test',
      description: 'Desc',
      courseCode: 'CODE123'
    };

    let errorResponse: any;

    service.createCourse(body).subscribe({
      next: () => fail('should have failed'),
      error: err => errorResponse = err
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/');
    req.flush({ message: 'Custom error' }, { status: 400, statusText: 'Bad Request' });

    expect(errorResponse.message).toBe('Custom error');
  });

});
