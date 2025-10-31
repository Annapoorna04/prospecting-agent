import { NgModule } from "@angular/core";
import { CandidateDetailsComponent } from "./candidate-details/candidate-details.component";
import { SharedModule } from "../../shared/shared.module";
import { CandidateComponent } from "./candidate.component";
import { CandidateRoutingModule } from "./candidate.routing";
import { CandidateDashboardComponent } from "./candidate-dashboard/candidate-dashboard.component";
import { CandidateProfileComponent } from "./candidate-profile/candidate-profile.component";
import { AppliedJobsComponent } from "./applied-jobs/applied-jobs.component";
import { SavedJobsComponent } from "./saved-jobs/saved-jobs.component";
import { CompanyModule } from "../company/company.module";
import { CandidateJobDetailsComponent } from "./candidate-job-details/candidate-job-details.component";
import { CandidateSetAvailabilityComponent } from "./candidate-set-availability/candidate-set-availability.component";
import { JobSeekerInterviewsComponent } from "./interviews/interviews.component";
import { CandidateFeedbackComponent } from "./candidate-feedback/candidate-feedback.component";
import { ViewCandidateFeedbackComponent } from './view-candidate-feedback/view-candidate-feedback.component';
import { CandidateJobsComponent } from "./candidate-jobs/candidate-jobs.component";
import { JobSeekerInterviewsTabComponent } from "./interviews-tab/interviews-tab.component";
import { CandidateUpcomingInterviewsComponent } from "./candidate-dashboard/dashboard-pages/candidate-upcoming-interviews/candidate-upcoming-interviews.component";
import { CandidateDashboardCalendarComponent } from "./candidate-dashboard/dashboard-pages/candidate-dashboard-calendar/candidate-dashboard-calendar.component";
import { ApplicationTrackerCandidateComponent } from "./candidate-dashboard/dashboard-pages/application-tracker-candidate/application-tracker-candidate.component";
import { WelcomeSectionComponent } from "./candidate-dashboard/dashboard-pages/welcome-section/welcome-section.component";
import { AiJobMatchesComponent } from "./candidate-dashboard/dashboard-pages/ai-job-matches/ai-job-matches.component";
import { AiJobMatchesListComponent } from "./ai-job-matches-list/ai-job-matches-list.component";
import { SkillVerificationMainComponent } from "./candidate-dashboard/dashboard-pages/skill-verification-quiz/skill-verification-main.component";
import { SkillVerificationDashboardComponent } from "./candidate-dashboard/dashboard-pages/skill-verification-quiz/skill-verification-dashboard.component";
import { CandidateViewInterviewComponent } from "./candidate-view-interview/candidate-view-interview.component";


@NgModule({
    declarations: [
        CandidateDetailsComponent,
        CandidateComponent,
        CandidateDashboardComponent,
        CandidateJobsComponent,
        CandidateProfileComponent,
        AppliedJobsComponent,
        SavedJobsComponent,
        CandidateJobDetailsComponent,
        CandidateSetAvailabilityComponent,
        JobSeekerInterviewsComponent,
        CandidateFeedbackComponent,
        ViewCandidateFeedbackComponent,
        JobSeekerInterviewsTabComponent,
        CandidateUpcomingInterviewsComponent,
        CandidateDashboardCalendarComponent,
        ApplicationTrackerCandidateComponent,
        WelcomeSectionComponent,
        AiJobMatchesComponent,
        AiJobMatchesListComponent,
        SkillVerificationMainComponent,
        SkillVerificationDashboardComponent,
        CandidateViewInterviewComponent
    ],
    imports: [
        CandidateRoutingModule,
        SharedModule,
        CompanyModule
    ],
    providers:[]
})

export class CandidateModule { }