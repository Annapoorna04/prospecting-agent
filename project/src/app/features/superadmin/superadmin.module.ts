import { NgModule } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { SuperadminComponent } from "./superadmin.component";
import { SuperadminRoutingModule } from "./superadmin.routes";
import { DashboardComponent } from "./dashboard/dashboard.component";
import { SuperAdminCompanyComponent } from "./super-admin-company/super-admin-company.component";
import { PrimeNgModule } from "../../shared/primeng.module";
import { ViewSuperAdminCompanyComponent } from "./super-admin-company/view-super-admin-company/view-super-admin-company.component";

@NgModule({
    declarations: [
        SuperadminComponent,
        DashboardComponent,
        SuperAdminCompanyComponent,
        ViewSuperAdminCompanyComponent,
        
        
    ],
    imports: [
        SharedModule,
        SuperadminRoutingModule,
        

    ]
})
export class SuperAdminModule { }