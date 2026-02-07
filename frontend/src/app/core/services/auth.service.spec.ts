import { TestBed } from '@angular/core/testing';
import { AuthService, LoginResponse } from './auth.service';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const API = 'http://localhost:8080/api/auth';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);

    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function mockJwt(payload: object): string {
    const base64 = btoa(JSON.stringify(payload));
    return `header.${base64}.sig`;
  }

  it('logs in and stores tokens', () => {
    const response: LoginResponse = {
      access_token: 'access-token',
      refresh_token: 'refresh-token'
    };

    service.login({ email: 'a@test.com', password: 'pass' }).subscribe();

    const req = httpMock.expectOne(`${API}/login`);
    expect(req.request.method).toBe('POST');

    req.flush(response);

    expect(localStorage.getItem('accessToken')).toBe('access-token');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-token');
    expect(service.isLoggedIn()).toBe(true);
  });

  it('emits logged-in state after login', done => {
    service.isLoggedIn$.subscribe(value => {
      if (value === true) {
        done();
      }
    });

    service.login({ email: 'a@test.com', password: 'pass' }).subscribe();

    httpMock.expectOne(`${API}/login`).flush({
      access_token: 'token'
    });
  });

  it('handles 401 login error with friendly message', done => {
    service.login({ email: 'bad', password: 'bad' }).subscribe({
      error: err => {
        expect(err.message).toBe('Incorrect email or password');
        done();
      }
    });

    httpMock.expectOne(`${API}/login`).flush(
      {},
      { status: 401, statusText: 'Unauthorized' }
    );
  });

  it('handles network error on login', done => {
    service.login({ email: 'a', password: 'b' }).subscribe({
      error: err => {
        expect(err.message).toBe('Unable to reach server');
        done();
      }
    });

    httpMock.expectOne(`${API}/login`).error(
      new ProgressEvent('error'),
      { status: 0 }
    );
  });

  it('computes token expiry correctly', () => {
    const exp = Math.floor(Date.now() / 1000) + 60;
    localStorage.setItem('accessToken', mockJwt({ exp }));

    expect(service.tokenExpiry).toBeGreaterThan(Date.now());
  });

  it('detects expired token', () => {
    const exp = Math.floor(Date.now() / 1000) - 10;
    localStorage.setItem('accessToken', mockJwt({ exp }));

    expect(service.isTokenExpired()).toBe(true);
  });

  it('returns user role from token', () => {
    localStorage.setItem('accessToken', mockJwt({ role: 'admin' }));

    expect(service.userRole).toBe('admin');
  });

  it('logs out and clears tokens', () => {
    localStorage.setItem('accessToken', 'x');
    localStorage.setItem('refreshToken', 'y');

    service.logout();

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });

  it('refreshes token using refresh endpoint', () => {
    localStorage.setItem('refreshToken', 'refresh');

    service.refresh().subscribe();

    const req = httpMock.expectOne(`${API}/refresh`);
    expect(req.request.body.refresh_token).toBe('refresh');

    req.flush({ access_token: 'new-token' });

    expect(localStorage.getItem('accessToken')).toBe('new-token');
  });
});
