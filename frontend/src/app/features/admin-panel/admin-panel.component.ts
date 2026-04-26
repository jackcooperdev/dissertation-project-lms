import {Component, OnInit} from '@angular/core';
import {FormControl, Validators} from '@angular/forms';
import {TranslateService} from '@ngx-translate/core';
import {WorkService} from '../../core/services/work.service';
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


export class AdminPanelComponent implements OnInit {
  constructor(public translate: TranslateService, private workService: WorkService) {
  }
  allowedDomains: string[] = [
  ];
  lmsName = new FormControl('My LMS', {
    nonNullable: true,
    validators: [Validators.required]
  });

  forceEmailVerification = new FormControl(false, {nonNullable: true});

  newDomain = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.pattern(/^@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
    ]
  });


  instructors: AdminUser[] = [

  ];

  students: AdminUser[] = [

  ];

  ngOnInit() {

    this.workService.getPrivConfig().subscribe({
      next: (data) => {
        this.allowedDomains = data.allowed_domains;
        this.lmsName.setValue(data.name);
        this.forceEmailVerification.setValue(data.require_verification);
      },
      error: (err: Error) => {
        console.error(err);
      }
    })

    this.workService.getUserList().subscribe({
      next: (data) => {
        for (let idx of data) {
          if (!idx.roles.includes('instructor')) {
            this.students.push(idx)
          } else {
            this.instructors.push(idx)
          }
        }
       console.log(data);
      },
      error: (err: Error) => {
        console.error(err);
      }
    })
  }



  saveSystemSettings(): void {
    const payload = {
      lmsName: this.lmsName.value,
      forceEmailVerification: this.forceEmailVerification.value
    };
    this.workService.updateConfig('toggle_verification',{data:payload.forceEmailVerification}).subscribe({
      next: () => {
        console.log('saved')
      },
      error: (err: Error) => {
        console.error(err);
      }
    })
    this.workService.updateConfig('change_name',{data:payload.lmsName}).subscribe({
      next: () => {
        console.log('saved')
      },
      error: (err: Error) => {
        console.error(err);
      }
    })

  }
  addDomain(): void {
    const domain = this.newDomain.value.trim().toLowerCase();
    if (this.newDomain.value[0] === '@') {

    }
    if (!domain || this.newDomain.invalid) return;
    if (this.allowedDomains.includes(domain)) return;

    this.allowedDomains = [...this.allowedDomains, domain];

    this.workService.updateConfig('add_domain',{data:this.newDomain.value}).subscribe({
      next: () => {
        console.log('saved')
      },
      error: (err: Error) => {
        console.error(err);
      }
    })
    this.newDomain.setValue('');
  }

  confirmRemoveDomain(domain: string): void {
    const confirmed = window.confirm(
      `Remove "${domain}" from allowed email domains? This is a destructive action.`
    );

    if (!confirmed) return;

    this.allowedDomains = this.allowedDomains.filter(d => d !== domain);
    this.workService.updateConfig('remove_domain',{data:domain}).subscribe({
      next: () => {
        console.log('saved')
      },
      error: (err: Error) => {
        console.error(err);
      }
    })
  }

  demoteToStudent(user: AdminUser): void {
    this.instructors = this.instructors.filter(u => u._id !== user._id);
    this.students = [...this.students, user];
    this.workService.promoteDemote('demote',user._id).subscribe({
      next: () => {
        console.log('saved')
      },
      error: (err: Error) => {
        console.error(err);
      }
    })
  }

  promoteToInstructor(user: AdminUser): void {
    this.students = this.students.filter(u => u._id !== user._id);
    this.instructors = [...this.instructors, user];
    this.workService.promoteDemote('promote',user._id).subscribe({
      next: () => {
        console.log('saved')
      },
      error: (err: Error) => {
        console.error(err);
      }
    })
  }
}
