import { Routes } from '@angular/router';
import { AuthenticateComponent } from './shared/components/authenticate/authenticate.component';
import { roles } from './shared/constants/shared.constants';
import { VerifyEmailComponent } from './core/components/verify-email/verify-email.component';
import { ForgotPasswordComponent } from './core/components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './core/components/verified/verified.component';
import { PendingComponent } from './core/components/pending/pending.component';
import { ExpiredComponent } from './core/components/expired/expired.component';
import { ConfirmEmailComponent } from './core/components/confirm-email/confirm-email.component';

import { ResetPasswordComponent } from './core/components/reset-password/reset-password.component';
import { ChangeTempPasswordComponent } from './core/components/change-temp-password/change-temp-password.component';
import { HomeGuard } from './core/guards/home.guard';
import { Prevent404Guard } from './core/guards/prevent-404.guard';
import { A404PageComponent } from './core/components/a404-page/a404-page.component';
import { RedirectedSetAvailability } from './core/components/redirected-set-availability/redirected-availability.component';
import { SlotSelectionComponent } from './core/components/slot-selection/slot-selection.component';
import { SetPassword } from './core/components/setPassword/set-password.component';
import { CandidateJobsComponent } from './features/candidate/candidate-jobs/candidate-jobs.component';
import { CandidateJobDetailsComponent } from './features/candidate/candidate-job-details/candidate-job-details.component';
import { BotInterviewComponent } from './core/components/bot-interview/bot-interview.component';
import { CodingInterviewComponent } from './core/components/coding-interview/coding-interview.component';
import { FreelancerBotInterviewComponent } from './features/freelancer-interview/freelancer-bot-interview/freelancer-bot-interview.component';
import { MultiFactorAuthenticationComponent } from './core/components/multi-factor-authentication/multi-factor-authentication.component';
import { MfAuthenticatorComponent } from './core/components/mf-authenticator/mf-authenticator.component';
import { ViewRecordingComponent } from './features/company/view-recording/view-recording.component';
import { MaintenanceComponent } from './features/company/maintenance/maintenance.component';
import { LinkedinCallbackComponent } from './features/company/linkedin-callback/linkedin-callback.component';
import { ViewAllNotificationsComponent } from './shared/components/view-all-notifications/view-all-notifications.component';
import { VirtualInterviewLoginComponent } from './features/company/virtual-interview-login/virtual-interview-login.component';
import { ViewEditFeedbackComponent } from './features/interviewer/interviewer-feedback/view-edit-feedback/view-edit-feedback.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'home', loadChildren: () => import('./features/home/home.module').then(m => m.HomeModule) },
  { path: 'id-verification', loadChildren: () => import('./features/id-verification/id-verification-popup.module').then(m => m.IdVerificationModule) },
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
  {
    path: 'stripe', loadChildren: () => import('./features/company/stripe-test/stripe.module').then(m => m.StripeModule),
  },
  // Put more specific jobs/career routes before the generic /jobs route
  {
    path: 'jobs/career/:companyId', component: CandidateJobsComponent,
  },
  {
    path: 'jobs/career/:id1/:jobpost_id', component: CandidateJobDetailsComponent,
  },
  {
    path: 'jobs', component: CandidateJobsComponent,
  },
  {
    path: 'jobs/view-job-detils/:jobpost_id', component: CandidateJobDetailsComponent
  },
  {
    path: 'signup/:type', component: AuthenticateComponent,
  },
  {
    path: 'login/:type', component: AuthenticateComponent,
  },
  {
    path: 'verify-email', component: VerifyEmailComponent,
  },
  {
    path: 'forgot-password', component: ForgotPasswordComponent,
  },
  {
    path: 'verified', component: VerifiedComponent,
  },
  {
    path: 'pending', component: PendingComponent,
  },
  {
    path: 'expired', component: ExpiredComponent,
  },
  {
    path: 'confirmemail', component: ConfirmEmailComponent,
  },

  {
    path: 'resetpassword', component: ResetPasswordComponent,
  },
  {
    path: 'viewrecording', component: ViewRecordingComponent
  },
  {
    path: 'maintenance', component: MaintenanceComponent
  },
  {
    path: 'linkedin', component: LinkedinCallbackComponent
  },
  {
    path: 'changetemppassword', component: ChangeTempPasswordComponent,
  },
  {
    path: 'setpassword', component: SetPassword,
  },
  {
    path: 'multifactor-authentication', component: MultiFactorAuthenticationComponent
  },
  {
    path: 'mfa-authenticator/:type', component: MfAuthenticatorComponent
  },
  {
    path: 'SetUserAvailability', component: RedirectedSetAvailability,
  },
  {
    path: 'submit-interviewer-feedback', component: ViewEditFeedbackComponent,
  },
  {
    path: 'reschedule-set-availability', component: RedirectedSetAvailability,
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
    path: 'coding-interview', component: CodingInterviewComponent,
  },
  {
    path: 'freelancer-interview', 
    component: FreelancerBotInterviewComponent
  },
  {
    path: 'view-all-notifications', component: ViewAllNotificationsComponent,
  },
  {
    path: 'virtual-interview-login/:interviewId', component: VirtualInterviewLoginComponent,
  },
  {
    path: 'user-idverification', canActivate: [HomeGuard], loadChildren: () => import('./features/user-idverification/user-idverification.module').then(m => m.UserIdverificationModule)
  },
  {
    path: 'chatbot/settings', loadComponent: () => import('./features/chatbot/chatbot-settings/chatbot-settings.component').then(m => m.ChatbotSettingsComponent)
  },
  {
    path: '404', component: A404PageComponent, canActivate: [Prevent404Guard]
  },
  {
    path: '**', redirectTo: '404', pathMatch: 'full'
  }

];
