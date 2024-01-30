import { NgModule } from "@angular/core";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { SharedModule } from "../../shared/shared.module";
import { CandidateComponent } from "./candidate.component";
import { CandidateRoutingModule } from "./candidate.routing";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";


@NgModule({
    declarations: [
        CandidateDetailsComponent,
        CandidateComponent,
        CandidateDashboardComponent
    ],
    imports: [
        CandidateRoutingModule,
        SharedModule
    ],
    providers: []
})

export class CandidateModule { }