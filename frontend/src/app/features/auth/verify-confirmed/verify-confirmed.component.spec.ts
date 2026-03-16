import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VerifyConfirmedComponent } from './verify-confirmed.component';

describe('VerifyConfirmedComponent', () => {
  let component: VerifyConfirmedComponent;
  let fixture: ComponentFixture<VerifyConfirmedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [VerifyConfirmedComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VerifyConfirmedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
