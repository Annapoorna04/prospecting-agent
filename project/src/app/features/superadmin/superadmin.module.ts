import { NgModule } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { SuperadminComponent } from "./superadmin.component";
import { SuperadminRoutingModule } from "./superadmin.routes";
import { DashboardComponent } from "./dashboard/dashboard.component";
import { SuperAdminCompanyComponent } from "./super-admin-company/super-admin-company.component";
import { SuperAdminFreelancersComponent } from "./super-admin-freelancers/super-admin-freelancers.component";
import { ViewSuperAdminCompanyComponent } from "./super-admin-company/view-super-admin-company/view-super-admin-company.component";
import { SuperAdminJobseekersComponent } from "./super-admin-jobseekers/super-admin-jobseekers.component";
import { TransactionHistoryComponent } from "./super-admin-company/transaction-history/transaction-history.component";
import { PlanConfigurationComponent } from "./plan-configuration/plan-configuration.component";
import { AddPlanConfigComponent } from "./plan-configuration/add-plan-config/add-plan-config.component";
import { SupportManagementComponent } from './support-management/support-management.component';
import { InquiryComponent } from './inquiry/inquiry.component';
import { PointSetupComponent } from './point-setup/point-setup.component';
import { ManageServiceComponent } from "./manage-service/manage-service.component";
import { AddManageServiceComponent } from "./manage-service/add-manage-service/add-manage-service.component";
import { FreelancerPaymentHistoryComponent } from './super-admin-freelancers/freelancer-payment-history/freelancer-payment-history.component';
import { EnterpricePlanSetupComponent } from "./enterprice-plan-setup/enterprice-plan-setup.component";
import { AddEnterpricePlanComponent } from "./enterprice-plan-setup/add-enterprice-plan/add-enterprice-plan.component";
import { SuperAdminChatComponent } from './super-admin-chat/super-admin-chat.component';
import { FreelancerInterviewScheduleDialogComponent } from './super-admin-freelancers/freelancer-interview-schedule-dialog/freelancer-interview-schedule-dialog.component';
import { FreelancerInterviewResultsDialogComponent } from './super-admin-freelancers/freelancer-interview-results-dialog/freelancer-interview-results-dialog.component';
import { ViewFreelancerInterviewComponent } from './super-admin-freelancers/view-freelancer-interview/view-freelancer-interview.component';
import { SuperAdminRoleManagementComponent } from './super-admin-role-management/super-admin-role-management.component';
import { SuperAdminRoleManagementWrapperComponent } from './super-admin-role-management/super-admin-role-management-wrapper.component';
import { SuperAdminUserManagementComponent } from './super-admin-user-management/super-admin-user-management.component';
import { FeatureActivitySelectorComponent } from './super-admin-user-management/feature-activity-selector/feature-activity-selector.component';
import { ReportGenerationComponent } from './report-generation/report-generation.component';
import { ReportPdfContainerComponent } from './report-generation/pdf-templates/report-pdf-container.component';
import { PdfProfileSummaryCardComponent } from './report-generation/pdf-templates/pdf-profile-summary-card.component';
import { PdfCompanyStatisticsComponent } from './report-generation/pdf-templates/pdf-company-statistics.component';
import { PdfCompanyFinancialComponent } from './report-generation/pdf-templates/pdf-company-financial.component';
import { PdfCompanyTableComponent } from './report-generation/pdf-templates/pdf-company-table.component';
import { CompanyModule } from '../company/company.module';

@NgModule({
    declarations: [
        SuperadminComponent,
        DashboardComponent,
        SuperAdminCompanyComponent,
        SuperAdminFreelancersComponent,
        ViewSuperAdminCompanyComponent,
        SuperAdminJobseekersComponent,
        TransactionHistoryComponent,
        PlanConfigurationComponent,
        AddPlanConfigComponent,
        SupportManagementComponent,
        InquiryComponent,
        PointSetupComponent,
        ManageServiceComponent,
        AddManageServiceComponent,
        FreelancerPaymentHistoryComponent,
        EnterpricePlanSetupComponent,
        AddEnterpricePlanComponent,
        SuperAdminChatComponent,
        FreelancerInterviewScheduleDialogComponent,
        FreelancerInterviewResultsDialogComponent,
        ViewFreelancerInterviewComponent,
        SuperAdminRoleManagementComponent,
        SuperAdminRoleManagementWrapperComponent,
        SuperAdminUserManagementComponent,
        FeatureActivitySelectorComponent,
        ReportGenerationComponent,
        ReportPdfContainerComponent,
        PdfProfileSummaryCardComponent,
        PdfCompanyStatisticsComponent,
        PdfCompanyFinancialComponent,
        PdfCompanyTableComponent
    ],
    imports: [
        SharedModule,
        SuperadminRoutingModule,
        CompanyModule
    ]
})
export class SuperAdminModule { }