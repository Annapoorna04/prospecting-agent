import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SuperadminComponent } from './superadmin.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { SuperAdminCompanyComponent } from './super-admin-company/super-admin-company.component';
import { SuperAdminJobseekersComponent } from './super-admin-jobseekers/super-admin-jobseekers.component';
import { SuperAdminFreelancersComponent } from './super-admin-freelancers/super-admin-freelancers.component';
import { ViewSuperAdminCompanyComponent } from './super-admin-company/view-super-admin-company/view-super-admin-company.component';
import { TransactionHistoryComponent } from './super-admin-company/transaction-history/transaction-history.component';
import { PlanConfigurationComponent } from './plan-configuration/plan-configuration.component';
import { AddPlanConfigComponent } from './plan-configuration/add-plan-config/add-plan-config.component';
import { SupportManagementComponent } from './support-management/support-management.component';
import { InquiryComponent } from './inquiry/inquiry.component';
import { PointSetupComponent } from './point-setup/point-setup.component';
import { ManageServiceComponent } from './manage-service/manage-service.component';
import { AddManageServiceComponent } from './manage-service/add-manage-service/add-manage-service.component';
import { FreelancerPaymentHistoryComponent } from './super-admin-freelancers/freelancer-payment-history/freelancer-payment-history.component';
import { CandidateProfileViewComponent } from '../company/candidate-profile/candidate-profile.component';
import { InterviewerProfileComponent } from '../company/interviewer-profile/interviewer-profile.component';
import { JobSeekerTabComponent } from '../company/job-seeker-tab/job-seeker-tab.component';
import { ViewInterviewComponent } from '../company/view-interview/view-interview.component';
import { EnterpricePlanSetupComponent } from './enterprice-plan-setup/enterprice-plan-setup.component';
import { AddEnterpricePlanComponent } from './enterprice-plan-setup/add-enterprice-plan/add-enterprice-plan.component';
import { InterviewsComponent } from '../company/interviews/interviews.component';
import { SuperAdminChatComponent } from './super-admin-chat/super-admin-chat.component';
import { ViewFreelancerInterviewComponent } from './super-admin-freelancers/view-freelancer-interview/view-freelancer-interview.component';
import { SuperAdminRoleManagementWrapperComponent } from './super-admin-role-management/super-admin-role-management-wrapper.component';
import { ReportGenerationComponent } from './report-generation/report-generation.component';
import { SuperAdminPrivilegeGuard } from '../../core/guards/super-admin-privilege.guard';


export const routes: Routes = [
  {
    path: '',
    component: SuperadminComponent,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'company', component: SuperAdminCompanyComponent },
      { path: 'jobseekers', component: SuperAdminJobseekersComponent },
      { path: 'freelancers', component: SuperAdminFreelancersComponent },
      { path: 'freelancers/payment-history', component: FreelancerPaymentHistoryComponent },
      { path: 'company/view-superadmin-company', component: ViewSuperAdminCompanyComponent },
      { path: 'company/transaction-history', component: TransactionHistoryComponent },
      { path: 'plan-configuration', component: PlanConfigurationComponent },
      { path: 'plan-configuration/add-plan-configuration', component: AddPlanConfigComponent },
      { path: 'plan-configuration/edit-plan-configuration/:id', component: AddPlanConfigComponent },
      { path: 'support-management', component: SupportManagementComponent },
      { path: 'point-setup', component: PointSetupComponent },
      { path: 'inquiry', component: InquiryComponent },
      { path: 'manage-service', component: ManageServiceComponent },
      { path: 'manage-service/add-manage-service', component: AddManageServiceComponent },
      { path: 'manage-service/edit-manage-service/:id', component: AddManageServiceComponent },
      { path: 'job-seeker-profile/:id', component: CandidateProfileViewComponent },
      { path: 'job-seeker-profile-tab/:id', component: JobSeekerTabComponent },
      { path: 'freelancer-profile/:id', component: InterviewerProfileComponent },
      { path: 'enterprise-plansetup', component: EnterpricePlanSetupComponent },
      { path: 'enterprise-plansetup/add-enterprise', component: AddEnterpricePlanComponent },
      { path: 'enterprise-plansetup/edit-enterprise/:id', component: AddEnterpricePlanComponent },
      { path: 'interviews', component:InterviewsComponent},
      { path: 'view-interview/:id', component: ViewInterviewComponent },
      { path: 'view-freelancer-interview/:id', component: ViewFreelancerInterviewComponent },
      { path: 'chat', component:SuperAdminChatComponent},
      { path: 'role-management', component: SuperAdminRoleManagementWrapperComponent },
      { 
        path: 'generate-report', 
        component: ReportGenerationComponent,
        canActivate: [SuperAdminPrivilegeGuard],
        data: {
          requiredFeature: 'Generate Report',
          requiredActivity: 'View'
        }
      }
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SuperadminRoutingModule { }
