import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SuperadminComponent } from './superadmin.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { SuperAdminCompanyComponent } from './super-admin-company/super-admin-company.component';
import { SuperAdminJobseekersComponent } from './super-admin-jobseekers/super-admin-jobseekers.component';
import { SuperAdminFreelancersComponent } from './super-admin-freelancers/super-admin-freelancers.component';

export const routes: Routes = [
  {
    path: '',
    component: SuperadminComponent,
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'company', component: SuperAdminCompanyComponent },
      { path: 'jobseekers', component: SuperAdminJobseekersComponent },
      { path: 'freelancers', component: SuperAdminFreelancersComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SuperadminRoutingModule {}
