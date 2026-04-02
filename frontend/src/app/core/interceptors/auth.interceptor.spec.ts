import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthInterceptor } from './auth.interceptor';
import { OAuthWrapperService } from '../services/oauth.service';

describe('AuthInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  let oauthSpy: jasmine.SpyObj<OAuthWrapperService>;

  beforeEach(() => {
    oauthSpy = jasmine.createSpyObj('OAuthWrapperService', [], {
      token: 'test-token'
    });

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: OAuthWrapperService, useValue: oauthSpy },
        {
          provide: HTTP_INTERCEPTORS,
          useClass: AuthInterceptor,
          multi: true
        }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);

    localStorage.setItem('lang', 'en');
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should add Authorization header for protected routes', () => {
    http.get('/api/courses').subscribe();

    const req = httpMock.expectOne('/api/courses');

    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    expect(req.request.headers.get('x-user-lang')).toBe('en');
    expect(req.request.withCredentials).toBeTrue();

    req.flush({});
  });

  it('should not add Authorization header for auth endpoints', () => {
    http.get('/api/auth/login').subscribe();

    const req = httpMock.expectOne('/api/auth/login');

    expect(req.request.headers.has('Authorization')).toBeFalse();
    expect(req.request.headers.get('x-user-lang')).toBe('en');

    req.flush({});
  });

  it('should add Authorization for resend endpoint if token exists', () => {
    http.get('/api/auth/resend').subscribe();

    const req = httpMock.expectOne('/api/auth/resend');

    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    req.flush({});
  });

  it('should add Authorization for account endpoint if token exists', () => {
    http.get('/api/auth/account').subscribe();

    const req = httpMock.expectOne('/api/auth/account');

    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    req.flush({});
  });

  it('should default language to en if not set', () => {
    localStorage.removeItem('lang');

    http.get('/api/courses').subscribe();

    const req = httpMock.expectOne('/api/courses');

    expect(req.request.headers.get('x-user-lang')).toBe('en');

    req.flush({});
  });

  it('should not add Authorization if token is null', () => {
    Object.defineProperty(oauthSpy, 'token', { value: null });

    http.get('/api/courses').subscribe();

    const req = httpMock.expectOne('/api/courses');

    expect(req.request.headers.has('Authorization')).toBeFalse();

    req.flush({});
  });

});
