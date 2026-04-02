import { TestBed } from '@angular/core/testing';
import { OAuthWrapperService } from './oauth.service';
import { OAuthService } from 'angular-oauth2-oidc';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Title } from '@angular/platform-browser';
import { BehaviorSubject, of } from 'rxjs';

describe('OAuthWrapperService', () => {
  let service: OAuthWrapperService;
  let httpMock: HttpTestingController;

  let oauthSpy: jasmine.SpyObj<OAuthService>;
  let titleSpy: jasmine.SpyObj<Title>;

  beforeEach(() => {
    oauthSpy = jasmine.createSpyObj('OAuthService', [
      'setStorage',
      'configure',
      'loadDiscoveryDocument',
      'tryLogin',
      'setupAutomaticSilentRefresh',
      'hasValidAccessToken',
      'initCodeFlow',
      'refreshToken',
      'logOut',
      'getAccessToken'
    ], {
      events: new BehaviorSubject<any>(null)
    });

    titleSpy = jasmine.createSpyObj('Title', ['setTitle']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        OAuthWrapperService,
        { provide: OAuthService, useValue: oauthSpy },
        { provide: Title, useValue: titleSpy }
      ]
    });

    service = TestBed.inject(OAuthWrapperService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should trigger OAuth login flow', () => {
    service.login();
    expect(oauthSpy.initCodeFlow).toHaveBeenCalled();
  });

  it('should POST register request', () => {
    const payload = { name: 'Test', email: 'test@test.com', password: '123' };

    service.register(payload).subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/auth/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush({});
  });

  it('should call logout endpoint and then oauth logout', () => {
    service.logout();

    const req = httpMock.expectOne('http://localhost:8080/api/auth/logout');
    expect(req.request.method).toBe('POST');

    req.flush({});

    expect(oauthSpy.logOut).toHaveBeenCalled();
  });

  it('should call update password endpoint', () => {
    service.updatePassword({ password: 'new' });

    const req = httpMock.expectOne('http://localhost:8080/api/auth/account');
    expect(req.request.method).toBe('PUT');

    req.flush({});
  });

  it('should GET resend verify endpoint', () => {
    service.resend_verify().subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/auth/resend');
    expect(req.request.method).toBe('GET');

    req.flush({});
  });

  it('should GET config', () => {
    service.get_config().subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/config');
    expect(req.request.method).toBe('GET');

    req.flush({ name: 'LMS' });
  });

  it('should return login state from oauth service', () => {
    oauthSpy.hasValidAccessToken.and.returnValue(true);

    expect(service.isLoggedIn()).toBeTrue();
  });

  it('should return access token', () => {
    oauthSpy.getAccessToken.and.returnValue('abc123');

    expect(service.token).toBe('abc123');
  });

  it('should decode JWT token', () => {
    const fakeToken =
      'eyJhbGciOiJIUzI1NiJ9.' +
      btoa(JSON.stringify({ role: 'admin', avatar: 'img.png' })) +
      '.signature';

    oauthSpy.getAccessToken.and.returnValue(fakeToken);

    const decoded = service.decoded;

    expect(decoded?.role).toBe('admin');
    expect(decoded?.avatar).toBe('img.png');
  });

  it('should map admin role to instructor', () => {
    const fakeToken =
      'eyJhbGciOiJIUzI1NiJ9.' +
      btoa(JSON.stringify({ role: 'admin' })) +
      '.sig';

    oauthSpy.getAccessToken.and.returnValue(fakeToken);

    expect(service.userRole).toBe('instructor');
  });

  it('should return avatar from token', () => {
    const fakeToken =
      'eyJhbGciOiJIUzI1NiJ9.' +
      btoa(JSON.stringify({ avatar: 'avatar.png' })) +
      '.sig';

    oauthSpy.getAccessToken.and.returnValue(fakeToken);

    expect(service.userGrav).toBe('avatar.png');
  });

  it('should refresh token successfully', async () => {
    // @ts-ignore
    oauthSpy.refreshToken.and.returnValue(Promise.resolve(true));

    const result = await service.refresh();

    expect(result).toBeTrue();
  });

  it('should throw error if refresh fails', async () => {
    oauthSpy.refreshToken.and.returnValue(Promise.reject('error'));

    await expectAsync(service.refresh()).toBeRejected();
  });

});
