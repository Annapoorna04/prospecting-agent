import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyComponent } from './company.component';
import { AuthenticateComponent } from '../../shared/components/authenticate/authenticate.component';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { CompanyDashboardComponent } from './company-dashboard/company-dashboard.component';
import { ViewCompanyProfileComponent } from './view-company-profile/view-company-profile.component';
import {CompanyUsersComponent} from './company-users/company-users.component';
import { CompanyUserComponent } from './company-users/company-user/company-user.component';
import { ViewUserComponent } from './company-users/view-user/view-user.component';
import { ManageCandidatesComponent } from './manage-candidates/manage-candidates.component';
import { ViewCandidateComponent } from './manage-candidates/view-candidate/view-candidate.component';
import { ManageInterviewersComponent } from './manage-interviewers/manage-interviewers.component';
import { ManageInterviewsComponent } from './manage-interviews/manage-interviews.component';
const routes: Routes = [
  { path: '', component: CompanyComponent },
  { path: 'signup', component: AuthenticateComponent },
  { path: 'login', component: AuthenticateComponent },
  { path: 'profile', component: CompanyProfileComponent },
  { path: 'profile/view', component: ViewCompanyProfileComponent },
  { path: 'dashboard', component: CompanyDashboardComponent },
  { path: 'users', component: CompanyUsersComponent },
  { path: 'users/add-user', component: CompanyUserComponent },
  { path: 'users/view-user', component: ViewUserComponent},
  { path: 'manage-candidate', component: ManageCandidatesComponent},
  { path: 'manage-candidate/view-candidate', component: ViewCandidateComponent},
  { path: 'manage-interviewer', component: ManageInterviewersComponent},
  { path: 'manage-interviews', component: ManageInterviewsComponent},
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
