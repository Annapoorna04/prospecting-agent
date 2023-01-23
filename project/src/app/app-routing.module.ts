import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { VerifyEmailComponent } from './core/components/verify-email/verify-email.component';
import { ComingSoonComponent } from './core/components/coming-soon/coming-soon.component';
import { ForgotPasswordComponent } from './core/components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './core/components/verified/verified.component';
import { PendingComponent } from './core/components/pending/pending.component';
import { ExpiredComponent } from './core/components/expired/expired.component';
import { AuthenticateComponent } from './shared/components/authenticate/authenticate.component';
import { ContactUsComponent } from './features/home/contact-us/contact-us.component';
import { TestComponent } from './shared/components/test/test.component';
import { PageNotFoundComponent } from './shared/components/page-not-found/page-not-found.component';
import { CountriesComponent } from './shared/components/countries/countries.component';
import { ChangePasswordComponent } from './core/components/change-password/change-password.component';
import { AuthGuard } from './core/guards/auth.guard';
import { PermissionDeniedComponent } from './core/components/permission-denied/permission-denied.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'coming-soon', component: ComingSoonComponent },
  { path: 'home', loadChildren: () => import('./features/home/home.module').then(m => m.HomeModule) },
  {
    path: 'company', loadChildren: () => import('./features/company/company.module').then(m => m.CompanyModule),
    data: { roles: ['COMPANY_ADMIN', 'COMPANY_USER'] },
    canLoad: [AuthGuard],
    canActivate: [AuthGuard]
  },
  {
    path: 'candidate', loadChildren: () => import('./features/candidate/candidate.module').then(m => m.CandidateModule),
    data: { roles: ['CANDIDATE'] },
    canLoad: [AuthGuard],
    canActivate: [AuthGuard]
  },
  { path: 'interviewer', loadChildren: () => import('./features/interviewer/interviewer.module').then(m => m.InterviewerModule) },
  { path: ':type/signup', component: AuthenticateComponent },
  { path: ':type/login', component: AuthenticateComponent },
  { path: 'verify-email', component: VerifyEmailComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'verified', component: VerifiedComponent },
  { path: 'pending', component: PendingComponent },
  { path: 'expired', component: ExpiredComponent },
  { path: 'contact-us', component: ContactUsComponent },
  { path: 'test', component: TestComponent },
  { path: 'page-not-found', component: PageNotFoundComponent },
  { path: 'countries', component: CountriesComponent },
  { path: 'change-password', component: ChangePasswordComponent },
  { path: 'permission-denied', component: PermissionDeniedComponent },
  // { path: 'admin', loadChildren: () => import('./features/admin/admin.module').then(m => m.AdminModule) },
  { path: '**', redirectTo: 'home' },
  
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
