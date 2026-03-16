import {Component, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {catchError, switchMap} from 'rxjs/operators';
import {BehaviorSubject, throwError} from 'rxjs';

@Component({
  selector: 'app-verify-email',
  standalone: false,
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent implements OnInit {
  private refreshing = false;
  private refreshSubject = new BehaviorSubject<string | null>(null);

  constructor( private router: Router) {
  }

  error: string | null = null;

  ngOnInit() {

/*    this.auth.refresh().subscribe({
      next: () => {
        console.log("Token refreshed");
      },
      error: (err) => {
        console.error(err);
        this.error = "Could not refresh session";
      }
    });*/
  }



  resend() {
    // call resend verification API
    console.log("Resend verification email");
  }


}
