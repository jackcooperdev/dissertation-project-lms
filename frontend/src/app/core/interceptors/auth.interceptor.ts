import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent
} from '@angular/common/http';
import { OAuthWrapperService } from '../services/oauth.service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthInterceptor implements HttpInterceptor {

  constructor(private oauth: OAuthWrapperService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {

    const token = this.oauth.token;

    // Always send cookies (needed for session-based authorize flow)
    let request = req.clone({
      withCredentials: true
    });

    // Skip auth endpoints
    if (!req.url.includes('/api/auth') && token || req.url.includes('/api/auth/resend') && token) {
      request = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        },
        withCredentials: true
      });
    }

    return next.handle(request);
  }
}
