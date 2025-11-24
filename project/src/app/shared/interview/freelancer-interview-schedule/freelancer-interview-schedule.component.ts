import { Component, Input, OnInit } from '@angular/core';
import { FreelancerInterviewService } from '../../services/freelancer-interview.service';
import { MessageService } from 'primeng/api';

@Component({
    selector: 'app-freelancer-interview-schedule',
    templateUrl: './freelancer-interview-schedule.component.html',
    styleUrls: ['./freelancer-interview-schedule.component.scss'],
    providers: [MessageService]
})
export class FreelancerInterviewScheduleComponent implements OnInit {
    @Input() freelancerId!: number;
    interviews: any[] = [];
    loading: boolean = false;
    showRescheduleDialog: boolean = false;
    selectedInterview: any = null;
    newStartTime: Date | null = null;
    showScheduleDialog: boolean = false;
    scheduleType: string = '';
    scheduleTime: Date | null = null;
    minDate: Date = new Date();
    showFeedbackDialog: boolean = false;
    selectedInterviewForFeedback: any = null;

    constructor(
        private interviewService: FreelancerInterviewService,
        private messageService: MessageService
    ) { }

    ngOnInit(): void {
        if (this.freelancerId) {
            this.loadInterviews();
        }
    }

    loadInterviews() {
        // Note: This method may need to be updated when a getFreelancerInterviews endpoint is available
        // For now, keeping the existing implementation if it works
        this.loading = true;
        // TODO: Update to use new endpoint when available
        this.loading = false;
    }

    onReschedule(interview: any) {
        this.selectedInterview = interview;
        this.showRescheduleDialog = true;
    }

    confirmReschedule() {
        if (this.selectedInterview) {
            // Use the new reschedule endpoint
            this.interviewService.rescheduleBot(this.selectedInterview.interviewId || this.selectedInterview.interviewScheduleID).subscribe({
                next: () => {
                    this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Interview rescheduled' });
                    this.showRescheduleDialog = false;
                    this.loadInterviews();
                },
                error: () => {
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to reschedule' });
                }
            });
        }
    }

    scheduleTechnicalInterview(type: string) {
        // This functionality may need to be implemented separately
        this.scheduleType = type;
        this.scheduleTime = null;
        this.showScheduleDialog = true;
    }

    confirmSchedule() {
        // This functionality may need to be implemented separately
        if (this.scheduleType && this.scheduleTime) {
            this.messageService.add({ severity: 'info', summary: 'Info', detail: 'Technical interview scheduling to be implemented' });
            this.showScheduleDialog = false;
        }
    }

    onSubmitFeedback(interview: any) {
        this.selectedInterviewForFeedback = interview;
        this.showFeedbackDialog = true;
    }

    onFeedbackSubmitted() {
        this.loadInterviews();
    }
}

