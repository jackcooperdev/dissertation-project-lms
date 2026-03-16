import {Component, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {OAuthService} from 'angular-oauth2-oidc';
import {authConfig} from '../../../core/services/auth.config';

@Component({
  selector: 'app-callback',
  template: `
    <p *ngIf="loading">Logging in...</p>
    <p *ngIf="error">{{ error }}</p>
  `,
  standalone: false
})
export class CallbackComponent implements OnInit {

  loading = true;
  error = '';

  constructor(
    private oauth: OAuthService,
    private router: Router
  ) {}

  async ngOnInit() {

    try {

      this.oauth.configure(authConfig);

      await this.oauth.loadDiscoveryDocument();

      await this.oauth.tryLoginCodeFlow();

      if (this.oauth.hasValidAccessToken()) {

        this.router.navigate(['/dashboard']);

      } else {

        this.loading = false;
        this.error = 'Failed to obtain access token';

      }

    } catch (err:any) {

      console.error(err);
      this.loading = false;
      this.error = 'Login failed';

    }

  }
}
