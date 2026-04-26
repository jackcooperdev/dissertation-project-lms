import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VerifyEmailComponent } from './verify-email.component';
import { Router } from '@angular/router';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { of } from 'rxjs';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('VerifyEmailComponent', () => {
  let component: VerifyEmailComponent;
  let fixture: ComponentFixture<VerifyEmailComponent>;
  let oauthSpy: jasmine.SpyObj<OAuthWrapperService>;

  beforeEach(async () => {
    oauthSpy = jasmine.createSpyObj('OAuthWrapperService', ['resend_verify']);
    oauthSpy.resend_verify.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      declarations: [VerifyEmailComponent],
      imports: [MockTranslatePipe],
      providers: [
        { provide: OAuthWrapperService, useValue: oauthSpy },
        { provide: Router, useValue: {} },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(VerifyEmailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });


  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialise with error as null', () => {
    expect(component.error).toBeNull();
  });


  it('resend should call oauth.resend_verify()', () => {
    component.resend();
    expect(oauthSpy.resend_verify).toHaveBeenCalled();
  });

  it('resend should call resend_verify each time it is invoked', () => {
    component.resend();
    component.resend();
    expect(oauthSpy.resend_verify).toHaveBeenCalledTimes(2);
  });
});
