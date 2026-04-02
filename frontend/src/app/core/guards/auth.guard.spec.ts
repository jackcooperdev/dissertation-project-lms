import { TestBed } from '@angular/core/testing';
import { AuthGuard } from './auth.guard';
import { OAuthWrapperService } from '../services/oauth.service';
import { Router, UrlTree } from '@angular/router';

describe('AuthGuard', () => {
  let guard: AuthGuard;

  let oauthSpy: jasmine.SpyObj<OAuthWrapperService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    oauthSpy = jasmine.createSpyObj('OAuthWrapperService', [
      'isLoggedIn',
      'login'
    ], {
      userRole: null
    });

    routerSpy = jasmine.createSpyObj('Router', ['createUrlTree']);

    TestBed.configureTestingModule({
      providers: [
        AuthGuard,
        { provide: OAuthWrapperService, useValue: oauthSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    guard = TestBed.inject(AuthGuard);
  });

  it('should allow access when user is logged in and verified', () => {
    oauthSpy.isLoggedIn.and.returnValue(true);
    Object.defineProperty(oauthSpy, 'userRole', { value: 'student' });

    const result = guard.canActivate();

    expect(result).toBeTrue();
  });

  it('should redirect to /verify if user is unverified', () => {
    oauthSpy.isLoggedIn.and.returnValue(true);
    Object.defineProperty(oauthSpy, 'userRole', { value: 'unverified' });

    const mockTree = {} as UrlTree;
    routerSpy.createUrlTree.and.returnValue(mockTree);

    const result = guard.canActivate();

    expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/verify']);
    expect(result).toBe(mockTree);
  });

  it('should block access and trigger login when not authenticated', () => {
    oauthSpy.isLoggedIn.and.returnValue(false);

    const result = guard.canActivate();

    expect(oauthSpy.login).toHaveBeenCalled();
    expect(result).toBeFalse();
  });

});
