import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { FullCalendarModule } from '@fullcalendar/angular';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerRoutingModule } from './interviewer-routing.module';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';
import { InterviewerDetailsComponent } from './interviewer-details/interviewer-details.component';
import { InterviewsInterviewerComponent } from './interviews/interviews.component';
import { InterviewerViewFeedComponent } from './interviewer-view-feed/interviewer-view-feed.component';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { FinanceComponent } from './finance/finance.component';
import { InterviewsTabComponent } from './interviews-tab/interviews-tab.component';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ViewEditFeedbackComponent } from './interviewer-feedback/view-edit-feedback/view-edit-feedback.component';
import { CompanyModule } from '../company/company.module';
import { ViewAllInterviewerFeedbacksComponent } from './view-all-interviewer-feedbacks/view-all-interviewer-feedbacks.component';

@NgModule({
  declarations: [
    InterviewerDashboardComponent,
    InterviewerAvailabilityComponent,
    InterviewerDetailsComponent,
    InterviewsInterviewerComponent,
    InterviewerViewFeedComponent,
    InterviewerProfileComponent,
    FinanceComponent,
    InterviewsTabComponent,
    ViewEditFeedbackComponent,
    ViewAllInterviewerFeedbacksComponent
  ],
  imports: [
    CommonModule,
    InterviewerRoutingModule,
    SharedModule,
    FormsModule,
    ReactiveFormsModule,
    ProgressSpinnerModule,
    FullCalendarModule,
    CompanyModule
  ],
  providers: [],
  exports: [
    ViewEditFeedbackComponent
  ]
})
export class InterviewerModule { }
