import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { CompanyRoutingModule } from './company-routing.module';
import { CompanyComponent } from './company.component';
import { CompanyBasicDetailsComponent } from './create-profile/basic-details/basic-details.component';
import { ChoosePlanComponent } from './create-profile/choose-plan/choose-plan.component';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { CompanyDashboardComponent } from './company-dashboard/company-dashboard.component';
import { ViewCompanyProfileComponent } from './view-company-profile/view-company-profile.component';
import { CompanyUsersComponent } from './company-users/company-users.component';
import { CompanyService } from './services/company.service';
import { CompanyUserComponent } from './company-users/company-user/company-user.component';
import { ViewUserComponent } from './company-users/view-user/view-user.component';
import { ManageCandidatesComponent } from './manage-candidates/manage-candidates.component';
import { ViewCandidateComponent } from './manage-candidates/view-candidate/view-candidate.component';
import { ManageInterviewersComponent } from './manage-interviewers/manage-interviewers.component';
import { PaymentsComponent } from './payments/payments.component';
import { UpgradeSubscriptionComponent } from './payments/upgrade-subscription/upgrade-subscription.component';
import { InvoiceComponent } from './payments/invoice/invoice.component';
import { ManageInterviewsComponent } from './manage-interviews/manage-interviews.component';
import { InviteColleaguesComponent } from './invite-colleagues/invite-colleagues.component';
import { FullCalendarModule } from '@fullcalendar/angular';
import { JobPostComponent } from './job-post/job-post.component';
import { ViewJobsComponent } from './job-post/view-jobs/view-jobs.component';
import { PostJobComponent } from './job-post/post-job/post-job.component';
import { ScheduleInterviewComponent } from './schedule-interview/schedule-interview.component';
import { SelectInterviewerComponent } from './schedule-interview/select-interviewer/select-interviewer.component';
import { SelectCandidateComponent } from './schedule-interview/select-candidate/select-candidate.component';
import { InpersonInterviewComponent } from './schedule-interview/inperson-interview/inperson-interview.component';
import { ReScheduleInterviewComponent } from './re-schedule-interview/re-schedule-interview.component';
import { CandidateComponent } from './re-schedule-interview/candidate/candidate.component';
import { SearchInterviewerComponent } from './re-schedule-interview/search-interviewer/search-interviewer.component';
import { SearchLocationComponent } from './re-schedule-interview/search-location/search-location.component';
import { CreateProfileSecondScreenComponent } from './create-profile/create-profile-second-screen/create-profile-second-screen.component';
import { ViewMyProfileComponent } from './view-my-profile/view-my-profile.component';

@NgModule({
  declarations: [
    CompanyComponent,
    CompanyBasicDetailsComponent,
    ChoosePlanComponent,
    CompanyProfileComponent,
    CompanyDashboardComponent,
    ViewCompanyProfileComponent,
    CompanyUsersComponent,
    CompanyUserComponent,
    ViewUserComponent,
    ManageCandidatesComponent,
    ViewCandidateComponent,
    ManageInterviewersComponent,
    PaymentsComponent,
    UpgradeSubscriptionComponent,
    InvoiceComponent,
    ManageInterviewsComponent,
    InviteColleaguesComponent,
    JobPostComponent,
    ViewJobsComponent,
    PostJobComponent,
    ScheduleInterviewComponent,
    SelectInterviewerComponent,
    SelectCandidateComponent,
    InpersonInterviewComponent,
    ReScheduleInterviewComponent,
    CandidateComponent,
    SearchInterviewerComponent,
    SearchLocationComponent,
    CreateProfileSecondScreenComponent,
    ViewMyProfileComponent,
  ],
  imports: [
    SharedModule,
    CompanyRoutingModule,
    FullCalendarModule
  ],
  providers: [CompanyService]
})
export class CompanyModule { }
