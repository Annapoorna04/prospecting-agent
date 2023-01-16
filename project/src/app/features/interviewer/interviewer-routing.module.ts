import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthenticateComponent } from '../../shared/components/authenticate/authenticate.component';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { CreateInterviewerProfileComponent } from './interviewer-profile/create-profile/create-interviewer-profile.component';
import { ViewInterviewerProfileComponent } from './interviewer-profile/interviewer-profile-view/interviewer-profile-view.component';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { InterviewerComponent } from './interviewer.component';

const routes: Routes = [
  { path: '', component: InterviewerComponent },
  { path: 'signup', component: AuthenticateComponent },
  { path: 'login', component: AuthenticateComponent },
  { path: 'profile', component: InterviewerProfileComponent, 
    children: [
      { path: 'create', component: CreateInterviewerProfileComponent},
      { path: 'view', component: ViewInterviewerProfileComponent}
    ] 
  },
  { path: 'dashboard', component: InterviewerDashboardComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class InterviewerRoutingModule { }
