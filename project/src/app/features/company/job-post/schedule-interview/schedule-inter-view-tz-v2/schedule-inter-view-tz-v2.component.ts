import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, take } from 'rxjs/operators';
import { isPlatformBrowser, Location } from '@angular/common';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { CandidateService } from '../../../../../features/candidate/candidate.service';
import { CompanyService } from '../../../services/company.service';
import { CommonService } from '../../../../../shared/services/common.service';
import { UserService } from '../../../../../shared/services/user.service';
import { environment } from '../../../../../../environments/environment';
import moment from 'moment';
import 'moment-timezone';
import { Store } from '@ngrx/store';
import { JobPostService } from '../../job-post.service';
import { selectMasterData } from '../../../../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../../../../core/store/core.state';

// Interfaces for API responses
interface AvailabilityTimeDTO {
  startTime: string;
  endTime: string;
  isInterviewScheduled?: boolean;
  interviewScheduleID?: number;
  interviewScheduleTitle?: string;
  companyName?: string;
  jobPostTitle?: string;
  interviewStatus?: string;
  interviewType?: number;
}

interface UserAvailabilityDayTime {
  day: string;
  availabilityTimeDTO: AvailabilityTimeDTO[];
}

interface UserAvailabilityDateTime {
  date: string;
  availabilityTimeDTO: AvailabilityTimeDTO[];
}

interface UserProfile {
  userProfileID: number;
  userID: number;
  user: {
    userID: number;
    identityUserID: string;
    email: string;
    firstName: string;
    lastname: string;
    phone: string;
    mobile: string;
    countryID: number;
    isVerified: boolean;
    resume?: string;
    containerName?: string;
    isIDVerified: boolean;
    createdBy: string;
    createdDate: string;
    modifiedBy: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
    profilePhoto?: string;
  };
  userSkills: any[];
  userDetails: {
    detailID: number;
    gender: string;
    dateOfBirth: string;
    language: string;
    userProfileID: number;
    address: string;
    stateID: number;
    cityID: number;
    postalCode: string;
    professionalSummary: string;
    overallExperience: number;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
  };
}

interface CandidateAvailabilityResponse {
  success: boolean;
  statusCode: number;
  data: {
    score: number;
    userAvailabilityDayTime: UserAvailabilityDayTime[];
    userAvailabilityDateTime: UserAvailabilityDateTime[];
    userProfiles: UserProfile;
    hourlyRate: number;
    isExternalInterviewer: boolean;
  };
  message: string;
}

interface Interviewer {
  score: number;
  userAvailabilityDayTime: UserAvailabilityDayTime[];
  userAvailabilityDateTime: UserAvailabilityDateTime[];
  userProfiles: UserProfile;
  hourlyRate: number;
  isExternalInterviewer: boolean;
  processedSlots: string[];
  matchingSlots: string[];
}

interface InterviewerAvailabilityResponse {
  success: boolean;
  statusCode: number;
  data: {
    totalCount: number;
    totalPage: number;
    availableUsers: Interviewer[];
  };
  message: string;
}

// Updated interface to match the actual API response structure
interface AvailableUser {
  score: number;
  userAvailabilityDayTime: UserAvailabilityDayTime[];
  userAvailabilityDateTime: UserAvailabilityDateTime[];
  userProfiles: UserProfile;
  hourlyRate: number;
  isExternalInterviewer: boolean;
}

@Component({
  selector: 'hb-schedule-inter-view-tz-v2',
  templateUrl: './schedule-inter-view-tz-v2.component.html',
  styleUrl: './schedule-inter-view-tz-v2.component.scss'
})
export class ScheduleInterViewTZV2Component implements OnInit, OnDestroy {
  scheduleForm!: FormGroup;
  private searchSubject = new Subject<string>();
  private subscriptions: Subscription = new Subscription();

  // Dynamic country to timezone mapping using master data
  private countryTimezoneMap: { [key: number]: string } = {
    // Fallback mapping for common countries (will be overridden by master data if available)
    1: 'America/Los_Angeles',    // USA - PST/PDT
    44: 'Europe/London',         // UK - GMT/BST
    49: 'Europe/Berlin',         // Germany - CET/CEST
    33: 'Europe/Paris',          // France - CET/CEST
    61: 'Australia/Sydney',      // Australia - AEST/AEDT
    86: 'Asia/Shanghai',         // China - CST
    81: 'Asia/Tokyo',            // Japan - JST
    91: 'Asia/Kolkata',          // India - IST
    101: 'Asia/Kolkata',         // India - IST (alternative)
    233: 'America/New_York',     // USA - EST/EDT
    124: 'America/Toronto',      // Canada - EST/EDT
  };

  // Data
  candidateInfo: any = null;
  candidateTimeSlots: string[] = [];
  interviewers: Interviewer[] = [];
  selectedCandidateDetails: any = null;
  selectedJobDetails: any = null;

  // Loading state
  isLoading$ = this.loadingService.loading$;

  // Pagination - Removed as not needed
  // currentPage: number = 1;
  // pageSize: number = 10;
  // totalCount: number = 0;
  // totalPages: number = 0;

  // Filters
  selectedDate: Date = new Date(); // Will be properly initialized in constructor
  selectedScore: number = 0;
  searchTerm: string = '';
  scoreOptions: any[] = [
    { label: 'All Stars', value: 0 },
    { label: '1 Star', value: 1 },
    { label: '2 Stars', value: 2 },
    { label: '3 Stars', value: 3 },
    { label: '4 Stars', value: 4 },
    { label: '5 Stars', value: 5 }
  ];

  // IDs from route params/query params
  jobPostID: string = '10555';
  round: string = '1';
  companyID: string = '79';
  userID: string = '581';
  backUrl: string | null = null;
  jobTitle: string | null = null;
  currentDesignation: string | null = null;
  // Special/manual round flags and job post code for v2 scheduling
  isSpecialRound: boolean = false;
  isManualScheduleRound: boolean = false;
  jobPostCode: string | null = null;
  interviewScheduleID: number = 0;

  // Global scheduling slot highlighting
  selectedCandidateSlot: string | null = null;
  highlightedInterviewerSlots: { [interviewerId: number]: string[] } = {};
  showInterviewerModal: boolean = false;
  showSetInterviewModal: boolean = false;
  selectedInterviewersForScheduling: Interviewer[] = [];

  expandedMatchingSlots: { [userProfileId: number]: boolean } = {};
  expandedAvailabilitySlots: { [userProfileId: number]: boolean } = {};
  
  // Note expansion state
  isNoteExpanded = false;
  
  // Track loading state for both API calls
  private candidateDataLoaded: boolean = false;
  private interviewerDataLoaded: boolean = false;
  toggleMatchingSlots(userProfileId: number): void {
    this.expandedMatchingSlots[userProfileId] = !this.expandedMatchingSlots[userProfileId];
  }
  toggleAvailabilitySlots(userProfileId: number): void {
    this.expandedAvailabilitySlots[userProfileId] = !this.expandedAvailabilitySlots[userProfileId];
  }
  toggleNoteExpansion(): void {
    this.isNoteExpanded = !this.isNoteExpanded;
  }

  // Check if both candidate and interviewer data are loaded and hide loading
  private checkAndHideLoading(): void {
    if (this.candidateDataLoaded && this.interviewerDataLoaded) {
      this.loadingService.hideLoading();
    }
  }

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private loadingService: LoadingSpinnerService,
    private candidateService: CandidateService,
    private companyService: CompanyService,
    private commonService: CommonService,
    private userService: UserService,
    private location: Location,
    private store: Store<IAppState>,
    private jobPostService: JobPostService,
    private toastService: MessageService
  ) {
    // Initialize selectedDate with today's date in local timezone (only in browser)
    if (isPlatformBrowser(this.platformId)) {
      const navState = (this.router.getCurrentNavigation()?.extras?.state as any) || (window.history && (window.history.state as any));
      if (navState && navState.jobTitle) {
        this.jobTitle = navState.jobTitle;
      }
      if (navState && navState.currentDesignation) {
        this.currentDesignation = navState.currentDesignation;
      }
      // Fallback to sessionStorage if no jobTitle in navigation
      if (!this.jobTitle) {
        const storedTitle = sessionStorage.getItem('scheduleJobTitle');
        if (storedTitle) {
          this.jobTitle = storedTitle;
        }
      }
      if (!this.currentDesignation) {
        const storedDesig = sessionStorage.getItem('scheduleCurrentDesignation');
        if (storedDesig) {
          this.currentDesignation = storedDesig;
        }
      }
      this.selectedDate = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
    } else {
      // Fallback for server-side rendering
      this.selectedDate = new Date();
    }
    
    this.scheduleForm = this.fb.group({
      selectedDate: [this.selectedDate], // Initialize with today's date
      selectedScore: [this.selectedScore],
      searchTerm: [this.searchTerm]
    });

    this.subscriptions.add(
      this.scheduleForm.get('selectedDate')?.valueChanges.subscribe((date: Date) => {
        this.selectedDate = date;
        // Refresh both APIs when date changes
        this.fetchCandidateInfo();
        this.fetchInterviewers();
      })
    );

    this.subscriptions.add(
      this.scheduleForm.get('selectedScore')?.valueChanges.subscribe((score: number) => {
        this.selectedScore = score;
        this.fetchInterviewers();
      })
    );

    this.subscriptions.add(
      this.scheduleForm.get('searchTerm')?.valueChanges
        .pipe(
          debounceTime(300),
          distinctUntilChanged()
        )
        .subscribe((term: string) => {
          this.searchTerm = term;
          this.fetchInterviewers();
        })
    );
  }

  ngOnInit(): void {
    // Show loading when page initializes
    this.loadingService.showLoading();
    
    // Check authentication status
    const loginData = this.userService.getLoginData();
    
    // Only access browser APIs if we're in browser environment
    if (isPlatformBrowser(this.platformId)) {
      // Ensure navigation state is read on client too (covers SSR scenarios)
      const state = (window.history && (window.history.state as any)) || null;
      if (state) {
        if (state.jobTitle && !this.jobTitle) {
          this.jobTitle = state.jobTitle;
        }
        if (state.currentDesignation && !this.currentDesignation) {
          this.currentDesignation = state.currentDesignation;
        }
        if (state.backUrl && !this.backUrl) {
          this.backUrl = state.backUrl;
        }
      }
    }
    
    // Check if user is authenticated
    if (!this.userService.isAuthenticated()) {
      this.loadingService.hideLoading();
      if (isPlatformBrowser(this.platformId)) {
        this.router.navigate(['/login/company']);
      }
      return;
    }
    
    this.route.queryParams.subscribe(params => {
      this.jobPostID = params['jobPostID'] || this.jobPostID;
      // Also accept jobId alias
      if (params['jobId']) {
        this.jobPostID = params['jobId'];
      }
      this.round = params['round'] || this.round;
      this.companyID = params['companyID'] || this.companyID;
      this.userID = params['userID'] || this.userID;
      this.backUrl = params['backUrl'] || null;
      this.jobTitle = params['jobTitle'] || this.jobTitle;
      this.currentDesignation = params['currentDesignation'] || this.currentDesignation;

      // Special & Manual schedule modes
      const scheduleRoundParam = params['scheduleRound'];
      if (scheduleRoundParam === 'special') {
        this.isSpecialRound = true;
        this.isManualScheduleRound = false;
      } else if (scheduleRoundParam === 'manual') {
        this.isSpecialRound = true; // legacy logic treats manual as special
        this.isManualScheduleRound = true;
      } else {
        this.isSpecialRound = false;
        this.isManualScheduleRound = false;
      }
      this.jobPostCode = params['jobPostCode'] || this.jobPostCode;
      this.interviewScheduleID = Number(params['interviewScheduleID'] || 0);

      // Set date from query params or use today's date
      if (params['date']) {
        this.selectedDate = new Date(params['date']);
        this.scheduleForm.get('selectedDate')?.setValue(this.selectedDate, { emitEvent: false });
      } else {
        // Ensure today's date is set in the form
        this.scheduleForm.get('selectedDate')?.setValue(this.selectedDate, { emitEvent: false });
      }

      if (params['score']) {
        this.selectedScore = parseInt(params['score'], 10);
        this.scheduleForm.get('selectedScore')?.setValue(this.selectedScore, { emitEvent: false });
      }
      if (params['searchTerm']) {
        this.searchTerm = params['searchTerm'];
        this.scheduleForm.get('searchTerm')?.setValue(this.searchTerm, { emitEvent: false });
      }

      // Fetch data for both candidate and interviewers on page load
      this.fetchCandidateInfo();
      this.fetchInterviewers();
      this.ensureJobTitle();
    });
  }

  private ensureJobTitle(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.jobTitle) {
      return;
    }
    const idStr = this.route.snapshot.queryParamMap.get('jobId') || this.route.snapshot.queryParamMap.get('jobPostID') || this.jobPostID;
    const jobIdNum = Number(idStr);
    if (jobIdNum && !Number.isNaN(jobIdNum)) {
      this.jobPostService.getJobPostByJobPostId(jobIdNum).pipe(take(1)).subscribe({
        next: (res: any) => {
          this.jobTitle = res?.title || res?.jobPostTitle || this.jobTitle;
        },
        error: () => {
          // ignore fetch error
        }
      });
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  // Helper to format date for API (UTC ISO string)
  formatDateForAPI(date: Date): string {
    // Create UTC date by taking the local date components and creating UTC
    // This ensures that when user selects Aug 7, we send Aug 7 in UTC (not Aug 6)
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();
    
    // Create UTC date at start of day
    const utcDate = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    return utcDate.toISOString();
  }

  // Helper to format date for interviewer API (UTC ISO string format)
  formatDateForInterviewerAPI(date: Date): string {
    // Create UTC date by taking the local date components and creating UTC
    // This ensures that when user selects Aug 7, we send Aug 7 in UTC (not Aug 6)
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();
    
    // Create UTC date at start of day
    const utcDate = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    return utcDate.toISOString();
  }

  // Fetch candidate information and availability using V2 API
  fetchCandidateInfo(): void {
    // Only make API calls in browser environment
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Check authentication before making API call
    if (!this.userService.isAuthenticated()) {
      return;
    }

    const date = this.formatDateForAPI(this.selectedDate);

    this.candidateService.getCandidateAvailabilityV2(this.userID, date).subscribe({
      next: (response: CandidateAvailabilityResponse) => {
        this.candidateInfo = response.data;
        this.selectedCandidateDetails = response.data.userProfiles;
        this.processCandidateTimeSlots();
        this.candidateDataLoaded = true;
        this.checkAndHideLoading();
      },
      error: (error: any) => {
        console.error('Error fetching candidate info:', error);
        this.candidateDataLoaded = true;
        this.checkAndHideLoading();
      }
    });
  }

  // Process candidate time slots based on availability logic
  processCandidateTimeSlots(): void {
    this.candidateTimeSlots = [];
    const selectedMomentDate = moment(this.selectedDate).startOf('day');
    const selectedDayName = selectedMomentDate.format('dddd');

    // 1. Check userAvailabilityDateTime for the selected date
    const dateSpecificAvailability = this.candidateInfo?.userAvailabilityDateTime?.find(
      (item: UserAvailabilityDateTime) => {
        const apiDate = moment(item.date).startOf('day');
        return apiDate.isSame(selectedMomentDate, 'day');
      }
    );

    if (dateSpecificAvailability && dateSpecificAvailability.availabilityTimeDTO.length > 0) {
      // Use date-specific availability directly
      const candidateTimezone = this.getCandidateTimezone();
      this.candidateTimeSlots = dateSpecificAvailability.availabilityTimeDTO.map((slot: AvailabilityTimeDTO) => {
        const startTime = this.formatTimeWithTimezone(slot.startTime, candidateTimezone);
        const endTime = this.formatTimeWithTimezone(slot.endTime, candidateTimezone);
        return `${startTime} - ${endTime}`;
      });
    } else {
      // 2. Fallback to userAvailabilityDayTime for the matching day
      const daySpecificAvailability = this.candidateInfo?.userAvailabilityDayTime?.find(
        (item: UserAvailabilityDayTime) => {
          const normalizedApiDay = this.normalizeDayName(item.day);
          const normalizedSelectedDay = this.normalizeDayName(selectedDayName);
          return normalizedApiDay === normalizedSelectedDay;
        }
      );

      if (daySpecificAvailability && daySpecificAvailability.availabilityTimeDTO.length > 0) {
        // Split day-specific availability into 1-hour slots
        const candidateTimezone = this.getCandidateTimezone();
        daySpecificAvailability.availabilityTimeDTO.forEach((slot: AvailabilityTimeDTO) => {
          if (slot.startTime && slot.endTime && 
              this.parseTime(slot.startTime) && this.parseTime(slot.endTime)) {
            const hourlySlots = this.splitIntoHourlySlots(slot.startTime, slot.endTime, candidateTimezone);
            this.candidateTimeSlots.push(...hourlySlots);
          }
        });
      } else {
        // Fallback: Try to find any availability for the current day of week
        const currentDayOfWeek = this.selectedDate.getDay();
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const alternativeDayName = dayNames[currentDayOfWeek];
        
        const alternativeAvailability = this.candidateInfo?.userAvailabilityDayTime?.find(
          (item: UserAvailabilityDayTime) => {
            const normalizedApiDay = this.normalizeDayName(item.day);
            const normalizedAlternativeDay = this.normalizeDayName(alternativeDayName);
            return normalizedApiDay === normalizedAlternativeDay;
          }
        );
        
        if (alternativeAvailability && alternativeAvailability.availabilityTimeDTO.length > 0) {
          const candidateTimezone = this.getCandidateTimezone();
          alternativeAvailability.availabilityTimeDTO.forEach((slot: AvailabilityTimeDTO) => {
            if (slot.startTime && slot.endTime && 
                this.parseTime(slot.startTime) && this.parseTime(slot.endTime)) {
              const hourlySlots = this.splitIntoHourlySlots(slot.startTime, slot.endTime, candidateTimezone);
              this.candidateTimeSlots.push(...hourlySlots);
            }
          });
        }
      }
    }
  }

  // Helper to split a time range into 1-hour slots
  splitIntoHourlySlots(startTime: string | Date, endTime: string | Date, timezone?: string): string[] {
    const slots: string[] = [];
    
    if (!startTime || !endTime) {
      return slots;
    }
    
    if (String(startTime) === 'Invalid date' || String(endTime) === 'Invalid date') {
      return slots;
    }
    
    let currentMoment = this.parseTime(startTime);
    let endMoment = this.parseTime(endTime);
    
    if (!currentMoment || !endMoment) {
      return slots;
    }

    if (currentMoment.isAfter(endMoment)) {
      endMoment.add(1, 'day');
    }

    while (currentMoment!.isBefore(endMoment)) {
      const nextMoment: moment.Moment = moment(currentMoment).add(1, 'hour');
      if (nextMoment.isAfter(endMoment)) {
        const slotEnd = timezone ? endMoment.tz(timezone).format('HH:mm') : endMoment.format('HH:mm');
        const slotStart = timezone ? currentMoment!.tz(timezone).format('HH:mm') : currentMoment!.format('HH:mm');
        slots.push(`${slotStart} - ${slotEnd}`);
      } else {
        const slotStart = timezone ? currentMoment!.tz(timezone).format('HH:mm') : currentMoment!.format('HH:mm');
        const slotEnd = timezone ? nextMoment.tz(timezone).format('HH:mm') : nextMoment.format('HH:mm');
        slots.push(`${slotStart} - ${slotEnd}`);
      }
      currentMoment = nextMoment;
    }

    return slots;
  }

  // Helper to parse time with multiple formats
  private parseTime(time: string | Date): moment.Moment | null {
    if (!time) return null;
    
    if (time instanceof Date) {
      return moment.utc(time);
    }
    
    const timeString = String(time);
    
    if (timeString === 'Invalid date' || timeString === 'NaN') {
      return null;
    }
    
    const formats = [
      'HH:mm:ss',
      'HH:mm',
      'h:mm:ss A',
      'h:mm A',
      'YYYY-MM-DDTHH:mm:ss',
      'YYYY-MM-DDTHH:mm:ss.SSSZ',
      'YYYY-MM-DDTHH:mm:ssZ'
    ];
    
    for (const format of formats) {
      const parsed = moment.utc(timeString, format, true);
      if (parsed.isValid()) {
        return parsed;
      }
    }
    
    const parsed = moment.utc(timeString);
    if (parsed.isValid()) {
      return parsed;
    }
    
    return null;
  }

  // Helper to format time to 24-hour UTC (for internal processing)
  formatTime(time: string | Date): string {
    let momentTime;
    
    if (typeof time === 'string') {
      const formats = ['HH:mm:ss', 'HH:mm', 'h:mm:ss A', 'h:mm A', 'YYYY-MM-DDTHH:mm:ss', 'YYYY-MM-DDTHH:mm:ss.SSSZ'];
      
      for (const format of formats) {
        momentTime = moment.utc(time, format, true);
        if (momentTime.isValid()) {
          break;
        }
      }
      
      if (!momentTime || !momentTime.isValid()) {
        momentTime = moment.utc(time);
      }
    } else if (time instanceof Date) {
      momentTime = moment.utc(time);
    } else {
      return '00:00';
    }
    
    if (momentTime && momentTime.isValid()) {
      return momentTime.format('HH:mm');
    } else {
      return '00:00';
    }
  }

  // Helper to format time with timezone conversion for display
  // Example: 
  // - Input: "04:15:00" (UTC) + "Asia/Kolkata" (IST)
  // - Output: "09:45" (IST time - UTC+5:30)
  // - Input: "04:15:00" (UTC) + "America/New_York" (EST)
  // - Output: "23:15" (EST time - UTC-5, previous day)
  formatTimeWithTimezone(time: string | Date, timezone: string): string {
    let momentTime;
    
    if (typeof time === 'string') {
      const formats = ['HH:mm:ss', 'HH:mm', 'h:mm:ss A', 'h:mm A', 'YYYY-MM-DDTHH:mm:ss', 'YYYY-MM-DDTHH:mm:ss.SSSZ'];
      
      for (const format of formats) {
        momentTime = moment.utc(time, format, true);
        if (momentTime.isValid()) {
          break;
        }
      }
      
      if (!momentTime || !momentTime.isValid()) {
        momentTime = moment.utc(time);
      }
    } else if (time instanceof Date) {
      momentTime = moment.utc(time);
    } else {
      return '00:00';
    }
    
    if (momentTime && momentTime.isValid()) {
      // Convert to the specified timezone
      const localTime = momentTime.tz(timezone);
      return localTime.format('HH:mm');
    } else {
      return '00:00';
    }
  }

  // Helper to normalize day names for comparison
  normalizeDayName(dayName: string): string {
    const normalized = dayName.toLowerCase().trim();
    // Handle common variations
    const dayMappings: { [key: string]: string } = {
      'monday': 'monday',
      'mon': 'monday',
      'tuesday': 'tuesday',
      'tue': 'tuesday',
      'wednesday': 'wednesday',
      'wed': 'wednesday',
      'thursday': 'thursday',
      'thu': 'thursday',
      'friday': 'friday',
      'fri': 'friday',
      'saturday': 'saturday',
      'sat': 'saturday',
      'sunday': 'sunday',
      'sun': 'sunday'
    };
    return dayMappings[normalized] || normalized;
  }

  // Fetch interviewers and their availability using V2 API
  fetchInterviewers(): void {
    // Only make API calls in browser environment
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Check authentication before making API call
    if (!this.userService.isAuthenticated()) {
      return;
    }

    const startDate = this.formatDateForInterviewerAPI(this.selectedDate);
    const endDate = this.formatDateForInterviewerAPI(this.selectedDate);

    const payload = {
      JobPostID: this.jobPostID,
      Round: this.round,
      PageOffSet: 1,
      PageSize: 100,
      CompanyID: this.companyID,
      start: startDate,
      end: endDate,
      score: this.selectedScore,
      name: this.searchTerm
    };

    // Use the V2 service method
    this.candidateService.getInterviewerAndAvailabilityV2(payload).subscribe({
      next: (response: any) => {
        // Handle both response structures: nested and flat
        let availableUsers = null;
        let totalCount = null;
        
        if (response?.data?.availableUsers) {
          // Nested structure: {data: {availableUsers: [...], totalCount: 39}}
          availableUsers = response.data.availableUsers;
          totalCount = response.data.totalCount;
        } else if (Array.isArray(response?.data)) {
          // Flat structure: {data: [...], totalCount: 39}
          availableUsers = response.data;
          totalCount = response.totalCount;
        }
        
        if (response && availableUsers && Array.isArray(availableUsers)) {
          this.interviewers = availableUsers.map((interviewer: AvailableUser) => {
            const processedSlots = this.processInterviewerSlots(interviewer as Interviewer);
            const matchingSlots = this.findMatchingSlots(processedSlots);
            
            return {
              ...interviewer,
              processedSlots: processedSlots || [],
              matchingSlots: matchingSlots || []
            } as Interviewer;
          });
          
          // Sort interviewers by priority: matching slots > availability > no availability
          this.sortInterviewersByPriority();
        } else {
          this.interviewers = [];
        }
        
        this.interviewerDataLoaded = true;
        this.checkAndHideLoading();
      },
      error: (error: any) => {
        console.error('Error fetching interviewers:', error);
        this.interviewerDataLoaded = true;
        this.checkAndHideLoading();
      }
    });
  }

  // Process interviewer time slots based on availability logic
  processInterviewerSlots(interviewer: Interviewer): string[] {
    const processedSlots: string[] = [];
    const selectedMomentDate = moment(this.selectedDate).startOf('day');
    const selectedDayName = selectedMomentDate.format('dddd');
    
    // Check if we need to fix corrupted time data
    const needsTimeFix = this.checkForCorruptedTimeData(interviewer);
    if (needsTimeFix) {
      this.fixCorruptedTimeData(interviewer);
    }

    // 1. Check userAvailabilityDateTime for the selected date
    const dateSpecificAvailability = interviewer.userAvailabilityDateTime?.find(
      (item: UserAvailabilityDateTime) => {
        const apiDate = moment(item.date).startOf('day');
        return apiDate.isSame(selectedMomentDate, 'day');
      }
    );

    if (dateSpecificAvailability && dateSpecificAvailability.availabilityTimeDTO.length > 0) {
      // Use date-specific availability directly
      const timezone = this.getInterviewerTimezone(interviewer);
      dateSpecificAvailability.availabilityTimeDTO.forEach(slot => {
        const startTime = this.formatTimeWithTimezone(slot.startTime, timezone);
        const endTime = this.formatTimeWithTimezone(slot.endTime, timezone);
        processedSlots.push(`${startTime} - ${endTime}`);
      });
    } else {
      // 2. Fallback to userAvailabilityDayTime for the matching day
      const daySpecificAvailability = interviewer.userAvailabilityDayTime?.find(
        (item: UserAvailabilityDayTime) => {
          const normalizedApiDay = this.normalizeDayName(item.day);
          const normalizedSelectedDay = this.normalizeDayName(selectedDayName);
          return normalizedApiDay === normalizedSelectedDay;
        }
      );

      if (daySpecificAvailability && daySpecificAvailability.availabilityTimeDTO.length > 0) {
        // Split day-specific availability into 1-hour slots
        const timezone = this.getInterviewerTimezone(interviewer);
        daySpecificAvailability.availabilityTimeDTO.forEach((slot: AvailabilityTimeDTO) => {
          if (slot.startTime && slot.endTime && 
              this.parseTime(slot.startTime) && this.parseTime(slot.endTime)) {
            const hourlySlots = this.splitIntoHourlySlots(slot.startTime, slot.endTime, timezone);
            processedSlots.push(...hourlySlots);
          }
        });
      } else {
        // Fallback: Try to find any availability for the current day of week
        const currentDayOfWeek = this.selectedDate.getDay();
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const alternativeDayName = dayNames[currentDayOfWeek];
        
        const alternativeAvailability = interviewer.userAvailabilityDayTime?.find(
          (item: UserAvailabilityDayTime) => {
            const normalizedApiDay = this.normalizeDayName(item.day);
            const normalizedAlternativeDay = this.normalizeDayName(alternativeDayName);
            return normalizedApiDay === normalizedAlternativeDay;
          }
        );
        
        if (alternativeAvailability && alternativeAvailability.availabilityTimeDTO.length > 0) {
          const timezone = this.getInterviewerTimezone(interviewer);
          alternativeAvailability.availabilityTimeDTO.forEach((slot: AvailabilityTimeDTO) => {
            if (slot.startTime && slot.endTime && 
                this.parseTime(slot.startTime) && this.parseTime(slot.endTime)) {
              const hourlySlots = this.splitIntoHourlySlots(slot.startTime, slot.endTime, timezone);
              processedSlots.push(...hourlySlots);
            }
          });
        }
      }
    }
    
    return processedSlots;
  }

  // Find matching slots between candidate and interviewer
  findMatchingSlots(interviewerSlots: string[]): string[] {
    const matching: string[] = [];
    const candidateSlots = this.candidateTimeSlots;

    if (!candidateSlots || !interviewerSlots || candidateSlots.length === 0 || interviewerSlots.length === 0) {
      return matching;
    }

    // Find exact matches between candidate and interviewer slots
    candidateSlots.forEach(candidateSlot => {
      if (interviewerSlots.includes(candidateSlot)) {
        matching.push(candidateSlot);
      }
    });

    return matching.sort();
  }

  // Sort interviewers by priority: matching slots > availability > no availability
  private sortInterviewersByPriority(): void {
    this.interviewers.sort((a, b) => {
      const aHasMatching = a.matchingSlots.length > 0;
      const bHasMatching = b.matchingSlots.length > 0;
      const aHasAvailability = a.processedSlots.length > 0;
      const bHasAvailability = b.processedSlots.length > 0;

      // First priority: matching slots
      if (aHasMatching && !bHasMatching) return -1;
      if (!aHasMatching && bHasMatching) return 1;

      // Second priority: availability (if both have or don't have matching slots)
      if (aHasAvailability && !bHasAvailability) return -1;
      if (!aHasAvailability && bHasAvailability) return 1;

      // Third priority: score (higher score first)
      if (a.score !== b.score) return b.score - a.score;

      // Fourth priority: hourly rate (lower rate first)
      return a.hourlyRate - b.hourlyRate;
    });
  }

  // Pagination handlers - Removed as not needed
  // onPageChange(event: any): void {
  //   this.currentPage = event.page + 1;
  //   this.fetchInterviewers();
  // }

  // UI Helpers
  getStarRating(score: number): number[] {
    return Array(score).fill(0);
  }

  getStarRatingClass(score: number): string {
    return 'text-warning';
  }

  getCandidateFullName(): string {
    if (this.candidateInfo?.userProfiles?.user) {
      return `${this.candidateInfo.userProfiles.user.firstName || ''} ${this.candidateInfo.userProfiles.user.lastname || ''}`;
    }
    return '';
  }

  getInterviewerFullName(interviewer: Interviewer): string {
    if (interviewer?.userProfiles?.user) {
      return `${interviewer.userProfiles.user.firstName || ''} ${interviewer.userProfiles.user.lastname || ''}`;
    }
    return '';
  }

  // Get timezone for any user (interviewer or candidate) using master data
  getUserTimezone(userProfile: UserProfile): string {
    if (userProfile?.user?.countryID) {
      const countryID = userProfile.user.countryID;
      const stateID = userProfile.userDetails?.stateID;
      const cityID = userProfile.userDetails?.cityID;
      
      // First try to get from master data with state/city precision
      const masterData = this.getMasterData();
      if (masterData?.countries) {
        const country = masterData.countries.find((c: any) => c.countryID === countryID);
        if (country) {
          // Try state/city specific timezone first
          if (stateID && masterData?.states) {
            const state = masterData.states.find((s: any) => s.stateID === stateID);
            if (state) {
              const stateTimezone = this.getTimezoneFromState(country.countryCode, state.stateCode);
              if (stateTimezone) {
                return stateTimezone;
              }
            }
          }
          
          // Fallback to country-level timezone
          const timezone = this.getTimezoneFromCountryCode(country.countryCode || country.isoCode);
          if (timezone) {
            return timezone;
          }
        }
      }
      
      // Fallback to hardcoded mapping
      return this.countryTimezoneMap[countryID] || 'UTC';
    }
    return 'UTC';
  }

  // Get master data from store
  private getMasterData(): any {
    let masterData: any = null;
    this.store.select(selectMasterData).pipe(take(1)).subscribe(data => {
      masterData = data;
    });
    return masterData;
  }

  // Get timezone from state (for countries with multiple timezones)
  private getTimezoneFromState(countryCode: string, stateCode: string): string | null {
    if (!countryCode || !stateCode) return null;
    
    const stateTimezoneMap: { [key: string]: { [key: string]: string } } = {
      'US': {
        'CA': 'America/Los_Angeles',  // California
        'NY': 'America/New_York',     // New York
        'TX': 'America/Chicago',      // Texas
        'FL': 'America/New_York',     // Florida
        'IL': 'America/Chicago',      // Illinois
        'PA': 'America/New_York',     // Pennsylvania
        'OH': 'America/New_York',     // Ohio
        'GA': 'America/New_York',     // Georgia
        'NC': 'America/New_York',     // North Carolina
        'MI': 'America/New_York',     // Michigan
        'NJ': 'America/New_York',     // New Jersey
        'VA': 'America/New_York',     // Virginia
        'WA': 'America/Los_Angeles',  // Washington
        'AZ': 'America/Phoenix',      // Arizona
        'CO': 'America/Denver',       // Colorado
        'TN': 'America/Chicago',      // Tennessee
        'IN': 'America/Chicago',      // Indiana
        'MA': 'America/New_York',     // Massachusetts
        'MO': 'America/Chicago',      // Missouri
        'MD': 'America/New_York',     // Maryland
        'WI': 'America/Chicago',      // Wisconsin
        'MN': 'America/Chicago',      // Minnesota
        'LA': 'America/Chicago',      // Louisiana
        'AL': 'America/Chicago',      // Alabama
        'SC': 'America/New_York',     // South Carolina
        'KY': 'America/New_York',     // Kentucky
        'OR': 'America/Los_Angeles',  // Oregon
        'OK': 'America/Chicago',      // Oklahoma
        'CT': 'America/New_York',     // Connecticut
        'IA': 'America/Chicago',      // Iowa
        'UT': 'America/Denver',       // Utah
        'NV': 'America/Los_Angeles',  // Nevada
        'AR': 'America/Chicago',      // Arkansas
        'MS': 'America/Chicago',      // Mississippi
        'KS': 'America/Chicago',      // Kansas
        'NE': 'America/Chicago',      // Nebraska
        'ID': 'America/Boise',        // Idaho
        'NH': 'America/New_York',     // New Hampshire
        'ME': 'America/New_York',     // Maine
        'HI': 'Pacific/Honolulu',     // Hawaii
        'RI': 'America/New_York',     // Rhode Island
        'MT': 'America/Denver',       // Montana
        'DE': 'America/New_York',     // Delaware
        'SD': 'America/Chicago',      // South Dakota
        'ND': 'America/Chicago',      // North Dakota
        'AK': 'America/Anchorage',    // Alaska
        'VT': 'America/New_York',     // Vermont
        'WV': 'America/New_York',     // West Virginia
        'WY': 'America/Denver',       // Wyoming
        'DC': 'America/New_York',     // District of Columbia
      },
      'CA': {
        'ON': 'America/Toronto',      // Ontario
        'QC': 'America/Montreal',     // Quebec
        'BC': 'America/Vancouver',    // British Columbia
        'AB': 'America/Edmonton',     // Alberta
        'MB': 'America/Winnipeg',     // Manitoba
        'SK': 'America/Regina',       // Saskatchewan
        'NS': 'America/Halifax',      // Nova Scotia
        'NB': 'America/Moncton',      // New Brunswick
        'NL': 'America/St_Johns',     // Newfoundland
        'PE': 'America/Halifax',      // Prince Edward Island
        'NT': 'America/Yellowknife',  // Northwest Territories
        'NU': 'America/Iqaluit',      // Nunavut
        'YT': 'America/Whitehorse',   // Yukon
      },
      'AU': {
        'NSW': 'Australia/Sydney',    // New South Wales
        'VIC': 'Australia/Melbourne', // Victoria
        'QLD': 'Australia/Brisbane',  // Queensland
        'WA': 'Australia/Perth',      // Western Australia
        'SA': 'Australia/Adelaide',   // South Australia
        'TAS': 'Australia/Hobart',    // Tasmania
        'NT': 'Australia/Darwin',     // Northern Territory
        'ACT': 'Australia/Sydney',    // Australian Capital Territory
      },
      'BR': {
        'SP': 'America/Sao_Paulo',    // São Paulo
        'RJ': 'America/Sao_Paulo',    // Rio de Janeiro
        'MG': 'America/Sao_Paulo',    // Minas Gerais
        'RS': 'America/Sao_Paulo',    // Rio Grande do Sul
        'PR': 'America/Sao_Paulo',    // Paraná
        'SC': 'America/Sao_Paulo',    // Santa Catarina
        'BA': 'America/Sao_Paulo',    // Bahia
        'GO': 'America/Sao_Paulo',    // Goiás
        'PE': 'America/Sao_Paulo',    // Pernambuco
        'CE': 'America/Sao_Paulo',    // Ceará
        'PA': 'America/Sao_Paulo',    // Pará
        'MA': 'America/Sao_Paulo',    // Maranhão
        'AM': 'America/Manaus',       // Amazonas
        'AC': 'America/Rio_Branco',   // Acre
        'RO': 'America/Porto_Velho',  // Rondônia
        'RR': 'America/Boa_Vista',    // Roraima
        'AP': 'America/Belem',        // Amapá
        'TO': 'America/Araguaina',    // Tocantins
        'PI': 'America/Sao_Paulo',    // Piauí
        'RN': 'America/Sao_Paulo',    // Rio Grande do Norte
        'PB': 'America/Sao_Paulo',    // Paraíba
        'AL': 'America/Sao_Paulo',    // Alagoas
        'SE': 'America/Sao_Paulo',    // Sergipe
        'ES': 'America/Sao_Paulo',    // Espírito Santo
        'MS': 'America/Campo_Grande', // Mato Grosso do Sul
        'MT': 'America/Cuiaba',       // Mato Grosso
        'DF': 'America/Sao_Paulo',    // Distrito Federal
      },
      'RU': {
        'MOW': 'Europe/Moscow',       // Moscow
        'SPB': 'Europe/Moscow',       // Saint Petersburg
        'KGD': 'Europe/Kaliningrad',  // Kaliningrad
        'YAK': 'Asia/Yakutsk',        // Yakutsk
        'VLAD': 'Asia/Vladivostok',   // Vladivostok
        'NOV': 'Asia/Novosibirsk',    // Novosibirsk
        'EKB': 'Asia/Yekaterinburg',  // Yekaterinburg
        'OMS': 'Asia/Omsk',           // Omsk
        'KRR': 'Europe/Moscow',       // Krasnodar
        'PER': 'Asia/Yekaterinburg',  // Perm
        'UFA': 'Asia/Yekaterinburg',  // Ufa
        'ROV': 'Europe/Moscow',       // Rostov
        'SAM': 'Europe/Moscow',       // Samara
        'VOR': 'Europe/Moscow',       // Voronezh
        'VOL': 'Europe/Moscow',       // Volgograd
        'SAR': 'Europe/Moscow',       // Saratov
        'TYU': 'Asia/Yekaterinburg',  // Tyumen
        'CHE': 'Asia/Yekaterinburg',  // Chelyabinsk
        'IRK': 'Asia/Irkutsk',        // Irkutsk
        'KHA': 'Asia/Vladivostok',    // Khabarovsk
        'KAM': 'Asia/Kamchatka',      // Kamchatka
        'MAG': 'Asia/Magadan',        // Magadan
        'SAK': 'Asia/Sakhalin',       // Sakhalin
        'CHU': 'Asia/Anadyr',         // Chukotka
      }
    };
    
    const countryStates = stateTimezoneMap[countryCode.toUpperCase()];
    if (countryStates) {
      return countryStates[stateCode.toUpperCase()] || null;
    }
    
    return null;
  }

  // Get timezone from country code
  private getTimezoneFromCountryCode(countryCode: string): string | null {
    if (!countryCode) return null;
    
    const timezoneMap: { [key: string]: string } = {
      'US': 'America/New_York',
      'GB': 'Europe/London',
      'DE': 'Europe/Berlin',
      'FR': 'Europe/Paris',
      'AU': 'Australia/Sydney',
      'CN': 'Asia/Shanghai',
      'JP': 'Asia/Tokyo',
      'IN': 'Asia/Kolkata',
      'CA': 'America/Toronto',
      'IT': 'Europe/Rome',
      'ES': 'Europe/Madrid',
      'NL': 'Europe/Amsterdam',
      'SE': 'Europe/Stockholm',
      'NO': 'Europe/Oslo',
      'DK': 'Europe/Copenhagen',
      'FI': 'Europe/Helsinki',
      'PL': 'Europe/Warsaw',
      'CZ': 'Europe/Prague',
      'HU': 'Europe/Budapest',
      'AT': 'Europe/Vienna',
      'CH': 'Europe/Zurich',
      'BE': 'Europe/Brussels',
      'PT': 'Europe/Lisbon',
      'IE': 'Europe/Dublin',
      'UA': 'Europe/Kiev',
      'KZ': 'Asia/Almaty',
      'BY': 'Europe/Minsk',
      'LV': 'Europe/Riga',
      'EE': 'Europe/Tallinn',
      'LT': 'Europe/Vilnius',
      'TR': 'Europe/Istanbul',
      'AE': 'Asia/Dubai',
      'SA': 'Asia/Riyadh',
      'IL': 'Asia/Jerusalem',
      'EG': 'Africa/Cairo',
      'ZA': 'Africa/Johannesburg',
      'NG': 'Africa/Lagos',
      'KE': 'Africa/Nairobi',
      'MX': 'America/Mexico_City',
      'BR': 'America/Sao_Paulo',
      'AR': 'America/Argentina/Buenos_Aires',
      'CL': 'America/Santiago',
      'CO': 'America/Bogota',
      'PE': 'America/Lima',
      'EC': 'America/Guayaquil',
      'VE': 'America/Caracas',
      'UY': 'America/Montevideo',
      'PY': 'America/Asuncion',
      'BO': 'America/La_Paz',
      'AF': 'Asia/Kabul',
      'BD': 'Asia/Dhaka',
      'MM': 'Asia/Yangon',
      'LA': 'Asia/Vientiane',
      'KH': 'Asia/Phnom_Penh',
      'TH': 'Asia/Bangkok',
      'VN': 'Asia/Ho_Chi_Minh',
      'SG': 'Asia/Singapore',
      'MY': 'Asia/Kuala_Lumpur',
      'ID': 'Asia/Jakarta',
      'PH': 'Asia/Manila',
      'KR': 'Asia/Seoul',
      'NZ': 'Pacific/Auckland',
      'FJ': 'Pacific/Fiji',
      'PG': 'Pacific/Port_Moresby',
      'NP': 'Asia/Kathmandu',
      'LK': 'Asia/Colombo',
      'MV': 'Indian/Maldives',
      'BT': 'Asia/Thimphu',
    };
    
    return timezoneMap[countryCode.toUpperCase()] || null;
  }

  getInterviewerTimezone(interviewer: Interviewer): string {
    return this.getUserTimezone(interviewer.userProfiles);
  }

  // Get candidate timezone
  getCandidateTimezone(): string {
    if (this.candidateInfo?.userProfiles) {
      return this.getUserTimezone(this.candidateInfo.userProfiles);
    }
    return 'UTC';
  }

  // Get timezone abbreviation for display
  getTimezoneAbbreviation(timezone: string): string {
    const timezoneMap: { [key: string]: string } = {
      'Asia/Kolkata': 'IST',
      'America/New_York': 'EST',
      'America/Los_Angeles': 'PST',
      'Europe/London': 'GMT',
      'Australia/Sydney': 'AEST',
      'Asia/Shanghai': 'CST',
      'Asia/Tokyo': 'JST',
      'Europe/Berlin': 'CET',
      'Europe/Paris': 'CET',
      'America/Toronto': 'EST',
      'Europe/Rome': 'CET',
      'Europe/Madrid': 'CET',
      'Europe/Amsterdam': 'CET',
      'Europe/Stockholm': 'CET',
      'Europe/Oslo': 'CET',
      'Europe/Copenhagen': 'CET',
      'Europe/Helsinki': 'EET',
      'Europe/Warsaw': 'CET',
      'Europe/Prague': 'CET',
      'Europe/Budapest': 'CET',
      'Europe/Vienna': 'CET',
      'Europe/Zurich': 'CET',
      'Europe/Brussels': 'CET',
      'Europe/Lisbon': 'WET',
      'Europe/Dublin': 'GMT',
      'Europe/Kiev': 'EET',
      'Asia/Almaty': 'ALMT',
      'Europe/Minsk': 'MSK',
      'Europe/Riga': 'EET',
      'Europe/Tallinn': 'EET',
      'Europe/Vilnius': 'EET',
      'Europe/Istanbul': 'TRT',
      'Asia/Dubai': 'GST',
      'Asia/Riyadh': 'AST',
      'Asia/Jerusalem': 'IST',
      'Africa/Cairo': 'EET',
      'Africa/Johannesburg': 'SAST',
      'Africa/Lagos': 'WAT',
      'Africa/Nairobi': 'EAT',
      'America/Mexico_City': 'CST',
      'America/Sao_Paulo': 'BRT',
      'America/Argentina/Buenos_Aires': 'ART',
      'America/Santiago': 'CLT',
      'America/Bogota': 'COT',
      'America/Lima': 'PET',
      'America/Guayaquil': 'ECT',
      'America/Caracas': 'VET',
      'America/Montevideo': 'UYT',
      'America/Asuncion': 'PYT',
      'America/La_Paz': 'BOT',
      'Asia/Kabul': 'AFT',
      'Asia/Dhaka': 'BST',
      'Asia/Yangon': 'MMT',
      'Asia/Vientiane': 'ICT',
      'Asia/Phnom_Penh': 'ICT',
      'Asia/Bangkok': 'ICT',
      'Asia/Ho_Chi_Minh': 'ICT',
      'Asia/Singapore': 'SGT',
      'Asia/Kuala_Lumpur': 'MYT',
      'Asia/Jakarta': 'WIB',
      'Asia/Manila': 'PHT',
      'Asia/Seoul': 'KST',
      'Pacific/Auckland': 'NZST',
      'Pacific/Fiji': 'FJT',
      'Pacific/Port_Moresby': 'PGT',
      'Asia/Kathmandu': 'NPT',
      'Asia/Colombo': 'IST',
      'Indian/Maldives': 'MVT',
      'Asia/Thimphu': 'BTT',
      'UTC': 'UTC'
    };
    return timezoneMap[timezone] || 'UTC';
  }

  // Get interviewer timezone abbreviation
  getInterviewerTimezoneAbbreviation(interviewer: Interviewer): string {
    const timezone = this.getInterviewerTimezone(interviewer);
    return this.getTimezoneAbbreviation(timezone);
  }

  // Get candidate timezone abbreviation
  getCandidateTimezoneAbbreviation(): string {
    const timezone = this.getCandidateTimezone();
    return this.getTimezoneAbbreviation(timezone);
  }

  // Get current time in user's timezone for display
  getCurrentTimeInTimezone(timezone: string): string {
    return moment().tz(timezone).format('HH:mm');
  }

  // Get current date in user's timezone for display
  getCurrentDateInTimezone(timezone: string): string {
    return moment().tz(timezone).format('MMM DD');
  }

  // Get current time and date in user's timezone for display
  getCurrentTimeAndDateInTimezone(timezone: string): string {
    return moment().tz(timezone).format('HH:mm, MMM DD');
  }

  // Get timezone offset for display
  getTimezoneOffset(timezone: string): string {
    const offset = moment().tz(timezone).format('Z');
    return offset;
  }

  // Get formatted timezone info for display
  getFormattedTimezoneInfo(timezone: string): string {
    const abbreviation = this.getTimezoneAbbreviation(timezone);
    const offset = this.getTimezoneOffset(timezone);
    return `${abbreviation} (UTC${offset})`;
  }

  // Check if timezone is currently in daylight saving time
  isDaylightSavingTime(timezone: string): boolean {
    return moment().tz(timezone).isDST();
  }

  // Get timezone name for display
  getTimezoneName(timezone: string): string {
    const timezoneNames: { [key: string]: string } = {
      'America/New_York': 'Eastern Time',
      'America/Chicago': 'Central Time',
      'America/Denver': 'Mountain Time',
      'America/Los_Angeles': 'Pacific Time',
      'America/Phoenix': 'Mountain Time (No DST)',
      'America/Anchorage': 'Alaska Time',
      'Pacific/Honolulu': 'Hawaii Time',
      'America/Toronto': 'Eastern Time',
      'America/Vancouver': 'Pacific Time',
      'Europe/London': 'Greenwich Mean Time',
      'Europe/Paris': 'Central European Time',
      'Europe/Berlin': 'Central European Time',
      'Asia/Kolkata': 'India Standard Time',
      'Asia/Shanghai': 'China Standard Time',
      'Asia/Tokyo': 'Japan Standard Time',
      'Australia/Sydney': 'Australian Eastern Time',
      'Australia/Perth': 'Australian Western Time',
    };
    return timezoneNames[timezone] || timezone;
  }

  // Global scheduling slot selection and highlighting
  onCandidateSlotClick(slot: string): void {
    // Toggle selection: if same slot is clicked, deselect it
    if (this.selectedCandidateSlot === slot) {
      this.selectedCandidateSlot = null;
      this.highlightedInterviewerSlots = {};
    } else {
      this.selectedCandidateSlot = slot;
      this.highlightMatchingInterviewerSlots(slot);
    }
  }

  // Highlight matching slots across all interviewers
  highlightMatchingInterviewerSlots(candidateSlot: string): void {
    this.highlightedInterviewerSlots = {};
    
    this.interviewers.forEach(interviewer => {
      const matchingSlots = interviewer.matchingSlots.filter(slot => slot === candidateSlot);
      if (matchingSlots.length > 0) {
        this.highlightedInterviewerSlots[interviewer.userProfiles.userProfileID] = matchingSlots;
      }
    });
  }

  // Check if a candidate slot is selected
  isCandidateSlotSelected(slot: string): boolean {
    return this.selectedCandidateSlot === slot;
  }

  // Check if an interviewer slot should be highlighted
  isInterviewerSlotHighlighted(interviewerId: number, slot: string): boolean {
    const highlightedSlots = this.highlightedInterviewerSlots[interviewerId];
    return highlightedSlots ? highlightedSlots.includes(slot) : false;
  }

  // Clear all slot selections
  clearSlotSelections(): void {
    this.selectedCandidateSlot = null;
    this.highlightedInterviewerSlots = {};
  }

  // Get formatted slot time with timezone info and date
  getFormattedSlotTimeWithDate(slot: string, timezone: string): string {
    const [startTime, endTime] = slot.split(' - ');
    const formattedStart = this.formatTimeWithTimezone(startTime, timezone);
    const formattedEnd = this.formatTimeWithTimezone(endTime, timezone);
    const date = this.selectedDate.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    const timezoneInfo = this.getFormattedTimezoneInfo(timezone);
    return `${formattedStart} - ${formattedEnd} on ${date} (${timezoneInfo})`;
  }

  // Get formatted slot time with timezone info
  getFormattedSlotTime(slot: string, timezone: string): string {
    const [startTime, endTime] = slot.split(' - ');
    const formattedStart = this.formatTimeWithTimezone(startTime, timezone);
    const formattedEnd = this.formatTimeWithTimezone(endTime, timezone);
    const timezoneInfo = this.getFormattedTimezoneInfo(timezone);
    return `${formattedStart} - ${formattedEnd} (${timezoneInfo})`;
  }

  // Check if interviewer has matching slots with selected candidate slot
  hasMatchingSlot(interviewer: Interviewer): boolean {
    if (!this.selectedCandidateSlot) return false;
    return interviewer.matchingSlots.includes(this.selectedCandidateSlot);
  }

  // Check if any interviewer has matching slots
  hasAnyMatchingInterviewers(): boolean {
    if (!this.selectedCandidateSlot) return false;
    return this.interviewers.some(interviewer => 
      interviewer.matchingSlots.includes(this.selectedCandidateSlot!)
    );
  }

  // Get sorted interviewers based on matching slots
  getSortedInterviewers(): Interviewer[] {
    if (!this.selectedCandidateSlot) {
      return this.interviewers;
    }

    return [...this.interviewers].sort((a, b) => {
      const aHasMatching = a.matchingSlots.includes(this.selectedCandidateSlot!);
      const bHasMatching = b.matchingSlots.includes(this.selectedCandidateSlot!);
      
      // First priority: interviewers with matching slots come first
      if (aHasMatching && !bHasMatching) return -1;
      if (!aHasMatching && bHasMatching) return 1;
      
      // If both have matching slots, sort by score (higher first)
      if (aHasMatching && bHasMatching) {
        return b.score - a.score;
      }
      
      // If neither has matching slots, maintain original order (no reordering)
      return 0;
    });
  }

  // Handle date selection from calendar
  onDateSelected(event: any): void {
    // Only handle date selection in browser environment
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (event) {
      // Ensure we get a clean date object without time
      const selectedDate = new Date(event.getFullYear(), event.getMonth(), event.getDate());
      this.selectedDate = selectedDate;
      
      // Reset loading flags and show loading
      this.candidateDataLoaded = false;
      this.interviewerDataLoaded = false;
      this.loadingService.showLoading();
      
      // Refresh both APIs when date changes
      this.fetchCandidateInfo();
      this.fetchInterviewers();
    }
  }

  goBack(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // 1) If an explicit backUrl is provided via query params, honor it
    if (this.backUrl) {
      try {
        const decoded = decodeURIComponent(this.backUrl);
        this.router.navigateByUrl(decoded);
        return;
      } catch {
        // If decoding fails, fall through to other strategies
      }
    }

    // 2) Prefer browser history for exact back
    try {
      this.location.back();
      return;
    } catch {
      // Ignore and use fallback
    }

    // 3) Fallback to a sensible parent route
    this.router.navigate(['/company/jobs']);
  }



  // Check if time data is corrupted
  private checkForCorruptedTimeData(interviewer: Interviewer): boolean {
    if (!interviewer.userAvailabilityDayTime) return false;
    
    for (const dayItem of interviewer.userAvailabilityDayTime) {
      if (dayItem.availabilityTimeDTO) {
        for (const slot of dayItem.availabilityTimeDTO) {
          if (String(slot.startTime) === 'Invalid date' || String(slot.endTime) === 'Invalid date') {
            return true;
          }
        }
      }
    }
    return false;
  }

  // Fix corrupted time data by reconstructing from known patterns
  private fixCorruptedTimeData(interviewer: Interviewer): void {
    if (!interviewer.userAvailabilityDayTime) return;
    
    const defaultStartTime = '04:15:00';
    const defaultEndTime = '10:15:00';
    
    for (const dayItem of interviewer.userAvailabilityDayTime) {
      if (dayItem.availabilityTimeDTO) {
        for (const slot of dayItem.availabilityTimeDTO) {
          if (String(slot.startTime) === 'Invalid date') {
            slot.startTime = defaultStartTime;
          }
          if (String(slot.endTime) === 'Invalid date') {
            slot.endTime = defaultEndTime;
          }
        }
      }
    }
  }

  // Modal Methods
  openInterviewerSelectionModal(): void {
    this.showInterviewerModal = true;
  }

  closeInterviewerSelectionModal(): void {
    this.showInterviewerModal = false;
    // Don't clear selected interviewers here - they should be preserved for the second modal
  }

  // Clear all modal data when canceling from either modal
  clearAllModalData(): void {
    this.selectedInterviewersForScheduling = [];
    this.showInterviewerModal = false;
    this.showSetInterviewModal = false;
  }

  onInterviewerSelectionModalCancel(): void {
    this.clearAllModalData(); // Clear all data when first modal is canceled
  }

  onInterviewersSelected(selectedInterviewers: Interviewer[]): void {
    console.log('Selected interviewers:', selectedInterviewers);
    this.selectedInterviewersForScheduling = selectedInterviewers;
    this.closeInterviewerSelectionModal();
    this.openSetInterviewModal();
  }

  // Set Interview Modal Methods
  openSetInterviewModal(): void {
    this.showSetInterviewModal = true;
  }

  closeSetInterviewModal(): void {
    this.showSetInterviewModal = false;
    // Don't clear selectedInterviewersForScheduling here - preserve for back navigation
  }

  onInterviewConfirmed(interviewData: any): void {
    // Build dynamic payload and call schedule API (no static values)
    try {
      // Validate inputs
      const baseTime: string | undefined = interviewData?.requiredTimeSlot;
      const baseTimezone: string | undefined = interviewData?.timezone;
      if (!baseTime || !baseTimezone) {
        console.error('Missing time or timezone from modal');
        return;
      }

      // Resolve candidate and interviewer identities
      const candidateUserId: number | undefined = this.selectedCandidateDetails?.user?.userID
        ?? this.selectedCandidateDetails?.userID;
      if (!candidateUserId) {
        console.error('Candidate user ID not available');
        return;
      }

      const selectedInterviewers = Array.isArray(this.selectedInterviewersForScheduling)
        ? this.selectedInterviewersForScheduling
        : [];
      if (selectedInterviewers.length === 0) {
        console.error('No interviewers selected');
        return;
      }

      // Convert selected time (in selected timezone) to UTC time-of-day strings used by API
      const selectedDateStr = moment(this.selectedDate).format('YYYY-MM-DD');
      const localStart = moment.tz(`${selectedDateStr} ${baseTime}`, 'YYYY-MM-DD HH:mm', baseTimezone);
      if (!localStart.isValid()) {
        console.error('Invalid local start time derived from inputs');
        return;
      }
      const localEnd = localStart.clone().add(1, 'hour'); // default 1-hour slot
      const startTimeUtcAmPm = localStart.clone().utc().format('h:mm a');
      const endTimeUtcAmPm = localEnd.clone().utc().format('h:mm a');
      const startTimeUtcIso = localStart.clone().utc().toISOString();

      // Prepare interviewParticipants list: candidate + all selected interviewers
      const interviewParticipants = [
        {
          interviewParticipantID: 0,
          userID: selectedInterviewers[0]?.userProfiles?.user?.userID || selectedInterviewers[0]?.userProfiles?.userID,
          userType: 'Interviewer',
          isExternal: true,
          isHost: true,
          interviewScheduleID: 0,
          scheduleID: 0
        },
        {
          interviewParticipantID: 0,
          userID: candidateUserId,
          userType: 'Candidate',
          isExternal: false,
          isHost: false,
          interviewScheduleID: 0,
          scheduleID: 0
        }
      ];

      // Fallback interviewerUserID for API compatibility (first interviewer)
      const primaryInterviewerId: number | undefined = interviewParticipants[0]?.userID;
      if (!primaryInterviewerId) {
        console.error('Primary interviewer user ID not available');
        return;
      }

      const loginData: any = this.userService.getLoginData();
      const titleBase = this.selectedJobDetails?.title || this.jobTitle || this.currentDesignation || 'Interview';

      // If special/manual mode, call scheduleinterviewv2, otherwise createV2
      if (this.isSpecialRound) {
        const interviewerEmailList: string[] = selectedInterviewers
          .map((itv: any) => itv?.userProfiles?.user?.email)
          .filter((e: any) => !!e);
        const candidateEmail: string | undefined = this.candidateInfo?.userProfiles?.user?.email
          || this.selectedCandidateDetails?.user?.email;
        const durationMinutes = 60; // default 60; adjust if you expose duration in UI
        const specialPayload: any = {
          jobPostCode: this.jobPostCode,
          startTime: startTimeUtcIso,
          round: Number(this.round),
          candidateEmail: candidateEmail,
          interviewerEmailList: interviewerEmailList,
          clientInterviewerList: [],
          duration: durationMinutes,
          isforceSchedule: true,
          isSpecialRound: true,
          specialRoundReason: '',
          createdBy: loginData?.email || loginData?.user?.email,
          isReschedule: this.interviewScheduleID > 0
        };

        if (!specialPayload.jobPostCode || !specialPayload.candidateEmail || interviewerEmailList.length === 0) {
          console.error('Missing required fields for special scheduling', specialPayload);
          return;
        }

        this.loadingService.showLoading();
        this.jobPostService.scheduleSpecialInterview(specialPayload).subscribe({
          next: () => {
            this.loadingService.hideLoading();
            this.toastService.add({ severity: 'success', summary: 'Success', detail: 'Interview scheduled successfully.' });
            // Close only the modal, keep page
            this.closeSetInterviewModal();
            // Refresh lists and reset selections so the first modal shows updated data on next open
            this.selectedInterviewersForScheduling = [];
            this.clearSlotSelections();
            this.fetchCandidateInfo();
            this.fetchInterviewers();
          },
          error: (err: any) => {
            console.error('Failed to schedule special/manual interview', err);
            this.loadingService.hideLoading();
          }
        });
      } else {
        // Build payload following existing createV2 contract
        const payload: any = {
          interviewScheduleID: 0,
          scheduleID: 0,
          interviewType: this.selectedJobDetails?.jobPostInterviewDetails?.[Number(this.round) - 1]?.interviewType,
          title: `${titleBase} interview for round ${Number(this.round)}`,
          cityID: this.selectedJobDetails?.jobPostLocations?.[0]?.cityID,
          startTime: startTimeUtcAmPm,
          endTime: endTimeUtcAmPm,
          candidateUserID: candidateUserId,
          interviewerUserID: primaryInterviewerId,
          timeZoneID: 1,
          status: 'InterviewScheduled',
          InteviewDate: new Date(this.selectedDate),
          jobPostID: Number(this.jobPostID),
          currentRound: Number(this.round),
          roomDetails: '',
          interviewParticipants,
          createdBy: loginData?.email || loginData?.user?.email,
          createdDate: new Date(Date.now()),
          modifiedBy: loginData?.email || loginData?.user?.email,
          modifiedDate: new Date(Date.now()),
          isActive: true,
          isDeleted: false
        };

        // Execute API call
        this.loadingService.showLoading();
        this.jobPostService.scheduleInterview(payload).subscribe({
          next: () => {
            this.loadingService.hideLoading();
            this.toastService.add({ severity: 'success', summary: 'Success', detail: 'Interview scheduled successfully.' });
            // Close only the modal, keep page
            this.closeSetInterviewModal();
            // Refresh lists and reset selections so the first modal shows updated data on next open
            this.selectedInterviewersForScheduling = [];
            this.clearSlotSelections();
            this.fetchCandidateInfo();
            this.fetchInterviewers();
          },
          error: (err: any) => {
            console.error('Failed to schedule interview', err);
            this.loadingService.hideLoading();
          }
        });
      }
    } catch (e) {
      console.error('Unexpected error scheduling interview', e);
    }
  }

  goBackToInterviewerSelection(selectedInterviewers?: Interviewer[]): void {
    this.closeSetInterviewModal();
    // Don't update selectedInterviewersForScheduling when going back
    // Keep the original selections from the first modal
    this.openInterviewerSelectionModal();
  }

  onScoreChange(selectedScore: any): void {
    this.scheduleForm.patchValue({ selectedScore: selectedScore?.value || null });
    this.loadingService.showLoading();
    this.interviewerDataLoaded = false;
    this.fetchInterviewers();
  }

  onSearchChange(): void {
    this.loadingService.showLoading();
    this.interviewerDataLoaded = false;
    this.fetchInterviewers();
  }

  getCountriesForModal(): any[] {
    // This should return the countries from your master data
    // For now, returning a sample structure
    return [
      { countryID: 1, countryName: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
      { countryID: 2, countryName: 'United States', countryCode: 'US', timezone: 'America/New_York' },
      { countryID: 3, countryName: 'United Kingdom', countryCode: 'GB', timezone: 'Europe/London' },
      { countryID: 4, countryName: 'Canada', countryCode: 'CA', timezone: 'America/Toronto' },
      { countryID: 5, countryName: 'Australia', countryCode: 'AU', timezone: 'Australia/Sydney' }
    ];
  }

  getInterviewScheduleTitle(): string | null {
    if (!this.candidateInfo?.userAvailabilityDateTime) {
      return null;
    }

    for (const dateAvailability of this.candidateInfo.userAvailabilityDateTime) {
      for (const timeSlot of dateAvailability.availabilityTimeDTO) {
        if (timeSlot.isInterviewScheduled && timeSlot.interviewScheduleTitle) {
          return timeSlot.interviewScheduleTitle;
        }
      }
    }
    return null;
  }
  getProfessionalSummary(): string {
    if (!this.candidateInfo?.userProfiles?.userDetails?.professionalSummary) {
      return '';
    }
    const summary = this.candidateInfo.userProfiles.userDetails.professionalSummary;
    return summary.replace(/<[^>]*>/g, '').trim();
  }
}
