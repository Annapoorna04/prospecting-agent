import { NgModule } from '@angular/core';
import { CompanyRoutingModule } from './company-routing.module';
import { CompanyService } from './services/company.service';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { ChoosePlanComponent } from './create-profile/choose-plan/choose-plan.component';
import { CompanyBasicDetailsComponent } from './create-profile/basic-details/basic-details.component';
import { SharedModule } from '../../shared/shared.module';
import { CreateProfileSecondScreenComponent } from './create-profile/create-profile-second-screen/create-profile-second-screen.component';
import { InvoiceComponent } from './payments/invoice/invoice.component';
import { PaymentsComponent } from './payments/payments.component';
import { UpgradeSubscriptionComponent } from './payments/upgrade-subscription/upgrade-subscription.component';
import { CompanyDashboardComponent } from './company-dashboard/company-dashboard.component';
import { FullCalendarModule } from '@fullcalendar/angular';
import { PaymentCheckoutComponent } from './create-profile/payment-checkout/payment-checkout.component';
import { CountryService } from './services/country.service';
import { ViewCompanyProfileComponent } from './view-company-profile/view-company-profile.component';
import { JobPostComponent } from './job-post/job-post.component';
import { ViewJobsComponent } from './job-post/view-jobs/view-jobs.component';
import { CompanyUserComponent } from './company-users/company-user/company-user.component';
import { CompanyUsersComponent } from './company-users/company-users.component';
import { ViewUserComponent } from './company-users/view-user/view-user.component';
import { SearchPipe } from './job-post/filters/search.pipe';
import { UpdateUserComponent } from './company-users/update-user/update-user.component';
import { EditJobsComponent } from './job-post/edit-jobs/edit-jobs.component';
import { PostJobComponent } from './job-post/post-job/post-job/post-job.component';
import { JobPostDashboardComponent } from './job-post/job-post-dashboard/job-post-dashboard.component';
import { ViewUserProfileComponent } from './view-user-profile/view-user-profile.component';
import { ViewAppliedCandidateComponent } from './job-post/view-applied-candidate/view-applied-candidate.component';
import { JobSeekerListComponent } from './job-seeker-list/job-seeker-list.component';
import { InterviewsComponent } from './interviews/interviews.component';
import { CompanySetAvailabilityComponent } from './company-set-availability/company-set-availability.component';
import { CandidateProfileViewComponent } from './candidate-profile/candidate-profile.component';
import { AddEditCuponComponent } from './cupon/add-edit-cupon/add-edit-cupon.component';
import { CuponComponent } from './cupon/cupon.component';
import { InterviewersComponent } from './interviewers/interviewers.component';
import { ViewInterviewerFeedbackComponent } from './view-interviewer-feedback/view-interviewer-feedback.component';
import { RoleManagementComponent } from './role-management/role-management.component';
import { ScheduleInterviewComponent } from './job-post/schedule-interview/schedule-interview.component';
import { PaymentComponent } from './payment/payment.component';
import { NgxEchartsDirective } from 'ngx-echarts';
import { CreditPointComponent } from './credit-point/credit-point.component';
import { RoundWiseSummaryComponent } from "./round-wise-summary/round-wise-summary.component";
import { InviteFreelancersComponent } from './invite-freelancers/invite-freelancers.component';
import { CouponPageComponent } from './create-profile/coupon-page/coupon-page.component';
import { InviteJobseekersComponent } from './invite-jobseekers/invite-jobseekers.component';
import { ReinitiateInterviewComponent } from './reinitiate-interview/reinitiate-interview.component';
import { InterviewsTabComponent } from './interviews-tab/interviews-tab.component';
import { BulkUploadComponent } from './bulk-upload/bulk-upload.component';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { DashboardAllJobPostingsComponent } from './company-dashboard/dashboard-pages/dashboard-all-job-postings/dashboard-all-job-postings.component';
import { CandidatePipelineComponent } from './company-dashboard/dashboard-pages/candidate-pipeline/candidate-pipeline.component';
import { DashboardAllInterviewsComponent } from './company-dashboard/dashboard-pages/dashboard-all-interviews/dashboard-all-interviews.component';
import { DashboardJobPostingsComponent } from './company-dashboard/dashboard-pages/dashboard-job-postings/dashboard-job-postings.component';
import { PostNewJobComponent } from './company-dashboard/dashboard-pages/post-new-job/post-new-job.component';
import { RecentActivitiesComponent } from './company-dashboard/dashboard-pages/recent-activities/recent-activities.component';
import { TopRecruiterComponent } from './company-dashboard/dashboard-pages/top-recruiter/top-recruiter.component';
import { UpcomingInterviewsComponent } from './company-dashboard/dashboard-pages/upcoming-interviews/upcoming-interviews.component';
import { PendingProfileInformationComponent } from './company-dashboard/dashboard-pages/pending-profile-information/pending-profile-information.component';
import { MaterialModule } from "../../shared/material.module";
import { WidgetDashboardComponent } from './company-dashboard/dashboard-pages/widget-dashboard/widget-dashboard.component';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { CompanyManagementComponent } from './company-management/company-management.component';
import { AppliedCandidateDetailsPageComponent } from './applied-candidate-details-page/applied-candidate-details-page.component';
import { InviteModalComponent } from './company-dashboard/dashboard-pages/post-new-job/modals/invite-modal.component';
import { ScheduleInterViewTZV02Component } from './job-post/schedule-interview/schedule-inter-view-tzv02/schedule-inter-view-tzv02.component';
import { PerformanceStatisticsComponent } from './company-dashboard/dashboard-pages/performance-statistics/performance-statistics.component';
import { MessageService } from 'primeng/api';
import { PendingActionComponent } from './company-dashboard/dashboard-pages/pending-action/pending-action.component';
import { InterviewsUpcomingInterviewsComponent } from './company-dashboard/dashboard-pages/upcoming-interviews/interviews-upcoming-interviews/interviews-upcoming-interviews.component';
import { InterviewerService } from '../interviewer/interviewer.service';
import { CompanyAppsIntegrationComponent } from './twowaysyncupcalendar/apps-integration.component';
import { CompanyJobBoardSyncComponent } from './job-board-sync/job-board-sync.component';
import { CompanyBrandConfigComponent } from './company-brand-config/company-brand-config.component';


@NgModule({
  declarations: [
    PostJobComponent,
    CompanyProfileComponent,
    ChoosePlanComponent,
    CompanyBasicDetailsComponent,
    CreateProfileSecondScreenComponent,
    PaymentsComponent,
    UpgradeSubscriptionComponent,
    //InterviewsComponent,
    InvoiceComponent,
    CompanyDashboardComponent,
    PaymentCheckoutComponent,
    ViewCompanyProfileComponent,
    JobPostComponent, // this component is currently not in use
    ViewJobsComponent,
    EditJobsComponent,
    CompanyUserComponent,
    CompanyUsersComponent,
    ViewUserComponent,
    SearchPipe,
    UpdateUserComponent,
    JobPostDashboardComponent,
    ViewUserProfileComponent,
    ViewAppliedCandidateComponent,
    JobSeekerListComponent,
    CompanySetAvailabilityComponent,
    JobSeekerListComponent,
    // CandidateProfileViewComponent,
    AddEditCuponComponent,
    CuponComponent,
    InterviewersComponent,
    ViewInterviewerFeedbackComponent,
    RoleManagementComponent,
    ScheduleInterviewComponent,
    PaymentComponent,
    RoleManagementComponent,
    CreditPointComponent,
    RoundWiseSummaryComponent,
    InviteFreelancersComponent,
    CouponPageComponent,
    InviteJobseekersComponent,
    ReinitiateInterviewComponent,
    InterviewsTabComponent,
    BulkUploadComponent,
    DashboardAllJobPostingsComponent,
    CandidatePipelineComponent,
    DashboardAllInterviewsComponent,
    DashboardJobPostingsComponent,
    PostNewJobComponent,
    RecentActivitiesComponent,
    TopRecruiterComponent,
    UpcomingInterviewsComponent,
    PendingProfileInformationComponent,
    WidgetDashboardComponent,
    CompanyManagementComponent,
    AppliedCandidateDetailsPageComponent,
    InviteModalComponent,
    ScheduleInterViewTZV02Component,
    PerformanceStatisticsComponent,
    PendingActionComponent,
    InterviewsUpcomingInterviewsComponent,
    CompanyAppsIntegrationComponent,
    CompanyJobBoardSyncComponent,
    CompanyBrandConfigComponent
  ],
  imports: [
    SharedModule,
    CompanyRoutingModule,
    FullCalendarModule,
    NgxEchartsDirective,
    MaterialModule,
    OverlayPanelModule,
    FormsModule
  ],
  exports: [
    CompanyUserComponent,
    CompanyUsersComponent,
    ViewUserComponent,
    SearchPipe,
    JobPostComponent,
    EditJobsComponent,
    JobPostDashboardComponent,
    ViewJobsComponent,
    CompanySetAvailabilityComponent,
    BulkUploadComponent,
    ReactiveFormsModule,
    DashboardAllInterviewsComponent,
    InterviewsUpcomingInterviewsComponent,
    PendingActionComponent,
    PendingProfileInformationComponent,
    InviteModalComponent
  ],
  providers: [
    CompanyService,
    CountryService,
    MessageService,
    InterviewerService
  ],
})
export class CompanyModule { }
