import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CourseScreenComponent } from './course-screen.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { CourseService } from '../../../core/services/course.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('CourseScreenComponent', () => {
  let component: CourseScreenComponent;
  let fixture: ComponentFixture<CourseScreenComponent>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;
  let oauthServiceSpy: jasmine.SpyObj<OAuthWrapperService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    courseServiceSpy = jasmine.createSpyObj('CourseService', ['getCourses']);
    oauthServiceSpy = jasmine.createSpyObj('OAuthWrapperService', [], { app_name: 'CSC3002 LMS' });
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      declarations: [CourseScreenComponent],
      imports: [CommonModule, MockTranslatePipe],
      providers: [
        { provide: CourseService, useValue: courseServiceSpy },
        { provide: OAuthWrapperService, useValue: oauthServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            firstChild: {
              url: of([{ path: 'modules' }]),
            },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CourseScreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should read child route segment and set selectedIndex', () => {
    expect(component.selectedIndex).toBe(1);
  });

  it('should default selectedIndex to 0 for unknown route segment', () => {
    const route = TestBed.inject(ActivatedRoute) as any;
    route.firstChild.url = of([{ path: 'unknown' }]);

    component.ngOnInit();

    expect(component.selectedIndex).toBe(0);
  });

  it('should set courseName from OAuth service', () => {
    expect(component.courseName).toBe('CSC3002 LMS');
  });

  it('should call getCourses on init', () => {
    expect(courseServiceSpy.getCourses).toHaveBeenCalled();
  });
});
