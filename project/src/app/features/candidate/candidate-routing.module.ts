import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthenticateComponent } from '../../shared/components/authenticate/authenticate.component';
import { CandidateProfileCreateComponent } from './candidate-profile/candidate-profile-create/candidate-profile-create.component';
import { CandidateProfileComponent } from './candidate-profile/candidate-profile.component';
import { CandidateComponent } from './candidate.component';

const routes: Routes = [
  { path: '', component: CandidateComponent },
  { path: 'signup', component: AuthenticateComponent },
  { path: 'login', component: AuthenticateComponent },
  { path: 'profile', component: CandidateProfileComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CandidateRoutingModule { }
