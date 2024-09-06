import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';
import { InterviewerDetailsComponent } from './interviewer-details/interviewer-details.component';
import { CompanySetAvailabilityComponent } from '../company/company-set-availability/company-set-availability.component';
import { InterviewsComponent } from './interviews/interviews.component';
import { InterviewerFeedbackComponent } from './interviewer-feedback/interviewer-feedback.component';
import { InterviewerViewFeedComponent } from './interviewer-view-feed/interviewer-view-feed.component';
import { ViewInterviewComponent } from '../company/view-interview/view-interview.component';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { FinanceComponent } from './finance/finance.component';

const routes: Routes = [
  { path: 'dashboard', component: InterviewerDashboardComponent },
  {
    path: 'registration/:id',  
    component: InterviewerDetailsComponent,
  },
  { path: 'set-availability', component: InterviewerAvailabilityComponent },
  { path: 'view-profile', component: InterviewerProfileComponent },
  { path: 'reschedule-set-availability', component: InterviewerAvailabilityComponent },
  { path: 'interviews', component: InterviewsComponent },
  {
    path: 'interviewer-feedback/:id',
    component: InterviewerFeedbackComponent,
  },
  {
    path: 'view-interviewer-feedback/:id',
    component: InterviewerViewFeedComponent,
  },
  { path: 'view-interview/:id', component: ViewInterviewComponent },
  { path: 'finance', component: FinanceComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class InterviewerRoutingModule {}
