import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegisterComponent } from './register.component';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { of, throwError } from 'rxjs';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let oauthSpy: jasmine.SpyObj<OAuthWrapperService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    oauthSpy = jasmine.createSpyObj('OAuthWrapperService', ['register', 'login']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    oauthSpy.register.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      declarations: [RegisterComponent],
      imports: [ReactiveFormsModule, MockTranslatePipe],
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: OAuthWrapperService, useValue: oauthSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });


  // =========================
  // CREATION
  // =========================
  it('should create', () => {
    expect(component).toBeTruthy();
  });


  // =========================
  // FORM CONTROLS
  // =========================
  it('name should be invalid when empty', () => {
    component.name.setValue('');
    expect(component.name.hasError('required')).toBeTrue();
  });

  it('email should be invalid for bad format', () => {
    component.email.setValue('bademail');
    expect(component.email.hasError('email')).toBeTrue();
  });

  it('password should be invalid when shorter than 8 characters', () => {
    component.password.setValue('short');
    expect(component.password.hasError('minlength')).toBeTrue();
  });

  it('password should be valid when at least 8 characters', () => {
    component.password.setValue('validpass');
    expect(component.password.valid).toBeTrue();
  });

  it('confirmPassword should be invalid when empty', () => {
    component.confirmPassword.setValue('');
    expect(component.confirmPassword.hasError('required')).toBeTrue();
  });


  // =========================
  // passwordMismatch GETTER
  // =========================
  it('passwordMismatch should be false when passwords match', () => {
    component.password.setValue('password1');
    component.confirmPassword.setValue('password1');
    expect(component.passwordMismatch).toBeFalse();
  });

  it('passwordMismatch should be true when passwords differ', () => {
    component.password.setValue('password1');
    component.confirmPassword.setValue('different');
    expect(component.passwordMismatch).toBeTrue();
  });

  it('passwordMismatch should be falsy when either field is empty', () => {
    component.password.setValue('password1');
    component.confirmPassword.setValue('');
    // getter uses <boolean> which is a compile-time cast only; at runtime the
    // short-circuit returns '' (falsy) not strict false
    expect(component.passwordMismatch).toBeFalsy();
  });


  // =========================
  // submit — invalid form guards
  // =========================
  it('submit should not call register when name is invalid', () => {
    component.name.setValue('');
    component.email.setValue('user@example.com');
    component.password.setValue('validpass');
    component.confirmPassword.setValue('validpass');

    component.submit();

    expect(oauthSpy.register).not.toHaveBeenCalled();
  });

  it('submit should not call register when email is invalid', () => {
    component.name.setValue('Alice');
    component.email.setValue('bad');
    component.password.setValue('validpass');
    component.confirmPassword.setValue('validpass');

    component.submit();

    expect(oauthSpy.register).not.toHaveBeenCalled();
  });

  it('submit should not call register when passwords mismatch', () => {
    component.name.setValue('Alice');
    component.email.setValue('alice@example.com');
    component.password.setValue('password1');
    component.confirmPassword.setValue('password2');

    component.submit();

    expect(oauthSpy.register).not.toHaveBeenCalled();
  });


  // =========================
  // submit — success
  // =========================
  it('submit should call register with correct payload on valid form', () => {
    component.name.setValue('Alice');
    component.email.setValue('alice@example.com');
    component.password.setValue('validpass');
    component.confirmPassword.setValue('validpass');

    component.submit();

    expect(oauthSpy.register).toHaveBeenCalledWith({
      email: 'alice@example.com',
      name: 'Alice',
      password: 'validpass',
    });
  });

  it('submit should call auth.login() after successful registration', () => {
    component.name.setValue('Alice');
    component.email.setValue('alice@example.com');
    component.password.setValue('validpass');
    component.confirmPassword.setValue('validpass');

    component.submit();

    expect(oauthSpy.login).toHaveBeenCalled();
  });

  it('submit should clear error before attempting registration', () => {
    component.error = 'previous error';
    component.name.setValue('Alice');
    component.email.setValue('alice@example.com');
    component.password.setValue('validpass');
    component.confirmPassword.setValue('validpass');

    component.submit();

    expect(component.error).toBeNull();
  });


  // =========================
  // submit — error
  // =========================
  it('submit should set error message on registration failure', () => {
    oauthSpy.register.and.returnValue(throwError(() => new Error('Email already in use')));

    component.name.setValue('Alice');
    component.email.setValue('alice@example.com');
    component.password.setValue('validpass');
    component.confirmPassword.setValue('validpass');

    component.submit();

    expect(component.error).toBe('Email already in use');
  });
});
