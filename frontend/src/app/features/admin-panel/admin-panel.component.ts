import { Component } from '@angular/core';
import {FormControl, Validators} from '@angular/forms';
import {TranslateService} from '@ngx-translate/core';
interface AdminUser {
  _id: string;
  name: string;
  email: string;
}
@Component({
  selector: 'app-admin-panel',
  standalone: false,
  templateUrl: './admin-panel.component.html',
  styleUrl: './admin-panel.component.scss',
})


export class AdminPanelComponent {
  constructor(public translate: TranslateService) {
  }
  lmsName = new FormControl('My LMS', {
    nonNullable: true,
    validators: [Validators.required]
  });

  forceEmailVerification = new FormControl(true, {nonNullable: true});

  newDomain = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.pattern(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
    ]
  });

  allowedDomains: string[] = [
    'qub.ac.uk',
    'example.com'
  ];

  instructors: AdminUser[] = [
    {_id: '1', name: 'Jane Smith', email: 'jane@example.com'},
    {_id: '2', name: 'John Doe', email: 'john@example.com'}
  ];

  students: AdminUser[] = [
    {_id: '3', name: 'Alice Brown', email: 'alice@example.com'},
    {_id: '4', name: 'Tom Wilson', email: 'tom@example.com'}
  ];

  saveSystemSettings(): void {
    const payload = {
      lmsName: this.lmsName.value,
      forceEmailVerification: this.forceEmailVerification.value
    };
  }
  addDomain(): void {
    const domain = this.newDomain.value.trim().toLowerCase();

    if (!domain || this.newDomain.invalid) return;
    if (this.allowedDomains.includes(domain)) return;

    this.allowedDomains = [...this.allowedDomains, domain];
    this.newDomain.setValue('');
  }

  confirmRemoveDomain(domain: string): void {
    const confirmed = window.confirm(
      `Remove "${domain}" from allowed email domains? This is a destructive action.`
    );

    if (!confirmed) return;

    this.allowedDomains = this.allowedDomains.filter(d => d !== domain);
  }

  demoteToStudent(user: AdminUser): void {
    this.instructors = this.instructors.filter(u => u._id !== user._id);
    this.students = [...this.students, user];
  }

  promoteToInstructor(user: AdminUser): void {
    this.students = this.students.filter(u => u._id !== user._id);
    this.instructors = [...this.instructors, user];
  }
}
