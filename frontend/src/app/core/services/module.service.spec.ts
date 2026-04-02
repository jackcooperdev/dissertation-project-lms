import { TestBed } from '@angular/core/testing';
import { ModuleService } from './module.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

describe('ModuleService', () => {
  let service: ModuleService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ModuleService]
    });

    service = TestBed.inject(ModuleService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch a single module and emit update', () => {
    const mockModule = { id: 'mod1', name: 'Test Module' };
    let emitted: any;

    service.getModuleUpdateListener().subscribe(data => {
      emitted = data.mod;
    });

    service.getModule('course1', 'mod1');

    const req = httpMock.expectOne(
      'http://localhost:8080/api/courses/module/course1?specPage=mod1'
    );
    expect(req.request.method).toBe('GET');

    req.flush({ found: mockModule });

    expect(emitted).toEqual(mockModule);
  });

  it('should fetch module list and emit update', () => {
    const mockModules = [
      { id: '1' },
      { id: '2' }
    ];

    let emitted: any;

    service.getModulesUpdateListener().subscribe(data => {
      emitted = data.mods;
    });

    service.getModules('course1');

    const req = httpMock.expectOne(
      'http://localhost:8080/api/courses/module/course1'
    );
    expect(req.request.method).toBe('GET');

    req.flush({ cats: mockModules });

    expect(emitted.length).toBe(2);
    expect(emitted).toEqual(mockModules);
  });

  it('should POST category creation', () => {
    const body = { name: 'New Category' };

    service.createCat(body).subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/courses/module/category');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);

    req.flush({ success: true });
  });

  it('should POST module creation', () => {
    const body = { title: 'New Module' };

    service.createMod(body).subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/courses/module');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);

    req.flush({ success: true });
  });

  it('should PUT updated module content', () => {
    const body = { content: 'Updated' };

    service.updateContent(body, 'mod1').subscribe();

    const req = httpMock.expectOne(
      'http://localhost:8080/api/courses/module/mod1/content'
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);

    req.flush({ success: true });
  });

  it('should handle 401 error correctly', () => {
    let errorResponse: any;

    service.createMod({}).subscribe({
      next: () => fail('should fail'),
      error: err => errorResponse = err
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/module');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(errorResponse.message).toBe('Incorrect email or password');
  });

  it('should handle network error correctly', () => {
    let errorResponse: any;

    service.createCat({}).subscribe({
      next: () => fail('should fail'),
      error: err => errorResponse = err
    });

    const req = httpMock.expectOne('http://localhost:8080/api/courses/module/category');
    req.error(new ProgressEvent('error'));

    expect(errorResponse.message).toBe('Unable to reach server');
  });

  it('should return backend error message if provided', () => {
    let errorResponse: any;

    service.updateContent({}, 'mod1').subscribe({
      next: () => fail('should fail'),
      error: err => errorResponse = err
    });

    const req = httpMock.expectOne(
      'http://localhost:8080/api/courses/module/mod1/content'
    );
    req.flush({ message: 'Custom error' }, { status: 400, statusText: 'Bad Request' });

    expect(errorResponse.message).toBe('Custom error');
  });

});
