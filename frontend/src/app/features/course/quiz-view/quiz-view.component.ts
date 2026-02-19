import {Component, OnDestroy, OnInit} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {WorkService} from '../../../core/services/work.service';
import {AuthService} from '../../../core/services/auth.service';
import {ActivatedRoute, Router} from '@angular/router';
import {CourseService} from '../../../core/services/course.service';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {TranslateService} from '@ngx-translate/core';
import {interval, Subject, takeUntil} from 'rxjs';

export interface QuizQuestion {
  _id: string;
  type: 'short' | 'long' | 'mcq';
  question: string;
  marks: number;
  mcq_answers?: string[];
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

  courseId: any;
  quizStarted: boolean = false;
  submitted: boolean;
  questions: any[]
  timer: any;
  quizForm!: FormGroup;
  private destroy$ = new Subject<void>();

  totalSeconds: any;
  remainingSeconds: any;

  markdownContent = '';

  constructor(private http: HttpClient, private translate: TranslateService, private workService: WorkService, private auth: AuthService, private router: Router, private route: ActivatedRoute, private courseService: CourseService, private fb: FormBuilder) {
  }

  ngOnInit() {
    this.route.paramMap.subscribe(param => {
      this.courseIdent = param.get('id');
      this.quizId = param.get('assignID');
      this.userRole = this.auth.userRole;
    });

    this.courseId = this.courseService.exchangeIdent(this.courseIdent);

    this.workService.getAssignment(this.courseId, this.quizId).subscribe(data => {
      this.quizData = data;
      this.questions = this.quizData.questions;

      const group: any = {};

      this.questions.forEach(question => {
        group[question._id] = ['', Validators.required]
      })

      this.totalSeconds = this.quizData.timeLimit;
      this.remainingSeconds = this.totalSeconds;

      this.quizForm = this.fb.group(group);

      console.log(this.quizForm)


      this.markdownContent = atob(this.quizData.description)
    })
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

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }


  startQuiz() {
    this.quizStarted = true;
    this.startTimer(this.totalSeconds)

  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  autoSubmit() {
    console.log('Time up — auto submitting');
    this.submit(true);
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
    return this.remainingSeconds <= 60; // last 60 seconds
  }


  submit(override: boolean = false) {
    if (this.quizForm.invalid && !override) {
      this.quizForm.markAllAsTouched();
      let confirmInvalid = confirm(this.translate.instant('QUIZ.SUBMIT_INCOMPLETE'));
      if (!confirmInvalid) {
        return;
      } else {
        this.submitted = true;
      }
    } else {
      this.submitted = true;
    }
    console.log('Form Value:', this.quizForm.value);
  }



  markedForReview = new Set<string>();
  currentQuestionIndex = 0;

  isAnswered(q: any): boolean {
    const value = this.quizForm.get(q.id)?.value;
    return value !== null && value !== undefined && value !== '';
  }

  isMarked(q: any): boolean {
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

    // Optional smooth scroll
    const el = document.getElementById('question-' + index);
    el?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }


}
