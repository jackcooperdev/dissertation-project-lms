import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { OAuthWrapperService } from '../services/oauth.service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private oauth: OAuthWrapperService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    if (this.oauth.isLoggedIn()) {
      if (this.oauth.userRole === 'unverified') {
        return this.router.createUrlTree(['/verify']);
      }

      return true;
    }

    this.oauth.login();
    return false;
  }
}
