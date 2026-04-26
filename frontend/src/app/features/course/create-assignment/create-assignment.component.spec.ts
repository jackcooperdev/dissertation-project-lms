import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateAssignmentComponent } from './create-assignment.component';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { of, throwError } from 'rxjs';
import { WorkService } from '../../../core/services/work.service';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}

describe('CreateAssignmentComponent', () => {
  let component: CreateAssignmentComponent;
  let fixture: ComponentFixture<CreateAssignmentComponent>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<CreateAssignmentComponent>>;
  let workServiceSpy: jasmine.SpyObj<WorkService>;

  const dialogData = {
    courseId: 'course123',
    type: 'submission',
  };

  beforeEach(async () => {
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);
    workServiceSpy = jasmine.createSpyObj('WorkService', ['createAssignment']);
    workServiceSpy.createAssignment.and.returnValue(of({ message: 'ok', data: {} }));

    await TestBed.configureTestingModule({
      declarations: [CreateAssignmentComponent],
      imports: [ReactiveFormsModule, MockTranslatePipe],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: WorkService, useValue: workServiceSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateAssignmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('timeLimitDisplay should return null when no time limit is set', () => {
    component.timeLimit.setValue(null);

    expect(component.timeLimitDisplay).toBeNull();
  });

  it('timeLimitDisplay should format milliseconds as hh:mm', () => {
    component.timeLimit.setValue(90 * 60 * 1000);

    expect(component.timeLimitDisplay).toBe('01:30');
  });

  it('onTimeChange should set null when input value is empty', () => {
    component.timeLimit.setValue(1000);

    component.onTimeChange({ target: { value: '' } } as any);

    expect(component.timeLimit.value).toBeNull();
  });

  it('onTimeChange should convert hh:mm input to milliseconds', () => {
    component.onTimeChange({ target: { value: '02:15' } } as any);

    expect(component.timeLimit.value).toBe(8100000);
  });

  it('cancel should close the dialog', () => {
    component.cancel();

    expect(dialogRefSpy.close).toHaveBeenCalled();
  });

  it('submit should call createAssignment with expected payload and close on success', () => {
    component.name.setValue('Assignment 1');
    component.dueDate.setValue('2026-12-01T09:00:00.000Z');
    component.timeLimit.setValue(3600000);

    component.submit();

    expect(workServiceSpy.createAssignment).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: 'Assignment 1',
        course: 'course123',
        description: component.DEFAULT_ASSIGNMENT_TEXT,
        dueDate: '2026-12-01T09:00:00.000Z',
        type: 'submission',
        timeLimit: 3600000,
      })
    );
    expect(dialogRefSpy.close).toHaveBeenCalledWith('Assignment 1');
  });

  it('submit should not close dialog when createAssignment fails', () => {
    workServiceSpy.createAssignment.and.returnValue(throwError(() => new Error('failed')));
    const errorSpy = spyOn(console, 'error');
    component.name.setValue('Assignment 1');
    component.dueDate.setValue('2026-12-01T09:00:00.000Z');

    component.submit();

    expect(dialogRefSpy.close).not.toHaveBeenCalledWith('Assignment 1');
    expect(errorSpy).toHaveBeenCalled();
  });
});
