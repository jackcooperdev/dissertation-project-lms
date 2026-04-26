import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateCatComponent } from './create-cat.component';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModuleService } from '../../../core/services/module.service';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('CreateCatComponent', () => {
  let component: CreateCatComponent;
  let fixture: ComponentFixture<CreateCatComponent>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<CreateCatComponent>>;
  let moduleServiceSpy: jasmine.SpyObj<ModuleService>;

  beforeEach(async () => {
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);
    moduleServiceSpy = jasmine.createSpyObj('ModuleService', ['createCat', 'createMod']);
    moduleServiceSpy.createCat.and.returnValue(of({ message: 'ok' }));
    moduleServiceSpy.createMod.and.returnValue(of({ message: 'ok' }));

    await TestBed.configureTestingModule({
      declarations: [CreateCatComponent],
      imports: [ReactiveFormsModule, MockTranslatePipe],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            courseId: 'course123',
            isMod: false,
            cats: [
              { _id: 'cat1', title: 'Week 1' },
              { _id: 'cat2', title: 'Week 2' },
            ],
          },
        },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: ModuleService, useValue: moduleServiceSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateCatComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize select control with first category id when categories exist', () => {
    expect(component.select.value).toBe('cat1');
  });

  it('cancel should close the dialog', () => {
    component.cancel();

    expect(dialogRefSpy.close).toHaveBeenCalled();
  });

  it('submit should return early when name is invalid', () => {
    component.name.setValue('');

    component.submit();

    expect(moduleServiceSpy.createCat).not.toHaveBeenCalled();
    expect(moduleServiceSpy.createMod).not.toHaveBeenCalled();
    expect(dialogRefSpy.close).not.toHaveBeenCalled();
  });

  it('submit should create category and close dialog when isMod is false', () => {
    component.name.setValue('New Category');

    component.submit();

    expect(moduleServiceSpy.createCat).toHaveBeenCalledWith({
      title: 'New Category',
      course: 'course123',
    });
    expect(moduleServiceSpy.createMod).not.toHaveBeenCalled();
    expect(dialogRefSpy.close).toHaveBeenCalledWith('New Category');
  });

  it('submit should create module and close dialog when isMod is true', () => {
    component.data.isMod = true;
    component.name.setValue('Intro Module');
    component.select.setValue('cat2');

    component.submit();

    expect(moduleServiceSpy.createMod).toHaveBeenCalledWith({
      title: 'Intro Module',
      course: 'course123',
      category: 'cat2',
      pageContent: component.DEFAULT_MODULE_TEXT,
    });
    expect(moduleServiceSpy.createCat).not.toHaveBeenCalled();
    expect(dialogRefSpy.close).toHaveBeenCalledWith('Intro Module');
  });

  it('submit should not close dialog when createCat fails', () => {
    moduleServiceSpy.createCat.and.returnValue(throwError(() => new Error('failed')));
    const errorSpy = spyOn(console, 'error');
    component.name.setValue('New Category');

    component.submit();

    expect(dialogRefSpy.close).not.toHaveBeenCalledWith('New Category');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('submit should not close dialog when createMod fails', () => {
    component.data.isMod = true;
    moduleServiceSpy.createMod.and.returnValue(throwError(() => new Error('failed')));
    const errorSpy = spyOn(console, 'error');
    component.name.setValue('Intro Module');

    component.submit();

    expect(dialogRefSpy.close).not.toHaveBeenCalledWith('Intro Module');
    expect(errorSpy).toHaveBeenCalled();
  });
});

