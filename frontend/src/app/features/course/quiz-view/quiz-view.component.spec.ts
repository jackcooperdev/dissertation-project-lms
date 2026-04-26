import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { QuizViewComponent, QuizQuestion } from './quiz-view.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { NO_ERRORS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkService } from '../../../core/services/work.service';
import { CourseService } from '../../../core/services/course.service';
import { OAuthWrapperService } from '../../../core/services/oauth.service';
import { TranslateService } from '@ngx-translate/core';

@Pipe({ name: 'translate', standalone: true })
class MockTranslatePipe implements PipeTransform {
  transform(value: string): string { return value; }
}


const MOCK_QUESTIONS: QuizQuestion[] = [
  { _id: 'q1', type: 'mcq', question: 'What is 2+2?', marks: 1, mcq_answers: ['3', '4', '5'], mcq_answer: 1, short_answers: [] },
  { _id: 'q2', type: 'short', question: 'Name a planet', marks: 2, mcq_answers: [], short_answers: ['Earth'] },
];

const MOCK_QUIZ_DATA = {
  _id: 'quiz123',
  questions: MOCK_QUESTIONS,
  timeLimit: 60000,
  description: btoa('Quiz description'),
  maxMarks: 10,
  locked: false,
};

const MOCK_PARAM_MAP = {
  has: (key: string) => ['id', 'assignID'].includes(key),
  get: (key: string) => key === 'id' ? 'course-ident-1' : key === 'assignID' ? 'quiz123' : null,
  keys: ['id', 'assignID'],
};


describe('QuizViewComponent', () => {
  let component: QuizViewComponent;
  let fixture: ComponentFixture<QuizViewComponent>;
  let workServiceSpy: jasmine.SpyObj<WorkService>;
  let courseServiceSpy: jasmine.SpyObj<CourseService>;
  let oauthServiceSpy: jasmine.SpyObj<OAuthWrapperService>;
  let translateServiceSpy: jasmine.SpyObj<TranslateService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    workServiceSpy = jasmine.createSpyObj('WorkService', [
      'getAssignment', 'getSubmission', 'sendQuiz', 'gradeQuizQuestion',
      'lockQuiz', 'updateQuizQuestions', 'updateContent',
    ]);
    courseServiceSpy = jasmine.createSpyObj('CourseService', ['exchangeIdent']);
    oauthServiceSpy = jasmine.createSpyObj('OAuthWrapperService', [], { userRole: 'student' });
    translateServiceSpy = jasmine.createSpyObj('TranslateService', ['instant']);
    routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl', 'navigate'], { url: '/course/1/quiz/quiz123' });

    workServiceSpy.getAssignment.and.returnValue(of({ ...MOCK_QUIZ_DATA, questions: [...MOCK_QUESTIONS] }));
    workServiceSpy.getSubmission.and.returnValue(of({ submission: null, submissions: [], course: null, assignment: null }));
    courseServiceSpy.exchangeIdent.and.returnValue('course123');
    translateServiceSpy.instant.and.returnValue('Are you sure?');
    routerSpy.navigateByUrl.and.returnValue(Promise.resolve(true));
    routerSpy.navigate.and.returnValue(Promise.resolve(true));

    await TestBed.configureTestingModule({
      declarations: [QuizViewComponent],
      imports: [CommonModule, ReactiveFormsModule, MockTranslatePipe],
      providers: [
        FormBuilder,
        { provide: WorkService, useValue: workServiceSpy },
        { provide: CourseService, useValue: courseServiceSpy },
        { provide: OAuthWrapperService, useValue: oauthServiceSpy },
        { provide: TranslateService, useValue: translateServiceSpy },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(MOCK_PARAM_MAP),
            snapshot: { paramMap: { get: (k: string) => k === 'id' ? 'course-ident-1' : 'quiz123' } },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(QuizViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    if (component) component.stopTimer();
  });


  it('should create', () => {
    expect(component).toBeTruthy();
  });


  it('should load quiz data on init', () => {
    expect(workServiceSpy.getAssignment).toHaveBeenCalledWith('course123', 'quiz123');
    expect(component.quizData._id).toBe('quiz123');
    expect(component.questions.length).toBe(2);
  });

  it('should derive totalSeconds and remainingSeconds from timeLimit', () => {
    expect(component.totalSeconds).toBe(60);
    expect(component.remainingSeconds).toBe(60);
  });

  it('should decode base64 description on init', () => {
    expect(component.markdownContent).toBe('Quiz description');
    expect(component.markdownPreview).toBe('Quiz description');
  });

  it('should build a form group with a control per question', () => {
    expect(component.quizForm.contains('q1')).toBeTrue();
    expect(component.quizForm.contains('q2')).toBeTrue();
  });

  it('should mark submitted and populate subData when submission exists', () => {
    const submission = { _id: 'sub1', grade: 8, answers: {} };
    workServiceSpy.getSubmission.and.returnValue(of({ submission, submissions: [], course: null, assignment: null }));

    component.ngOnInit();

    expect(component.submitted).toBeTrue();
    expect(component.subData).toEqual(submission);
  });


  it('should decrement remainingSeconds every second', fakeAsync(() => {
    component.remainingSeconds = 5;
    component.startTimer(5);

    tick(1000);
    expect(component.remainingSeconds).toBe(4);

    tick(2000);
    expect(component.remainingSeconds).toBe(2);

    component.stopTimer();
  }));
  it('should stop timer and null timerInterval', () => {
    component.startTimer(30);
    component.stopTimer();

    expect(component['timerInterval']).toBeNull();
  });

  it('startQuiz should set quizStarted and start timer', () => {
    spyOn(component, 'startTimer');

    component.startQuiz();

    expect(component.quizStarted).toBeTrue();
    expect(component.startTimer).toHaveBeenCalledWith(component.totalSeconds);
  });


  it('isWarning should be true when remainingSeconds <= 60', () => {
    component.remainingSeconds = 60;
    expect(component.isWarning).toBeTrue();

    component.remainingSeconds = 0;
    expect(component.isWarning).toBeTrue();
  });

  it('isWarning should be false when remainingSeconds > 60', () => {
    component.remainingSeconds = 61;
    expect(component.isWarning).toBeFalse();
  });


  it('formattedTime should format mm:ss with zero-padded seconds', () => {
    component.remainingSeconds = 125;
    expect(component.formattedTime).toBe('2:05');

    component.remainingSeconds = 60;
    expect(component.formattedTime).toBe('1:00');

    component.remainingSeconds = 9;
    expect(component.formattedTime).toBe('0:09');
  });

  it('formattedStaticTime should format from totalSeconds', () => {
    component.totalSeconds = 90;
    expect(component.formattedStaticTime).toBe('1:30');
  });


  it('markForLater should add id to markedForReview', () => {
    component.markForLater('q1');
    expect(component.markedForReview.has('q1')).toBeTrue();
  });

  it('markForLater should remove id if already marked', () => {
    component.markedForReview.add('q1');
    component.markForLater('q1');
    expect(component.markedForReview.has('q1')).toBeFalse();
  });

  it('isMarked should return true when question is in set', () => {
    component.markedForReview.add('q1');
    expect(component.isMarked({ _id: 'q1' } as any)).toBeTrue();
  });

  it('isMarked should return false when question is not in set', () => {
    expect(component.isMarked({ _id: 'q99' } as any)).toBeFalse();
  });


  it('isAnswered should return true when form control has a value', () => {
    component.quizForm.get('q1')?.setValue('some answer');
    expect(component.isAnswered({ _id: 'q1' } as any)).toBeTrue();
  });

  it('isAnswered should return false when form control is empty', () => {
    component.quizForm.get('q1')?.setValue('');
    expect(component.isAnswered({ _id: 'q1' } as any)).toBeFalse();
  });

  it('isAnswered should return false when form control value is null', () => {
    component.quizForm.get('q1')?.setValue(null);
    expect(component.isAnswered({ _id: 'q1' } as any)).toBeFalse();
  });


  it('goToQuestion should update currentQuestionIndex', () => {
    component.goToQuestion(1);
    expect(component.currentQuestionIndex).toBe(1);
  });


  it('addQuestion mcq should append question with two default options', () => {
    const before = component.questions.length;
    component.addQuestion('mcq');

    expect(component.questions.length).toBe(before + 1);
    const added = component.questions[component.questions.length - 1];
    expect(added.type).toBe('mcq');
    expect(added.mcq_answers.length).toBe(2);
    expect(added.mcq_answer).toBe(0);
  });

  it('addQuestion short should append question with one default answer', () => {
    component.addQuestion('short');
    const added = component.questions[component.questions.length - 1];
    expect(added.type).toBe('short');
    expect(added.short_answers.length).toBe(1);
  });

  it('addQuestion long should append a long question', () => {
    const before = component.questions.length;
    component.addQuestion('long');
    expect(component.questions.length).toBe(before + 1);
    expect(component.questions[component.questions.length - 1].type).toBe('long');
  });


  it('removeQuestion should remove the question at the given index', () => {
    component.questions = [
      { _id: 'q1', type: 'short', question: 'Q1', marks: 1, mcq_answers: [], short_answers: [] },
      { _id: 'q2', type: 'short', question: 'Q2', marks: 1, mcq_answers: [], short_answers: [] },
    ];
    component.removeQuestion(0);

    expect(component.questions.length).toBe(1);
    expect(component.questions[0]._id).toBe('q2');
  });


  it('addOption should push an empty string to mcq_answers', () => {
    const q: any = { mcq_answers: ['A', 'B'] };
    component.addOption(q);
    expect(q.mcq_answers).toEqual(['A', 'B', '']);
  });

  it('addOption should initialize mcq_answers if undefined', () => {
    const q: any = {};
    component.addOption(q);
    expect(q.mcq_answers).toEqual(['']);
  });

  it('addShortAnswer should push an empty string to short_answers', () => {
    const q: any = { short_answers: ['Earth'] };
    component.addShortAnswer(q);
    expect(q.short_answers).toEqual(['Earth', '']);
  });

  it('addShortAnswer should initialize short_answers if undefined', () => {
    const q: any = {};
    component.addShortAnswer(q);
    expect(q.short_answers).toEqual(['']);
  });


  it('onEditorChange should update markdownPreview and currentSendValue', () => {
    component.onEditorChange({ target: { value: 'hello world' } });
    expect(component.markdownPreview).toBe('hello world');
    expect(component.currentSendValue).toBe(btoa('hello world'));
  });

  it('onEditorChange should set saveUnlocked true when content differs from original', () => {
    component.markdownContent = 'original';
    component.onEditorChange({ target: { value: 'changed' } });
    expect(component.saveUnlocked).toBeTrue();
  });

  it('onEditorChange should set saveUnlocked false when content matches original', () => {
    component.markdownContent = 'original';
    component.onEditorChange({ target: { value: 'original' } });
    expect(component.saveUnlocked).toBeFalse();
  });

  it('onEditorChange should handle missing target gracefully', () => {
    component.onEditorChange({});
    expect(component.markdownPreview).toBe('');
  });


  it('quizPercentTeacher should return floored percentage', () => {
    expect(component.quizPercentTeacher(7, 10)).toBe(70);
    expect(component.quizPercentTeacher(1, 3)).toBe(33);
    expect(component.quizPercentTeacher(0, 10)).toBe(0);
    expect(component.quizPercentTeacher(10, 10)).toBe(100);
  });


  it('submit should no-op if already submitted', () => {
    component.submitted = true;
    component.submit();
    expect(workServiceSpy.sendQuiz).not.toHaveBeenCalled();
  });

  it('submit with override=true should submit even if form is invalid', () => {
    workServiceSpy.sendQuiz.and.returnValue(of({ message: 'ok' }));
    component.submitted = false;

    component.submit(true);

    expect(component.submitted).toBeTrue();
    expect(component.quizForm.disabled).toBeTrue();
    expect(workServiceSpy.sendQuiz).toHaveBeenCalledWith(component.quizForm.value, 'quiz123');
  });

  it('submit with valid form should submit and disable form', () => {
    workServiceSpy.sendQuiz.and.returnValue(of({ message: 'ok' }));
    component.submitted = false;
    component.quizForm.get('q1')?.setValue('answer 1');
    component.quizForm.get('q2')?.setValue('answer 2');

    component.submit();

    expect(component.submitted).toBeTrue();
    expect(component.quizForm.disabled).toBeTrue();
    expect(workServiceSpy.sendQuiz).toHaveBeenCalled();
  });

  it('submit should call stopTimer', () => {
    spyOn(component, 'stopTimer');
    workServiceSpy.sendQuiz.and.returnValue(of({ message: 'ok' }));
    component.submitted = false;

    component.submit(true);

    expect(component.stopTimer).toHaveBeenCalled();
  });


  it('autoSubmit should no-op if already submitted', () => {
    spyOn(component, 'submit');
    component.submitted = true;
    component.autoSubmit();
    expect(component.submit).not.toHaveBeenCalled();
  });

  it('autoSubmit should call submit(true) if not yet submitted', () => {
    spyOn(component, 'submit');
    component.submitted = false;
    component.autoSubmit();
    expect(component.submit).toHaveBeenCalledWith(true);
  });


  it('ngOnDestroy should stop the timer', () => {
    spyOn(component, 'stopTimer');
    component.ngOnDestroy();
    expect(component.stopTimer).toHaveBeenCalled();
  });
});
