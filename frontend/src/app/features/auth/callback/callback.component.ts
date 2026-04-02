import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OAuthWrapperService } from '../../../core/services/oauth.service';

@Component({
  selector: 'app-callback',
  template: `
    @if (loading) {
      <p>Logging in...</p>
    } @else if (error) {
      <p>{{ error }}</p>
    }


  `,
  standalone: false
})
export class CallbackComponent implements OnInit {

  loading = true;
  error = '';

  constructor(
    private oauthWrapper: OAuthWrapperService,
    private router: Router
  ) {}

  async ngOnInit() {
    try {
      await this.oauthWrapper.init();

      // Wait a few milliseconds if the token is not yet set (angular-oauth2-oidc quirk)
      const maxRetries = 5;
      let retries = 0;
      while (!this.oauthWrapper.isLoggedIn() && retries < maxRetries) {
        await new Promise(res => setTimeout(res, 100)); // wait 100ms
        retries++;
      }

      if (this.oauthWrapper.isLoggedIn()) {
        await this.router.navigate(['/dashboard']);
      } else {
        this.loading = false;
        this.error = 'Failed to obtain access token';
      }

    } catch (err: any) {
      console.error('Callback login error', err);
      this.loading = false;
      this.error = 'Login failed';
    }
  }
}
