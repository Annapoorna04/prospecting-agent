import { NgModule } from '@angular/core';

import { CompanyRoutingModule } from './company-routing.module';
import { CompanyComponent } from './company.component';
import { CommonModule } from '@angular/common';
import { CompanyService } from './services/company.service';


@NgModule({
  declarations: [
    CompanyComponent
  ],
  imports: [
    CommonModule,
    CompanyRoutingModule
  ],
  providers: [CompanyService]
})
export class CompanyModule { }
