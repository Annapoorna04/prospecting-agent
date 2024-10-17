import { NgModule } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { SuperadminComponent } from "./superadmin.component";
import { SuperadminRoutingModule } from "./superadmin.routes";
import { DashboardComponent } from "./dashboard/dashboard.component";

@NgModule({
    declarations: [
        SuperadminComponent,
        DashboardComponent
    ],
    imports: [
        SharedModule,
        SuperadminRoutingModule
    ]
})  
export class SuperAdminModule { }