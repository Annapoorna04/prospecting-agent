import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyComponent } from './company.component';
import { AuthenticateComponent } from '../../shared/components/authenticate/authenticate.component';
import { CompanyProfileComponent } from './create-profile/create-profile.component';

const routes: Routes = [
  { path: '', component: CompanyComponent },
  { path: 'signup', component: AuthenticateComponent },
  { path: 'login', component: AuthenticateComponent },
  { path: 'create-profile', component: CompanyProfileComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
