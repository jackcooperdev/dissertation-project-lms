// noinspection JSDeprecatedSymbols

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';
import { CourseService } from './course.service';
import { StorageService } from './storage.service';
import { Router } from '@angular/router';

describe('CourseService', () => {
  let service: CourseService;
  let httpMock: HttpTestingController;
  let storageSpy: jasmine.SpyObj<StorageService>;

  beforeEach(() => {
    storageSpy = jasmine.createSpyObj('StorageService', ['set', 'get']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        CourseService,
        { provide: StorageService, useValue: storageSpy },
        { provide: Router, useValue: {} } // router not used, stub is fine
      ]
    });

    service = TestBed.inject(CourseService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify(); // ensures no dangling HTTP calls
  });

  // -------------------------------
  // getCourses()
  // -------------------------------
  it('should fetch assigned courses and update storage + subject', () => {
    const mockCourses = [
      { _id: 'c1', internalIdent: 'ABC' },
      { _id: 'c2', internalIdent: 'DEF' }
    ];

    let emittedCourses: any[] | undefined;

    service.getCourseUpdateListener().subscribe(data => {
      emittedCourses = data.courses;
    });

    service.getCourses();

    const req = httpMock.expectOne('http://localhost:8080/api/courses/assigned');
    expect(req.request.method).toBe('GET');

    req.flush({ courses: mockCourses });

    expect(storageSpy.set).toHaveBeenCalledWith('ABC', 'c1');
    expect(storageSpy.set).toHaveBeenCalledWith('DEF', 'c2');
    expect(emittedCourses).toEqual(mockCourses);
  });

  // -------------------------------
  // joinCourse()
  // -------------------------------
  it('should POST join course code', () => {
    service.joinCourse('JOIN123').subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/courses/join');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ code: 'JOIN123' });

    req.flush({ message: 'ok' });
  });

  // -------------------------------
  // exchangeIdent()
  // -------------------------------
  it('should exchange internal ident via storage service', () => {
    storageSpy.get.and.returnValue('course-id-123');

    const result = service.exchangeIdent('ABC');

    expect(storageSpy.get).toHaveBeenCalledWith('ABC');
    expect(result).toBe('course-id-123');
  });

  // -------------------------------
  // createCourse()
  // -------------------------------
  it('should create a course successfully', () => {
    const payload = {
      title: 'Test',
      description: 'Desc',
      courseCode: 'CSC3002'
    };

    service.createCourse(payload).subscribe(res => {
      expect(res.message).toBe('created');
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush({ message: 'created', newCourse: {} });
  });

  it('should map 401 error to user-friendly message', () => {
    service.createCourse({
      title: 'X',
      description: 'Y',
      courseCode: 'Z'
    }).subscribe({
      error: err => {
        expect(err.message).toBe('Incorrect email or password');
      }
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });
  });

  it('should map network error to server unreachable', () => {
    service.createCourse({
      title: 'X',
      description: 'Y',
      courseCode: 'Z'
    }).subscribe({
      error: err => {
        expect(err.message).toBe('Unable to reach server');
      }
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/');
    req.error(new ProgressEvent('error'));
  });
});
