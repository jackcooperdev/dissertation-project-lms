import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ManageComponent } from './manage.component';
import { ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { TranslateService } from '@ngx-translate/core';
import { CourseService } from '../../../core/services/course.service';
import { of } from 'rxjs';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('ManageComponent', () => {
  let component: ManageComponent;
  let fixture: ComponentFixture<ManageComponent>;
  let oauthSpy: jasmine.SpyObj<OAuthWrapperService>;
  let translateSpy: jasmine.SpyObj<TranslateService>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;

  beforeEach(async () => {
    oauthSpy = jasmine.createSpyObj('OAuthWrapperService', ['updatePassword']);
    translateSpy = jasmine.createSpyObj('TranslateService', ['use', 'instant']);
    courseServiceSpy = jasmine.createSpyObj('CourseService', ['getCourseData']);

    translateSpy.use.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      declarations: [ManageComponent],
      imports: [ReactiveFormsModule, MockTranslatePipe],
      providers: [
        { provide: OAuthWrapperService, useValue: oauthSpy },
        { provide: TranslateService, useValue: translateSpy },
        { provide: CourseService, useValue: courseServiceSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ManageComponent);
    component = fixture.componentInstance;
  });


  it('should create', () => {
    expect(component).toBeTruthy();
  });


  it('email should be invalid for bad format', () => {
    component.email.setValue('notanemail');
    expect(component.email.hasError('email')).toBeTrue();
  });

  it('email should be valid for correct format', () => {
    component.email.setValue('user@example.com');
    expect(component.email.valid).toBeTrue();
  });

  it('newPassword should be invalid when shorter than 8 characters', () => {
    component.newPassword.setValue('short');
    expect(component.newPassword.hasError('minlength')).toBeTrue();
  });

  it('newPassword should be valid when at least 8 characters', () => {
    component.newPassword.setValue('longpassword');
    expect(component.newPassword.valid).toBeTrue();
  });

  it('currentPassword should be invalid when empty', () => {
    component.currentPassword.setValue('');
    expect(component.currentPassword.hasError('required')).toBeTrue();
  });


  it('should expose 4 language options', () => {
    expect(component.languages.length).toBe(4);
  });

  it('should include English, French, German, Spanish', () => {
    const codes = component.languages.map(l => l.code);
    expect(codes).toContain('en');
    expect(codes).toContain('fr');
    expect(codes).toContain('de');
    expect(codes).toContain('es');
  });


/*
  it('loadUserSettings should read lang from localStorage', () => {
    spyOn(localStorage, 'getItem').and.returnValue('fr');
    component.loadUserSettings();
    expect(component.language.value).toBe('fr');
  });
*/

  it('loadUserSettings should set language to null when localStorage has no lang', () => {
    spyOn(localStorage, 'getItem').and.returnValue(null);
    component.loadUserSettings();
    expect(component.language.value).toBeNull();
  });


  it('updatePassword should not call auth when currentPassword is invalid', () => {
    component.currentPassword.setValue('');
    component.newPassword.setValue('newpassword');

    component.updatePassword();

    expect(oauthSpy.updatePassword).not.toHaveBeenCalled();
  });

  it('updatePassword should not call auth when newPassword is invalid', () => {
    component.currentPassword.setValue('current');
    component.newPassword.setValue('short');

    component.updatePassword();

    expect(oauthSpy.updatePassword).not.toHaveBeenCalled();
  });

  it('updatePassword should call auth.updatePassword with correct payload', () => {
    component.currentPassword.setValue('currentpass');
    component.newPassword.setValue('newpassword');

    component.updatePassword();

    expect(oauthSpy.updatePassword).toHaveBeenCalledWith({
      password: 'currentpass',
      new_password: 'newpassword',
    });
  });

  it('updatePassword should reset both fields after successful call', () => {
    component.currentPassword.setValue('currentpass');
    component.newPassword.setValue('newpassword');

    component.updatePassword();

    expect(component.currentPassword.value).toBeNull();
    expect(component.newPassword.value).toBeNull();
  });


  it('updateLanguage should call translate.use with selected language', () => {
    component.language.setValue('fr');
    component.updateLanguage();
    expect(translateSpy.use).toHaveBeenCalledWith('fr');
  });

/*  it('updateLanguage should store selected language in localStorage', () => {
    spyOn(localStorage, 'setItem');
    component.language.setValue('de');
    component.updateLanguage();
    expect(localStorage.setItem).toHaveBeenCalledWith('lang', 'de');
  });
/*
  it('updateLanguage should apply each supported language', () => {
    for (const lang of ['en', 'fr', 'de', 'es']) {
      component.language.setValue(lang);
      component.updateLanguage();
      expect(translateSpy.use).toHaveBeenCalledWith(lang);
    }
  });*/
});
