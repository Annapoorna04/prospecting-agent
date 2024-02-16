import { NgModule } from '@angular/core';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { BrowserModule } from '@angular/platform-browser';
import { StoreModule } from '@ngrx/store';
//  import { CaptchaModule } from 'primeng/captcha';

import { ComingSoonComponent } from './components/coming-soon/coming-soon.component';
import { VerifyEmailComponent } from './components/verify-email/verify-email.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './components/verified/verified.component';
import { PendingComponent } from './components/pending/pending.component';
import { ExpiredComponent } from './components/expired/expired.component';
import { HttpClientModule } from '@angular/common/http';
import { ChangePasswordComponent } from './components/change-password/change-password.component';
import { coreFeatureKey, coreReducer } from './store/core.reducer';
import { authInterceptorProviders } from './helpers/auth.interceptor';
import { PermissionDeniedComponent } from './components/permission-denied/permission-denied.component';
import { errorInterceptorProviders } from './helpers/error.interceptor';
import { errorReducer } from './store/errors/error.reducer';
import { StoreDevtoolsModule } from '@ngrx/store-devtools';
import { environment } from '../../environments/environment';
import { metaReducer } from './store';
import { ConfirmEmailComponent } from './components/confirm-email/confirm-email.component';
import { ResetPasswordComponent } from './components/reset-password/reset-password.component';
import { FormsModule } from '@angular/forms';
import { ChangeTempPasswordComponent } from './components/change-temp-password/change-temp-password.component';
import { ToastrModule } from 'ngx-toastr';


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
    ChangeTempPasswordComponent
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
    authInterceptorProviders,
    errorInterceptorProviders
  ],
  exports: [
    SharedModule,
    StoreModule,
  ]
})
export class CoreModule { }
