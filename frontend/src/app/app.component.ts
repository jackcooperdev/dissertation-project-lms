import {Component, OnInit} from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {OAuthWrapperService} from './core/services/oauth.service';
import {authConfig} from './core/services/auth.config';
import {OAuthService} from 'angular-oauth2-oidc';
import {Title} from '@angular/platform-browser';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss',
    standalone: false
})
export class AppComponent {
  constructor(private translate: TranslateService, private oauth: OAuthWrapperService,private title:Title) {
  const lang = localStorage.getItem('lang') || 'en';
  translate.use(lang);
}

}
