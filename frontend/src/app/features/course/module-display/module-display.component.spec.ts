import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModuleDisplayComponent } from './module-display.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { CommonModule } from '@angular/common';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { ModuleService } from '../../../core/services/module.service';
import { CourseService } from '../../../core/services/course.service';
import { WorkService } from '../../../core/services/work.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

describe('ModuleDisplayComponent', () => {
  let component: ModuleDisplayComponent;
  let fixture: ComponentFixture<ModuleDisplayComponent>;
  let moduleServiceSpy: jasmine.SpyObj<ModuleService>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;
  let workServiceSpy: jasmine.SpyObj<WorkService>;
  let oauthServiceSpy: jasmine.SpyObj<OAuthWrapperService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let moduleUpdateSubject: Subject<{ mod: any; isInstructor: boolean; isOwner: boolean }>;

  beforeEach(async () => {
    moduleUpdateSubject = new Subject();

    moduleServiceSpy = jasmine.createSpyObj('ModuleService', [
      'getModule',
      'getModuleUpdateListener',
      'updateContent',
    ]);
    courseServiceSpy = jasmine.createSpyObj('CourseService', [
      'exchangeIdent',
      'getCourses',
      'grabCoursePerms',
    ]);
    workServiceSpy = jasmine.createSpyObj('WorkService', ['getFileURL']);
    oauthServiceSpy = jasmine.createSpyObj(
      'OAuthWrapperService',
      [],
      { userRole: 'student', token: 'mock-token' }
    );
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    moduleServiceSpy.getModuleUpdateListener.and.returnValue(
      moduleUpdateSubject.asObservable()
    );
    moduleServiceSpy.updateContent.and.returnValue(of({ message: 'ok' }));
    courseServiceSpy.exchangeIdent.and.returnValue('course123');
    courseServiceSpy.grabCoursePerms.and.returnValue({
      course123: { isInstructor: false, isOwner: false },
    });
    workServiceSpy.getFileURL.and.returnValue(of('http://example.com/file.pdf'));

    await TestBed.configureTestingModule({
      declarations: [ModuleDisplayComponent],
      imports: [CommonModule, HttpClientTestingModule, MockTranslatePipe],
      providers: [
        { provide: ModuleService, useValue: moduleServiceSpy },
        { provide: CourseService, useValue: courseServiceSpy },
        { provide: WorkService, useValue: workServiceSpy },
        { provide: OAuthWrapperService, useValue: oauthServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            parent: {
              paramMap: of({
                get: (k: string) => {
                  if (k === 'id') return 'course-ident-1';
                  if (k === 'modId') return 'mod-1';
                  return null;
                },
              }),
            },
            paramMap: of({
              get: (k: string) => {
                if (k === 'id') return 'fallback-ident';
                if (k === 'modId') return 'fallback-mod';
                return null;
              },
            }),
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ModuleDisplayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should resolve ids and request module on init', () => {
    expect(courseServiceSpy.exchangeIdent).toHaveBeenCalledWith('course-ident-1');
    expect(courseServiceSpy.getCourses).toHaveBeenCalled();
    expect(moduleServiceSpy.getModule).toHaveBeenCalledWith('course123', 'mod-1');
  });

  it('should decode module content and map file urls from update listener', () => {
    const encoded = btoa('Module markdown content');

    moduleUpdateSubject.next({
      mod: {
        _id: 'real-mod-1',
        pageContent: encoded,
        files: [{ _id: 'file-1' }],
        course: 'course123',
      },
      isInstructor: false,
      isOwner: false,
    });

    expect(component.realModId).toBe('real-mod-1');
    expect(component.markdownContent).toBe('Module markdown content');
    expect(component.markdownPreview).toBe('Module markdown content');
    expect(component.currentSendValue).toBe(encoded);
    expect(workServiceSpy.getFileURL).toHaveBeenCalledWith('file-1');
    expect(component.moduleFiles[0].key).toBe('http://example.com/file.pdf');
    expect(component.isInstructor).toBeFalse();
    expect(component.isOwner).toBeFalse();
  });

  it('onEditorChange should update preview, encoded value, and saveUnlocked', () => {
    component.markdownContent = 'original';

    component.onEditorChange({ target: { value: 'updated' } });

    expect(component.markdownPreview).toBe('updated');
    expect(component.currentSendValue).toBe(btoa('updated'));
    expect(component.saveUnlocked).toBeTrue();
  });

  it('saveModule should call updateContent and lock save on success', () => {
    component.currentSendValue = btoa('new content');
    component.realModId = 'real-mod-1';
    component.saveUnlocked = true;

    component.saveModule();

    expect(moduleServiceSpy.updateContent).toHaveBeenCalledWith(
      { pageContent: component.currentSendValue },
      'real-mod-1'
    );
    expect(component.saveUnlocked).toBeFalse();
  });

  it('addFiles should only keep pdf files', () => {
    const pdf = new File(['x'], 'doc.pdf', { type: 'application/pdf' });
    const txt = new File(['x'], 'notes.txt', { type: 'text/plain' });

    component.addFiles([pdf, txt]);

    expect(component.files.length).toBe(1);
    expect(component.files[0].file.name).toBe('doc.pdf');
  });

  it('removeFile should remove an item by index', () => {
    const pdf1 = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    const pdf2 = new File(['x'], 'b.pdf', { type: 'application/pdf' });
    component.addFiles([pdf1, pdf2]);

    component.removeFile(0);

    expect(component.files.length).toBe(1);
    expect(component.files[0].file.name).toBe('b.pdf');
  });

  it('uploadAll should enable uploading and start sequential upload', () => {
    spyOn(component, 'uploadSequential');

    component.uploadAll();

    expect(component.uploading).toBeTrue();
    expect(component.uploadSequential).toHaveBeenCalledWith(0);
  });

  it('uploadSequential should stop when index exceeds file count', () => {
    component.uploading = true;
    component.files = [];

    component.uploadSequential(0);

    expect(component.uploading).toBeFalse();
  });

  it('onDragOver and onDragLeave should toggle dragging state', () => {
    const e = { preventDefault: jasmine.createSpy() } as any;

    component.onDragOver(e);
    expect(component.isDragging).toBeTrue();

    component.onDragLeave(e);
    expect(component.isDragging).toBeFalse();
  });

  it('onDrop should pass dropped files to addFiles', () => {
    spyOn(component, 'addFiles');
    const pdf = new File(['x'], 'drop.pdf', { type: 'application/pdf' });
    const event = {
      preventDefault: jasmine.createSpy(),
      dataTransfer: { files: [pdf] },
    } as any;

    component.onDrop(event);

    expect(component.isDragging).toBeFalse();
    expect(component.addFiles).toHaveBeenCalledWith([pdf]);
  });

  it('onFileSelected should pass selected files and clear input value', () => {
    spyOn(component, 'addFiles');
    const pdf = new File(['x'], 'selected.pdf', { type: 'application/pdf' });
    const input = { files: [pdf], value: 'selected.pdf' } as any;

    component.onFileSelected({ target: input } as any);

    expect(component.addFiles).toHaveBeenCalledWith([pdf]);
    expect(input.value).toBe('');
  });

  it('openURL should open a new tab', () => {
    const openSpy = spyOn(window, 'open');

    component.openURL('http://example.com');

    expect(openSpy).toHaveBeenCalledWith('http://example.com', '_blank');
  });
});
