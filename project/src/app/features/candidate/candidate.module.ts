import { NgModule } from '@angular/core';
import { CandidateComponent } from './candidate.component';
import { CandidateRoutingModule } from './candidate-routing.module';
import { SharedModule } from "../../shared/shared.module";
import { CandidateProfileComponent } from './candidate-profile/candidate-profile.component';
import { CandidateAccountVerificationComponent } from './candidate-profile/candidate-account-verification/candidate-account-verification.component';
import { CandidateVerifiedComponent } from './candidate-profile/candidate-verified/candidate-verified.component';
import { CandidateDashboardComponent } from './candidate-dashboard/candidate-dashboard.component';
import { CandidateProfileCreateComponent } from './candidate-profile/candidate-profile-create/candidate-profile-create.component';
import { CandidateProjectDetailsComponent } from './candidate-profile/candidate-profile-create/candidate-project-details/candidate-project-details.component';
import { CandidateJobPreferencesComponent } from './candidate-profile/candidate-profile-create/candidate-job-preferences/candidate-job-preferences.component';
import { CandidateEducationDetailsComponent } from './candidate-profile/candidate-profile-create/candidate-education-details/candidate-education-details.component';
import { CandidatePersonalDetailsComponent } from './candidate-profile/candidate-profile-create/candidate-personal-details/candidate-personal-details.component';
import { CandidateWorkPermitsComponent } from './candidate-profile/candidate-profile-create/candidate-work-permits/candidate-work-permits.component';
import { CandidateBasicDetailsComponent } from './candidate-profile/candidate-profile-create/candidate-basic-details/candidate-basic-details.component';
import { CandidateKeySkillsComponent } from './candidate-profile/candidate-profile-create/candidate-key-skills/candidate-key-skills.component';
import { CandidateEmploymentDetailsComponent } from './candidate-profile/candidate-profile-create/candidate-employment-details/candidate-employment-details.component';
import { ViewProfileComponent } from './candidate-profile/view-profile/view-profile.component';
import { ScheduledInterviewsComponent } from './scheduled-interviews/scheduled-interviews.component';
import { FullCalendarModule } from '@fullcalendar/angular';

@NgModule({
    declarations: [
        CandidateComponent,
        CandidateProfileComponent,
        CandidateAccountVerificationComponent,
        CandidateVerifiedComponent,
        CandidateBasicDetailsComponent,
        CandidateKeySkillsComponent,
        CandidateEmploymentDetailsComponent,
        CandidateProjectDetailsComponent,
        CandidateDashboardComponent,
        CandidateProfileCreateComponent,
        CandidateProjectDetailsComponent,
        CandidateJobPreferencesComponent,
        CandidateEducationDetailsComponent,
        CandidatePersonalDetailsComponent,
        CandidateWorkPermitsComponent,
        ViewProfileComponent,
        ScheduledInterviewsComponent,
        
    ],
    imports: [
        SharedModule,
        CandidateRoutingModule,
        FullCalendarModule
    ]
})
export class CandidateModule { }
