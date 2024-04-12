import { NgModule } from "@angular/core";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { SharedModule } from "../../shared/shared.module";
import { CandidateComponent } from "./candidate.component";
import { CandidateRoutingModule } from "./candidate.routing";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";
import { CandidateProfileComponent } from "./candidate-profile/candidate-profile.component";
import { AppliedJobsComponent } from "./applied-jobs/applied-jobs.component";
import { SavedJobsComponent } from "./saved-jobs/saved-jobs.component";
import { CompanyModule } from "../company/company.module";
import { CandidateJobDetailsComponent } from "./candidate-job-details/candidate-job-details.component";
import { CandidateSetAvailabilityComponent } from "./candidate-set-availability/candidate-set-availability.component";
import { JobSeekerInterviewsComponent } from "./interviews/interviews.component";


@NgModule({
    declarations: [
        CandidateDetailsComponent,
        CandidateComponent,
        CandidateDashboardComponent,
        CandidateProfileComponent,
        AppliedJobsComponent,
        SavedJobsComponent,
        CandidateJobDetailsComponent,
        CandidateSetAvailabilityComponent,
        JobSeekerInterviewsComponent
    ],
    imports: [
        CandidateRoutingModule,
        SharedModule,
        CompanyModule
    ],
    providers:[]
})

export class CandidateModule { }