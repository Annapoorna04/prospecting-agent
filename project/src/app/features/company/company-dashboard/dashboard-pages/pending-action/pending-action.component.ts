import { Component, OnInit, Input, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { Store } from '@ngrx/store';
import { PostJobService } from '../../../job-post/post-job.service';
import { UserService } from '../../../../../shared/services/user.service';
import { InterviewSchedule } from '../../../models/company.model';
import { Router } from '@angular/router';
import { combineLatest, filter, map } from 'rxjs';
import { ICompany } from '../../../../../core/interfaces/company';
import { selectCurrentCompany } from '../../../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../../../core/store/core.selectors';

interface ExtendedInterviewSchedule extends InterviewSchedule {
  localDateStr?: string;
  localStartTimeStr?: string;
  localEndTimeStr?: string;
  showJoinNow?: boolean;
  showReminder?: boolean;
  reminderText?: string;
}
@Component({
  selector: 'hb-pending-action',
  templateUrl: './pending-action.component.html',
  styleUrl: './pending-action.component.scss'
})
export class PendingActionComponent implements OnInit, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Input() isInterviewerContext: boolean = false;
  @Output() onStartLoading = new EventEmitter<void>();
  @Output() onFinishLoading = new EventEmitter<void>();
  interviews: ExtendedInterviewSchedule[] = [];
  retryCount = 0;
  maxRetries = 3;

  constructor(
    private postJobService: PostJobService,
    private userService: UserService,
    private router: Router,
    private store: Store
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('ngOnChanges called with changes:', changes);
    if (changes[ 'dateFilterParams' ] || changes[ 'selectedUser' ]) {
      console.log('Changes detected, calling loadPendingActions');
      this.loadPendingActions();
    }
  }

  ngOnInit(): void {
    console.log('ngOnInit called');
    this.loadPendingActions();
  }

  loadPendingActions(): void {
    console.log('loadPendingActions called, isInterviewerContext:', this.isInterviewerContext);
    this.onStartLoading.emit();

    if (this.isInterviewerContext) {
      console.log('Loading in interviewer context');
      // For interviewer context, we only need the user data
      this.store.select(selectLoggedInUser).subscribe(user => {
        console.log('Store user:', user);
        console.log('Selected user:', this.selectedUser);
        // Use selectedUser input if store user is null
        const userToUse = user || this.selectedUser;
        console.log('User to use:', userToUse);

        if (userToUse) {
          this.retryCount = 0; // Reset retry count on success
          this.loadInterviewerPendingActions(userToUse);
        } else {
          // Try to get user data from localStorage as fallback
          const loginData = localStorage.getItem('loginData');
          if (loginData) {
            try {
              const parsedLoginData = JSON.parse(loginData);
              const userFromStorage = parsedLoginData.user;
              if (userFromStorage) {
                this.retryCount = 0; // Reset retry count on success
                this.loadInterviewerPendingActions(userFromStorage);
                return;
              }
            } catch (e) {
              // Error parsing loginData from localStorage
            }
          }
          if (this.retryCount < this.maxRetries) {
            this.retryCount++;
            // Retry after a short delay in case user data becomes available
            setTimeout(() => {
              this.loadPendingActions();
            }, 1000);
          } else {
            this.onFinishLoading.emit();
          }
        }
      });
    } else {
      console.log('Loading in company context');
      // For company context, we need both user and company data
      combineLatest([
        this.store.select(selectLoggedInUser),
        this.store.select(selectCurrentCompany)
      ])
        .pipe(
          filter(([ user, company ]) => !!user && !!company),
          map(([ user, company ]) => ({ user, company }))
        )
        .subscribe(({ user, company }) => {
          console.log('Company context - User:', user, 'Company:', company);
          this.loadCompanyPendingActions(user, company);
        });
    }
  }

  loadInterviewerPendingActions(user: any): void {
    console.log('loadInterviewerPendingActions called with user:', user);
    const payload = {
      IsSpecialRound: false,
      bulkAction: '',
      candidateId: null,
      companyID: null,
      interviewRound: [],
      interviewStatus: [ 'FeedbackPending' ],
      interviewType: [],
      isJobSeekerProfileTab: false,
      isNoAccess: false,
      jobPostID: null,
      minDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.startDate : null,
      maxDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.endDate : null,
      pageOffSet: 1,
      pageSize: 1000,
      searchParameter: '',
      sortBy: false,
      userID: this.selectedUser?.userID || user?.userID || 0,
    };

    console.log('Loading interviewer pending actions with payload:', payload);
    console.log('About to call getInterviews API');
    this.postJobService.getInterviews(payload).subscribe({
      next: (res) => {
        console.log('Interviewer pending actions response:', res);
        this.processPendingActionsResponse(res);
      },
      error: (err) => {
        console.error('Error loading interviewer pending actions:', err);
        this.interviews = [];
        this.onFinishLoading.emit();
      }
    });
  }

  loadCompanyPendingActions(user: any, company: any): void {
    console.log('loadCompanyPendingActions called with user:', user, 'company:', company);
    const payload = {
      IsSpecialRound: false,
      bulkAction: '',
      candidateId: null,
      companyID: (company as ICompany).companyID,
      interviewRound: [],
      interviewStatus: [ 'FeedbackPending' ],
      interviewType: [],
      isJobSeekerProfileTab: false,
      isNoAccess: false,
      jobPostID: null,
      minDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.startDate : null,
      maxDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.endDate : null,
      pageOffSet: 1,
      pageSize: 1000,
      searchParameter: '',
      sortBy: false,
      userID: this.selectedUser?.userID || user?.userID || 0,
    };

    console.log('Loading company pending actions with payload:', payload);
    console.log('About to call getinterviewsforcompany API');
    this.postJobService.getinterviewsforcompany(payload).subscribe({
      next: (res) => {
        console.log('Company pending actions response:', res);
        this.processPendingActionsResponse(res);
      },
      error: (err) => {
        console.error('Error loading company pending actions:', err);
        this.interviews = [];
        this.onFinishLoading.emit();
      }
    });
  }

  processPendingActionsResponse(res: any): void {
    console.log('processPendingActionsResponse called with response:', res);
    console.log('isInterviewerContext:', this.isInterviewerContext);
    let interviewData = [];
    if (this.isInterviewerContext) {
      console.log('Processing interviewer response');
      if (res?.success && res?.data) {
        interviewData = Array.isArray(res.data) ? res.data : (res.data.interviewSearchData || []);
        console.log('Interviewer interviewData:', interviewData);
      }
    } else {
      console.log('Processing company response');
      if (res?.success && res?.data?.interviewSearchData) {
        interviewData = res.data.interviewSearchData;
        console.log('Company interviewData:', interviewData);
      }
    }

    if (interviewData && interviewData.length > 0) {
      // Filter for FeedbackPending status AND interviewerFeedbackID === 0
      const filteredInterviews = interviewData.filter((interview: any) => {
        const isFeedbackPending = interview.status === 'FeedbackPending';
        const hasNoFeedbackID = interview.interviewerFeedbackID === 0;
        console.log(`Interview ${interview.jobPostCode}: status=${interview.status}, interviewerFeedbackID=${interview.interviewerFeedbackID}, isFeedbackPending=${isFeedbackPending}, hasNoFeedbackID=${hasNoFeedbackID}`);
        return isFeedbackPending && hasNoFeedbackID;
      });
      
      console.log('Filtered interviews count:', filteredInterviews.length);
      console.log('All interviews before filtering:', interviewData.map((i: any) => ({ 
        jobPostCode: i.jobPostCode, 
        status: i.status, 
        interviewerFeedbackID: i.interviewerFeedbackID 
      })));
      console.log('Filtered interviews:', filteredInterviews.map((i: any) => ({ 
        jobPostCode: i.jobPostCode, 
        status: i.status, 
        interviewerFeedbackID: i.interviewerFeedbackID 
      })));

      this.interviews = filteredInterviews.map((interview: any) => {
        const status = this.getInterviewStatus(interview);
        const localDateTime = this.convertToLocalDateTime(interview.inteviewDate, interview.startTime, interview.endTime);

        return {
          ...interview,
          ...status,
          localDateStr: localDateTime.localDateStr,
          localStartTimeStr: localDateTime.localStartTimeStr,
          localEndTimeStr: localDateTime.localEndTimeStr
        };
      });
    } else {
      this.interviews = [];
    }
    this.onFinishLoading.emit();
  }

  getInterviewStatus(interview: any) {
    const interviewDateUtc = new Date(interview.inteviewDate);
    const parseTime = (timeStr: string) => {
      if (!timeStr) return null;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return null;
      let hour = parseInt(match[ 1 ], 10);
      let minute = parseInt(match[ 2 ], 10);
      const period = match[ 3 ];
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
            hour: parseInt(match[ 1 ], 10),
            minute: parseInt(match[ 2 ], 10)
          };
        }
      } else {
        // Convert from 12-hour to 24-hour format
        const match = timeStr?.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (match) {
          let hour = parseInt(match[ 1 ], 10);
          const minute = parseInt(match[ 2 ], 10);
          const period = match[ 3 ];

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

  redirectToInterviewer(interviewer: any) {
    if (interviewer?.userID && interviewer.userID !== 0) {
      this.router.navigateByUrl(`company/interviewer-profile/${interviewer.userID}`);
    } else {
      console.warn('Invalid or missing userID');
    }
  }

  onAddFeedback(data: any) {
    localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(data))
    if (this.isInterviewerContext) {
      this.router.navigateByUrl(`interviewer/view-edit-feedback/${data.interviewScheduleID}?mode=edit&userType=interviewer`)
    } else {
      this.router.navigateByUrl(`company/view-edit-feedback/${data.interviewScheduleID}?mode=edit&userType=interviewer`)
    }
  }

  onViewAll() {
    // Navigate to interviews page without any specific filters
    // Let the interviews component handle its own filtering
    this.router.navigateByUrl('/company/interviews');
  }

  getStatusClass(status: string | null): string {
    if (!status) return 'status-default';

    const statusLower = status.toLowerCase();

    if (statusLower.includes('rejected') || statusLower.includes('declined')) {
      return 'status-rejected';
    } else if (statusLower.includes('completed') || statusLower.includes('finished')) {
      return 'status-completed';
    } else if (statusLower.includes('no show') || statusLower.includes('absent')) {
      return 'status-no-show';
    } else if (statusLower.includes('scheduled') || statusLower.includes('upcoming')) {
      return 'status-scheduled';
    } else if (statusLower.includes('in progress') || statusLower.includes('ongoing')) {
      return 'status-in-progress';
    } else if (statusLower.includes('cancelled')) {
      return 'status-cancelled';
    } else {
      return 'status-default';
    }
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
}
