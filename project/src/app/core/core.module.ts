import { NgModule } from '@angular/core';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MainLayoutComponent } from '../shared/components/layout/main-layout/main-layout.component';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { BrowserModule } from '@angular/platform-browser';
import { ComingSoonComponent } from './components/coming-soon/coming-soon.component';
import { VerifyEmailComponent } from './components/verify-email/verify-email.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './components/verified/verified.component';
import { PendingComponent } from './components/pending/pending.component';
import { ExpiredComponent } from './components/expired/expired.component';
import { EmailHeaderComponent } from '../shared/components/layout/email-header/email-header.component';
import { EmailFooterComponent } from '../shared/components/layout/email-footer/email-footer.component';


@NgModule({
  declarations: [
    ComingSoonComponent,
    VerifyEmailComponent,
    ForgotPasswordComponent,
    VerifiedComponent,
    PendingComponent,
    ExpiredComponent
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    SharedModule,
    RouterModule
  ],
  exports: [
    ComingSoonComponent,
    VerifyEmailComponent,
    ForgotPasswordComponent,
    VerifiedComponent,
    PendingComponent,
    ExpiredComponent,
    SharedModule
  ]
})
export class CoreModule { }
