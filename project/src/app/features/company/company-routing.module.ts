import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyComponent } from './company.component';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { CreateProfileSecondScreenComponent } from './create-profile/create-profile-second-screen/create-profile-second-screen.component';
import { roles } from '../../shared/constants/shared.constants';
import { AuthGuard } from '../../core/guards/auth.guard';
import { PaymentsComponent } from './payments/payments.component';
import { CompanyDashboardComponent } from './company-dashboard/company-dashboard.component';
import { PaymentCheckoutComponent } from './create-profile/payment-checkout/payment-checkout.component';
import { JobPostComponent } from './job-post/job-post.component';
  import { ViewJobsComponent } from './job-post/view-jobs/view-jobs.component';
import { ChoosePlanComponent } from './create-profile/choose-plan/choose-plan.component';

const routes: Routes = [
  { path: '', component: CompanyComponent },
  { path: 'profile', component: CompanyProfileComponent, data: { roles: roles.company } ,canActivate: [AuthGuard]},
  { path: 'company-create-profile-second', component: CreateProfileSecondScreenComponent},
  { path: 'dashboard', component: CompanyDashboardComponent,canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'payment-checkout', component:PaymentCheckoutComponent },
  { path: 'jobs', component: JobPostComponent, canActivate: [AuthGuard]},
  { path: 'jobs/view-jobs/:jobpost_id', component: ViewJobsComponent, canActivate: [AuthGuard]},
  { path: 'dashboard', component: CompanyDashboardComponent, canActivate: [AuthGuard], data: { roles: roles.company } },
  { path: 'payment-checkout/:id', component:PaymentCheckoutComponent },
  { path: 'payment-plan', component:CompanyProfileComponent,data: { roles: roles.company }  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
