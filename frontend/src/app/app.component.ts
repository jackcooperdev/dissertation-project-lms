import { Component } from '@angular/core';
import {TranslateService} from '@ngx-translate/core';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss',
    standalone: false
})
export class AppComponent {
  constructor(private translate: TranslateService) {
  const lang = localStorage.getItem('lang') || 'en';
  translate.use(lang);
}

  title = 'frontend-angular';
}
