import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { FullCalendarModule } from '@fullcalendar/angular';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerRoutingModule } from './interviewer-routing.module';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';
import { InterviewerDetailsComponent } from './interviewer-details/interviewer-details.component';
import { InterviewsComponent } from './interviews/interviews.component';
import { InterviewerFeedbackComponent } from './interviewer-feedback/interviewer-feedback.component';
import { InterviewerViewFeedComponent } from './interviewer-view-feed/interviewer-view-feed.component';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { FinanceComponent } from './finance/finance.component';
import { InterviewsTabComponent } from './interviews-tab/interviews-tab.component';


@NgModule({
  declarations: [
    InterviewerDashboardComponent,
    InterviewerAvailabilityComponent,
    InterviewerDetailsComponent,
    InterviewsComponent,  
    InterviewerFeedbackComponent,
    InterviewerViewFeedComponent,
    InterviewerProfileComponent,
    FinanceComponent,
    InterviewsTabComponent
  ],
  imports: [SharedModule,
    InterviewerRoutingModule,
    FullCalendarModule,

  ],
  providers: [],
})
export class InterviewerModule { }
