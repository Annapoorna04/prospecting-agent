import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from 'src/app/core/guards/auth.guard';
import { roles } from 'src/app/shared/constants/shared.constants';
import { AuthenticateComponent } from '../../shared/components/authenticate/authenticate.component';
import { CandidateProfileCreateComponent } from './candidate-profile/candidate-profile-create/candidate-profile-create.component';
import { CandidateProfileComponent } from './candidate-profile/candidate-profile.component';
import { CandidateComponent } from './candidate.component';
import { CandidateDashboardComponent } from './candidate-dashboard/candidate-dashboard.component';
import { ViewProfileComponent } from './candidate-profile/view-profile/view-profile.component';
import { ScheduledInterviewsComponent } from './scheduled-interviews/scheduled-interviews.component';
import { CandidateAccountVerificationComponent } from './candidate-profile/candidate-account-verification/candidate-account-verification.component';

const routes: Routes = [
  { path: '', component: CandidateComponent },
  { path: 'profile', component: CandidateProfileComponent, canActivate: [AuthGuard], data: { roles: roles.candidate } },
  { path: 'view-profile', component: ViewProfileComponent},
  { path: 'dashboard', component: CandidateDashboardComponent },
  { path: 'scheduled-interviews', component: ScheduledInterviewsComponent },
  {path: 'candidate-account-verification', component: CandidateAccountVerificationComponent}
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CandidateRoutingModule { }
