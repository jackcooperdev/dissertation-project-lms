import { Component } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';

interface LanguageOption {
  code: string
  name: string
}

@Component({
  selector: 'app-manage',
  templateUrl: './manage.component.html',
  styleUrls: ['./manage.component.scss'],
  standalone:false
})
export class ManageComponent {

  /* ---------------- EMAIL ---------------- */

  email = new FormControl<string | null>(null, [
    Validators.required,
    Validators.email
  ])

  /* ---------------- PASSWORD ---------------- */

  currentPassword = new FormControl<string | null>(null, [
    Validators.required
  ])

  newPassword = new FormControl<string | null>(null, [
    Validators.required,
    Validators.minLength(8)
  ])

  /* ---------------- LANGUAGE ---------------- */

  language = new FormControl<string>('en')

  languages: LanguageOption[] = [
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'es', name: 'Spanish' }
  ]

  constructor() {
    this.loadUserSettings()
  }

  /* ---------------- LOAD SETTINGS ---------------- */

  loadUserSettings() {

    // Normally loaded from backend
    const user = {
      email: 'user@example.com',
      language: 'en'
    }

    this.email.setValue(user.email)
    this.language.setValue(user.language)
  }

  /* ---------------- EMAIL UPDATE ---------------- */

  updateEmail() {

    if (this.email.invalid) return

    const email = this.email.value

    console.log('Updating email', email)

    // backend call example
    // this.userService.updateEmail(email)
  }

  /* ---------------- PASSWORD UPDATE ---------------- */

  updatePassword() {

    if (this.currentPassword.invalid || this.newPassword.invalid) return

    const payload = {
      currentPassword: this.currentPassword.value,
      newPassword: this.newPassword.value
    }

    console.log('Updating password', payload)

    // backend call example
    // this.userService.updatePassword(payload)

    this.currentPassword.reset()
    this.newPassword.reset()
  }

  /* ---------------- LANGUAGE UPDATE ---------------- */

  updateLanguage() {

    const language = this.language.value

    console.log('Updating language', language)

    // example with ngx-translate
    // this.translateService.use(language)

    // backend call example
    // this.userService.updateLanguage(language)
  }

}
