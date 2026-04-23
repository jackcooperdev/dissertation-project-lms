import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AssignmentViewComponent, AssignmentSubmission } from './assignment-view.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ReactiveFormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { WorkService } from '../../../core/services/work.service';
import { CourseService } from '../../../core/services/course.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

const MOCK_ASSIGNMENT = {
  _id: 'assign123',
  title: 'Test Assignment',
  dueDate: new Date('2026-05-01'),
  maxMarks: 100,
  description: btoa('Assignment instructions'),
};

const MOCK_PARAM_MAP = {
  get: (key: string) => (key === 'assignID' ? 'assign123' : null),
};

const MOCK_PARENT_PARAM_MAP = {
  get: (key: string) => (key === 'id' ? 'course-ident-1' : null),
};

describe('AssignmentViewComponent', () => {
  let component: AssignmentViewComponent;
  let fixture: ComponentFixture<AssignmentViewComponent>;
  let workServiceSpy: jasmine.SpyObj<WorkService>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;
  let oauthServiceSpy: jasmine.SpyObj<OAuthWrapperService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    workServiceSpy = jasmine.createSpyObj('WorkService', [
      'getAssignment',
      'getSubmission',
      'gradeSubmission',
      'getFileURL',
      'sendSubmission',
      'updateContent',
    ]);
    courseServiceSpy = jasmine.createSpyObj('CourseService', [
      'exchangeIdent',
      'grabCoursePerms',
    ]);
    oauthServiceSpy = jasmine.createSpyObj(
      'OAuthWrapperService',
      [],
      { userRole: 'student', token: 'mock-token' }
    );
    routerSpy = jasmine.createSpyObj(
      'Router',
      ['navigateByUrl', 'navigate'],
      { url: '/course/1/assign/assign123' }
    );

    workServiceSpy.getAssignment.and.returnValue(of({ ...MOCK_ASSIGNMENT }));
    workServiceSpy.getSubmission.and.returnValue(
      of({
        submission: null,
        submissions: [],
        course: { students: [] },
        assignment: null,
      })
    );
    courseServiceSpy.exchangeIdent.and.returnValue('course123');
    courseServiceSpy.grabCoursePerms.and.returnValue({
      course123: { isInstructor: false },
    });
    routerSpy.navigateByUrl.and.returnValue(Promise.resolve(true));
    routerSpy.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      declarations: [AssignmentViewComponent],
      imports: [
        CommonModule,
        ReactiveFormsModule,
        HttpClientTestingModule,
        MockTranslatePipe,
      ],
      providers: [
        { provide: WorkService, useValue: workServiceSpy },
        { provide: CourseService, useValue: courseServiceSpy },
        { provide: OAuthWrapperService, useValue: oauthServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            parent: { paramMap: of(MOCK_PARENT_PARAM_MAP) },
            paramMap: of(MOCK_PARAM_MAP),
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AssignmentViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    if (component) { }
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load assignment data on init', () => {
    expect(workServiceSpy.getAssignment).toHaveBeenCalledWith('course123', 'assign123');
    expect(component.assignmentData._id).toBe('assign123');
  });

  it('should decode base64 description on init', () => {
    expect(component.markdownContent).toBe('Assignment instructions');
    expect(component.markdownPreview).toBe('Assignment instructions');
  });

  it('should set submissionData to null when student has no submission', () => {
    expect(component.submissionData).toBeNull();
  });

  it('should set submissionData when student has a prior submission', () => {
    const submission = { _id: 'sub1', createdAt: new Date(), files: [] };
    workServiceSpy.getSubmission.and.returnValue(
      of({
        submission,
        submissions: [],
        course: { students: [] },
        assignment: null,
      })
    );

    component.ngOnInit();

    expect(component.submissionData).toEqual(submission);
  });

  it('should not set submissionData when submission lacks createdAt', () => {
    const submission = { _id: 'sub1', files: [] };
    workServiceSpy.getSubmission.and.returnValue(
      of({
        submission,
        submissions: [],
        course: { students: [] },
        assignment: null,
      })
    );

    component.ngOnInit();

    expect(component.submissionData).toBeNull();
  });

  it('should populate dataSource for instructor with students', () => {
    Object.defineProperty(oauthServiceSpy, 'userRole', { get: () => 'instructor' });
    courseServiceSpy.grabCoursePerms.and.returnValue({
      course123: { isInstructor: true },
    });
    workServiceSpy.getFileURL.and.returnValue(of('http://example.com/file'));
    workServiceSpy.getSubmission.and.returnValue(
      of({
        submission: null,
        submissions: [
          {
            student: 'student1',
            files: [{ _id: 'f1' }],
            createdAt: new Date(),
            _id: 'sub1',
            graded: false,
          },
        ],
        course: { students: [{ name: 'Alice', _id: 'student1' }] },
        assignment: null,
      })
    );

    component.ngOnInit();

    expect(component.dataSource.data.length).toBe(1);
    expect(component.dataSource.data[0].studentName).toBe('Alice');
    expect(component.dataSource.data[0].submitted).toBeTrue();
  });

  it('displayedColumns should return column keys', () => {
    expect(component.displayedColumns).toEqual(['studentName', 'submitted', 'grade', 'files']);
  });

  it('addStudentRow should add a new row', () => {
    component.addStudentRow('Alice', 'student1');
    expect(component.dataSource.data.length).toBe(1);
    expect(component.dataSource.data[0].studentName).toBe('Alice');
    expect(component.dataSource.data[0].submitted).toBeFalse();
  });

  it('addStudentRow should not add duplicate rows', () => {
    component.addStudentRow('Alice', 'student1');
    component.addStudentRow('Alice', 'student1');
    expect(component.dataSource.data.length).toBe(1);
  });

  it('addStudentRow should add multiple distinct students', () => {
    component.addStudentRow('Alice', 's1');
    component.addStudentRow('Bob', 's2');
    expect(component.dataSource.data.length).toBe(2);
  });

  it('updateSubmission should mark matching row as submitted with files', () => {
    component.addStudentRow('Alice', 'student1');
    const files: any[] = [{ _id: 'f1', key: '', friendlyName: 'doc.pdf' }];
    const submittedAt = new Date('2026-04-01');

    component.updateSubmission('Alice', files, submittedAt, 'sub1');

    const row = component.dataSource.data[0];
    expect(row.submitted).toBeTrue();
    expect(row.submittedAt).toEqual(submittedAt);
    expect(row.subId).toBe('sub1');
    expect(row.files).toEqual(files);
  });

  it('updateSubmission should not affect other rows', () => {
    component.addStudentRow('Alice', 's1');
    component.addStudentRow('Bob', 's2');
    component.updateSubmission('Alice', [], new Date(), 'sub1');

    expect(component.dataSource.data[0].submitted).toBeTrue();
    expect(component.dataSource.data[1].submitted).toBeFalse();
  });

  it('updateGrade should set grade on matching row', () => {
    component.addStudentRow('Alice', 's1');
    component.updateGrade('Alice', 85);
    expect(component.dataSource.data[0].grade).toBe(85);
  });

  it('updateGrade should not affect other rows', () => {
    component.addStudentRow('Alice', 's1');
    component.addStudentRow('Bob', 's2');
    component.updateGrade('Alice', 90);

    expect(component.dataSource.data[1].grade).toBeNull();
  });

  it('startGradeEdit should set _editingGrade and _draftGrade for instructor on submitted row', () => {
    component.userRole = 'instructor';
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: true,
      grade: 75,
      files: [],
    };

    component.startGradeEdit(row);

    expect(row._editingGrade).toBeTrue();
    expect(row._draftGrade).toBe(75);
  });

  it('startGradeEdit should do nothing if role is not instructor', () => {
    component.userRole = 'student';
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: true,
      grade: 75,
      files: [],
    };

    component.startGradeEdit(row);

    expect(row._editingGrade).toBeUndefined();
  });

  it('startGradeEdit should do nothing if row is not submitted', () => {
    component.userRole = 'instructor';
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: false,
      grade: null,
      files: [],
    };

    component.startGradeEdit(row);

    expect(row._editingGrade).toBeUndefined();
  });

  it('cancelGradeEdit should clear _editingGrade and _draftGrade', () => {
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: true,
      grade: 80,
      files: [],
      _editingGrade: true,
      _draftGrade: 80,
    };

    component.cancelGradeEdit(row);

    expect(row._editingGrade).toBeFalse();
    expect(row._draftGrade).toBeNull();
  });

  it('saveGradeEdit should no-op if row is not in edit mode', () => {
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: true,
      grade: 80,
      files: [],
      _editingGrade: false,
    };

    component.saveGradeEdit(row);

    expect(workServiceSpy.gradeSubmission).not.toHaveBeenCalled();
  });

  it('saveGradeEdit should cancel if draft grade is null', () => {
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: true,
      grade: 80,
      files: [],
      _editingGrade: true,
      _draftGrade: null,
    };

    component.saveGradeEdit(row);

    expect(workServiceSpy.gradeSubmission).not.toHaveBeenCalled();
    expect(row._editingGrade).toBeFalse();
  });

  it('saveGradeEdit should cancel if draft grade is negative', () => {
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: true,
      grade: 80,
      files: [],
      _editingGrade: true,
      _draftGrade: -1,
    };

    component.saveGradeEdit(row);

    expect(workServiceSpy.gradeSubmission).not.toHaveBeenCalled();
  });

  it('saveGradeEdit should cancel if draft grade exceeds 100', () => {
    const row: AssignmentSubmission = {
      studentName: 'Alice',
      studentId: 's1',
      submitted: true,
      grade: 80,
      files: [],
      _editingGrade: true,
      _draftGrade: 101,
    };

    component.saveGradeEdit(row);

    expect(workServiceSpy.gradeSubmission).not.toHaveBeenCalled();
  });

  it('saveGradeEdit should call gradeSubmission with valid grade', () => {
    workServiceSpy.gradeSubmission.and.returnValue(of({ message: 'ok' }));
    component.addStudentRow('Alice', 's1');

    const row = component.dataSource.data[0];
    row.subId = 'sub1';
    row.submitted = true;
    row._editingGrade = true;
    row._draftGrade = 88;

    component.saveGradeEdit(row);

    expect(workServiceSpy.gradeSubmission).toHaveBeenCalledWith('sub1', 88);
    expect(row._editingGrade).toBeFalse();
    expect(row._draftGrade).toBeNull();
  });

  it('onEditorChange should update markdownPreview and currentSendValue', () => {
    component.onEditorChange({ target: { value: 'new content' } });
    expect(component.markdownPreview).toBe('new content');
    expect(component.currentSendValue).toBe(btoa('new content'));
  });

  it('onEditorChange should set saveUnlocked when content differs from original', () => {
    component.markdownContent = 'original';
    component.onEditorChange({ target: { value: 'changed' } });
    expect(component.saveUnlocked).toBeTrue();
  });

  it('onEditorChange should set saveUnlocked to false when content matches original', () => {
    component.markdownContent = 'original';
    component.onEditorChange({ target: { value: 'original' } });
    expect(component.saveUnlocked).toBeFalse();
  });

  it('onEditorChange should handle missing target gracefully', () => {
    component.onEditorChange({});
    expect(component.markdownPreview).toBe('');
  });

  it('addFiles should add PDF files to the files list', () => {
    const pdfFile = new File(['content'], 'doc.pdf', { type: 'application/pdf' });
    component.addFiles([pdfFile]);
    expect(component.files.length).toBe(1);
    expect(component.files[0].file).toBe(pdfFile);
    expect(component.files[0].progress).toBe(0);
    expect(component.files[0].uploading).toBeFalse();
  });

  it('addFiles should reject non-PDF files', () => {
    const txtFile = new File(['content'], 'notes.txt', { type: 'text/plain' });
    const imgFile = new File(['content'], 'photo.jpg', { type: 'image/jpeg' });
    component.addFiles([txtFile, imgFile]);
    expect(component.files.length).toBe(0);
  });

  it('addFiles should only add PDFs from a mixed list', () => {
    const pdf = new File([''], 'a.pdf', { type: 'application/pdf' });
    const txt = new File([''], 'b.txt', { type: 'text/plain' });
    component.addFiles([pdf, txt]);
    expect(component.files.length).toBe(1);
  });

  it('removeFile should remove file at given index', () => {
    const pdf1 = new File([''], 'a.pdf', { type: 'application/pdf' });
    const pdf2 = new File([''], 'b.pdf', { type: 'application/pdf' });
    component.addFiles([pdf1, pdf2]);

    component.removeFile(0);

    expect(component.files.length).toBe(1);
    expect(component.files[0].file).toBe(pdf2);
  });

  it('uploadAll should set uploading to true and start sequential upload', () => {
    spyOn(component, 'uploadSequential');
    component.uploadAll();
    expect(component.uploading).toBeTrue();
    expect(component.uploadSequential).toHaveBeenCalledWith(0);
  });

  it('uploadSequential should set uploading to false when index >= files length', () => {
    component.uploading = true;
    component.files = [];
    component.uploadSequential(0);
    expect(component.uploading).toBeFalse();
  });

  it('onDragOver should set isDragging to true', () => {
    const event = { preventDefault: jasmine.createSpy() } as any;
    component.onDragOver(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.isDragging).toBeTrue();
  });

  it('onDragLeave should set isDragging to false', () => {
    component.isDragging = true;
    const event = { preventDefault: jasmine.createSpy() } as any;
    component.onDragLeave(event);
    expect(component.isDragging).toBeFalse();
  });

  it('onDrop should call addFiles with dropped PDF files and clear isDragging', () => {
    spyOn(component, 'addFiles');
    const pdf = new File([''], 'dropped.pdf', { type: 'application/pdf' });
    const event = {
      preventDefault: jasmine.createSpy(),
      dataTransfer: { files: [pdf] },
    } as any;

    component.isDragging = true;
    component.onDrop(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.isDragging).toBeFalse();
    expect(component.addFiles).toHaveBeenCalledWith([pdf]);
  });

  it('onDrop should handle null dataTransfer gracefully', () => {
    spyOn(component, 'addFiles');
    const event = { preventDefault: jasmine.createSpy(), dataTransfer: null } as any;
    component.onDrop(event);
    expect(component.addFiles).toHaveBeenCalledWith([]);
  });

  it('onFileSelected should call addFiles with selected files', () => {
    spyOn(component, 'addFiles');
    const pdf = new File([''], 'upload.pdf', { type: 'application/pdf' });
    const input = { files: [pdf], value: '' } as any;
    const event = { target: input } as any;

    component.onFileSelected(event);

    expect(component.addFiles).toHaveBeenCalledWith([pdf]);
    expect(input.value).toBe('');
  });

  it('onFileSelected should no-op when no files are present', () => {
    spyOn(component, 'addFiles');
    const event = { target: { files: null } } as any;
    component.onFileSelected(event);
    expect(component.addFiles).not.toHaveBeenCalled();
  });
});
