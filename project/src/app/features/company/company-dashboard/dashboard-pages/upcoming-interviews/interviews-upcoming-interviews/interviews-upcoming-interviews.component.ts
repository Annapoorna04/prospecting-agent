import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { Store } from '@ngrx/store';
import { Router } from '@angular/router';
import { combineLatest, filter, map } from 'rxjs';
import { ICompany } from '../../../../../../core/interfaces/company';
import { selectCurrentCompany } from '../../../../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../../../../core/store/core.selectors';
import { PostJobService } from '../../../../job-post/post-job.service';
import { InterviewSchedule } from '../../../../models/company.model';

interface ExtendedInterviewSchedule extends InterviewSchedule {
  localDateStr?: string;
  localStartTimeStr?: string;
  localEndTimeStr?: string;
  showJoinNow?: boolean;
  showReminder?: boolean;
  reminderText?: string;
  candidateName?: string;
  candidateIDDisplay?: string;
  interviewTypeText?: string;
  roundText?: string;
  interviewerName?: string;
  formattedDate?: string;
  formattedTime?: string;
}

@Component({
  selector: 'hb-interviews-upcoming-interviews',
  templateUrl: './interviews-upcoming-interviews.component.html',
  styleUrl: './interviews-upcoming-interviews.component.scss'
})
export class InterviewsUpcomingInterviewsComponent implements OnInit, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  interviewData: ExtendedInterviewSchedule[] = [];
  loading = false;
  pageOffSet = 1;
  pageSize = 10;

  constructor(
    private postJobService: PostJobService,
    private store: Store,
    private router: Router
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['dateFilterParams'] || changes['selectedUser']) {
      this.loadInterviews();
    }
  }

  loadInterviews(): void {
    this.loading = true;
    combineLatest([
      this.store.select(selectLoggedInUser),
      this.store.select(selectCurrentCompany)
    ])
      .pipe(
        filter(([user, company]) => !!user && !!company),
        map(([user, company]) => ({ user, company }))
      )
      .subscribe(({ user, company }) => {
        const today = new Date();
        const minDate = today.toISOString();
        const maxDate = new Date(today);
        maxDate.setMonth(today.getMonth() + 1);
        const maxDateString = maxDate.toISOString();

        const payload = {
          IsSpecialRound: false,
          bulkAction: '',
          candidateId: null,
          companyID: (company as ICompany).companyID,
          interviewRound: [],
          interviewStatus: ['InterviewScheduled'],
          interviewType: [],
          isJobSeekerProfileTab: false,
          isNoAccess: false,
          jobPostID: null,
          minDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.startDate : minDate,
          maxDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.endDate : maxDateString,
          pageOffSet: this.pageOffSet,
          pageSize: 1000000000,
          searchParameter: '',
          sortBy: false,
          userID: this.selectedUser?.userID || user?.userID || 0,
        };

        this.postJobService.getinterviewsforcompany(payload).subscribe({
          next: (res) => {
            if (res?.success && res?.data?.interviewSearchData) {
              this.interviewData = res.data.interviewSearchData.slice(0, 10).map((interview: any) => {
                const status = this.getInterviewStatus(interview);
                const localDateTime = this.convertToLocalDateTime(interview.inteviewDate, interview.startTime, interview.endTime);

                return {
                  ...interview,
                  ...status,
                  localDateStr: localDateTime.localDateStr,
                  localStartTimeStr: localDateTime.localStartTimeStr,
                  localEndTimeStr: localDateTime.localEndTimeStr,
                  candidateName: interview.candidate || 'N/A',
                  candidateIDDisplay: `#${interview.candidateID || interview.interviewScheduleID}`,
                  interviewTypeText: this.getInterviewTypeText(interview.interviewType),
                  roundText: this.getRoundText(interview.currentRound),
                  interviewerName: interview.interviewer || 'N/A',
                  formattedDate: this.formatDate(interview.inteviewDate),
                  formattedTime: this.formatTime(interview.startTime)
                };
              });
            } else {
              this.interviewData = [];
            }
            this.loading = false;
          },
          error: (err) => {
            this.interviewData = [];
            this.loading = false;
          }
        });
      });
  }

  candidateAppliedClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=1&jobPosCode=${data?.jobPostCode}`);
  }

  interviewScheduledClick(data: any) {
    this.redirectToInterview(data);
  }

  redirectToInterview(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=2`);
  }

  shortListedClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=0`);
  }
  
  redirectToInterviewer(interview: any) {
    if (interview?.interviewerID && interview.interviewerID !== 0) {
      this.router.navigateByUrl(`company/interviewer-profile/${interview.interviewerID}`);
    } else {
      console.warn('Invalid or missing interviewerID');
    }
  }

  viewResume(interview: any) {
    if (interview?.candidateID) {
      this.router.navigateByUrl(`company/candidate-profile/${interview.candidateID}`);
    } else {
      console.warn('Invalid or missing candidateID');
    }
  }
  
  onViewAll() {
    this.router.navigateByUrl('/company/interviews');
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();
    return `${month} ${day}, ${year}`;
  }

  formatTime(timeString: string): string {
    if (!timeString) return '';
    // Convert 24-hour format to 12-hour format with AM/PM
    const match = timeString.match(/(\d+):(\d+)/);
    if (match) {
      let hour = parseInt(match[1], 10);
      const minute = parseInt(match[2], 10);
      const period = hour >= 12 ? 'PM' : 'AM';
      if (hour > 12) hour -= 12;
      if (hour === 0) hour = 12;
      return `${hour}:${minute.toString().padStart(2, '0')} ${period}`;
    }
    return timeString;
  }

  getInterviewTypeText(interviewType: number): string {
    switch (interviewType) {
      case 1: return 'E-bot';
      case 2: return 'Virtual';
      case 3: return 'In-Person';
      case 4: return 'Coding Test';
      default: return '';
    }
  }

  getRoundText(currentRound: number): string {
    switch (currentRound) {
      case 1: return 'First';
      case 2: return 'Second';
      case 3: return 'Third';
      case 4: return 'Final';
      default: return 'First';
    }
  }

  getInterviewStatus(interview: any) {
    const interviewDateUtc = new Date(interview.inteviewDate);
    const parseTime = (timeStr: string) => {
      if (!timeStr) return null;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return null;
      let hour = parseInt(match[1], 10);
      let minute = parseInt(match[2], 10);
      const period = match[3];
      if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
      if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;
      return { hour, minute };
    };

    const start = parseTime(interview.startTime);
    const end = parseTime(interview.endTime);

    let startUtc = new Date(interviewDateUtc);
    let endUtc = new Date(interviewDateUtc);
    if (start) startUtc.setUTCHours(start.hour, start.minute, 0, 0);
    if (end) endUtc.setUTCHours(end.hour, end.minute, 0, 0);

    const startLocal = new Date(startUtc.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const endLocal = new Date(endUtc.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const nowLocal = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

    const msToStart = startLocal.getTime() - nowLocal.getTime();
    const msToEnd = endLocal.getTime() - nowLocal.getTime();

    const showJoinNow = !!interview.joinLink && msToEnd > 0;
    const showReminder = !!interview.joinLink && msToStart > 0 && msToStart <= 24 * 60 * 60 * 1000;

    let reminderText = '';
    if (showReminder) {
      const totalMinutes = Math.ceil(msToStart / 60000);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      if (hours > 0 && minutes > 0) {
        reminderText = `Starts in ${hours}h ${minutes}m`;
      } else if (hours > 0) {
        reminderText = `Starts in ${hours} hour${hours !== 1 ? 's' : ''}`;
      } else {
        reminderText = `Starts in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
      }
    }

    return { showJoinNow, showReminder, reminderText };
  }

  convertToLocalDateTime(dateStr: string, startTimeStr: string, endTimeStr: string) {
    const dateUtc = new Date(dateStr);

    const parseTime = (timeStr: string) => {
      // Check if time is already in 24-hour format (no AM/PM)
      const is24Hour = !timeStr?.match(/(AM|PM)/i);
      
      if (is24Hour) {
        // Already in 24-hour format, just parse hours and minutes
        const match = timeStr?.match(/(\d+):(\d+)/);
        if (match) {
          return {
            hour: parseInt(match[1], 10),
            minute: parseInt(match[2], 10)
          };
        }
      } else {
        // Convert from 12-hour to 24-hour format
        const match = timeStr?.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (match) {
          let hour = parseInt(match[1], 10);
          const minute = parseInt(match[2], 10);
          const period = match[3];
          
          if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
          if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;
          
          return { hour, minute };
        }
      }
      
      return { hour: 0, minute: 0 };
    };

    const start = parseTime(startTimeStr);
    const end = parseTime(endTimeStr);

    const utcStart = new Date(dateUtc);
    const utcEnd = new Date(dateUtc);
    utcStart.setUTCHours(start.hour, start.minute, 0, 0);
    utcEnd.setUTCHours(end.hour, end.minute, 0, 0);

    const localStart = new Date(utcStart.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const localEnd = new Date(utcEnd.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

    const localDateStr = localStart.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    // Always display in 24-hour format
    const localStartTimeStr = localStart.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
    const localEndTimeStr = localEnd.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });

    return { localDateStr, localStartTimeStr, localEndTimeStr };
  }

  ngOnInit(): void {
    this.loadInterviews();
  }
}

