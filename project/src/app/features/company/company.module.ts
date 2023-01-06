import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { CompanyRoutingModule } from './company-routing.module';
import { CompanyComponent } from './company.component';
import { CompanyBasicDetailsComponent } from './create-profile/basic-details/basic-details.component';
import { ChoosePlanComponent } from './create-profile/choose-plan/choose-plan.component';


@NgModule({
  declarations: [
    CompanyComponent,
    CompanyBasicDetailsComponent,
    ChoosePlanComponent,
  ],
  imports: [
    SharedModule,
    CompanyRoutingModule
  ]
})
export class CompanyModule { }
