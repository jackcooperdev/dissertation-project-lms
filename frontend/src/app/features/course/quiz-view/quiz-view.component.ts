import {Component, OnDestroy, OnInit} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {WorkService} from '../../../core/services/work.service';
import {ActivatedRoute, Router} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {TranslateService} from '@ngx-translate/core';
import {Subject} from 'rxjs';
import {OAuthWrapperService} from '../../../core/services/oauth.service';

export interface QuizQuestion {
  _id: string;
  type: 'short' | 'long' | 'mcq';
  question: string;
  marks: number;
  mcq_answers: string[];
  mcq_answer?:number;
  short_answers: string[];
}

@Component({
  selector: 'app-quiz-view',
  standalone: false,
  templateUrl: './quiz-view.component.html',
  styleUrl: './quiz-view.component.scss',
})
export class QuizViewComponent implements OnInit, OnDestroy {
  courseIdent: any;
  quizId: any;
  userRole: any;
  quizData: any;
  private timerInterval: any;
  userLang:any = localStorage.getItem('lang') || 'en';
  markdownPreview = '';


  toolbarSettings = {
    items: [
      'Bold', 'Italic', 'StrikeThrough',
      '|',
      'Formats',
      'OrderedList', 'UnorderedList',
      '|',
      'CreateLink', 'Image',
      '|',
      'Undo', 'Redo'
    ]
  };

  courseId: any;
  quizStarted: boolean = false;
  submitted: boolean = false;
  marked: boolean = false;
  subData: any = null;
  questions: QuizQuestion[] = [];
  quizForm!: FormGroup;
  finalGrade!: number;
  private destroy$ = new Subject<void>();
  answerKey: any
  totalSeconds: number = 0;
  currentSendValue = '';
  remainingSeconds: number = 0;
  testSub: any;
  markdownContent = '';
  submissions: any = [];
  studentsInCourse: any;
  saveUnlocked: boolean = false;
  locked: boolean = true;
  markedForReview = new Set<string>();
  currentQuestionIndex = 0;

  constructor(
    private http: HttpClient,
    private translate: TranslateService,
    private workService: WorkService,
    private router: Router,
    private route: ActivatedRoute,
    private courseService: CourseService,
    private fb: FormBuilder,
    private auth: OAuthWrapperService
  ) {
  }

  ngOnInit() {
    this.route.paramMap.subscribe(param => {
      this.courseIdent = param.get('id');
      this.quizId = param.get('assignID');
      this.userRole = this.auth.userRole;
      //this.userRole = 'CHANGE_ME'
    });

    this.courseId = this.courseService.exchangeIdent(this.courseIdent);

    this.workService.getAssignment(this.courseId, this.quizId).subscribe(data => {
      this.quizData = data;
      this.questions = this.quizData.questions;
      console.log(this.quizData);
      this.locked = this.quizData.locked;
      const group: any = {};
      this.questions.forEach(q => {
        group[q._id] = ['', Validators.required];
      });

      this.quizForm = this.fb.group(group);
      if (this.submitted) {
        this.handleSubmittedQuiz()
      }
      //this.handleSubmittedQuiz();

      this.totalSeconds = this.quizData.timeLimit / 1000;
      this.remainingSeconds = this.totalSeconds;

      this.markdownContent = atob(this.quizData.description);
      this.markdownPreview = atob(this.quizData.description);
    });
    this.workService.getSubmission(this.courseId, this.quizId, this.userRole).subscribe(data => {
      if (data.submission && data.submission._id) {
        this.submitted = true;
        this.subData = data.submission;
        this.finalGrade = Math.round(this.subData.grade / this.quizData.maxMarks)
      } else if (data.submissions) {
        let studentTemp = data.course.students;

          for (let students of studentTemp) {
            let obj = {
              student:students,
              exists:false,
              subData:{},
              assignmentData:data.assignment
            }

            for (let sub of data.submissions) {
              if (sub.student === obj.student._id) {
                obj.subData = sub;
                obj.exists = true;
              }
            }
            this.submissions.push(obj)
          }

        this.testSub = data.submissions[0];

      }
    })
  }

  changeMarks(qId: any) {
    let newGrade = prompt("Enter Grade:")
    this.workService.gradeQuizQuestion(this.testSub._id,qId,newGrade).subscribe(data => {
      this.testSub.answers[qId].marks = newGrade
      this.reloadRoute()
    })
  }

  lockAndSendQuiz() {
    let confirmed = confirm(this.translate.instant('QUIZ.LOCK_AND_SUBMIT_QUIZ'))
    if (confirmed) {
      this.saveQuizQuestions();
      this.workService.lockQuiz(this.quizId).subscribe(data => {
        console.log('saved')
        this.locked = true;
      })
    }

  }

  handleStudentQuiz(answers: any) {
    this.quizForm.disable()
    for (let ques of Object.keys(answers.answers)) {
      let quesData = answers[ques]
      this.quizForm.get(ques)?.setValue(answers.answers[ques].answer)
    }
    //this.quizForm.get('6994e95529e896fa2e0f313f')?.setValue('test');
    //this.quizForm.get('6994e7fb304bc4f1f4adda55')?.setValue('a car');
  }
    onEditorChange(event: any) {
    const value = event.target?.value ?? '';
    this.markdownPreview = value;
    this.currentSendValue = btoa(value);
    this.saveUnlocked = btoa(this.markdownContent) !== this.currentSendValue;
  }


  handleSubmittedQuiz() {
    this.quizForm.disable()
    for (let ques of Object.keys(this.subData.answers)) {
      let quesData = this.subData.answers[ques]

      this.quizForm.get(ques)?.setValue(this.subData.answers[ques].answer)
    }
    //this.quizForm.get('6994e95529e896fa2e0f313f')?.setValue('test');
    //this.quizForm.get('6994e7fb304bc4f1f4adda55')?.setValue('a car');
  }

  addQuestion(type: 'mcq' | 'short' | 'long') {

    const newQuestion: QuizQuestion = {
      _id: crypto.randomUUID(),
      type,
      question: '',
      marks: 1,
      mcq_answers: [],
      short_answers: []
    };

    if (type === 'mcq') {
      newQuestion.mcq_answers = ['', ''];
      newQuestion.mcq_answer = 0;
    }

    if (type === 'short') {
      newQuestion.short_answers = [''];
    }

    this.questions.push(newQuestion);
  }

  removeQuestion(index: number) {
    this.questions.splice(index, 1);
  }

  addOption(q: QuizQuestion) {
    if (!q.mcq_answers) q.mcq_answers = [];
    q.mcq_answers.push('');
  }

  addShortAnswer(q: QuizQuestion) {
    if (!q.short_answers) q.short_answers = [];
    q.short_answers.push('');
  }

  saveQuizQuestions() {

    const payload = {
      questions: this.questions
    };
    console.log(payload);
   this.workService.updateQuizQuestions(this.quizId, this.questions)
      .subscribe({
        next: () => {
          console.log('saved')
        },
        error: err => console.error(err)
      });

  }

  startQuiz() {
    this.quizStarted = true;
    this.startTimer(this.totalSeconds);
  }

  startTimer(durationSeconds: number) {
    let remaining = durationSeconds;

    this.timerInterval = setInterval(() => {
      if (remaining <= 0) {
        this.stopTimer();
        this.autoSubmit();
        return;
      }

      remaining--;
      this.remainingSeconds = remaining;
    }, 1000);
  }
    saveModule() {
    this.workService.updateContent({pageContent: this.currentSendValue}, this.quizId)
      .subscribe({
        next: () => {
          this.markdownContent = atob(this.currentSendValue);
          this.saveUnlocked = false;
        },
        error: (err: Error) => {
          console.error(err);
        }
      });
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  autoSubmit() {
    if (this.submitted) return;
    this.submit(true);
  }

  /* ================= SUBMIT ================= */

  submit(override: boolean = false) {
    if (this.submitted) return;

    if (this.quizForm.invalid && !override) {
      this.quizForm.markAllAsTouched();
      const confirmInvalid = confirm(
        this.translate.instant('QUIZ.SUBMIT_INCOMPLETE')
      );
      if (!confirmInvalid) return;
    }

    this.submitted = true;
    this.stopTimer();
    this.quizForm.disable();

    this.workService.sendQuiz(this.quizForm.value,this.quizData._id).subscribe(out => {
      this.reloadRoute();
    })
  }

    reloadRoute() {
    const url = this.router.url;
    this.router.navigateByUrl('/', {skipLocationChange: true}).then(() => {
      this.router.navigate([url]);
    });
  }


  isAnswered(q: QuizQuestion): boolean {
    const value = this.quizForm.get(q._id)?.value;
    return value !== null && value !== undefined && value !== '';
  }

  isMarked(q: QuizQuestion): boolean {
    return this.markedForReview.has(q._id);
  }

  markForLater(id: string) {
    if (this.markedForReview.has(id)) {
      this.markedForReview.delete(id);
    } else {
      this.markedForReview.add(id);
    }
  }

  goToQuestion(index: number) {
    this.currentQuestionIndex = index;
    const el = document.getElementById('question-' + index);
    el?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  get progressPercent(): number {
    if (!this.questions.length) return 0;
    const answered = this.questions.filter(q => this.isAnswered(q)).length;
    return (answered / this.questions.length) * 100;
  }

  get quizPercent(): number {
    const score= this.subData.grade;
    const max = this.quizData.maxMarks;

    return Math.floor(score/max*100)
  }

  quizPercentTeacher(score:number,max:number): number {

    return Math.floor(score/max*100)
  }



  get formattedTime(): string {
    const minutes = Math.floor(this.remainingSeconds / 60);
    const seconds = this.remainingSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  get formattedStaticTime(): string {
    const minutes = Math.floor(this.totalSeconds / 60);
    const seconds = this.totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  get isWarning(): boolean {
    return this.remainingSeconds <= 60;
  }

  ngOnDestroy() {
    this.stopTimer();
    this.destroy$.next();
    this.destroy$.complete();
  }

}
