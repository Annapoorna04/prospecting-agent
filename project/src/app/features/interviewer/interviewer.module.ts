import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { FullCalendarModule } from '@fullcalendar/angular';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerRoutingModule } from './interviewer-routing.module';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';
import { CompanyModule } from '../company/company.module';
import { InterviewerDetailsComponent } from './interviewer-details/interviewer-details.component';
import { InterviewsComponent } from './interviews/interviews.component';


@NgModule({
  declarations: [
    InterviewerDashboardComponent,
    InterviewerAvailabilityComponent,
    InterviewerDetailsComponent,
    InterviewsComponent,
  ],
  imports: [SharedModule,
    InterviewerRoutingModule,
    FullCalendarModule
  ],
  providers: [],
})
export class InterviewerModule { }
