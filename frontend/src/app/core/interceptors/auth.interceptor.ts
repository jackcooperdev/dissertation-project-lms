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
    let request: HttpRequest<any>;


   /* let request = req.clone({
      withCredentials: true
    });*/


    // Skip auth endpoints
    if (!req.url.includes('/api/auth') && token || req.url.includes('/api/auth/resend') && token || req.url.includes('/api/auth/account') && token) {
      request = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
          'x-user-lang':localStorage.getItem('lang') || 'en'
        },
        withCredentials: true
      });
    } else {
      request = req.clone({
        setHeaders: {
          'x-user-lang':localStorage.getItem('lang') || 'en'
        }
      })
    }

    return next.handle(request);
  }
}
