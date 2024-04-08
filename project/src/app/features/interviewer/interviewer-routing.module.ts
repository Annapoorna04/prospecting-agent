import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InterviewerDashboardComponent } from './interviewer-dashboard/interviewer-dashboard.component';
import { InterviewerAvailabilityComponent } from './interviewer-availability/interviewer-availability.component';

const routes: Routes = [
  { path: 'dashboard', component: InterviewerDashboardComponent },
  { path: 'set-availability', component: InterviewerAvailabilityComponent},

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class InterviewerRoutingModule{ }
