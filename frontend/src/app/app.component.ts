import {Component, OnInit} from '@angular/core';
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
export class AppComponent implements OnInit {
  constructor(private translate: TranslateService, private oauth: OAuthWrapperService) {
  const lang = localStorage.getItem('lang') || 'en';
  translate.use(lang);
}

async ngOnInit() {
    await this.oauth.init();
}

  title = 'frontend-angular';
}
