/// <reference types="jasmine" />
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AssignmentListComponent } from './assignment-list.component';
import { ActivatedRoute } from '@angular/router';
import { of, Subject } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { WorkService } from '../../../core/services/work.service';
import { CourseService } from '../../../core/services/course.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { CreateAssignmentComponent } from '../create-assignment/create-assignment.component';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

const PAST_DATE = new Date(Date.now() - 86400000).toISOString();
const FUTURE_DATE = new Date(Date.now() + 86400000).toISOString();

function makeAssignment(overrides: any = {}) {
  return {
    _id: 'ass1',
    title: 'Assignment',
    dueDate: FUTURE_DATE,
    submitted: false,
    ...overrides,
  };
}

describe('AssignmentListComponent', () => {
  let component: AssignmentListComponent;
  let fixture: ComponentFixture<AssignmentListComponent>;
  let workServiceSpy: jasmine.SpyObj<WorkService>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;
  let oauthServiceSpy: jasmine.SpyObj<OAuthWrapperService>;
  let dialogSpy: jasmine.SpyObj<MatDialog>;
  let assignUpdateSubject: Subject<{ assignments: any[]; quizzes: any[] }>;

  beforeEach(async () => {
    assignUpdateSubject = new Subject();

    workServiceSpy = jasmine.createSpyObj('WorkService', [
      'getAssignmentList',
      'getAssignUpdateListener',
    ]);
    courseServiceSpy = jasmine.createSpyObj('CourseService', [
      'exchangeIdent',
      'grabCoursePerms',
    ]);
    oauthServiceSpy = jasmine.createSpyObj(
      'OAuthWrapperService',
      [],
      { userRole: 'student' }
    );
    dialogSpy = jasmine.createSpyObj('MatDialog', ['open']);

    workServiceSpy.getAssignUpdateListener.and.returnValue(
      assignUpdateSubject.asObservable()
    );
    courseServiceSpy.exchangeIdent.and.returnValue('course123');
    courseServiceSpy.grabCoursePerms.and.returnValue({
      course123: { isInstructor: false },
    });

    await TestBed.configureTestingModule({
      declarations: [AssignmentListComponent],
      imports: [CommonModule, MockTranslatePipe],
      providers: [
        { provide: WorkService, useValue: workServiceSpy },
        { provide: CourseService, useValue: courseServiceSpy },
        { provide: OAuthWrapperService, useValue: oauthServiceSpy },
        { provide: MatDialog, useValue: dialogSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            parent: {
              paramMap: of({
                get: (k: string) => (k === 'id' ? 'course-ident-1' : null),
              }),
            },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AssignmentListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should resolve course id and request assignments on init', () => {
    expect(component.courseIdent).toBe('course-ident-1');
    expect(courseServiceSpy.exchangeIdent).toHaveBeenCalledWith('course-ident-1');
    expect(courseServiceSpy.grabCoursePerms).toHaveBeenCalled();
    expect(component.isInstructor).toBeFalse();
    expect(workServiceSpy.getAssignmentList).toHaveBeenCalledWith('course123');
  });

  it('should place future assignments in activeAssignments', () => {
    assignUpdateSubject.next({
      assignments: [makeAssignment({ dueDate: FUTURE_DATE })],
      quizzes: [],
    });

    expect(component.activeAssignments.length).toBe(1);
    expect(component.overdue.length).toBe(0);
    expect(component.pastAssignments.length).toBe(0);
  });

  it('should place past unsubmitted assignments in overdue for students', () => {
    assignUpdateSubject.next({
      assignments: [makeAssignment({ dueDate: PAST_DATE, submitted: false })],
      quizzes: [],
    });

    expect(component.overdue.length).toBe(1);
    expect(component.activeAssignments.length).toBe(0);
    expect(component.pastAssignments.length).toBe(0);
  });

  it('should place past assignments in pastAssignments for instructor role', () => {
    Object.defineProperty(oauthServiceSpy, 'userRole', { get: () => 'instructor' });
    component.ngOnInit();

    assignUpdateSubject.next({
      assignments: [makeAssignment({ dueDate: PAST_DATE, submitted: false })],
      quizzes: [],
    });

    expect(component.pastAssignments.length).toBe(1);
    expect(component.overdue.length).toBe(0);
  });

  it('should reset categories on each new assignment emission', () => {
    assignUpdateSubject.next({
      assignments: [makeAssignment({ dueDate: FUTURE_DATE })],
      quizzes: [],
    });
    expect(component.activeAssignments.length).toBe(1);

    assignUpdateSubject.next({
      assignments: [makeAssignment({ dueDate: PAST_DATE, submitted: false })],
      quizzes: [],
    });

    expect(component.activeAssignments.length).toBe(0);
    expect(component.overdue.length).toBe(1);
  });

  it('openCreateDialog should refresh assignment list when dialog returns a value', () => {
    dialogSpy.open.and.returnValue({
      afterClosed: () => of('New Assignment'),
    } as any);
    workServiceSpy.getAssignmentList.calls.reset();

    component.openCreateDialog();

    expect(dialogSpy.open).toHaveBeenCalledWith(
      CreateAssignmentComponent,
      jasmine.objectContaining({
        data: { courseId: 'course123', type: 'submission' },
        width: '400px',
      })
    );
    expect(workServiceSpy.getAssignmentList).toHaveBeenCalledWith('course123');
  });

  it('openCreateDialog should not refresh assignment list when dialog is cancelled', () => {
    dialogSpy.open.and.returnValue({ afterClosed: () => of(null) } as any);
    workServiceSpy.getAssignmentList.calls.reset();

    component.openCreateDialog();

    expect(workServiceSpy.getAssignmentList).not.toHaveBeenCalled();
  });
});
