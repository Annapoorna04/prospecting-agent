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
<<<<<<< HEAD
=======
import { InquiryComponent } from './inquiry/inquiry.component';
import { PointSetupComponent } from './point-setup/point-setup.component';
>>>>>>> 7c4f0a6e14310cfff0a7264fb83ea72e761db4a5
import { ManageServiceComponent } from "./manage-service/manage-service.component";
import { AddManageServiceComponent } from "./manage-service/add-manage-service/add-manage-service.component";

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
<<<<<<< HEAD
        ManageServiceComponent,
        AddManageServiceComponent
       
        
        
=======
        InquiryComponent,
        PointSetupComponent,
        ManageServiceComponent,
        AddManageServiceComponent        
>>>>>>> 7c4f0a6e14310cfff0a7264fb83ea72e761db4a5
    ],
    imports: [
        SharedModule,
        SuperadminRoutingModule,
    ]
})
export class SuperAdminModule { }