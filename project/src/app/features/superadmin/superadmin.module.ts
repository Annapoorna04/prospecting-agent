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
import { CandidateProfileViewComponent } from "../company/candidate-profile/candidate-profile.component";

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
        FreelancerPaymentHistoryComponent        
    ],
    imports: [
        SharedModule,
        SuperadminRoutingModule,
    ]
})
export class SuperAdminModule { }