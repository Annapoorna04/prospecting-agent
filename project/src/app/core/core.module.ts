import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { StoreModule } from '@ngrx/store';
import { ComingSoonComponent } from './components/coming-soon/coming-soon.component';
import { VerifyEmailComponent } from './components/verify-email/verify-email.component';
import { ForgotPasswordComponent } from './components/forgot-password/forgot-password.component';
import { VerifiedComponent } from './components/verified/verified.component';
import { PendingComponent } from './components/pending/pending.component';
import { ExpiredComponent } from './components/expired/expired.component';

import { PermissionDeniedComponent } from './components/permission-denied/permission-denied.component';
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
import { CodingInterviewComponent } from './components/coding-interview/coding-interview.component';
import { ScreenRecorderService } from '../shared/services/screen-recording.service';
import { ViewRecordingComponent } from '../features/company/view-recording/view-recording.component';
import { ProctoringIntegrationComponent } from './components/bot-interview/tracking-integration/tracking-integration.component';
import { KeyboardtrackingComponent } from './components/bot-interview/keyboardtracking/keyboardtracking.component';
import { VoicetrackingComponent } from './components/bot-interview/voicetracking/voicetracking.component';
import { EyetrackingComponent } from './components/bot-interview/eyetracking/eyetracking.component';
import { FreelancerBotInterviewComponent } from '../features/freelancer-interview/freelancer-bot-interview/freelancer-bot-interview.component';



@NgModule({
  declarations: [
    ComingSoonComponent,
    VerifyEmailComponent,
    ForgotPasswordComponent,
    VerifiedComponent,
    PendingComponent,
    ExpiredComponent,

    PermissionDeniedComponent,
    ConfirmEmailComponent,
    ResetPasswordComponent,
    ChangeTempPasswordComponent,
    A404PageComponent,
    RedirectedSetAvailability,
    SlotSelectionComponent,
    SetPassword,
    BotInterviewComponent,
    CodingInterviewComponent,
    FreelancerBotInterviewComponent,
    ProctoringIntegrationComponent,
    EyetrackingComponent,
    VoicetrackingComponent,
    KeyboardtrackingComponent,
    ViewRecordingComponent
  ],
  imports: [
    SharedModule,
    RouterModule,
    FormsModule,
    ToastrModule.forRoot(),
  ],
  providers: [
    ScreenRecorderService
  ],
  exports: [
    SharedModule,
    StoreModule,
  ]
})
export class CoreModule { }
