import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LoginComponent } from './login.component';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { OAuthWrapperService } from '../../../core/services/oauth.service';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let httpMock: HttpTestingController;
  let routerSpy: jasmine.SpyObj<Router>;

  const mockRoute = {
    snapshot: { queryParamMap: { get: (_: string) => null } }
  };

  beforeEach(async () => {
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    routerSpy.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      declarations: [LoginComponent],
      imports: [HttpClientTestingModule, ReactiveFormsModule, MockTranslatePipe],
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: OAuthWrapperService, useValue: {} },
        { provide: ActivatedRoute, useValue: mockRoute },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());


  it('should create', () => {
    expect(component).toBeTruthy();
  });


  it('email should be invalid when empty', () => {
    component.email.setValue('');
    expect(component.email.hasError('required')).toBeTrue();
  });

  it('email should be invalid for bad format', () => {
    component.email.setValue('notanemail');
    expect(component.email.hasError('email')).toBeTrue();
  });

  it('email should be valid for a correct address', () => {
    component.email.setValue('user@example.com');
    expect(component.email.valid).toBeTrue();
  });

  it('pass should be invalid when empty', () => {
    component.pass.setValue('');
    expect(component.pass.hasError('required')).toBeTrue();
  });

  it('pass should be valid when non-empty', () => {
    component.pass.setValue('secret123');
    expect(component.pass.valid).toBeTrue();
  });


  it('should set required message when email is empty', () => {
    component.email.setValue('');
    component.updateErrorMessage();
    expect(component.errorMessage()).toBe('You must enter a value');
  });

  it('should set invalid format message for bad email', () => {
    component.email.setValue('bad');
    component.updateErrorMessage();
    expect(component.errorMessage()).toBe('Not a valid email');
  });

  it('should clear errorMessage for valid email', () => {
    component.email.setValue('ok@ok.com');
    component.updateErrorMessage();
    expect(component.errorMessage()).toBe('');
  });


  it('should set required message when password is empty', () => {
    component.pass.setValue('');
    component.updatePassMessage();
    expect(component.passErrorMessage()).toBe('You must enter a password');
  });

  it('should clear passErrorMessage when password has a value', () => {
    component.pass.setValue('hunter2');
    component.updatePassMessage();
    expect(component.passErrorMessage()).toBe('');
  });


  it('submit should POST credentials to the login endpoint', () => {
    component.email.setValue('user@example.com');
    component.pass.setValue('password123');

    component.submit();

    const req = httpMock.expectOne('http://localhost:8080/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'user@example.com', password: 'password123' });
    req.flush({});
  });

  it('submit should navigate to /dashboard on success when no redirect param', () => {
    component.email.setValue('user@example.com');
    component.pass.setValue('password123');

    component.submit();
    httpMock.expectOne('http://localhost:8080/api/auth/login').flush({});

    expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('submit should not navigate to /dashboard when redirect param is set', () => {
    // @ts-ignore
    mockRoute.snapshot.queryParamMap.get = (key: string) => key === 'redirect' ? '/callback' : null;

    component.email.setValue('user@example.com');
    component.pass.setValue('password123');
    component.submit();

    httpMock.expectOne('http://localhost:8080/api/auth/login')
      .flush('', { status: 500, statusText: 'Server Error' });

    expect(routerSpy.navigate).not.toHaveBeenCalled();

    mockRoute.snapshot.queryParamMap.get = (_: string) => null;
  });

  it('submit should not throw on HTTP error', () => {
    component.email.setValue('user@example.com');
    component.pass.setValue('password123');

    expect(() => {
      component.submit();
      httpMock.expectOne('http://localhost:8080/api/auth/login')
        .flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
    }).not.toThrow();
  });
});
