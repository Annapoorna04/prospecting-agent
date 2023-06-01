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
import { TestGridComponent } from './shared/components/test-grid/test-grid.component';
import { roles } from './shared/constants/shared.constants';
import { InvitationVerificationComponent } from './shared/components/verify-invitation/verify-invitation.component';
import { ConfirmEmailComponent } from './core/components/confirm-email/confirm-email.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'coming-soon', component: ComingSoonComponent },
  { path: 'home', loadChildren: () => import('./features/home/home.module').then(m => m.HomeModule),
  // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
},
  {
    path: 'company', loadChildren: () => import('./features/company/company.module').then(m => m.CompanyModule), canLoad: [AuthGuard], canActivate: [AuthGuard],
    data: { roles: roles.company },
  },
  {
    path: 'candidate', loadChildren: () => import('./features/candidate/candidate.module').then(m => m.CandidateModule), canLoad: [AuthGuard], canActivate: [AuthGuard],
    data: { roles: roles.candidate },
  },
  { path: 'interviewer', loadChildren: () => import('./features/interviewer/interviewer.module').then(m => m.InterviewerModule), canLoad: [AuthGuard], canActivate: [AuthGuard],
    data: { roles: roles.interviewer },
  },
  { path: 'signup/:type', component: AuthenticateComponent,
  // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  { path: 'login/:type', component: AuthenticateComponent,
  // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  { path: 'verify-email', component: VerifyEmailComponent,
  // TODO: Implement Guard to check if user is already logged in and RESTRICT this route,
  },
  { path: 'forgot-password', component: ForgotPasswordComponent,
  // TODO: Implement Guard to check if user is already logged in and ALLOW this route
  },
  { path: 'verified', component: VerifiedComponent,
  // TODO: Implement Guard to check if user is already logged in and ALLOW this route
  },
  { path: 'pending', component: PendingComponent,
  // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  { path: 'expired', component: ExpiredComponent,
  // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  { path: 'confirmemail', component: ConfirmEmailComponent,
  // TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  },
  { path: 'contact-us', component: ContactUsComponent },
  { path: 'test', component: TestComponent },
  { path: 'page-not-found', component: PageNotFoundComponent },
  { path: 'countries', component: CountriesComponent },
  { path: 'change-password', component: ChangePasswordComponent},
  { path: 'change-password/temp-password', component: ChangePasswordComponent},
// TODO: Implement Guard to check if user is already logged in and RESTRICT this route
  { path: 'permission-denied', component: PermissionDeniedComponent },
  // { path: 'admin', loadChildren: () => import('./features/admin/admin.module').then(m => m.AdminModule) },
  { path: 'test-grid', component: TestGridComponent },
  { path: 'invite', component: InvitationVerificationComponent },
  { path: '**', redirectTo: 'home' }, // TODO: This needs to be different for loggedin users
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
