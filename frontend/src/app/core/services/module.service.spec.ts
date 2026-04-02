// noinspection JSDeprecatedSymbols

import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';
import { ModuleService } from './module.service';
import { Router } from '@angular/router';

describe('ModuleService', () => {
  let service: ModuleService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        ModuleService,
        { provide: Router, useValue: {} } // Router not used directly
      ]
    });

    service = TestBed.inject(ModuleService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // ----------------------------------
  // getModule()
  // ----------------------------------
  it('should fetch a single module and emit update', () => {
    const courseId = 'course-1';
    const moduleId = 'mod-1';

    let emittedModule: any;

    service.getModuleUpdateListener().subscribe(data => {
      emittedModule = data.mod;
    });

    service.getModule(courseId, moduleId);

    const req = httpMock.expectOne(
      `http://localhost:8080/api/courses/module/${courseId}?specPage=${moduleId}`
    );
    expect(req.request.method).toBe('GET');

    req.flush({
      found: { _id: moduleId, title: 'Intro' }
    });

    expect(emittedModule).toEqual({ _id: moduleId, title: 'Intro' });
  });

  // ----------------------------------
  // getModules()
  // ----------------------------------
  it('should fetch modules list and emit update', () => {
    const courseId = 'course-1';

    let emittedModules: any[] | undefined;

    service.getModulesUpdateListener().subscribe(data => {
      emittedModules = data.mods;
    });

    service.getModules(courseId);

    const req = httpMock.expectOne(
      `http://localhost:8080/api/courses/module/${courseId}`
    );
    expect(req.request.method).toBe('GET');

    req.flush({
      cats: [
        { categoryInfo: { title: 'Week 1' }, modules: [] }
      ]
    });

    expect(emittedModules).toEqual([
      { categoryInfo: { title: 'Week 1' }, modules: [] }
    ]);
  });

  // ----------------------------------
  // createCat()
  // ----------------------------------
  it('should POST a new category', () => {
    const payload = { course: 'course-1', title: 'New Category' };

    service.createCat(payload).subscribe(res => {
      expect(res.ok).toBeTrue();
    });

    const req = httpMock.expectOne(
      'http://localhost:8080/api/courses/module/category'
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush({ ok: true });
  });

  it('should map network error on createCat', () => {
    service.createCat({}).subscribe({
      error: err => {
        expect(err.message).toBe('Unable to reach server');
      }
    });

    const req = httpMock.expectOne(
      'http://localhost:8080/api/courses/module/category'
    );
    req.error(new ProgressEvent('error'));
  });

  // ----------------------------------
  // createMod()
  // ----------------------------------
  it('should POST a new module', () => {
    const payload = {
      title: 'Lesson',
      course: 'course-1',
      category: 'cat-1'
    };

    service.createMod(payload).subscribe(res => {
      expect(res.created).toBeTrue();
    });

    const req = httpMock.expectOne(
      'http://localhost:8080/api/courses/module'
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush({ created: true });
  });

  // ----------------------------------
  // updateContent()
  // ----------------------------------
  it('should PUT module content update', () => {
    const body = { pageContent: 'Updated content' };
    const moduleId = 'mod-1';

    service.updateContent(body, moduleId).subscribe(res => {
      expect(res.saved).toBeTrue();
    });

    const req = httpMock.expectOne(
      `http://localhost:8080/api/courses/module/${moduleId}/content`
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);

    req.flush({ saved: true });
  });
});
