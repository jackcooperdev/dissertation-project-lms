import {Component, signal} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {FormControl, Validators} from '@angular/forms';
import {merge} from 'rxjs';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import { OAuthWrapperService} from '../../../core/services/oauth.service';
import {HttpClient} from '@angular/common/http';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss'],
    standalone: false
})
export class LoginComponent {
  readonly email = new FormControl('', [Validators.required, Validators.email]);
  readonly pass = new FormControl('', [Validators.required]);
  username = '';
  password = '';
  error: any = '';
  loading = false;
  errorMessage = signal('');
  passErrorMessage = signal('');

  constructor(private router: Router, private http:HttpClient,private oauth:OAuthWrapperService,private route:ActivatedRoute,) {
    merge(this.email.statusChanges, this.email.valueChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.updateErrorMessage());
     merge(this.pass.statusChanges, this.pass.valueChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.updatePassMessage());
  }

  submit() {
    console.log('sub')
    this.http.post('http://localhost:8080/api/auth/login', { email: this.email.value!, password: this.pass.value! },{withCredentials:true})
      .subscribe({
        next: () => {
          console.log('login success');
          const redirect = this.route.snapshot.queryParamMap.get('redirect');
          console.log(redirect);
          if (redirect) {
            window.location.href = `http://localhost:8080/api/auth${redirect}`;
          } else {
            this.router.navigate(['/dashboard']);
          }
        },
        error: err => { console.error(err); }
      });
   /* this.error = null;
    this.loading = true;
    this.auth.login({ email: this.email.value!, password: this.pass.value! })
      .subscribe({
        next: () => {
          this.loading = false;
          this.router.navigate(['/dashboard']);
        },
        error: (err:Error) => {
          this.loading = false;
          console.error(err);
          this.error = err;
        }
      });*/
  }
    updateErrorMessage() {
    if (this.email.hasError('required')) {
      this.errorMessage.set('You must enter a value');
    } else if (this.email.hasError('email')) {
      this.errorMessage.set('Not a valid email');
    } else {
      this.errorMessage.set('');
    }
  }

  updatePassMessage() {
    if (this.pass.hasError('required')) {
      this.passErrorMessage.set('You must enter a password');
    } else {
      this.passErrorMessage.set('')
    }
  }
}
