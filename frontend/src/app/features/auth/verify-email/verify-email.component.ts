import {Component, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {catchError, switchMap} from 'rxjs/operators';
import {BehaviorSubject, throwError} from 'rxjs';
import {OAuthWrapperService} from '../../../core/services/oauth.service';

@Component({
  selector: 'app-verify-email',
  standalone: false,
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent {
  private refreshing = false;
  private refreshSubject = new BehaviorSubject<string | null>(null);

  constructor( private router: Router, private oauth:OAuthWrapperService) {
  }

  error: string | null = null;


  resend() {
    this.oauth.resend_verify().then(r => console.log('sent'));
  }



}
