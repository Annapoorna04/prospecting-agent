import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyComponent } from './company.component';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { CompanyDashboardComponent } from './company-dashboard/company-dashboard.component';
import { ViewCompanyProfileComponent } from './view-company-profile/view-company-profile.component';
import {CompanyUsersComponent} from './company-users/company-users.component';
import { CompanyUserComponent } from './company-users/company-user/company-user.component';
import { ViewUserComponent } from './company-users/view-user/view-user.component';
import { ManageCandidatesComponent } from './manage-candidates/manage-candidates.component';
import { ViewCandidateComponent } from './manage-candidates/view-candidate/view-candidate.component';
import { ManageInterviewersComponent } from './manage-interviewers/manage-interviewers.component';
import { AuthGuard } from 'src/app/core/guards/auth.guard';
import { roles } from 'src/app/shared/constants/shared.constants';
import { ManageInterviewsComponent } from './manage-interviews/manage-interviews.component';

const routes: Routes = [
  { path: '', component: CompanyComponent },
  { path: 'profile', component: CompanyProfileComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'profile/view', component: ViewCompanyProfileComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'dashboard', component: CompanyDashboardComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'users', component: CompanyUsersComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'users/add-user', component: CompanyUserComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'users/view-user', component: ViewUserComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'manage-candidate', component: ManageCandidatesComponent, canActivate: [AuthGuard], data: { roles: roles.company }},
  { path: 'manage-candidate/view-candidate', component: ViewCandidateComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'manage-interviewer', component: ManageInterviewersComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'manage-interviews', component: ManageInterviewsComponent, canActivate: [AuthGuard], data: { roles: roles.company }},
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
