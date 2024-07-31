import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { StoreModule } from '@ngrx/store';
//  import { CaptchaModule } from 'primeng/captcha';

import { ComingSoonComponent } from './components/coming-soon/coming-soon.component';
import { VerifyEmailComponent } from './components/verify-email/verify-email.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './components/verified/verified.component';
import { PendingComponent } from './components/pending/pending.component';
import { ExpiredComponent } from './components/expired/expired.component';
import { ChangePasswordComponent } from './components/change-password/change-password.component';
// import { authInterceptorProviders } from './helpers/auth.interceptor';
import { PermissionDeniedComponent } from './components/permission-denied/permission-denied.component';
// import { errorInterceptorProviders } from './helpers/error.interceptor';
import { ConfirmEmailComponent } from './components/confirm-email/confirm-email.component';
import { ResetPasswordComponent } from './components/reset-password/reset-password.component';
import { FormsModule } from '@angular/forms';
import { ChangeTempPasswordComponent } from './components/change-temp-password/change-temp-password.component';
import { ToastrModule } from 'ngx-toastr';
import { A404PageComponent } from './components/a404-page/a404-page.component';
import { RedirectedSetAvailability } from './components/redirected-set-availability/redirected-availability.component';
import { SlotSelectionComponent } from './components/slot-selection/slot-selection.component';
import { SetPassword } from './components/setPassword/set-password.component';
import { BotInterviewComponent } from './components/bot-interview/bot-interview.component';
import { ScreenRecorderService } from '../shared/services/screen-recording.service';


@NgModule({
  declarations: [
    ComingSoonComponent,
    VerifyEmailComponent,
    ForgotPasswordComponent,
    VerifiedComponent,
    PendingComponent,
    ExpiredComponent,
    ChangePasswordComponent,
    PermissionDeniedComponent,
    ConfirmEmailComponent,
    ResetPasswordComponent,
    ChangeTempPasswordComponent,
    A404PageComponent,
    RedirectedSetAvailability,
    SlotSelectionComponent,
    SetPassword,
    BotInterviewComponent
  ],
  imports: [
    SharedModule,
    RouterModule,
    FormsModule,
    ToastrModule.forRoot(),

    // BrowserModule,
    // BrowserAnimationsModule,
    // HttpClientModule,
    // CaptchaModule,
    // StoreModule.forRoot(),
    // StoreDevtoolsModule.instrument({
    //   name: 'Hiperbrains App',
    //   logOnly: environment.production
    // }),
  ],
  providers: [
    // authInterceptorProviders,
    // errorInterceptorProviders
    ScreenRecorderService
  ],
  exports: [
    SharedModule,
    StoreModule,
  ]
})
export class CoreModule { }
