import {Component, OnInit} from '@angular/core';
import {FormControl, Validators} from '@angular/forms';
import {OAuthWrapperService} from '../../../core/services/oauth.service';
import {TranslateService} from '@ngx-translate/core';
import {ActivatedRoute, Router} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';

interface LanguageOption {
  code: string
  name: string
}

@Component({
  selector: 'app-manage',
  templateUrl: './manage.component.html',
  styleUrls: ['./manage.component.scss'],
  standalone: false
})
export class ManageComponent  {

  email = new FormControl<string | null>(null, [
    Validators.required,
    Validators.email
  ])


  currentPassword = new FormControl<string | null>(null, [
    Validators.required
  ])

  newPassword = new FormControl<string | null>(null, [
    Validators.required,
    Validators.minLength(8)
  ])


  language = new FormControl<string>('en')

  languages: LanguageOption[] = [
    {code: 'en', name: 'English'},
    {code: 'fr', name: 'French'},
    {code: 'de', name: 'German'},
    {code: 'es', name: 'Spanish'}
  ]

  courseIdent:any;
  userRole:any;
  courseId:any;


  constructor(private auth: OAuthWrapperService,private courseService:CourseService, private translate: TranslateService,private router: Router,private route: ActivatedRoute) {
    this.loadUserSettings()
  }



  loadUserSettings() {

    // Normally loaded from backend
    const user = {
      language: localStorage.getItem('lang'),
    }

    this.language.setValue(user.language)
  }


  updateEmail() {

    if (this.email.invalid) return

    const email = this.email.value

    console.log('Updating email', email)

    // backend call example
    // this.userService.updateEmail(email)
  }


  updatePassword() {

    if (this.currentPassword.invalid || this.newPassword.invalid) return

    const payload = {
      password: this.currentPassword.value,
      new_password: this.newPassword.value
    }

    console.log('Updating password', payload)

    // backend call example
    this.auth.updatePassword(payload)

    this.currentPassword.reset()
    this.newPassword.reset()
  }


  updateLanguage() {

    const language: any = this.language.value

    this.translate.use(language);
    localStorage.setItem('lang', language);
  }


}
