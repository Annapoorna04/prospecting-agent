import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { FullCalendarModule } from '@fullcalendar/angular';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerRoutingModule } from './interviewer-routing.module';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';
import { CompanyModule } from '../company/company.module';
import { InterviewerDetailsComponent } from './interviewer-details/interviewer-details.component';


@NgModule({
  declarations: [
    InterviewerDashboardComponent,
    InterviewerAvailabilityComponent,
    InterviewerDetailsComponent
  ],
  imports: [SharedModule,
    InterviewerRoutingModule,
    FullCalendarModule,
    CompanyModule
  ],
  providers: [],
})
export class InterviewerModule { }
