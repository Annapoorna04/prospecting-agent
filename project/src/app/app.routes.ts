import { Routes } from '@angular/router';
import { AuthenticateComponent } from './shared/components/authenticate/authenticate.component';
import { AuthGuard } from './core/guards/auth.guard';
import { roles } from './shared/constants/shared.constants';
import { VerifyEmailComponent } from './core/components/verify-email/verify-email.component';
import { ForgotPasswordComponent } from './core/components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './core/components/verified/verified.component';
import { PendingComponent } from './core/components/pending/pending.component';
import { ExpiredComponent } from './core/components/expired/expired.component';
import { ConfirmEmailComponent } from './core/components/confirm-email/confirm-email.component';
import { ChangePasswordComponent } from './core/components/change-password/change-password.component';
import { ResetPasswordComponent } from './core/components/reset-password/reset-password.component';
import { ChangeTempPasswordComponent } from './core/components/change-temp-password/change-temp-password.component';
import { HomeGuard } from './core/guards/home.guard';
import { A404PageComponent } from './core/components/a404-page/a404-page.component';
import { RedirectedSetAvailability } from './core/components/redirected-set-availability/redirected-availability.component';
import { SlotSelectionComponent } from './core/components/slot-selection/slot-selection.component';
import { SetPassword } from './core/components/setPassword/set-password.component';
import { CandidateJobsComponent } from './features/candidate/candidate-jobs/candidate-jobs.component';
import { CandidateJobDetailsComponent } from './features/candidate/candidate-job-details/candidate-job-details.component';
import { BotInterviewComponent } from './core/components/bot-interview/bot-interview.component';
import { MultiFactorAuthenticationComponent } from './core/components/multi-factor-authentication/multi-factor-authentication.component';
import { MfAuthenticatorComponent } from './core/components/mf-authenticator/mf-authenticator.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'home', loadChildren: () => import('./features/home/home.module').then(m => m.HomeModule) },
  {
    path: 'company', canActivate: [HomeGuard], loadChildren: () => import('./features/company/company.module').then(m => m.CompanyModule),
    data: { roles: roles.company },
  },
  {
    path: 'jobseeker', canActivate: [HomeGuard], loadChildren: () => import('./features/candidate/candidate.module').then(m => m.CandidateModule),
    data: { roles: roles.candidate },
  },
  {
    path: 'interviewer', canActivate: [HomeGuard], loadChildren: () => import('./features/interviewer/interviewer.module').then(m => m.InterviewerModule),
  },
  {
    path: 'superAdmin', canActivate: [HomeGuard], loadChildren: () => import('./features/superadmin/superadmin.module').then(m => m.SuperAdminModule),
  },
  // {
  //   path: 'stripe', loadChildren: () => import('./features/company/stripe-test/stripe.module').then(m => m.StripeModule),
  // },
  {
    path: 'stripe', loadChildren: () => import('./features/company/stripe-test/stripe.module').then(m => m.StripeModule),
  },
  {
    path: 'jobs', component: CandidateJobsComponent,
  },
  {
    path: 'jobs/career/:companyId', component: CandidateJobsComponent,
  },
  {
    path: 'jobs/career/:id1/:jobpost_id', component: CandidateJobDetailsComponent,
  },
  {
    path: 'jobs/view-job-details/:jobpost_id', component: CandidateJobDetailsComponent
  },
  {
    path: 'signup/:type', component: AuthenticateComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'login/:type', component: AuthenticateComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'verify-email', component: VerifyEmailComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route,
  },
  {
    path: 'forgot-password', component: ForgotPasswordComponent,
    // TODO: Implement Guard to check if user is already logged in and ALLOW this route
  },
  {
    path: 'verified', component: VerifiedComponent,
    // TODO: Implement Guard to check if user is already logged in and ALLOW this route
  },
  {
    path: 'pending', component: PendingComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'expired', component: ExpiredComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'confirmemail', component: ConfirmEmailComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'changepassword', component: ChangePasswordComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'resetpassword', component: ResetPasswordComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'changetemppassword', component: ChangeTempPasswordComponent,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'setpassword', component: SetPassword,
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'multifactor-authentication', component: MultiFactorAuthenticationComponent
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'mfa-authenticator/:type', component: MfAuthenticatorComponent
    // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  {
    path: 'SetUserAvailability', component: RedirectedSetAvailability,
  },
  {
    path: 'reschedule-set-availabilitys', component: RedirectedSetAvailability,
  },
  {
    path: 'slot-selection', component: SlotSelectionComponent,
  },
  {
    path: 'reschedule-slot-selection', component: SlotSelectionComponent,
  },
  {
    path: 'bot-interview', component: BotInterviewComponent,
  },
  {
    path: '404', component: A404PageComponent
  },
  {
    path: '**', redirectTo: '404', pathMatch: 'full'
  }
];
