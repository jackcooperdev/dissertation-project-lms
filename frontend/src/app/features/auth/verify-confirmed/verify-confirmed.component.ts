import {Component, OnInit} from '@angular/core';
import {OAuthWrapperService} from '../../../core/services/oauth.service';
import {Router} from '@angular/router';

@Component({
  selector: 'app-verify-confirmed',
  standalone: false,
  templateUrl: './verify-confirmed.component.html',
  styleUrl: './verify-confirmed.component.scss',
})
export class VerifyConfirmedComponent implements OnInit {
  constructor(private oauth:OAuthWrapperService, private router: Router) {
  }

  ngOnInit() {
    //this.oauth.refresh();
  }

  goToDash() {
    this.oauth.refresh().then(_r => {
      this.router.navigate(['/dashboard']).then(r => {
        console.log(r);
      });
    });
  }
}
