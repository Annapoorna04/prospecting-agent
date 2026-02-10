import { Component, Input, OnInit } from '@angular/core';
import { CandidateService, TJobSeekerInterviewSchedule } from '../../../candidate.service';
import { Router } from '@angular/router';
import { AvailabilityService } from '../../../../../shared/components/weekly-hours/weekly-hour.service';
import { firstValueFrom } from 'rxjs';

interface ExtendedInterview {
  interviewscheduleID?: number;
  jobPostID?: number;
  jobRole?: string;
  scheduledDate?: Date;
  startTime?: string;
  interviewDateTime?: string;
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
  private utcOffset: string = '+00:00';
  private utcOffsetFetched: boolean = false;

  private readonly INTERVIEW_TYPES: Record<number, string> = { 1: 'Bot', 2: 'Virtual', 4: 'Coding Test' };
  private readonly ROUNDS: Record<number, string> = { 1: 'First', 2: 'Second', 3: 'Third', 4: 'Final' };

  constructor(
    private candidateService: CandidateService,
    private router: Router,
    private availabilityService: AvailabilityService
  ) {}

  ngOnInit(): void {
    if (this.userId > 0) {
      this.ensureUtcOffset().then(() => this.loadInterviews());
    }
  }

  private async ensureUtcOffset(): Promise<void> {
    if (this.utcOffsetFetched) return;
    
    const stored = this.availabilityService.currentUtcOffset;
    if (stored && stored !== '+00:00') {
      this.utcOffset = stored;
      this.utcOffsetFetched = true;
      return;
    }

    try {
      this.utcOffsetFetched = true;
      await firstValueFrom(this.availabilityService.getAvailabilityByUser());
      this.utcOffset = this.availabilityService.currentUtcOffset || '+00:00';
    } catch (err) {
      console.error('Error fetching utcOffset:', err);
      this.utcOffset = '+00:00';
    }
  }

  private loadInterviews(): void {
    this.candidateService.getJobSeekerInterviewSchedule(this.userId, this.startDate || undefined, this.endDate || undefined).subscribe({
      next: (res) => res?.success && res?.data && this.processInterviews(res.data),
      error: (err) => console.error('Error loading interviews:', err)
    });
  }

  private processInterviews(interviews: TJobSeekerInterviewSchedule): void {
    const processInterview = (interview: any) => {
      const utcDateTime = interview.interviewDateTime || this.buildUtcDateTime(interview.scheduledDate, interview.startTime);
      const localDateTime = this.convertUtcToLocal(utcDateTime);
      const { date: localDate, time: localTime } = this.formatDateTime(localDateTime);
      const minutesDiff = this.getMinutesUntil(localDateTime);
      
      return {
        ...interview,
        localDate,
        localTime,
        showReminder: minutesDiff > 0 && minutesDiff <= 60,
        reminderText: this.getReminderText(minutesDiff),
        showJoinNow: !!(interview.joinLink?.trim()),
        interviewType: interview.interviewType || 2,
        currentRound: interview.currentRound || 1
      };
    };

    this.allInterviews = [
      ...(interviews.todayInterview || []).map(processInterview),
      ...(interviews.upCommingInterview || []).map(processInterview)
    ];
  }

  private buildUtcDateTime(scheduledDate: any, startTime?: string): string {
    if (!scheduledDate || !startTime) return '';
    try {
      const date = new Date(scheduledDate);
      const [h, m] = startTime.split(':').map(Number);
      date.setUTCHours(h || 0, m || 0, 0, 0);
      return date.toISOString();
    } catch {
      return '';
    }
  }

  private convertUtcToLocal(utcDateTime: string | undefined): Date | null {
    if (!utcDateTime) return null;
    try {
      const utcDate = new Date(utcDateTime);
      if (isNaN(utcDate.getTime())) return null;
      if (!this.utcOffset || this.utcOffset === '+00:00') return utcDate;
      
      const offsetMs = this.parseOffsetToMs(this.utcOffset);
      return new Date(utcDate.getTime() + offsetMs);
    } catch {
      return null;
    }
  }

  private parseOffsetToMs(offset: string): number {
    const match = offset.match(/^([+-])(\d{1,2}):(\d{2})$/);
    if (!match) return 0;
    const [, sign, h, m] = match;
    return (sign === '-' ? -1 : 1) * (parseInt(h) * 60 + parseInt(m)) * 60000;
  }

  private formatDateTime(date: Date | null): { date: string; time: string } {
    if (!date) return { date: '', time: '' };
    try {
      const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
      const t = new Date(Date.UTC(2000, 0, 1, date.getUTCHours(), date.getUTCMinutes()));
      return {
        date: d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }),
        time: t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' })
      };
    } catch {
      return { date: '', time: '' };
    }
  }

  private getMinutesUntil(date: Date | null): number {
    if (!date) return 0;
    return Math.ceil((date.getTime() - Date.now()) / 60000);
  }

  private getReminderText(minutesDiff: number): string {
    if (minutesDiff <= 0) return '';
    if (minutesDiff < 60) return `Starts in ${minutesDiff} minute${minutesDiff !== 1 ? 's' : ''}`;
    const hours = Math.floor(minutesDiff / 60);
    return `Starts in ${hours} hour${hours !== 1 ? 's' : ''}`;
  }

  navigateToJobDetails(jobPostID: number | undefined): void {
    if (jobPostID) this.router.navigate([`jobseeker/view-job-details/${jobPostID}`]);
  }

  navigateToInterviewView(scheduledId: number | undefined): void {
    if (scheduledId) this.router.navigate([`jobseeker/view-interview/${scheduledId}`]);
  }

  onViewAll(): void {
    this.router.navigateByUrl('/jobseeker/interviews');
  }

  getInterviewTypeText(interviewType: number | undefined): string {
    return this.INTERVIEW_TYPES[interviewType || 2] || 'Virtual';
  }

  getRoundText(currentRound: number | undefined): string {
    return this.ROUNDS[currentRound || 1] || 'First';
  }

  getJobTitle(jobRole: string | undefined): string {
    if (!jobRole) return '';
    const match = jobRole.match(/(?:BOT\s*:\s*)?(.+?)(?:\s+Round:\d+)?$/);
    return match ? match[1].trim() : jobRole.trim();
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return dateString;
    }
  }

  formatTime(timeString: string | undefined): string {
    if (!timeString) return '';
    try {
      const [h, m] = timeString.includes(':') ? timeString.split(':').map(Number) : [0, 0];
      const date = new Date(2000, 0, 1, h, m);
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    } catch {
      return timeString;
    }
  }
}
