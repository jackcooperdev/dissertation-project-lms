import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModuleListComponent } from './module-list.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { CommonModule } from '@angular/common';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ModuleService } from '../../../core/services/module.service';
import { CourseService } from '../../../core/services/course.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { CreateCatComponent } from '../create-cat/create-cat.component';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe('ModuleListComponent', () => {
  let component: ModuleListComponent;
  let fixture: ComponentFixture<ModuleListComponent>;
  let moduleServiceSpy: jasmine.SpyObj<ModuleService>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;
  let oauthServiceSpy: jasmine.SpyObj<OAuthWrapperService>;
  let dialogSpy: jasmine.SpyObj<MatDialog>;
  let routerSpy: jasmine.SpyObj<Router>;
  let modulesUpdateSubject: Subject<{ mods: any[]; isInstructor: boolean; isOwner: boolean }>;

  beforeEach(async () => {
    modulesUpdateSubject = new Subject();

    moduleServiceSpy = jasmine.createSpyObj('ModuleService', [
      'getModules',
      'getModulesUpdateListener',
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
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    moduleServiceSpy.getModulesUpdateListener.and.returnValue(
      modulesUpdateSubject.asObservable()
    );
    courseServiceSpy.exchangeIdent.and.returnValue('course123');
    courseServiceSpy.grabCoursePerms.and.returnValue({
      course123: { isInstructor: false, isOwner: false },
    });

    await TestBed.configureTestingModule({
      declarations: [ModuleListComponent],
      imports: [CommonModule, HttpClientTestingModule, MockTranslatePipe],
      providers: [
        { provide: ModuleService, useValue: moduleServiceSpy },
        { provide: CourseService, useValue: courseServiceSpy },
        { provide: OAuthWrapperService, useValue: oauthServiceSpy },
        { provide: MatDialog, useValue: dialogSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            parent: {
              paramMap: of({
                get: (k: string) => (k === 'id' ? 'course-ident-1' : null),
              }),
            },
            paramMap: of({
              get: (k: string) => (k === 'id' ? 'fallback-ident' : null),
            }),
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ModuleListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should resolve course id and request modules on init', () => {
    expect(component.courseIdent).toBe('course-ident-1');
    expect(courseServiceSpy.exchangeIdent).toHaveBeenCalledWith('course-ident-1');
    expect(courseServiceSpy.grabCoursePerms).toHaveBeenCalled();
    expect(moduleServiceSpy.getModules).toHaveBeenCalledWith('course123');
  });

  it('should populate module list and userRole from update listener', () => {
    Object.defineProperty(oauthServiceSpy, 'userRole', { get: () => 'instructor' });

    modulesUpdateSubject.next({
      mods: [{ _id: 'm1', categoryInfo: { _id: 'c1', title: 'Week 1' } }],
      isInstructor: false,
      isOwner: false,
    });

    expect(component.module.length).toBe(1);
    expect(component.userRole).toBe('instructor');
    expect(component.isInstructor).toBeFalse();
  });

  it('openCatDialog should refresh modules when dialog returns a value', () => {
    dialogSpy.open.and.returnValue({ afterClosed: () => of('New Category') } as any);
    moduleServiceSpy.getModules.calls.reset();

    component.openCatDialog();

    expect(dialogSpy.open).toHaveBeenCalledWith(
      CreateCatComponent,
      jasmine.objectContaining({
        data: { courseId: 'course123' },
        width: '400px',
      })
    );
    expect(moduleServiceSpy.getModules).toHaveBeenCalledWith('course123');
  });

  it('openCatDialog should not refresh modules when dialog is cancelled', () => {
    dialogSpy.open.and.returnValue({ afterClosed: () => of(null) } as any);
    moduleServiceSpy.getModules.calls.reset();

    component.openCatDialog();

    expect(moduleServiceSpy.getModules).not.toHaveBeenCalled();
  });

  it('openModCreateDialog should pass category list and refresh when confirmed', () => {
    component.module = [
      { categoryInfo: { _id: 'c1', title: 'Week 1' } },
      { categoryInfo: { _id: 'c2', title: 'Week 2' } },
    ];
    dialogSpy.open.and.returnValue({ afterClosed: () => of('New Module') } as any);
    moduleServiceSpy.getModules.calls.reset();

    component.openModCreateDialog();

    expect(dialogSpy.open).toHaveBeenCalledWith(
      CreateCatComponent,
      jasmine.objectContaining({
        data: {
          courseId: 'course123',
          isMod: true,
          cats: [
            { title: 'Week 1', _id: 'c1' },
            { title: 'Week 2', _id: 'c2' },
          ],
        },
        width: '400px',
      })
    );
    expect(moduleServiceSpy.getModules).toHaveBeenCalledWith('course123');
  });
});
