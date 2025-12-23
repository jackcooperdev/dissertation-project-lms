import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import {SharedModule} from './shared/shared.module';
import {MaterialModule} from './shared/material.module';
import { HeaderComponent } from './layout/header/header.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { WelcomeComponent } from './features/welcome/welcome.component';
import {HTTP_INTERCEPTORS, HttpClientModule} from '@angular/common/http';
import {AuthInterceptor} from './core/interceptors/auth.interceptor';
import {FormsModule} from '@angular/forms';
import { CourseScreenComponent } from './features/course/course-screen/course-screen.component';
import {MarkdownModule, MARKED_OPTIONS, provideMarkdown} from 'ngx-markdown';
import {markedOptionsFactory} from './shared/marked-options-factory';
import { ModuleDisplayComponent } from './features/course/module-display/module-display.component';
import { ModuleListComponent } from './features/course/module-list/module-list.component';
import { AssignmentListComponent } from './features/course/assignment-list/assignment-list.component';
import { AssignmentViewComponent } from './features/course/assignment-view/assignment-view.component';
import { JoinCourseDialogComponent } from './features/join-course-dialog/join-course-dialog.component';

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

  ],
  imports: [
    BrowserModule,
    FormsModule,
      MarkdownModule.forRoot({
      markedOptions: {
        provide: MARKED_OPTIONS,
        useFactory: markedOptionsFactory,
      },
    }),
    HttpClientModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    SharedModule,
    MaterialModule
  ],
  providers: [
    provideAnimationsAsync(), {provide:HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true},
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
