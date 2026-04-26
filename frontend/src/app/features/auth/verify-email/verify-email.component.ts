import {Component} from '@angular/core';
import {Router} from '@angular/router';
import {OAuthWrapperService} from '../../../core/services/oauth.service';

@Component({
  selector: 'app-verify-email',
  standalone: false,
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent {
  constructor( private router: Router, private oauth:OAuthWrapperService) {
  }

  error: string | null = null;


  resend() {
    this.oauth.resend_verify()
  }



}
