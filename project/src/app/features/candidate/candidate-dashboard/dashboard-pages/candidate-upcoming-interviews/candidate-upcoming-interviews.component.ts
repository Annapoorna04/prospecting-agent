import { Component, Input, OnInit } from '@angular/core';
import { CandidateService, TJobSeekerInterviewSchedule } from '../../../candidate.service';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';

interface ExtendedInterview {
  interviewscheduleID?: number;
  jobPostID?: number;
  jobRole?: string;
  scheduledDate?: Date;
  startTime?: string;
  profilePhoto?: string;
  notProfilePhoto?: string;
  localDate?: string;
  localTime?: string;
  showReminder?: boolean;
  reminderText?: string;
  interviewType?: number;
  currentRound?: number;
  showJoinNow?: boolean;
  joinLink?: string;
  minExp?: number;
  maxExp?: number;
  status?: string;
}

@Component({
  selector: 'hb-candidate-upcoming-interviews',
  templateUrl: './candidate-upcoming-interviews.component.html',
  styleUrl: './candidate-upcoming-interviews.component.scss'
})
export class CandidateUpcomingInterviewsComponent implements OnInit {
  @Input() userId: number = 0;
  @Input() startDate: Date | null = null;
  @Input() endDate: Date | null = null;

  allInterviews: ExtendedInterview[] = [];
  loading = false;

  constructor(
    private candidateService: CandidateService,
    private router: Router,
    private loaderService: LoadingSpinnerService,
    private toastService: MessageService
  ) {}

  ngOnInit(): void {
    if (this.userId > 0) {
      this.loadInterviews();
    }
  }

  loadInterviews(): void {
    this.loading = true;
    this.loaderService.showLoading();
    
    this.candidateService.getJobSeekerInterviewSchedule(this.userId, this.startDate || undefined, this.endDate || undefined).subscribe({
      next: (res) => {
        if (res?.success && res?.data) {
          const interviews = res.data;
          this.processInterviews(interviews);
        }
        this.loading = false;
        this.loaderService.hideLoading();
      },
      error: (err) => {
        this.loading = false;
        this.loaderService.hideLoading();
        let error: any = sessionStorage.getItem('errorMassage');
        this.toastService.add({
          severity: 'error',
          summary: 'Error loading interviews',
          detail: error || 'Failed to load interview data',
          life: 3000
        });
      }
    });
  }

  processInterviews(interviews: TJobSeekerInterviewSchedule): void {
    console.log('Processing interviews:', interviews);
    console.log('Today interviews:', interviews.todayInterview);
    console.log('Upcoming interviews:', interviews.upCommingInterview);
    
    // Combine today's interviews and upcoming interviews
    this.allInterviews = [
      ...(interviews.todayInterview || []).map((interview: any) => ({
        ...interview,
        localDate: this.formatDate(interview.scheduledDate),
        localTime: this.formatTime(interview.startTime),
        showReminder: this.shouldShowReminder(interview),
        reminderText: this.getReminderText(interview),
        showJoinNow: this.shouldShowJoinNow(interview),
        interviewType: interview.interviewType || 2, // Default to Virtual
        currentRound: interview.currentRound || 1 // Default to First
      })),
      ...(interviews.upCommingInterview || []).map((interview: any) => ({
        ...interview,
        localDate: this.formatDate(interview.scheduledDate),
        localTime: this.formatTime(interview.startTime),
        showReminder: this.shouldShowReminder(interview),
        reminderText: this.getReminderText(interview),
        showJoinNow: this.shouldShowJoinNow(interview),
        interviewType: interview.interviewType || 2, // Default to Virtual
        currentRound: interview.currentRound || 1 // Default to First
      }))
    ];
    
    console.log('Processed all interviews:', this.allInterviews);
  }

  navigateToJobDetails(JobPostID : number | undefined) {
    if (JobPostID ) {
      this.router.navigate([`jobseeker/view-job-details/${JobPostID }`]);
    }
  }

  navigateToInterviewView(scheduledId: number | undefined) {
    this.router.navigate([`jobseeker/view-interview/${scheduledId}`])
  }

  onViewAll() {
    this.router.navigateByUrl('/jobseeker/interviews');
  }

  getInterviewTypeText(interviewType: number | undefined): string {
    if (!interviewType) return 'Virtual'; // Default to Virtual
    switch (interviewType) {
      case 1: return 'Bot';
      case 2: return 'Virtual';
      case 4: return 'Coding Test';
      default: return 'Virtual';
    }
  }

  getRoundText(currentRound: number | undefined): string {
    if (!currentRound) return 'First'; // Default to First
    switch (currentRound) {
      case 1: return 'First';
      case 2: return 'Second';
      case 3: return 'Third';
      case 4: return 'Final';
      default: return 'First';
    }
  }

  shouldShowReminder(interview: any): boolean {
    if (!interview.scheduledDate || !interview.startTime) return false;
    
    const interviewDate = new Date(interview.scheduledDate);
    const now = new Date();
    const timeDiff = interviewDate.getTime() - now.getTime();
    const minutesDiff = Math.ceil(timeDiff / (1000 * 60));
    
    return minutesDiff > 0 && minutesDiff <= 60; // Show reminder if interview is within 1 hour
  }

  getReminderText(interview: any): string {
    if (!interview.scheduledDate || !interview.startTime) return '';
    
    const interviewDate = new Date(interview.scheduledDate);
    const now = new Date();
    const timeDiff = interviewDate.getTime() - now.getTime();
    const minutesDiff = Math.ceil(timeDiff / (1000 * 60));
    
    if (minutesDiff <= 0) return '';
    
    if (minutesDiff < 60) {
      return `Starts in ${minutesDiff} minute${minutesDiff !== 1 ? 's' : ''}`;
    } else {
      const hoursDiff = Math.floor(minutesDiff / 60);
      return `Starts in ${hoursDiff} hour${hoursDiff !== 1 ? 's' : ''}`;
    }
  }

  shouldShowJoinNow(interview: any): boolean {
    return !!(interview.joinLink && interview.joinLink.trim() !== '');
  }

  getJobTitle(jobRole: string | undefined): string {
    if (!jobRole) return '';
    
    // Handle format: "BOT : SDE 212 Round:1"
    if (jobRole.includes('BOT : ')) {
      const parts = jobRole.split('BOT : ')[1];
      if (parts) {
        const titlePart = parts.split(' Round:')[0];
        return titlePart.trim();
      }
    }
    
    // Handle format: "SDE 212 Round:1" (without BOT prefix)
    if (jobRole.includes(' Round:')) {
      const titlePart = jobRole.split(' Round:')[0];
      return titlePart.trim();
    }
    
    // If no pattern matches, return the original string
    return jobRole.trim();
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return dateString;
    }
  }

  formatTime(timeString: string | undefined): string {
    if (!timeString) return '';
    
    try {
      // Handle different time formats
      if (timeString.includes(':')) {
        // If it's already in HH:MM format
        const [hours, minutes] = timeString.split(':');
        const hour = parseInt(hours, 10);
        const minute = parseInt(minutes, 10);
        
        const date = new Date();
        date.setHours(hour, minute);
        
        return date.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
      } else {
        // If it's in a different format, try to parse it
        const date = new Date(`2000-01-01T${timeString}`);
        return date.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
      }
    } catch (error) {
      console.error('Error formatting time:', error);
      return timeString;
    }
  }
}
