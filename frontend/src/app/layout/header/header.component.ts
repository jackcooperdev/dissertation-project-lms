import {Component, OnDestroy, OnInit} from '@angular/core';
import {AuthService} from '../../core/services/auth.service';
import {Router} from '@angular/router';
import {jwtDecode} from "jwt-decode";
import {Subject, takeUntil} from 'rxjs';
import {TranslateService} from '@ngx-translate/core';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  standalone: false
})

export class HeaderComponent implements OnInit, OnDestroy {
  isLoggedIn$: any = false;
  isLoggedIn: any = false;
  userRole: string = "Student";
  jwt: any = {};
  private destroy$ = new Subject<void>();
  token: string | null = '';
  avatarUrl = '';

  constructor(private auth: AuthService, private router: Router, private translate: TranslateService) {
  }

  ngOnInit() {
    this.auth.isLoggedIn$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isLoggedIn => {
        this.isLoggedIn = isLoggedIn;
        if (this.auth.userRole) {
          let t1 = this.auth.userRole;
          this.userRole = t1.charAt(0).toUpperCase() + t1.slice(1);
        }

        this.aquireGrav()
      });

  }

    ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  setLang(lang: string) {
  this.translate.use(lang);
  localStorage.setItem('lang', lang);
}


  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  aquireGrav() {
    this.token = this.auth.token;
    if (this.token) {
      this.jwt = jwtDecode(this.token);
      this.avatarUrl = this.jwt?.avatar;
    }
  }

}
