import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CallbackComponent } from './callback.component';
import { Router } from '@angular/router';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { OAuthWrapperService } from '../../../core/services/oauth.service';

describe('CallbackComponent', () => {
  let component: CallbackComponent;
  let fixture: ComponentFixture<CallbackComponent>;
  let oauthSpy: jasmine.SpyObj<OAuthWrapperService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    oauthSpy = jasmine.createSpyObj('OAuthWrapperService', ['init', 'isLoggedIn']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    oauthSpy.init.and.returnValue(Promise.resolve());
    oauthSpy.isLoggedIn.and.returnValue(true);
    routerSpy.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      declarations: [CallbackComponent],
      providers: [
        { provide: OAuthWrapperService, useValue: oauthSpy },
        { provide: Router, useValue: routerSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CallbackComponent);
    component = fixture.componentInstance;
  });


  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start with loading=true and no error', () => {
    expect(component.loading).toBeTrue();
    expect(component.error).toBe('');
  });


  it('should navigate to /dashboard when already logged in', async () => {
    oauthSpy.isLoggedIn.and.returnValue(true);

    await component.ngOnInit();

    expect(oauthSpy.init).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should not set error when login succeeds', async () => {
    oauthSpy.isLoggedIn.and.returnValue(true);

    await component.ngOnInit();

    expect(component.error).toBe('');
  });


  it('should set error and loading=false when not logged in after all retries', async () => {
    oauthSpy.isLoggedIn.and.returnValue(false);

    await component.ngOnInit();

    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Failed to obtain access token');
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  }, 10000);


  it('should set loading=false and error="Login failed" when init() throws', async () => {
    oauthSpy.init.and.returnValue(Promise.reject(new Error('network error')));

    await component.ngOnInit();

    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Login failed');
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });


  it('should navigate to /dashboard after succeeding on a retry', async () => {
    let callCount = 0;
    oauthSpy.isLoggedIn.and.callFake(() => ++callCount >= 3);

    await component.ngOnInit();

    expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard']);
  }, 10000);
});
