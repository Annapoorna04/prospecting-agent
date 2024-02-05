import { NgModule } from "@angular/core";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { SharedModule } from "../../shared/shared.module";
import { CandidateComponent } from "./candidate.component";
import { CandidateRoutingModule } from "./candidate.routing";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";
import { CandidateProfileComponent } from "./candidate-profile/candidate-profile.component";
import { CandidateService } from "./candidate.service";


@NgModule({
    declarations: [
        CandidateDetailsComponent,
        CandidateComponent,
        CandidateDashboardComponent,
        CandidateProfileComponent
    ],
    imports: [
        CandidateRoutingModule,
        SharedModule,
    ],
    providers: [
        CandidateService
    ]
})

export class CandidateModule { }