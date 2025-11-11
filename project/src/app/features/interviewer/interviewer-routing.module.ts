import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';
import { InterviewerDetailsComponent } from './interviewer-details/interviewer-details.component';
import { InterviewerFeedbackComponent } from './interviewer-feedback/interviewer-feedback.component';
import { InterviewerViewFeedComponent } from './interviewer-view-feed/interviewer-view-feed.component';
import { ViewInterviewComponent } from '../company/view-interview/view-interview.component';
import { InterviewerProfileComponent } from './interviewer-profile/interviewer-profile.component';
import { FinanceComponent } from './finance/finance.component';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import { InterviewsTabComponent } from './interviews-tab/interviews-tab.component';
import { ViewAllInterviewerFeedbacksComponent } from './view-all-interviewer-feedbacks/view-all-interviewer-feedbacks.component';
import { ViewEditFeedbackComponent } from './interviewer-feedback/view-edit-feedback/view-edit-feedback.component';

const routes: Routes = [
  { path: 'dashboard', component: InterviewerDashboardComponent },
  {
    path: 'registration/:id',
    component: InterviewerDetailsComponent,
  },
  { path: 'set-availability', component: InterviewerAvailabilityComponent, canDeactivate: [ unsavedChangesGuard ] },
  { path: 'view-profile', component: InterviewerProfileComponent },
  { path: 'reschedule-set-availability', component: InterviewerAvailabilityComponent },
  { path: 'interviews', component: InterviewsTabComponent },
  {
    path: 'interviewer-feedback/:id',
    component: InterviewerFeedbackComponent,
  },
  {
    path: 'view-interviewer-feedback/:id',
    component: InterviewerViewFeedComponent,
  },
  {
    path: 'view-edit-feedback/:id',
    component: ViewEditFeedbackComponent,
  },
  { path: 'view-interview/:id', component: ViewInterviewComponent },
  { path: 'finance', component: FinanceComponent },
  { path: 'view-all-feedbacks', component: ViewAllInterviewerFeedbacksComponent }
];

@NgModule({
  imports: [ RouterModule.forChild(routes) ],
  exports: [ RouterModule ],
})
export class InterviewerRoutingModule { }
