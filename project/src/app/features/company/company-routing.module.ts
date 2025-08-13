import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { CreateProfileSecondScreenComponent } from './create-profile/create-profile-second-screen/create-profile-second-screen.component';
import { roles } from '../../shared/constants/shared.constants';
import { AuthGuard } from '../../core/guards/auth.guard';
import { CompanyDashboardComponent } from './company-dashboard/company-dashboard.component';
import { PaymentCheckoutComponent } from './create-profile/payment-checkout/payment-checkout.component';
import { PostJobComponent } from './job-post/post-job/post-job/post-job.component';
import { ViewCompanyProfileComponent } from './view-company-profile/view-company-profile.component';
import { ViewJobsComponent } from './job-post/view-jobs/view-jobs.component';
import { CompanyUserComponent } from './company-users/company-user/company-user.component';
import { CompanyUsersComponent } from './company-users/company-users.component';
import { ViewUserComponent } from './company-users/view-user/view-user.component';
import { UpdateUserComponent } from './company-users/update-user/update-user.component';
import { EditJobsComponent } from './job-post/edit-jobs/edit-jobs.component';
import { UpgradeSubscriptionComponent } from './payments/upgrade-subscription/upgrade-subscription.component';
import { JobPostDashboardComponent } from './job-post/job-post-dashboard/job-post-dashboard.component';
import { ViewUserProfileComponent } from './view-user-profile/view-user-profile.component';
import { JobSeekerListComponent } from './job-seeker-list/job-seeker-list.component';
import { CompanySetAvailabilityComponent } from './company-set-availability/company-set-availability.component';
import { CandidateProfileViewComponent } from './candidate-profile/candidate-profile.component';
import { CuponComponent } from './cupon/cupon.component';
import { AddEditCuponComponent } from './cupon/add-edit-cupon/add-edit-cupon.component';
import { InterviewersComponent } from './interviewers/interviewers.component';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { ViewInterviewComponent } from './view-interview/view-interview.component';
import { ViewInterviewerFeedbackComponent } from './view-interviewer-feedback/view-interviewer-feedback.component';
import { PaymentComponent } from './payment/payment.component';
import { RoleManagementComponent } from './role-management/role-management.component';
import { ScheduleInterviewComponent } from './job-post/schedule-interview/schedule-interview.component';
import { SlotSelectionComponent } from '../../core/components/slot-selection/slot-selection.component';
import { CreditPointComponent } from './credit-point/credit-point.component';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import { InviteFreelancersComponent } from './invite-freelancers/invite-freelancers.component';
import { CouponPageComponent } from './create-profile/coupon-page/coupon-page.component';
import { InviteJobseekersComponent } from './invite-jobseekers/invite-jobseekers.component';
import { ReinitiateInterviewComponent } from './reinitiate-interview/reinitiate-interview.component';
import { InterviewsTabComponent } from './interviews-tab/interviews-tab.component';
import { JobSeekerTabComponent } from './job-seeker-tab/job-seeker-tab.component';
import { InterviewerFeedbackComponent } from '../interviewer/interviewer-feedback/interviewer-feedback.component';
import { InterviewerViewFeedComponent } from '../interviewer/interviewer-view-feed/interviewer-view-feed.component';
import { BulkUploadComponent } from './bulk-upload/bulk-upload.component';
import { CompanyManagementComponent } from './company-management/company-management.component';
import { AppliedCandidateDetailsComponent } from './applied-candidate-details/applied-candidate-details.component';
import { AppliedCandidateDetailsPageComponent } from './applied-candidate-details-page/applied-candidate-details-page.component';
import { ScheduleInterViewTZV2Component } from './job-post/schedule-interview/schedule-inter-view-tz-v2/schedule-inter-view-tz-v2.component';
import { CompanyComponent } from './company.component';

const routes: Routes = [
  {
    path: '',
    component: CompanyComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: CompanyDashboardComponent },
      { path: 'view-profile', component: ViewCompanyProfileComponent, data: { roles: roles.company } },
      { path: 'change-subscription', component: UpgradeSubscriptionComponent, data: { roles: roles.company } },
      { path: 'interviews', component: InterviewsTabComponent },
      { path: 'interviewers', component: InterviewersComponent },
      { path: 'profile', component: CompanyProfileComponent, data: { roles: roles.company } },
      { path: 'company-create-profile-second', component: CreateProfileSecondScreenComponent },
      { path: 'payment-checkout', component: PaymentCheckoutComponent },
      { path: 'jobs', component: JobPostDashboardComponent },
      { path: 'cupon', component: CuponComponent },
      { path: 'redeem-cupon', component: CouponPageComponent },
      { path: 'cupon/create', component: AddEditCuponComponent },
      { path: 'jobs/post-job', component: PostJobComponent },
      { path: 'jobs/clone-jobs/:jobpost_id', component: PostJobComponent },
      { path: 'jobs/schedule-interview', component: ScheduleInterviewComponent },
      { path: 'jobs/edit-jobs/:jobpost_id', component: EditJobsComponent },
      { path: 'jobs/view-jobs/:jobpost_id', component: ViewJobsComponent },
      { path: 'payment-checkout/:id/:planType', component: PaymentCheckoutComponent },
      { path: 'paymentPlan', component: CompanyProfileComponent, data: { roles: roles.company } },
      { path: 'users', component: CompanyUsersComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'role-management', component: RoleManagementComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'users/add-user', component: CompanyUserComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'freelancers/add', component: InviteFreelancersComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'jobseekers/add', component: InviteJobseekersComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'users/update-user/:id', component: UpdateUserComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'users/view-user', component: ViewUserComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'create-user', component: CreateProfileSecondScreenComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'view-user', component: ViewUserProfileComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'bulk-upload', component: BulkUploadComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'set-availability', component: CompanySetAvailabilityComponent, canDeactivate: [unsavedChangesGuard] },
      { path: 'reschedule-set-availability', component: CompanySetAvailabilityComponent },
      { path: 'reschedule-slot-selection', component: SlotSelectionComponent },
      { path: 'job-seeker', component: JobSeekerListComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'job-seeker-profile/:id', component: CandidateProfileViewComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'job-seeker-profile-tab/:id', component: JobSeekerTabComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'interviewer-profile/:id', component: InterviewerProfileComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'view-interview/:id', component: ViewInterviewComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'view-interview/interviewer-feedback/:id', component: ViewInterviewerFeedbackComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'view-interview/candidate-feedback/:id', component: ViewInterviewerFeedbackComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
      { path: 'payments', component: PaymentComponent, canActivate: [AuthGuard], data: { roles: roles.company }},
      { path: 'credit-point', component: CreditPointComponent, canActivate: [AuthGuard], data: { roles: roles.company }},
      { path:'schedule-manual-interview', component: ReinitiateInterviewComponent },
      { path: 'interviewer-feedback/:id', component: InterviewerFeedbackComponent },
      { path: 'company-management', component: CompanyManagementComponent },
      { path: 'view-interviewer-feedback/:id', component: InterviewerViewFeedComponent },
      { path: 'jobs/schedule-interview-tz-v2', component: ScheduleInterViewTZV2Component },
      { path: 'applied-candidate-details/:id', component: AppliedCandidateDetailsPageComponent, canActivate: [AuthGuard], data: { roles: roles.company } }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }