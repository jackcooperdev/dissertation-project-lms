import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuizListComponent } from './quiz-list.component';
import { ActivatedRoute } from '@angular/router';
import { of, Subject } from 'rxjs';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkService } from '../../../core/services/work.service';
import { CourseService } from '../../../core/services/course.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { MatDialog } from '@angular/material/dialog';
import { CreateAssignmentComponent } from '../create-assignment/create-assignment.component';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

const PAST_DATE = new Date(Date.now() - 86400000).toISOString();
const FUTURE_DATE = new Date(Date.now() + 86400000).toISOString();

function makeQuiz(overrides: any = {}) {
  return {
    _id: 'quiz1',
    title: 'Test Quiz',
    dueDate: FUTURE_DATE,
    submitted: false,
    ...overrides,
  };
}

describe('QuizListComponent', () => {
  let component: QuizListComponent;
  let fixture: ComponentFixture<QuizListComponent>;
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
      declarations: [QuizListComponent],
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

    fixture = TestBed.createComponent(QuizListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should read courseIdent from parent route and call getAssignmentList', () => {
    expect(component.courseIdent).toBe('course-ident-1');
    expect(courseServiceSpy.exchangeIdent).toHaveBeenCalledWith('course-ident-1');
    expect(courseServiceSpy.grabCoursePerms).toHaveBeenCalled();
    expect(component.isInstructor).toBeFalse();
    expect(workServiceSpy.getAssignmentList).toHaveBeenCalledWith('course123');
  });

  it('should subscribe to getAssignUpdateListener on init', () => {
    expect(workServiceSpy.getAssignUpdateListener).toHaveBeenCalled();
  });

  it('should place a future quiz in activeAssignments', () => {
    assignUpdateSubject.next({
      assignments: [],
      quizzes: [makeQuiz({ dueDate: FUTURE_DATE })],
    });

    expect(component.activeAssignments.length).toBe(1);
    expect(component.overdue.length).toBe(0);
    expect(component.pastAssignments.length).toBe(0);
  });

  it('should place multiple future quizzes in activeAssignments', () => {
    assignUpdateSubject.next({
      assignments: [],
      quizzes: [
        makeQuiz({ _id: 'q1', dueDate: FUTURE_DATE }),
        makeQuiz({ _id: 'q2', dueDate: FUTURE_DATE }),
      ],
    });

    expect(component.activeAssignments.length).toBe(2);
  });

  it('should place a past unsubmitted quiz in overdue for a student', () => {
    assignUpdateSubject.next({
      assignments: [],
      quizzes: [makeQuiz({ dueDate: PAST_DATE, submitted: false })],
    });

    expect(component.overdue.length).toBe(1);
    expect(component.activeAssignments.length).toBe(0);
    expect(component.pastAssignments.length).toBe(0);
  });

  it('should place a past submitted quiz in pastAssignments for a student', () => {
    assignUpdateSubject.next({
      assignments: [],
      quizzes: [makeQuiz({ dueDate: PAST_DATE, submitted: true })],
    });

    expect(component.pastAssignments.length).toBe(1);
    expect(component.overdue.length).toBe(0);
  });

  it('should place past unsubmitted quizzes in pastAssignments for instructor', () => {
    Object.defineProperty(oauthServiceSpy, 'userRole', { get: () => 'instructor' });

    component.ngOnInit();

    assignUpdateSubject.next({
      assignments: [],
      quizzes: [makeQuiz({ dueDate: PAST_DATE, submitted: false })],
    });

    expect(component.pastAssignments.length).toBe(1);
    expect(component.overdue.length).toBe(0);
  });

  it('should reset categories on each new emission', () => {
    assignUpdateSubject.next({
      assignments: [],
      quizzes: [makeQuiz({ dueDate: FUTURE_DATE })],
    });
    expect(component.activeAssignments.length).toBe(1);

    assignUpdateSubject.next({
      assignments: [],
      quizzes: [makeQuiz({ dueDate: PAST_DATE, submitted: false })],
    });

    expect(component.activeAssignments.length).toBe(0);
    expect(component.overdue.length).toBe(1);
  });

  it('should handle an empty quiz list', () => {
    assignUpdateSubject.next({ assignments: [], quizzes: [] });

    expect(component.assignments.length).toBe(0);
    expect(component.activeAssignments.length).toBe(0);
    expect(component.overdue.length).toBe(0);
    expect(component.pastAssignments.length).toBe(0);
  });

  it('should correctly categorise a mixed list', () => {
    assignUpdateSubject.next({
      assignments: [],
      quizzes: [
        makeQuiz({ _id: 'q1', dueDate: FUTURE_DATE }),
        makeQuiz({ _id: 'q2', dueDate: PAST_DATE, submitted: false }),
        makeQuiz({ _id: 'q3', dueDate: PAST_DATE, submitted: true }),
      ],
    });

    expect(component.activeAssignments.length).toBe(1);
    expect(component.overdue.length).toBe(1);
    expect(component.pastAssignments.length).toBe(1);
  });

  it('openCreateDialog should open dialog with correct config', () => {
    const dialogRefMock = { afterClosed: () => of(null) };
    dialogSpy.open.and.returnValue(dialogRefMock as any);

    component.openCreateDialog();

    expect(dialogSpy.open).toHaveBeenCalledWith(
      jasmine.any(Function),
      jasmine.objectContaining({
        data: { courseId: 'course123', type: 'quiz' },
        width: '400px',
      })
    );
  });

  it('openCreateDialog should refresh assignment list when dialog returns a value', () => {
    const dialogRefMock = { afterClosed: () => of('New Quiz') };
    dialogSpy.open.and.returnValue(dialogRefMock as any);
    workServiceSpy.getAssignmentList.calls.reset();

    component.openCreateDialog();

    expect(workServiceSpy.getAssignmentList).toHaveBeenCalledWith('course123');
  });

  it('openCreateDialog should not refresh assignment list when dialog is cancelled', () => {
    const dialogRefMock = { afterClosed: () => of(null) };
    dialogSpy.open.and.returnValue(dialogRefMock as any);
    workServiceSpy.getAssignmentList.calls.reset();

    component.openCreateDialog();

    expect(workServiceSpy.getAssignmentList).not.toHaveBeenCalled();
  });
});
