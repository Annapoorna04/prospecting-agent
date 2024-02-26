import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { CandidateComponent } from "./candidate.component";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";
import { CandidateProfileComponent } from "./candidate-profile/candidate-profile.component";
import { AppliedJobsComponent } from "./applied-jobs/applied-jobs.component";
import { SavedJobsComponent } from "./saved-jobs/saved-jobs.component";
import { CandidateJobDetailsComponent } from "./candidate-job-details/candidate-job-details.component";

const routes: Routes = [
    { path: '', component: CandidateComponent,children:[
        {
            path:'jobseeker-registration/:id' , component:CandidateDetailsComponent
        },
        {
            path:'candidate-dashboard',
            component:CandidateDashboardComponent,
            // children: [
            //     {
            //         path: '',
            //         component: AppliedJobsComponent
            //     },
            // ]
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
            path:'view-job-details/:jobpost_id',component:CandidateJobDetailsComponent
        }
    ] },
]

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
  })
  export class CandidateRoutingModule { }