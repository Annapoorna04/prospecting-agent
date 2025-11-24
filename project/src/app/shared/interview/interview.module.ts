import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../shared.module';
import { FreelancerInterviewScheduleComponent } from './freelancer-interview-schedule/freelancer-interview-schedule.component';
import { FreelancerStatusTimelineComponent } from './freelancer-status-timeline/freelancer-status-timeline.component';
import { FreelancerFeedbackComponent } from './freelancer-feedback/freelancer-feedback.component';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RatingModule } from 'primeng/rating';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { DropdownModule } from 'primeng/dropdown';

@NgModule({
    declarations: [
        FreelancerInterviewScheduleComponent,
        FreelancerStatusTimelineComponent,
        FreelancerFeedbackComponent
    ],
    imports: [
        CommonModule,
        SharedModule,
        DialogModule,
        ButtonModule,
        CalendarModule,
        FormsModule,
        ReactiveFormsModule,
        RatingModule,
        InputTextareaModule,
        DropdownModule
    ],
    exports: [
        FreelancerInterviewScheduleComponent,
        FreelancerStatusTimelineComponent,
        FreelancerFeedbackComponent
    ]
})
export class InterviewModule { }
