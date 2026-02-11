import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse
} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {Observable, throwError, BehaviorSubject} from 'rxjs';
import {catchError, filter, switchMap, take} from 'rxjs/operators';
import {AuthService} from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  private refreshing = false;
  private refreshSubject = new BehaviorSubject<string | null>(null);

  constructor(private auth: AuthService) {
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (req.url.includes('/login') || req.url.includes('/signup') || req.url.includes('/refresh')) {
      return next.handle(req);
    }

    if (this.auth.token && this.auth.isTokenExpired()) {
      console.log('TOKEN EXPIRED')
      return this.handleRefresh(req, next);
    }

    return next.handle(this.addAuth(req)).pipe(
      catchError(err => this.handle401(err))
    );
  }

  private addAuth(req: HttpRequest<any>) {
    const token = this.auth.token;
    return token
      ? req.clone({setHeaders: {Authorization: `Bearer ${token}`,'x-user-lang':localStorage.getItem('lang') || 'en'}})
      : req;
  }

  private handleRefresh(req: HttpRequest<any>, next: HttpHandler) {
    if (!this.refreshing) {
      this.refreshing = true;
      this.refreshSubject.next(null);

      return this.auth.refresh().pipe(
        switchMap(res => {
          this.refreshing = false;
          this.refreshSubject.next(res.access_token);
          return next.handle(this.addAuth(req));
        }),
        catchError(err => {
          this.refreshing = false;
          this.auth.logout();
          return throwError(() => err);
        })
      );
    }

    return this.refreshSubject.pipe(
      filter(token => token !== null),
      take(1),
      switchMap(() => next.handle(this.addAuth(req)))
    );
  }

  private handle401(
    err: any,
  ) {
    if (err instanceof HttpErrorResponse && err.status === 401) {
      this.auth.logout();
    }
    return throwError(() => err);
  }
}
