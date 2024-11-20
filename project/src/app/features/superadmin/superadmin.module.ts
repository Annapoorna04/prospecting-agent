import { NgModule } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { SuperadminComponent } from "./superadmin.component";
import { SuperadminRoutingModule } from "./superadmin.routes";
import { DashboardComponent } from "./dashboard/dashboard.component";
import { SuperAdminCompanyComponent } from "./super-admin-company/super-admin-company.component";
import { PrimeNgModule } from "../../shared/primeng.module";

@NgModule({
    declarations: [
        SuperadminComponent,
        DashboardComponent,
        SuperAdminCompanyComponent,
        
    ],
    imports: [
        SharedModule,
        SuperadminRoutingModule
    ]
})
export class SuperAdminModule { }