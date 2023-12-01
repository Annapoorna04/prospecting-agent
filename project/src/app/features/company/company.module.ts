import { NgModule } from '@angular/core';

import { CompanyRoutingModule } from './company-routing.module';
import { CompanyComponent } from './company.component';
import { CommonModule } from '@angular/common';
import { CompanyService } from './services/company.service';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { ChoosePlanComponent } from './create-profile/choose-plan/choose-plan.component';
import { CompanyBasicDetailsComponent } from './create-profile/basic-details/basic-details.component';
import { SharedModule } from '../../shared/shared.module';
import { CreateProfileSecondScreenComponent } from './create-profile/create-profile-second-screen/create-profile-second-screen.component';


@NgModule({
  declarations: [
    CompanyComponent,
    CompanyProfileComponent,
    ChoosePlanComponent,
    CompanyBasicDetailsComponent,
    CreateProfileSecondScreenComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    CompanyRoutingModule
  ],
  providers: [CompanyService]
})
export class CompanyModule { }
