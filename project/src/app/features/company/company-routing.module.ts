import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyComponent } from './company.component';
import { CompanyProfileComponent } from './create-profile/create-profile.component';
import { CreateProfileSecondScreenComponent } from './create-profile/create-profile-second-screen/create-profile-second-screen.component';
import { roles } from '../../shared/constants/shared.constants';
import { AuthGuard } from '../../core/guards/auth.guard';
import { PaymentsComponent } from './payments/payments.component';

const routes: Routes = [
  { path: '', component: CompanyComponent },
  { path: 'profile', component: CompanyProfileComponent, data: { roles: roles.company } },
  { path: 'company-create-profile-second', component: CreateProfileSecondScreenComponent},
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CompanyRoutingModule { }
