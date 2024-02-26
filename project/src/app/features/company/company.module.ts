import { NgModule } from '@angular/core';
import { CompanyRoutingModule } from './company-routing.module';
import { CompanyComponent } from './company.component';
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
import { DashComponent } from './dash/dash.component';
import { CompanyUserComponent } from './company-users/company-user/company-user.component';
import { CompanyUsersComponent } from './company-users/company-users.component';
import { ViewUserComponent } from './company-users/view-user/view-user.component';
import { SearchPipe } from './job-post/filters/search.pipe';
import { UpdateUserComponent } from './company-users/update-user/update-user.component';
import { EditJobsComponent } from './job-post/edit-jobs/edit-jobs.component';
import { PostJobComponent } from './job-post/post-job/post-job/post-job.component';
import { JobPostDashboardComponent } from './job-post/job-post-dashboard/job-post-dashboard.component';
import { ViewUserProfileComponent } from './view-user-profile/view-user-profile.component';


@NgModule({
  declarations: [
    PostJobComponent,
    CompanyComponent,
    CompanyProfileComponent,
    ChoosePlanComponent,
    CompanyBasicDetailsComponent,
    CreateProfileSecondScreenComponent,
    PaymentsComponent,
    UpgradeSubscriptionComponent,
    InvoiceComponent,
    CompanyDashboardComponent,
    PaymentCheckoutComponent,
    ViewCompanyProfileComponent,
    JobPostComponent,
    ViewJobsComponent,
    EditJobsComponent,
    DashComponent,
    CompanyUserComponent,
    CompanyUsersComponent,
    ViewUserComponent,
    SearchPipe,
    UpdateUserComponent,
    JobPostDashboardComponent,
    ViewUserProfileComponent
  ],
  imports: [SharedModule, CompanyRoutingModule, FullCalendarModule],
  exports: [
    CompanyUserComponent,
    CompanyUsersComponent,
    ViewUserComponent,
    SearchPipe,
    JobPostComponent,
    EditJobsComponent,
    JobPostDashboardComponent,
    ViewJobsComponent
  ],
  providers: [CompanyService, CountryService],
})
export class CompanyModule {}
