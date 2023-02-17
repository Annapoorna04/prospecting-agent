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
import { ManageInterviewsComponent } from './manage-interviews/manage-interviews.component';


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
    ManageInterviewsComponent,
  ],
  imports: [
    SharedModule,
    CompanyRoutingModule
  ],
  providers: [CompanyService]
})
export class CompanyModule { }
