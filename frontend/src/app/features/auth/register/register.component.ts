import {Component} from '@angular/core';
import {AuthService} from '../../../core/services/auth.service';
import {Router} from '@angular/router';
import {FormControl, Validators} from '@angular/forms';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
  standalone: false
})
export class RegisterComponent {


  constructor(private auth: AuthService, private router: Router) {
  }

  name = new FormControl('', [Validators.required]);
  email = new FormControl('', [Validators.required, Validators.email]);
  password = new FormControl('', [Validators.required, Validators.minLength(8)]);
  confirmPassword = new FormControl('', [Validators.required]);

  error: string | null = null;

  get passwordMismatch(): boolean {
    return <boolean>(
      this.password.value &&
      this.confirmPassword.value &&
      this.password.value !== this.confirmPassword.value
    );
  }

  confirmPasswordErrorMessage(): string {
    if (this.confirmPassword.hasError('required')) {
      return 'Confirm password is required';
    }
    return '';
  }


  submit() {
    this.error = null;

    if (
      this.email.invalid ||
      this.name.invalid ||
      this.password.invalid ||
      this.confirmPassword.invalid ||
      this.passwordMismatch
    ) {
      return;
    }

    this.auth.register({
      email: this.email.value!,
      name: this.name.value!,
      password: this.password.value!,
    }).subscribe({
      next: () => {
        console.log('REGISTERED')
          this.router.navigate(['/dashboard']);
      },
      error: (err: Error) => {
        this.error = err.message;
      }
    });
  }

}
