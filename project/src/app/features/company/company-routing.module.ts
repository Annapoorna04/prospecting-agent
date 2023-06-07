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
import { PaymentsComponent } from './payments/payments.component';
import { UpgradeSubscriptionComponent } from './payments/upgrade-subscription/upgrade-subscription.component';
import { InvoiceComponent } from './payments/invoice/invoice.component';
import { AuthGuard } from 'src/app/core/guards/auth.guard';
import { roles } from 'src/app/shared/constants/shared.constants';
import { ManageInterviewsComponent } from './manage-interviews/manage-interviews.component';
import { InviteColleaguesComponent } from './invite-colleagues/invite-colleagues.component';
import { JobPostComponent } from './job-post/job-post.component';
import { ViewJobsComponent } from './job-post/view-jobs/view-jobs.component';
import { PostJobComponent } from './job-post/post-job/post-job.component';
import { ScheduleInterviewComponent } from './schedule-interview/schedule-interview.component';
import { SelectInterviewerComponent } from './schedule-interview/select-interviewer/select-interviewer.component';
import { SelectCandidateComponent } from './schedule-interview/select-candidate/select-candidate.component';
import { InpersonInterviewComponent } from './schedule-interview/inperson-interview/inperson-interview.component';
import { ReScheduleInterviewComponent } from './re-schedule-interview/re-schedule-interview.component';
import { CandidateComponent } from './re-schedule-interview/candidate/candidate.component';
import { SearchLocationComponent } from './re-schedule-interview/search-location/search-location.component';
import { SearchInterviewerComponent } from './re-schedule-interview/search-interviewer/search-interviewer.component';
import { CreateProfileSecondScreenComponent } from './create-profile/create-profile-second-screen/create-profile-second-screen.component';
import { ViewMyProfileComponent } from './view-my-profile/view-my-profile.component';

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
  { path: 'payments', component: PaymentsComponent},
  { path: 'payments/upgrade-subscription', component: UpgradeSubscriptionComponent},
  { path: 'payments/invoice', component: InvoiceComponent},
  { path: 'invite-colleagues', component: InviteColleaguesComponent},
  { path: 'jobs', component: JobPostComponent},
  { path: 'jobs/view-jobs/:jobpost_id', component: ViewJobsComponent},
  { path: 'jobs/post-job', component: PostJobComponent},
  { path: 'schedule-interview', component: ScheduleInterviewComponent},
  { path: 'schedule-interview/select-interviewer', component: SelectInterviewerComponent},
  { path: 'schedule-interview/select-candidate', component: SelectCandidateComponent},
  { path: 'schedule-interview/inperson-interview', component: InpersonInterviewComponent},
  { path: 're-schedule-interview', component: ReScheduleInterviewComponent},
  { path: 're-schedule-interview/candidate', component: CandidateComponent},
  { path: 're-schedule-interview/search-interviewer', component: SearchInterviewerComponent},
  { path: 're-schedule-interview/search-location', component: SearchLocationComponent},
  { path: 'company-create-profile-second', component: CreateProfileSecondScreenComponent},
  { path: 'view-my-profile', component: ViewMyProfileComponent},


];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
