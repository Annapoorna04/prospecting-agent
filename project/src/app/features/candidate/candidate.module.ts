import { NgModule } from "@angular/core";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { SharedModule } from "../../shared/shared.module";
import { CandidateComponent } from "./candidate.component";
import { CandidateRoutingModule } from "./candidate.routing";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";
import { CandidateProfileComponent } from "./candidate-profile/candidate-profile.component";
import { AppliedJobsComponent } from "./applied-jobs/applied-jobs.component";
import { SavedJobsComponent } from "./saved-jobs/saved-jobs.component";


@NgModule({
    declarations: [
        CandidateDetailsComponent,
        CandidateComponent,
        CandidateDashboardComponent,
        CandidateProfileComponent,
        AppliedJobsComponent,
        SavedJobsComponent
    ],
    imports: [
        CandidateRoutingModule,
        SharedModule,
    ],
})

export class CandidateModule { }