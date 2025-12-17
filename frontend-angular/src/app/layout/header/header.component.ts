import { Component } from '@angular/core';
import { Md5 } from 'ts-md5';
import {AuthService} from '../../core/services/auth.service';
import {Router} from '@angular/router';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})

export class HeaderComponent {
  constructor(private auth: AuthService, private router: Router) {}
  userEmail = 'demo@example.com'; // replace when real auth exists

  get gravatarUrl(): string {
    const hash = Md5.hashStr(this.userEmail.trim().toLowerCase());
    return `https://www.gravatar.com/avatar/${hash}?s=200&d=identicon`;
  }

logout() {
  this.auth.logout();
  this.router.navigate(['/login']);
}

}
