import { Component, EventEmitter, Input, OnInit, OnChanges, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { FreelancerInterviewService, FreelancerInterviewConfig } from '../../services/freelancer-interview.service';

@Component({
  selector: 'hb-freelancer-interview-schedule-dialog',
  templateUrl: './freelancer-interview-schedule-dialog.component.html',
  styleUrls: ['./freelancer-interview-schedule-dialog.component.scss']
})
export class FreelancerInterviewScheduleDialogComponent implements OnInit, OnChanges {
  @Input() visible: boolean = false;
  @Input() freelancer: any;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() onScheduled = new EventEmitter<any>();

  scheduleForm!: FormGroup;
  config: FreelancerInterviewConfig | null = null;
  loading: boolean = false;
  minDate: Date = new Date();
  scheduledDateTime: Date | null = null;
  dateTimeError: boolean = false;

  constructor(
    private fb: FormBuilder,
    private freelancerInterviewService: FreelancerInterviewService,
    private messageService: MessageService
  ) {
    // Set minimum date to today
    this.minDate = new Date();
  }

  ngOnInit(): void {
    this.initForm();
    this.loadConfiguration();
  }

  ngOnChanges(): void {
    if (this.visible && this.freelancer) {
      console.log('[Schedule Dialog] Dialog opened for freelancer:', this.freelancer);
      this.loadConfiguration();
      this.scheduledDateTime = null;
      this.dateTimeError = false;
    }
  }

  initForm(): void {
    this.scheduleForm = this.fb.group({
      startDateTime: [null, Validators.required]
    });
  }

  loadConfiguration(): void {
    console.log('[Schedule Dialog] Loading configuration...');
    console.log('[Schedule Dialog] Service:', this.freelancerInterviewService);
    
    this.freelancerInterviewService.getConfiguration().subscribe({
      next: (response: any) => {
        console.log('[Schedule Dialog] Configuration response:', response);
        this.config = response.data || response;
        console.log('[Schedule Dialog] Config set to:', this.config);
      },
      error: (error) => {
        console.error('[Schedule Dialog] Failed to load configuration:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load interview configuration'
        });
      }
    });
  }

  onDateSelect(event: Date): void {
    this.scheduledDateTime = event;
    this.dateTimeError = false;
  }

  onSubmit(): void {
    if (!this.scheduledDateTime) {
      this.dateTimeError = true;
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation Error',
        detail: 'Please select interview date and time'
      });
      return;
    }

    this.dateTimeError = false;
    const utcDate = new Date(this.scheduledDateTime.toISOString());

    // Skills will be fetched automatically from UserSkills table by backend
    const request: any = {
      freelancerUserID: this.freelancer.userProfileID || this.freelancer.userID,
      interviewType: 1, // BotInterview
      scheduledBy: this.getCurrentUserId(),
      startTime: utcDate.toISOString(),
      skillIDs: [] // Empty array - backend will fetch from UserSkills automatically
    };

    this.loading = true;
    console.log('[Schedule Dialog] Sending request:', request);
    
    this.freelancerInterviewService.scheduleBoInterview(request).subscribe({
      next: (response) => {
        console.log('[Schedule Dialog] Schedule response:', response);
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Bot interview scheduled successfully. Email sent to freelancer.'
        });
        this.onScheduled.emit(response);
        this.closeDialog();
      },
      error: (error) => {
        console.error('[Schedule Dialog] Schedule error:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: error.error?.message || 'Failed to schedule interview'
        });
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  getCurrentUserId(): number {
    // Get current logged in user ID from your auth service
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return user.userID || user.userId || 0;
    }
    return 0;
  }

  closeDialog(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.scheduleForm.reset();
    this.scheduledDateTime = null;
    this.dateTimeError = false;
  }
}

