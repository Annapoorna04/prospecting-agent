
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { FreelancerInterviewService } from '../../services/freelancer-interview.service';

@Component({
    selector: 'app-freelancer-feedback',
    templateUrl: './freelancer-feedback.component.html',
    styleUrls: ['./freelancer-feedback.component.scss']
})
export class FreelancerFeedbackComponent {
    @Input() visible: boolean = false;
    @Input() freelancerId: number = 0;
    @Input() interviewScheduleId: number = 0;
    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() feedbackSubmitted = new EventEmitter<void>();

    feedbackForm: FormGroup;

    fitAssessmentOptions = [
        { label: 'No Show', value: 0 },
        { label: 'Reject', value: 1 },
        { label: 'On Hold', value: 2 },
        { label: 'Shortlist', value: 3 },
        { label: 'Onboard', value: 4 }
    ];

    constructor(
        private fb: FormBuilder,
        private interviewService: FreelancerInterviewService,
        private messageService: MessageService
    ) {
        this.feedbackForm = this.fb.group({
            communication: [0, Validators.required],
            technicalAbilty: [0, Validators.required],
            attitude: [0, Validators.required],
            presentation: [0, Validators.required],
            personalityFeedback: ['', Validators.required],
            skillsFeedback: ['', Validators.required],
            overallopinion: ['', Validators.required],
            backgroundExperience: ['', Validators.required],
            fitAssessment: [null, Validators.required]
        });
    }

    close() {
        this.visible = false;
        this.visibleChange.emit(false);
        this.feedbackForm.reset();
    }

    submit() {
        if (this.feedbackForm.valid) {
            const feedbackData = {
                ...this.feedbackForm.value,
                interviewScheduleID: this.interviewScheduleId,
                candidateID: this.freelancerId
            };

            this.interviewService.submitFeedback(this.freelancerId, feedbackData).subscribe({
                next: () => {
                    this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Feedback submitted successfully' });
                    this.feedbackSubmitted.emit();
                    this.close();
                },
                error: () => {
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to submit feedback' });
                }
            });
        } else {
            this.feedbackForm.markAllAsTouched();
        }
    }
}
