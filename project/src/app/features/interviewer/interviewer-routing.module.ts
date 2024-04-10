import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';
import { InterviewerDetailsComponent } from './interviewer-details/interviewer-details.component';

const routes: Routes = [
  { path: 'dashboard', component: InterviewerDashboardComponent },
  {
    path: 'registration/:id', component: InterviewerDetailsComponent
  },
  { path: 'set-availability', component: InterviewerAvailabilityComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class InterviewerRoutingModule { }
