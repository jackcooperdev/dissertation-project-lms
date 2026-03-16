import { Component } from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {OAuthWrapperService} from './core/services/oauth.service';
import {authConfig} from './core/services/auth.config';
import {OAuthService} from 'angular-oauth2-oidc';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss',
    standalone: false
})
export class AppComponent {
  constructor(private translate: TranslateService, private oauth: OAuthWrapperService) {
/*    this.oauth.configure(authConfig);
    this.oauth.loadDiscoveryDocumentAndTryLogin().then(() => {
      if (this.oauth.hasValidAccessToken()) {
        console.log('Logged in!');
      } else {
        console.log('Not logged in');
      }
    });*/
    this.oauth.init()
  const lang = localStorage.getItem('lang') || 'en';
  translate.use(lang);
}

  title = 'frontend-angular';
}
