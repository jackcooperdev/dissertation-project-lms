import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';

import {LoginComponent} from './features/auth/login/login.component';
import {DashboardComponent} from './features/dashboard/dashboard.component';
import {RegisterComponent} from './features/auth/register/register.component';
import {AuthGuard} from './core/guards/auth.guard';
import {CourseScreenComponent} from './features/course/course-screen/course-screen.component';
import {ModuleDisplayComponent} from './features/course/module-display/module-display.component';
import {ModuleListComponent} from './features/course/module-list/module-list.component';
import {AssignmentListComponent} from './features/course/assignment-list/assignment-list.component';
import {AssignmentViewComponent} from './features/course/assignment-view/assignment-view.component';
import {QuizListComponent} from './features/course/quiz-list/quiz-list.component';
import {QuizViewComponent} from './features/course/quiz-view/quiz-view.component';
import {VerifyEmailComponent} from './features/auth/verify-email/verify-email.component';
import {VerifyConfirmedComponent} from './features/auth/verify-confirmed/verify-confirmed.component';
import {CallbackComponent} from './features/auth/callback/callback.component';
import {ManageCourseComponent} from './features/course/manage-course/manage-course.component';
import {ManageComponent} from './features/auth/manage/manage.component';
import {AdminPanelComponent} from './features/admin-panel/admin-panel.component';

const routes: Routes = [
  {path: '', component: DashboardComponent, canActivate: [AuthGuard]},
  {path: 'login', component: LoginComponent},
  {path: 'register', component: RegisterComponent},
  {path: 'verify', component: VerifyEmailComponent},
  {path:'auth/callback', component:CallbackComponent},
  {path: 'verify-complete',component: VerifyConfirmedComponent},
  {path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard]},
  {path: 'settings', component: ManageComponent, canActivate: [AuthGuard]},
  {path: 'admin', component: AdminPanelComponent, canActivate: [AuthGuard]},
  /*{path: 'course/:id/module/:modId', component: ModuleDisplayComponent,canActivate: [AuthGuard]},*/
  /*{path: 'course/:id/assignment/:assignID', component: AssignmentViewComponent,canActivate: [AuthGuard]},*/

  {
    path: 'course/:id', component: CourseScreenComponent, canActivate: [AuthGuard], children: [
      {path: 'main', component: ModuleDisplayComponent},
      {path: 'modules', component: ModuleListComponent},
      {path:'assignments', component: AssignmentListComponent},
      {path:'quizzes', component: QuizListComponent},
       {path:'manage', component: ManageCourseComponent},
      {path:'module/:modId',component:ModuleDisplayComponent},
      {path:'assignment/:assignID',component:AssignmentViewComponent},
      {path:'quiz/:assignID',component:QuizViewComponent},
    ]
  },
  {path: '**', redirectTo: 'dashboard'}
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
