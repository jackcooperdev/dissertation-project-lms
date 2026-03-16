import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { OAuthWrapperService } from '../services/oauth.service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private oauth: OAuthWrapperService, private router: Router) {}

  canActivate(): boolean | UrlTree | Observable<boolean | UrlTree> | Promise<boolean | UrlTree> {
    // Check if token exists
    if (this.oauth.token) {
      console.log('token', this.oauth.token);

      if (this.oauth.userRole === 'unverified') {
          this.router.navigate(['/verify']);
      }


      return true;
    }

    // If no token, redirect to login page with original URL as redirect
    this.oauth.login();
    return false;
  }
}
