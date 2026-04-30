import {Component, OnDestroy, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {Subject, takeUntil} from 'rxjs';
import {TranslateService} from '@ngx-translate/core';
import {OAuthWrapperService} from '../../core/services/oauth.service';
import {CourseService} from '../../core/services/course.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  standalone: false
})

export class HeaderComponent implements OnInit, OnDestroy {
  isLoggedIn: any = false;
  userRole: string = "default";
  jwt: any = {};
  app_name: string;
  private destroy$ = new Subject<void>();
  token: string | null = '';
  avatarUrl:any = '';
  finalAdmin:any;
  constructor( private course:CourseService,public router: Router, private translate: TranslateService,private oauth:OAuthWrapperService) {
  }

  ngOnInit() {

    this.oauth.isLoggedIn$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isLoggedIn => {
        this.app_name = this.oauth.app_name;
        this.isLoggedIn = isLoggedIn;
        if (this.oauth.userRole) {
          console.log(this.oauth.decoded)
          this.finalAdmin = this.oauth.decoded?.role
          const roleKey = this.oauth.userRole
            ? 'ROLES.' + this.oauth.userRole.toUpperCase()
            : 'ROLES.UNKNOWN';
          this.translate.get(roleKey).subscribe(res => {
            this.userRole = res;
          });
        }
        this.avatarUrl = this.oauth.userGrav;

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
login() {
    this.oauth.login();
}
  logout() {
    this.oauth.logout()
  }

}
