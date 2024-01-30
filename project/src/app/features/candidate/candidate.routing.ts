import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { CandidateComponent } from "./candidate.component";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";

const routes: Routes = [
    { path: '', component: CandidateComponent,children:[
        {
            path:'jobseeker-registration' , component:CandidateDetailsComponent
        }
    ] },
]

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
  })
  export class CandidateRoutingModule { }