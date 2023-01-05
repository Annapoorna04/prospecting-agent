import { NgModule } from '@angular/core';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { BrowserModule } from '@angular/platform-browser';
import { ComingSoonComponent } from './components/coming-soon/coming-soon.component';
import { VerifyEmailComponent } from './components/verify-email/verify-email.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './components/verified/verified.component';
import { PendingComponent } from './components/pending/pending.component';
import { ExpiredComponent } from './components/expired/expired.component';
import { EmailHeaderComponent } from './layout/email-header/email-header.component';
import { EmailFooterComponent } from './layout/email-footer/email-footer.component';


@NgModule({
  declarations: [
    MainLayoutComponent,
    ComingSoonComponent,
    VerifyEmailComponent,
    ForgotPasswordComponent,
    VerifiedComponent,
    PendingComponent,
    ExpiredComponent,
    EmailHeaderComponent,
    EmailFooterComponent
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    SharedModule,
    RouterModule
  ],
  exports: [
    MainLayoutComponent,
    ComingSoonComponent,
    VerifyEmailComponent,
    ForgotPasswordComponent,
    VerifiedComponent,
    PendingComponent,
    ExpiredComponent,
    EmailHeaderComponent,
    EmailFooterComponent
  ]
})
export class CoreModule { }
