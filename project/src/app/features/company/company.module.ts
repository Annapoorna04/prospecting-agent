import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { CompanyRoutingModule } from './company-routing.module';
import { CompanyComponent } from './company.component';
import { CompanyBasicDetailsComponent } from './create-profile/basic-details/basic-details.component';
import { ChoosePlanComponent } from './create-profile/choose-plan/choose-plan.component';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { CompanyDashboardComponent } from './company-dashboard/company-dashboard.component';


@NgModule({
  declarations: [
    CompanyComponent,
    CompanyBasicDetailsComponent,
    ChoosePlanComponent,
    CompanyProfileComponent,
    CompanyDashboardComponent
  ],
  imports: [
    SharedModule,
    CompanyRoutingModule
  ]
})
export class CompanyModule { }
