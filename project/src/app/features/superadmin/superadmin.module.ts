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
        ViewFreelancerInterviewComponent
    ],
    imports: [
        SharedModule,
        SuperadminRoutingModule,
    ]
})
export class SuperAdminModule { }