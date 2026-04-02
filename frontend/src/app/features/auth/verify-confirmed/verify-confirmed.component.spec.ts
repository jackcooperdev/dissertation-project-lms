import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VerifyConfirmedComponent } from './verify-confirmed.component';
import { Router } from '@angular/router';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { OAuthWrapperService } from '../../../core/services/oauth.service';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('VerifyConfirmedComponent', () => {
  let component: VerifyConfirmedComponent;
  let fixture: ComponentFixture<VerifyConfirmedComponent>;
  let oauthSpy: jasmine.SpyObj<OAuthWrapperService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    oauthSpy = jasmine.createSpyObj('OAuthWrapperService', ['refresh']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    // @ts-ignore
    oauthSpy.refresh.and.returnValue(Promise.resolve({}));
    routerSpy.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      declarations: [VerifyConfirmedComponent],
      imports: [MockTranslatePipe],
      providers: [
        { provide: OAuthWrapperService, useValue: oauthSpy },
        { provide: Router, useValue: routerSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(VerifyConfirmedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });


  it('should create', () => {
    expect(component).toBeTruthy();
  });


  it('goToDash should call oauth.refresh()', async () => {
    component.goToDash();
    await new Promise(r => setTimeout(r, 0));
    expect(oauthSpy.refresh).toHaveBeenCalled();
  });

  it('goToDash should navigate to /dashboard after refresh resolves', async () => {
    component.goToDash();
    await new Promise(r => setTimeout(r, 0));
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('goToDash should navigate only after refresh completes, not before', async () => {


    oauthSpy.refresh.and.callFake(() =>
      // @ts-ignore
      new Promise(resolve => setTimeout(() => resolve({}), 10))
    );

    component.goToDash();

    expect(routerSpy.navigate).not.toHaveBeenCalled();

    await new Promise(r => setTimeout(r, 30));

    expect(routerSpy.navigate).toHaveBeenCalledWith(['/dashboard']);
  });
});
