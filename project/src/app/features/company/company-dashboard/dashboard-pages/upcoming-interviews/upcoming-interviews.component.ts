import { Component, Input, OnInit, OnChanges, SimpleChanges, Output, EventEmitter, HostListener, ElementRef, ViewChild, OnDestroy, AfterViewInit } from '@angular/core';
import { PostJobService } from '../../../job-post/post-job.service';
import { UserService } from '../../../../../shared/services/user.service';
import { InterviewSchedule } from '../../../models/company.model';
import { Router } from '@angular/router';
import { CompanyService } from '../../../services/company.service';

interface ExtendedInterviewSchedule extends InterviewSchedule {
  localDateStr?: string;
  localStartTimeStr?: string;
  localEndTimeStr?: string;
  showJoinNow?: boolean;
  showReminder?: boolean;
  reminderText?: string;
  timeLeftInHoursText?: string;
}

@Component({
  selector: 'hb-upcoming-interviews',
  templateUrl: './upcoming-interviews.component.html',
  styleUrl: './upcoming-interviews.component.scss'
})
export class UpcomingInterviewsComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
  interviews: ExtendedInterviewSchedule[] = [];
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Output() onStartLoading = new EventEmitter<void>();
  @Output() onFinishLoading = new EventEmitter<void>();
  hoveredInterviewerIndex: { [key: string]: number } = {};

  currentPage: number = 1;
  pageSize: number = 1000; 
  hasMoreData: boolean = true;
  isLoadingMore: boolean = false;
  
  @ViewChild('scrollContainer', { static: false }) scrollContainer!: ElementRef;
  private scrollThreshold: number = 60; 
  private intersectionObserver?: IntersectionObserver;
  private avatarColors = [
    '#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', 
    '#8E44AD', '#E67E22', '#E74C3C', '#3498DB',
    '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C',
    '#34495E', '#E91E63', '#FF9800', '#607D8B'
  ];

  constructor(
    private postJobService: PostJobService, 
    private userService: UserService, 
    private router: Router,
    private companyService: CompanyService
  ) {}

  private isLoading = false;
  hasLoadedOnce = false;
  userTimezone: {
    timeZoneName: string;
    utcOffset: string;
  } = {
    timeZoneName: '',
    utcOffset: ''
  };

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['dateFilterParams'] || changes['selectedUser']) && !this.isLoading) {
      this.hasLoadedOnce = false;
      this.resetPagination();
      this.loadUpcomingInterviews();
    }
  }

  ngOnInit(): void {
    this.fetchUserTimezone();
    if (!this.hasLoadedOnce && !this.isLoading) {
      this.resetPagination();
      this.loadUpcomingInterviews();
    }
  }

  fetchUserTimezone(): void {
    const loginData: any = this.userService.getLoginData();
    if (loginData?.userID) {
      this.companyService.getCompanyUser(loginData.userID).subscribe({
        next: (response: any) => {
          if (response?.data) {
            this.userTimezone.timeZoneName = response.data.timeZoneName || '';
            this.userTimezone.utcOffset = response.data.utcOffset || '';
            if (this.interviews.length > 0 || this.isLoading) {
              this.loadUpcomingInterviews();
            }
          }
        },
        error: (err: any) => {
          console.warn('Failed to fetch user timezone from getusercompany; dates will use UTC');
        }
      });
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.setupIntersectionObserver();
    }, 100);
  }

  ngOnDestroy(): void {
    this.cleanupIntersectionObserver();
  }

  loadUpcomingInterviews(): void {
    if (this.isLoading && this.currentPage === 1) {
      return;
    }
    
    this.isLoading = true;
    if (this.currentPage === 1) {
      this.onStartLoading.emit();
    }
    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    const userID = this.selectedUser?.userID || loginData?.userID;

    if (companyID) {
      const todayUtc = new Date();
      const minDateUtc = new Date(Date.UTC(
        todayUtc.getUTCFullYear(),
        todayUtc.getUTCMonth(),
        todayUtc.getUTCDate(),
        0, 0, 0, 0
      ));
      const minDateString = minDateUtc.toISOString();

      const payload = {
        IsSpecialRound: false,
        bulkAction: "Reschedule",
        candidateId: null,
        companyID: companyID,
        interviewRound: [],
        interviewStatus: ['InterviewScheduled'],
        interviewType: [],
        isJobSeekerProfileTab: false,
        isNoAccess: false,
        jobPostID: null,
        minDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) 
          ? this.dateFilterParams.startDate 
          : minDateString, 
        maxDate: null,
        pageOffSet: this.currentPage,
        pageSize: 100, 
        searchParameter: '',
        sortBy: null,
        userID: userID,
      };

      this.postJobService.getinterviewsforcompany(payload).subscribe({
        next: (res) => {
          if (res?.success && res?.data?.interviewSearchData) {
            const newInterviews = res.data.interviewSearchData;
            
            this.hasMoreData = newInterviews.length === this.pageSize;
            
            const processedInterviews = newInterviews.map((interview: any) => {
              try {
                const status = this.getInterviewStatus(interview);
                const localDateTime = this.convertToLocalDateTime(interview.inteviewDate, interview.startTime, interview.endTime);

                return {
                  ...interview,
                  ...status,
                  localDateStr: localDateTime.localDateStr,
                  localStartTimeStr: localDateTime.localStartTimeStr,
                  localEndTimeStr: localDateTime.localEndTimeStr,
                  candidate: interview.candidate || interview.candidateName || 'N/A',
                  jobPostCode: interview.jobPostCode || interview.jobCode || 'N/A',
                  currentRound: this.getRoundDisplayText(interview),
                  interviewerDetails: interview.interviewerDetails || interview.interviewers || []
                };
              } catch (error) {
                return {
                  ...interview,
                  candidate: interview.candidate || interview.candidateName || 'N/A',
                  jobPostCode: interview.jobPostCode || interview.jobCode || 'N/A',
                  currentRound: this.getRoundDisplayText(interview),
                  interviewerDetails: interview.interviewerDetails || interview.interviewers || [],
                  localDateStr: 'N/A',
                  localStartTimeStr: 'N/A',
                  localEndTimeStr: 'N/A'
                };
              }
            });
            
            const sortedInterviews = this.sortInterviewsByDateTime(processedInterviews);
            
            if (this.currentPage === 1) {
              this.interviews = sortedInterviews;
            } else {
              const mergedInterviews = [...this.interviews, ...sortedInterviews];
              this.interviews = this.sortInterviewsByDateTime(mergedInterviews);
            }
          } else {
            if (this.currentPage === 1) {
              this.interviews = [];
            }
            this.hasMoreData = false;
          }
          this.hasLoadedOnce = true; 
          this.isLoadingMore = false;
          this.isLoading = false;
          if (this.currentPage === 1) {
            this.onFinishLoading.emit();
          }
          
          setTimeout(() => {
            this.observeLastElement();
          }, 100);
        },
        error: (err) => {
          if (this.currentPage === 1) {
            this.interviews = [];
          }
          this.hasLoadedOnce = true; 
          this.isLoadingMore = false;
          this.hasMoreData = false;
          this.isLoading = false;
          if (this.currentPage === 1) {
            this.onFinishLoading.emit();
          }
        }
      });
    } else {
      this.interviews = [];
      this.hasLoadedOnce = true; 
      this.isLoadingMore = false;
      this.hasMoreData = false;
      if (this.currentPage === 1) {
        this.onFinishLoading.emit();
      }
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

    // Convert UTC to user's timezone using UTC offset
    const startLocal = this.convertUtcDateToUserTimezone(startUtc);
    const endLocal = this.convertUtcDateToUserTimezone(endUtc);
    const nowLocal = this.getCurrentTimeInUserTimezone();

    const msToStart = startLocal.getTime() - nowLocal.getTime();
    const msToEnd = endLocal.getTime() - nowLocal.getTime();

    const showJoinNow = !!interview.joinLink && msToEnd > 0;
    const showReminder =
    !!interview.joinLink &&
    msToStart > 0 &&
    msToStart <= 60 * 60 * 1000;
  
  let reminderText = '';
  if (showReminder) {
    const totalMinutes = Math.ceil(msToStart / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;  
    if (hours === 1 && minutes === 0) {
      reminderText = `Starts in 1 hour`;
    } else {
      reminderText = `Starts in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
    }
  }
  

    const timeLeftInHoursText = this.calculateTimeLeftLabel(interview, startLocal, nowLocal);

    return { showJoinNow, showReminder, reminderText, timeLeftInHoursText };
  }

  convertToLocalDateTime(dateStr: string, startTimeStr: string, endTimeStr: string) {
    const dateUtc = new Date(dateStr);

    const parseTime = (timeStr: string) => {
      const is24Hour = !timeStr?.match(/(AM|PM)/i);
      
      if (is24Hour) {
        const match = timeStr?.match(/(\d+):(\d+)/);
        if (match) {
          return {
            hour: parseInt(match[1], 10),
            minute: parseInt(match[2], 10)
          };
        }
      } else {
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

    // Convert using only utcOffset (positive/negative); never browser/local timezone
    const localStart = this.convertUtcDateToUserTimezone(utcStart);
    const localEnd = this.convertUtcDateToUserTimezone(utcEnd);
    const localDateStr = this.formatDateFromOffsetOnly(localStart);
    const localStartTimeStr = this.formatTimeFromOffsetOnly(localStart);
    const localEndTimeStr = this.formatTimeFromOffsetOnly(localEnd);
    return { localDateStr, localStartTimeStr, localEndTimeStr };
  }

  
  private formatDateFromOffsetOnly(d: Date): string {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const year = d.getUTCFullYear();
    const month = months[d.getUTCMonth()];
    const day = d.getUTCDate();
    return `${month} ${day}, ${year}`;
  }

  private formatTimeFromOffsetOnly(d: Date): string {
    const h = d.getUTCHours();
    const m = d.getUTCMinutes();
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  redirectToInterviewer(interviewer: any) {
    if (interviewer?.userID && interviewer.userID !== 0) {
      this.router.navigateByUrl(`company/interviewer-profile/${interviewer.userID}`);
    }
  }

  onViewAll() {
    this.router.navigateByUrl('/company/interviews');
  }

  resetPagination(): void {
    this.currentPage = 1;
    this.hasMoreData = true;
    this.interviews = [];
  }

  loadMoreInterviews(): void {
    if (this.hasMoreData && !this.isLoadingMore) {
      this.isLoadingMore = true;
      this.currentPage++;
      this.loadUpcomingInterviews();
    }
  }

  @HostListener('window:scroll', ['$event'])
  onScroll(event: Event): void {
    if (this.hasMoreData && !this.isLoadingMore) {
      const element = this.scrollContainer?.nativeElement;
      if (element) {
        const scrollTop = element.scrollTop;
        const scrollHeight = element.scrollHeight;
        const clientHeight = element.clientHeight;
        
        if (scrollTop + clientHeight >= scrollHeight - this.scrollThreshold) {
          this.loadMoreInterviews();
        }
      }
    }
  }

  private setupIntersectionObserver(): void {
    if (typeof IntersectionObserver !== 'undefined' && this.scrollContainer) {
      const options = {
        root: this.scrollContainer.nativeElement,
        rootMargin: '50px',
        threshold: 0.1
      };

      this.intersectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && this.hasMoreData && !this.isLoadingMore) {
            this.loadMoreInterviews();
          }
        });
      }, options);

      this.observeLastElement();
    }
  }

  private observeLastElement(): void {
    if (this.intersectionObserver && this.scrollContainer) {
      this.intersectionObserver.disconnect();
      
      const scrollTrigger = this.scrollContainer.nativeElement.querySelector('.scroll-trigger');
      const loadingIndicator = this.scrollContainer.nativeElement.querySelector('.infinite-scroll-loading');
      const lastCard = this.scrollContainer.nativeElement.querySelector('.interview-card:last-child');
      
      if (scrollTrigger) {
        this.intersectionObserver.observe(scrollTrigger);
      } else if (loadingIndicator) {
        this.intersectionObserver.observe(loadingIndicator);
      } else if (lastCard) {
        this.intersectionObserver.observe(lastCard);
      }
    }
  }

  private cleanupIntersectionObserver(): void {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = undefined;
    }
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
  getInitials(user: any): string {
    if (!user?.name) return '?';
    const names = user.name.trim().split(' ');
    if (names.length >= 2) {
      return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
    }
    return names[0].charAt(0).toUpperCase();
  }

  getAvatarColor(user: any): string {
    const index = user?.userID ? user.userID % this.avatarColors.length : 0;
    return this.avatarColors[index];
  }

  isDummyPhoto(photoUrl: string | null | undefined): boolean {
    return !photoUrl || 
           photoUrl.includes('dummy') || 
           photoUrl.includes('default') ||
           photoUrl === 'null' ||
           photoUrl === 'undefined';
  }

  getVisibleInterviewers(interviewers: any[], maxVisible: number = 4): any[] {
    return interviewers.slice(0, maxVisible);
  }

  getRemainingCount(interviewers: any[], maxVisible: number = 4): number {
    return Math.max(0, interviewers.length - maxVisible);
  }

  onInterviewerMouseEnter(interviewId: string, index: number): void {
    this.hoveredInterviewerIndex[interviewId] = index;
  }

  onInterviewerMouseLeave(interviewId: string): void {
    this.hoveredInterviewerIndex[interviewId] = -1;
  }

  getAvatarStyle(interviewId: string, index: number, baseSize: number = 24): any {
    const isHovered = this.hoveredInterviewerIndex[interviewId] === index;
    const isExpanded = this.hoveredInterviewerIndex[interviewId] !== -1 && this.hoveredInterviewerIndex[interviewId] !== index;
    
    return {
      'width.px': isHovered ? baseSize * 1.2 : baseSize,
      'height.px': isHovered ? baseSize * 1.2 : baseSize,
      'margin-left.px': index > 0 ? (isHovered ? -8 : -12) : 0,
      'z-index': isHovered ? 10 : (isExpanded ? 1 : 5),
      'opacity': isExpanded ? 0.6 : 1,
      'transition': 'all 0.3s ease',
      'cursor': 'pointer'
    };
  }

  getTooltipText(user: any): string {
    let text = user.name || 'Unknown User';
    if (user.userType === 'Client') {
      text += ' (client)';
    }
    return text;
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

  private getRoundDisplayText(interview: any): string {
    const roundValue = interview?.currentRound ?? interview?.interviewRound;

    if (roundValue === 0 || roundValue === '0') {
      return interview?.isSpecialRound ? 'Special' : 'N/A';
    }

    return roundValue ? String(roundValue) : 'N/A';
  }

  shouldShowInterviewerSection = (interviewType: number | null | undefined): boolean => {
    return interviewType !== 1 && interviewType !== 4;
  };

  isBotOrCodingTest = (interviewType: number | null | undefined): boolean => {
    return interviewType === 1 || interviewType === 4;
  };

  private calculateTimeLeftLabel(
    interview: any,
    startLocal: Date | null,
    nowLocal: Date
  ): string | undefined {
    if (!this.isBotOrCodingTest(interview?.interviewType)) {
      return undefined;
    }

    if (interview?.interviewType === 1) {
      const botTimeLeft = this.calculateBotTimeLeft(interview, startLocal, nowLocal);
      return botTimeLeft ?? 'Time left: N/A';
    }

    if (interview?.interviewType === 4) {
      const codingTestTimeLeft = this.calculateCodingTestTimeLeft(interview, startLocal, nowLocal);
      return codingTestTimeLeft ?? 'Time left: N/A';
    }

    return undefined;
  }

  private calculateBotTimeLeft(
    interview: any,
    startLocal: Date | null,
    nowLocal: Date
  ): string | undefined {
    let millisecondsLeft: number | null = null;

    const activeUntilLocal = this.getDateInIST(interview?.activeUntil);
    if (activeUntilLocal) {
      millisecondsLeft = activeUntilLocal.getTime() - nowLocal.getTime();
    } else if (interview?.botRemainingTime) {
      millisecondsLeft = this.parseTimeSpanToMilliseconds(interview.botRemainingTime);
    } else if (startLocal && !isNaN(startLocal.getTime())) {
      millisecondsLeft = startLocal.getTime() - nowLocal.getTime();
    }

    if (millisecondsLeft === null) {
      return undefined;
    }

    return this.formatTimeLeftDescription(millisecondsLeft);
  }

  private calculateCodingTestTimeLeft(
    interview: any,
    startLocal: Date | null,
    nowLocal: Date
  ): string | undefined {
    let codingStartLocal: Date | null = null;

    if (startLocal && !isNaN(startLocal.getTime())) {
      codingStartLocal = startLocal;
    } else {
      codingStartLocal = this.getCodingTestStartDate(interview);
    }

    if (!codingStartLocal) {
      return undefined;
    }

    const linkActiveDurationMs = 72 * 60 * 60 * 1000;
    const codingExpiry = new Date(codingStartLocal.getTime() + linkActiveDurationMs);
    const millisecondsLeft = codingExpiry.getTime() - nowLocal.getTime();

    return this.formatTimeLeftDescription(millisecondsLeft);
  }

  private getCodingTestStartDate(interview: any): Date | null {
    const interviewDate = interview?.inteviewDate ? new Date(interview.inteviewDate) : null;
    if (!interviewDate || isNaN(interviewDate.getTime())) {
      return null;
    }

    const parsedTime = this.parseTimeString(interview?.startTime);
    if (!parsedTime) {
      return this.getDateInIST(interviewDate);
    }

    const utcDate = new Date(interviewDate);
    utcDate.setUTCHours(parsedTime.hour, parsedTime.minute, 0, 0);
    return this.getDateInIST(utcDate);
  }

  private parseTimeString(timeStr: string | null | undefined): { hour: number; minute: number } | null {
    if (!timeStr) {
      return null;
    }

    const twelveHourMatch = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (twelveHourMatch) {
      let hour = parseInt(twelveHourMatch[1], 10);
      const minute = parseInt(twelveHourMatch[2], 10);
      const period = twelveHourMatch[3];

      if (period.toUpperCase() === 'PM' && hour !== 12) {
        hour += 12;
      }
      if (period.toUpperCase() === 'AM' && hour === 12) {
        hour = 0;
      }

      return { hour, minute };
    }

    const twentyFourHourMatch = timeStr.match(/(\d+):(\d+)/);
    if (twentyFourHourMatch) {
      return {
        hour: parseInt(twentyFourHourMatch[1], 10),
        minute: parseInt(twentyFourHourMatch[2], 10)
      };
    }

    return null;
  }

  private parseTimeSpanToMilliseconds(timeSpan: string): number | null {
    if (!timeSpan) {
      return null;
    }

    let days = 0;
    let timePortion = timeSpan;

    if (timeSpan.includes('.')) {
      const parts = timeSpan.split('.');
      if (parts.length === 2) {
        days = parseInt(parts[0], 10) || 0;
        timePortion = parts[1];
      }
    }

    const timeParts = timePortion.split(':').map(part => parseInt(part, 10));
    if (timeParts.some(part => isNaN(part))) {
      return null;
    }

    let hours = 0;
    let minutes = 0;
    let seconds = 0;

    if (timeParts.length === 3) {
      [hours, minutes, seconds] = timeParts;
    } else if (timeParts.length === 2) {
      [hours, minutes] = timeParts;
    } else if (timeParts.length === 1) {
      [hours] = timeParts;
    } else {
      return null;
    }

    const totalHours = (days * 24) + hours;
    const totalMinutes = (totalHours * 60) + minutes;
    return (totalMinutes * 60 + seconds) * 1000;
  }

  private formatTimeLeftDescription(millisecondsLeft: number): string {
    if (isNaN(millisecondsLeft)) {
      return 'Time left: N/A';
    }

    if (millisecondsLeft <= 0) {
      return 'Link expired';
    }

    const hourInMs = 60 * 60 * 1000;

    if (millisecondsLeft < hourInMs) {
      return 'Time left: < 1 hour';
    }

    const hours = Math.ceil(millisecondsLeft / hourInMs);

    if (hours > 48) {
      const days = Math.ceil(hours / 24);
      return `Time left: ${days} day${days !== 1 ? 's' : ''}`;
    }

    return `Time left: ${hours} hour${hours !== 1 ? 's' : ''}`;
  }
  private parseUtcOffsetMinutes(): number {
    const offsetStr = this.userTimezone?.utcOffset?.trim();
    if (!offsetStr) {
      return 0;
    }
    const match = offsetStr.match(/^([+-])(\d{1,2}):(\d{2})$/);
    if (!match) {
      return 0;
    }
    const sign = match[1] === '+' ? 1 : -1;
    const hours = parseInt(match[2], 10);
    const minutes = parseInt(match[3], 10);
    if (hours > 14 || minutes >= 60) {
      return 0;
    }
    return sign * (hours * 60 + minutes);
  }

  private getDateInIST(dateInput: string | Date | null | undefined): Date | null {
    if (!dateInput) {
      return null;
    }

    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    if (!(date instanceof Date) || isNaN(date.getTime())) {
      return null;
    }

    return this.convertUtcDateToUserTimezone(date);
  }
  private convertUtcDateToUserTimezone(utcDate: Date): Date {
    if (!utcDate || isNaN(utcDate.getTime())) {
      return utcDate;
    }
    const offsetMinutes = this.getEffectiveOffsetMinutesForDate(utcDate);
    return new Date(utcDate.getTime() + offsetMinutes * 60 * 1000);
  }

  private getEffectiveOffsetMinutesForDate(utcDate: Date): number {
    const baseOffset = this.parseUtcOffsetMinutes();
    const timeZoneName = (this.userTimezone?.timeZoneName || '').toLowerCase();

    if (!utcDate || isNaN(utcDate.getTime())) {
      return baseOffset;
    }

    const usesUsCentralDst =
      timeZoneName.includes('central') &&
      (timeZoneName.includes('standard') || timeZoneName.includes('daylight') || timeZoneName.includes('time'));

    if (!usesUsCentralDst) {
      return baseOffset;
    }

    if (this.isDateInUsDst(utcDate, baseOffset)) {
      return baseOffset + 60;
    }

    return baseOffset;
  }

  private isDateInUsDst(utcDate: Date, baseOffsetMinutes: number): boolean {
    const localApprox = new Date(utcDate.getTime() + baseOffsetMinutes * 60 * 1000);
    const year = localApprox.getUTCFullYear();

    const dstStart = this.getNthWeekdayOfMonthUtc(year, 2, 0, 2);
    const dstEnd = this.getNthWeekdayOfMonthUtc(year, 10, 0, 1);

    return localApprox >= dstStart && localApprox < dstEnd;
  }

  private getNthWeekdayOfMonthUtc(year: number, month: number, weekday: number, nth: number): Date {
    const firstOfMonth = new Date(Date.UTC(year, month, 1));
    const firstWeekday = firstOfMonth.getUTCDay();
    const dayOffset = (7 + weekday - firstWeekday) % 7;
    const day = 1 + dayOffset + (nth - 1) * 7;
    return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
  }

  private getCurrentTimeInUserTimezone(): Date {
    const offsetMinutes = this.parseUtcOffsetMinutes();
    const now = new Date();
    const utcNow = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds(),
      now.getUTCMilliseconds()
    );
    return new Date(utcNow + offsetMinutes * 60 * 1000);
  }

  private parseInterviewDateTimeForSort(interview: any): Date {
    const dateStr = interview.inteviewDate;
    const timeStr = interview.startTime;
    let hour = 0, minute = 0;

    if (timeStr && (timeStr.includes('AM') || timeStr.includes('PM'))) {
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (match) {
        hour = parseInt(match[1], 10);
        const period = match[3].toUpperCase();
        minute = parseInt(match[2], 10);
        if (period === 'PM' && hour !== 12) hour += 12;
        if (period === 'AM' && hour === 12) hour = 0;
      }
    } else if (timeStr) {
      const match = timeStr.match(/(\d+):(\d+)/);
      if (match) {
        hour = parseInt(match[1], 10);
        minute = parseInt(match[2], 10);
      }
    }

    const dateUtc = new Date(dateStr);
    dateUtc.setUTCHours(hour, minute, 0, 0);
    return dateUtc;
  }

  private sortInterviewsByDateTime(interviews: any[]): any[] {
    return interviews.sort((a: any, b: any) => {
      const dateA = this.parseInterviewDateTimeForSort(a);
      const dateB = this.parseInterviewDateTimeForSort(b);
      return dateA.getTime() - dateB.getTime();
    });
  }
}
