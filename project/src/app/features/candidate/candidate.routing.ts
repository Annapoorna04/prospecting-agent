import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { CandidateComponent } from "./candidate.component";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";
import { CandidateProfileComponent } from "./candidate-profile/candidate-profile.component";
import { AppliedJobsComponent } from "./applied-jobs/applied-jobs.component";
import { SavedJobsComponent } from "./saved-jobs/saved-jobs.component";
import { CandidateJobDetailsComponent } from "./candidate-job-details/candidate-job-details.component";
import { CandidateSetAvailabilityComponent } from "./candidate-set-availability/candidate-set-availability.component";
import { CandidateFeedbackComponent } from "./candidate-feedback/candidate-feedback.component";
import { ViewCandidateFeedbackComponent } from "./view-candidate-feedback/view-candidate-feedback.component";
import { CandidateJobsComponent } from "./candidate-jobs/candidate-jobs.component";
import { unsavedChangesGuard } from "../../core/guards/unsaved-changes.guard";
import { JobSeekerInterviewsTabComponent } from "./interviews-tab/interviews-tab.component";
import { AiJobMatchesListComponent } from "./ai-job-matches-list/ai-job-matches-list.component";
import { SkillVerificationMainComponent } from "./candidate-dashboard/dashboard-pages/skill-verification-quiz/skill-verification-main.component";
import { ViewEditFeedbackComponent } from "../interviewer/interviewer-feedback/view-edit-feedback/view-edit-feedback.component";

const routes: Routes = [
    { path: '', component: CandidateComponent,children:[
        {
            path:'jobseeker-registration/:id' , component:CandidateDetailsComponent
        },
        {
            path:'candidate-dashboard',
            component:CandidateDashboardComponent
        },
        {
            path: 'candidate-jobs',
            component: CandidateJobsComponent
        },
        {
            path: 'ai-job-matches',
            component: AiJobMatchesListComponent
        },
        {
            path: 'applied-jobs',
            component: AppliedJobsComponent   
        },
        {
            path: 'saved-jobs',
            component: SavedJobsComponent
        },
        {
            path:'view-profile', component: CandidateProfileComponent, 
        },
        {
            path:'interviews', component: JobSeekerInterviewsTabComponent,
        },
        {
            path:'view-job-details/:jobpost_id',component:CandidateJobDetailsComponent
        },
        { path: 'set-availability', component: CandidateSetAvailabilityComponent, canDeactivate: [unsavedChangesGuard]},
        { path: 'reschedule-set-availability', component: CandidateSetAvailabilityComponent},
        { path: 'view-interview/:id', component: CandidateJobDetailsComponent },
        { path: 'add-feedback/:id', component: CandidateFeedbackComponent },
        { path: 'view-edit-feedback/:id', component: ViewEditFeedbackComponent },
        { path: 'skill-verification', component: SkillVerificationMainComponent },
        { path: 'skill-verification-quiz/:skillName/:skillId', component: SkillVerificationMainComponent },
    ] },
]

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
  })
  export class CandidateRoutingModule { }