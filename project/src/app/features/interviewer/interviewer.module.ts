import { NgModule } from '@angular/core';
import { InterviewerComponent } from './interviewer.component';
import { InterviewerBasicDetailsComponent } from './interviewer-profile/create-profile/interviewer-basic-details/interviewer-basic-details.component';

import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerAccountVerificationComponent } from './interviewer-account-verification/interviewer-account-verification.component';
import { CreateInterviewerProfileComponent } from './interviewer-profile/create-profile/create-interviewer-profile.component';
import { SharedModule } from 'src/app/shared/shared.module';
import { InterviewerRoutingModule } from './interviewer-routing.module';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { InterviewerKeySkillsComponent } from './interviewer-profile/create-profile/interviewer-key-skills/interviewer-key-skills.component';
import { InterviewerEmploymentDetailsComponent } from './interviewer-profile/create-profile/interviewer-employment-details/interviewer-employment-details.component';
import { InterviewerInterviewPreferenceComponent } from './interviewer-profile/create-profile/interviewer-interview-preference/interviewer-interview-preference.component';
import { InterviewerBankDetailsComponent } from './interviewer-profile/create-profile/interviewer-bank-details/interviewer-bank-details.component';
import { ViewInterviewerProfileComponent } from './interviewer-profile/interviewer-profile-view/interviewer-profile-view.component';
import { FullCalendarModule } from '@fullcalendar/angular';
import { SetAvailabilityComponent } from './set-availability/set-availability.component';
import { ListInterviewerComponent } from './list-interviewer/list-interviewer.component';
import { CompleteProfileComponent } from './interviewer-profile/complete-profile/complete-profile.component';
import { InterviewerPersonalDetailsComponent } from './interviewer-profile/create-profile/interviewer-personal-details/interviewer-personal-details.component';



@NgModule({
  declarations: [
    InterviewerComponent,
    InterviewerBasicDetailsComponent,
    InterviewerKeySkillsComponent,
    InterviewerEmploymentDetailsComponent,
    InterviewerInterviewPreferenceComponent,
    InterviewerBankDetailsComponent,
    InterviewerDashboardComponent,
    InterviewerAccountVerificationComponent,
    CreateInterviewerProfileComponent,
    InterviewerProfileComponent,
    ViewInterviewerProfileComponent,
    SetAvailabilityComponent,
    ListInterviewerComponent,
    CompleteProfileComponent,
    InterviewerPersonalDetailsComponent,
   
  ],
  imports: [
    SharedModule,
    InterviewerRoutingModule,
    FullCalendarModule
  ]
})
export class InterviewerModule { }
