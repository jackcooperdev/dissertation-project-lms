import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import {WelcomeComponent} from './features/welcome/welcome.component';
import {RegisterComponent} from './features/auth/register/register.component';
import {AuthGuard} from './core/guards/auth.guard';
import {CourseScreenComponent} from './features/course/course-screen/course-screen.component';

const routes: Routes = [
    { path: '', component: WelcomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'course/:id/:loc', component: CourseScreenComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
