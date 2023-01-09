import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyComponent } from './company.component';
import { AuthenticateComponent } from '../../shared/components/authenticate/authenticate.component';

const routes: Routes = [
  { path: '', component: CompanyComponent },
  { path: 'signup', component: AuthenticateComponent },
  { path: 'login', component: AuthenticateComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
