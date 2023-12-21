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
import { JobPostComponent } from './job-post/job-post.component';
import { ViewJobsComponent } from './job-post/view-jobs/view-jobs.component';

@NgModule({
  declarations: [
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
    JobPostComponent,
    ViewJobsComponent
  ],
  imports: [
    SharedModule,
    CompanyRoutingModule,
    FullCalendarModule
  ],
  providers: [CompanyService,CountryService]
})
export class CompanyModule { }
