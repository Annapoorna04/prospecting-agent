import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { CandidateComponent } from "./candidate.component";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";
import { CandidateProfileComponent } from "./candidate-profile/candidate-profile.component";
import { candidateProfileResolver } from "./candidate-profile/candidate-profile.resolver";

const routes: Routes = [
    { path: '', component: CandidateComponent,children:[
        {
            path:'jobseeker-registration' , component:CandidateDetailsComponent
        },
        {
            path:'jobseeker-registration/:id' , component:CandidateDetailsComponent
        },
        {
            path:'candidate-dashboard' , component:CandidateDashboardComponent
        },
        {
            path:'view-profile', component: CandidateProfileComponent, 
            resolve: {candidate: candidateProfileResolver}
        }
    ] },
]

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
  })
  export class CandidateRoutingModule { }