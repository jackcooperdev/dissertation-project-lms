// noinspection JSDeprecatedSymbols

import {APP_INITIALIZER, NgModule} from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import {SharedModule} from './shared/shared.module';
import {MaterialModule} from './shared/material.module';
import { HeaderComponent } from './layout/header/header.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { WelcomeComponent } from './features/welcome/welcome.component';
import {HTTP_INTERCEPTORS, HttpClientModule} from '@angular/common/http';
import {AuthInterceptor} from './core/interceptors/auth.interceptor';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import { CourseScreenComponent } from './features/course/course-screen/course-screen.component';
import {MarkdownModule} from 'ngx-markdown';
import { ModuleDisplayComponent } from './features/course/module-display/module-display.component';
import { ModuleListComponent } from './features/course/module-list/module-list.component';
import { AssignmentListComponent } from './features/course/assignment-list/assignment-list.component';
import { AssignmentViewComponent } from './features/course/assignment-view/assignment-view.component';
import { JoinCourseDialogComponent } from './features/join-course-dialog/join-course-dialog.component';
import { CreateCourseDialogComponent } from './features/create-course-dialog/create-course-dialog.component';
import {
  HtmlEditorService,
  ImageService,
  LinkService,
  RichTextEditorAllModule,
  ToolbarService
} from '@syncfusion/ej2-angular-richtexteditor';
import { CreateCatComponent } from './features/course/create-cat/create-cat.component';
import {MatOption, MatSelect} from '@angular/material/select';
import { CreateAssignmentComponent } from './features/course/create-assignment/create-assignment.component';
import {provideNativeDateAdapter} from '@angular/material/core';
import {MatDatepicker, MatDatepickerInput, MatDatepickerToggle} from '@angular/material/datepicker';
import {
  MatCell, MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow, MatHeaderRowDef,
  MatRow, MatRowDef,
  MatTable
} from "@angular/material/table";
import {provideTranslateService, TranslatePipe} from '@ngx-translate/core';
import {provideTranslateHttpLoader} from '@ngx-translate/http-loader';
import { QuizListComponent } from './features/course/quiz-list/quiz-list.component';
import { QuizViewComponent } from './features/course/quiz-view/quiz-view.component';
import { VerifyEmailComponent } from './features/auth/verify-email/verify-email.component';
import { VerifyConfirmedComponent } from './features/auth/verify-confirmed/verify-confirmed.component';
import { CallbackComponent } from './features/auth/callback/callback.component';
import {OAuthModule} from 'angular-oauth2-oidc';
import {MatSidenavModule} from '@angular/material/sidenav';
import { ManageCourseComponent } from './features/course/manage-course/manage-course.component';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import { ManageComponent } from './features/auth/manage/manage.component';
import {OAuthWrapperService} from './core/services/oauth.service';
import { AdminPanelComponent } from './features/admin-panel/admin-panel.component';

export function initAuth(oauth: OAuthWrapperService) {
  return () => oauth.init();
}




@NgModule({
  declarations: [
    AppComponent,
     LoginComponent,
    DashboardComponent,
    HeaderComponent,
    RegisterComponent,
    WelcomeComponent,
    CourseScreenComponent,
    ModuleDisplayComponent,
    ModuleListComponent,
    AssignmentListComponent,
    AssignmentViewComponent,
    JoinCourseDialogComponent,
    CreateCourseDialogComponent,
    CreateCatComponent,
    CreateAssignmentComponent,
    QuizListComponent,
    QuizViewComponent,
    VerifyEmailComponent,
    VerifyConfirmedComponent,
    CallbackComponent,
    ManageCourseComponent,
    ManageComponent,
    AdminPanelComponent,

  ],
  imports: [
    BrowserModule,
    OAuthModule.forRoot(),
    FormsModule,
    MarkdownModule.forRoot({}),
    HttpClientModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    RichTextEditorAllModule,
    SharedModule,
    MaterialModule,
    ReactiveFormsModule,
    MatSelect,
    MatOption,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatDatepicker,
    MatTable,
    MatSlideToggleModule,
    MatHeaderCell,
    MatCell,
    MatHeaderRow,
    MatSidenavModule,
    MatRow,
    MatColumnDef,
    MatHeaderCellDef,
    MatCellDef,
    MatHeaderRowDef,
    MatRowDef,
    TranslatePipe,
  ],
  providers: [
    {
      provide:APP_INITIALIZER,
      useFactory:initAuth,
      deps: [OAuthWrapperService],
      multi: true,
    },
    provideNativeDateAdapter(),{provide:HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true},ToolbarService,LinkService,ImageService,HtmlEditorService,
    provideTranslateService({
      lang:'en',
      fallbackLang:'en',
      loader: provideTranslateHttpLoader({
        prefix:'./assets/i18n/',
        suffix:'.json'
      })
    })
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
