import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ManageCourseComponent } from './manage-course.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { CourseService } from '../../../core/services/course.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { TranslateService } from '@ngx-translate/core';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

const MOCK_STUDENTS = [
  { _id: 's1', email: 'alice@test.com', name: 'Alice' },
  { _id: 's2', email: 'bob@test.com', name: 'Bob' },
];

const MOCK_INSTRUCTORS = [
  { _id: 'i1', email: 'prof@test.com', name: 'Prof Smith' },
];

const MOCK_PARENT_PARAM_MAP = {
  get: (key: string) => (key === 'id' ? 'course-ident-1' : null),
};

describe('ManageCourseComponent', () => {
  let component: ManageCourseComponent;
  let fixture: ComponentFixture<ManageCourseComponent>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;
  let oauthServiceSpy: jasmine.SpyObj<OAuthWrapperService>;
  let translateServiceSpy: jasmine.SpyObj<TranslateService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    courseServiceSpy = jasmine.createSpyObj('CourseService', [
      'getCourseData',
      'exchangeIdent',
      'grabCoursePerms',
      'updateNotifications',
    ]);
    oauthServiceSpy = jasmine.createSpyObj(
      'OAuthWrapperService',
      [],
      { userRole: 'student' }
    );
    translateServiceSpy = jasmine.createSpyObj('TranslateService', ['instant']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    courseServiceSpy.exchangeIdent.and.returnValue('course123');
    courseServiceSpy.grabCoursePerms.and.returnValue({
      course123: { isInstructor: true, isAdmin: false },
    });
    courseServiceSpy.getCourseData.and.returnValue(
      of({
        students: MOCK_STUDENTS,
        instructors: MOCK_INSTRUCTORS,
        notifs: {
          submissions: false,
          submissions_marked: false,
          assignments: false,
          modules: false,
        },
      })
    );
    courseServiceSpy.updateNotifications.and.returnValue(of({}));
    translateServiceSpy.instant.and.returnValue('Are you sure?');

    await TestBed.configureTestingModule({
      declarations: [ManageCourseComponent],
      imports: [MockTranslatePipe],
      providers: [
        { provide: CourseService, useValue: courseServiceSpy },
        { provide: OAuthWrapperService, useValue: oauthServiceSpy },
        { provide: TranslateService, useValue: translateServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            parent: { paramMap: of(MOCK_PARENT_PARAM_MAP) },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ManageCourseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should read courseIdent from parent route on init', () => {
    expect(component.courseIdent).toBe('course-ident-1');
  });

  it('should exchange courseIdent for courseId on init', () => {
    expect(courseServiceSpy.exchangeIdent).toHaveBeenCalledWith('course-ident-1');
    expect(component.courseId).toBe('course123');
  });

  it('should load students and instructors from getCourseData', () => {
    expect(courseServiceSpy.getCourseData).toHaveBeenCalledWith('course123');
    expect(component.students).toEqual(MOCK_STUDENTS);
    expect(component.instructors).toEqual(MOCK_INSTRUCTORS);
  });

  it('should set userRole from auth service on init', () => {
    expect(component.userRole).toBe('student');
  });

  it('should set instructor/admin flags from course permissions', () => {
    expect(courseServiceSpy.grabCoursePerms).toHaveBeenCalled();
    expect(component.isInstructor).toBeTrue();
    expect(component.isAdmin).toBeFalse();
  });

  it('should initialise notifications from backend data', () => {
    expect(component.notifications).toEqual({
      submissions: false,
      submissions_marked: false,
      assignments: false,
      modules: false,
    });
  });

  it('should initialise with empty students and instructors before ngOnInit', () => {
    const freshFixture = TestBed.createComponent(ManageCourseComponent);
    const freshComponent = freshFixture.componentInstance;

    expect(freshComponent.students).toEqual([]);
    expect(freshComponent.instructors).toEqual([]);
  });

  it('updateNotifications should call service with current notification state', () => {
    component.notifications.modules = true;

    component.updateNotifications();

    expect(courseServiceSpy.updateNotifications).toHaveBeenCalledWith('course123', component.notifications);
  });

  it('updateNotifications should reflect toggled notification state', () => {
    component.notifications.modules = false;
    component.updateNotifications();
    expect(component.notifications.modules).toBeFalse();
  });

  it('deleteCourse should call translate.instant for the warning message', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.deleteCourse();
    expect(translateServiceSpy.instant).toHaveBeenCalledWith('MANAGE.DELETE_WARNING');
  });

  it('deleteCourse should not proceed when user cancels the confirm dialog', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    expect(() => component.deleteCourse()).not.toThrow();
  });

  it('deleteCourse should proceed when user confirms', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    expect(() => component.deleteCourse()).not.toThrow();
  });
});
