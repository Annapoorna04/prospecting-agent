import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from 'src/app/core/guards/auth.guard';
import { roles } from 'src/app/shared/constants/shared.constants';
import { AuthenticateComponent } from '../../shared/components/authenticate/authenticate.component';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { CreateInterviewerProfileComponent } from './interviewer-profile/create-profile/create-interviewer-profile.component';
import { ViewInterviewerProfileComponent } from './interviewer-profile/interviewer-profile-view/interviewer-profile-view.component';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { InterviewerComponent } from './interviewer.component';
import { SetAvailabilityComponent } from './set-availability/set-availability.component';
import { ListInterviewerComponent } from './list-interviewer/list-interviewer.component';
import { InterviewerAccountVerificationComponent } from './interviewer-account-verification/interviewer-account-verification.component';
// import { ListInterviewsComponent } from './list-interviews/list-interviews.component';

const routes: Routes = [
  { path: '', component: InterviewerComponent },
  {path: 'interviewer-account-verification', component: InterviewerAccountVerificationComponent},

  { path: 'profile', component: InterviewerProfileComponent, canActivate: [AuthGuard], canActivateChild: [AuthGuard], data: { roles: roles.interviewer},
    children: [
      { path: 'create', component: CreateInterviewerProfileComponent},
      { path: 'view', component: ViewInterviewerProfileComponent}
    ] 
  },
  { path: 'dashboard', component: InterviewerDashboardComponent, canActivate: [AuthGuard], data: { roles: roles.interviewer} },
  { path: 'set-availability', component: SetAvailabilityComponent, canActivate: [AuthGuard], data: { roles: roles.interviewer} },
  { path: 'view-profile', component: ViewInterviewerProfileComponent, canActivate: [AuthGuard], data: { roles: roles.interviewer} },
  { path: 'list-interview', component: ListInterviewerComponent, canActivate: [AuthGuard], data: { roles: roles.interviewer} }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class InterviewerRoutingModule { }
