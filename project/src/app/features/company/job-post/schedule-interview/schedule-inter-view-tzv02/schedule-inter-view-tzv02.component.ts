import { Component, Inject, PLATFORM_ID, OnInit, AfterViewInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { isPlatformBrowser, Location } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { CandidateService } from '../../../../candidate/candidate.service';
import { TimezoneService } from '../../../../../shared/services/timezone.service';
import { UserService } from '../../../../../shared/services/user.service';
import { CommonService } from '../../../../../shared/services/common.service';
import { CustomDropdownComponent } from '../../../../../shared/custom-dropdown/custom-dropdown.component';
import { PostJobService } from '../../post-job.service';
import { JobPostService } from '../../job-post.service';
import { CompanyService } from '../../../services/company.service';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import moment from 'moment';
import 'moment-timezone';
import { isPlatformBrowser as isBrowser } from '@angular/common';
import { DateTime } from 'luxon';

interface Slot {
  label: string;
  startTime?: string;
  endTime?: string;
  isPast?: boolean;
}

interface Interviewer {
  id: number;
  name: string;
  avatar: string;
  timezone: string;
  rate: string;
  score: number;
  rating?: number;
  totalRatingCount?: number;
  badge?: string;
  available?: boolean;
  availableSlots: any[];
  matchingSlots: any[];
  outlookSlots?: any[];
  userAvailabilityDateTime?: any[];
  userAvailabilityDayTime?: any[];
  userProfiles?: any;
  hourlyRate?: number;
  isExternalInterviewer?: boolean;
  timeZoneName?: string;
  utcOffset?: string;
  modalDisplaySlot?: string;
  modalDisplayZone?: string;
  modalDisplayZoneFull?: string;
  modalDisplayDate?: string;
  tabDisplaySlot?: string;
  tabDisplayZone?: string;
  tabDisplayZoneFull?: string;
  tabDisplayDate?: string;
  zoneLabel?: string;
  isAvailable?: boolean;
  availabilityChecked?: boolean;
  email?: string;
  isNewlyAddedFromSearch?: boolean;
  autoSelectedFromAPI?: boolean;
  manuallyDeselected?: boolean;
}

interface AvailabilityTimeDTO {
  startTime: string;
  endTime: string;
}

interface UserAvailabilityDayTime {
  day: string;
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
    resume: string;
    containerName: string;
    isIDVerified: boolean;
    createdBy: string;
    createdDate: string;
    modifiedBy: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
  };
  userDetails: {
    detailID: number;
    gender: string;
    maritalStatus: string;
    dateOfBirth: string;
    language: string;
    userProfileID: number;
    address: string;
    stateID: number;
    cityID: number;
    postalCode: string;
    professionalSummary: string;
    executiveSummary: string;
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
    userAvailabilityDateTime: any[];
    userProfiles: UserProfile;
    hourlyRate: number;
    isExternalInterviewer: boolean;
  };
  message: string;
}

@Component({
  selector: 'hb-schedule-inter-view-tzv02',
  templateUrl: './schedule-inter-view-tzv02.component.html',
  styleUrl: './schedule-inter-view-tzv02.component.scss'
})
export class ScheduleInterViewTZV02Component implements OnInit, AfterViewInit, OnDestroy {

  title = 'Schedule Interview';
  requiredSlotMain = '';
  requiredSlotSecondary = '';
  timezones: any[] = [];
  masterData: any = null;
  selectedTz = '';
  selectedTzMain = '';
  selectedTzSecondary = '';

  selectedDate: Date = new Date();
  selectedDateQuick: Date = new Date();
  selectedDateCustom: Date = new Date();
  selectedModalDate: Date = new Date();

  minDate: Date = new Date();
  minDateQuick: Date = new Date();
  minDateCustom: Date = new Date();

  isFromSpecialRound: boolean = false;
  isFromManualEntry: boolean = false;
  specialRoundNote: string = '';

  jobPostID: number | null = null;
  companyID: number | null = null;
  currentRound: number = 1;
  totalRounds: number = 1;
  userID: string | null = null;
  jobPostCode: string = '';

  selectedInterviewers: Interviewer[] = [];
  clientInterviewers: any[] = [];
  showModalClientInterviewerForm = false;
  modalClientInterviewers: any[] = [];
  showClientInterviewerForm = false;
  clientInterviewerForm = {
    name: '',
    email: '',
    timezone: ''
  };
  clientInterviewerErrors = {
    name: false,
    email: false,
    timezone: false
  };

  private _showModal = false;

  get showModal(): boolean {
    return this._showModal;
  }

  set showModal(value: boolean) {
    if (this._showModal !== value) {
      this._showModal = value;
      if (value === false) {
        this.closeClientInterviewerForm();
      }
    }
  }
  private _modalType: 'interview-preview' | 'add-time-slot' = 'interview-preview';

  get modalType(): 'interview-preview' | 'add-time-slot' {
    return this._modalType;
  }

  set modalType(value: 'interview-preview' | 'add-time-slot') {
    if (this._modalType !== value) {
      this._modalType = value;
      this.closeClientInterviewerForm();
    }
  }

  activeTab = 'quick';
  quickScheduleEnabled = true;
  customScheduleEnabled = true;
  quickScheduleExpanded = true;
  customScheduleExpanded = false;

  candidate = {
    name: '',
    role: '',
    avatarUrl: '',
    badge: '',
    note: '',
    time: '',
    tz: '',
    countryID: null as number | null,
    stateID: null as number | null,
    timezone: '',
    timeZoneName: '',
    utcOffset: ''
  };

  candidateSlots: Slot[] = [];

  selectedSlotIndex = -1;
  selectedSlot: any = null;

  searchText = '';
  showOnlyMatching = false;
  selectedInterviewerType: string = '';
  interviewerTypes = ['All Interviewers', 'Internal Interviewer', 'Freelance Interviewer'];

  interviewerTypeOptions = [
    { label: 'All Interviewers', value: '' },
    { label: 'Internal Interviewer', value: 'Internal Interviewer' },
    { label: 'Freelance Interviewer', value: 'Freelance Interviewer' }
  ];

  selectedInterviewerTypeOption: any = this.interviewerTypeOptions[0];

  rateFilterOptions = [
    { label: 'Any rate', value: '' },
    { label: '<$10', value: '<10' },
    { label: '$10-$50', value: '10-50' },
    { label: '$51-$100', value: '51-100' },
    { label: '$101-$150', value: '101-150' },
    { label: '>$150', value: '>150' }
  ];
  selectedRateFilterOption: any = this.rateFilterOptions[0];

  starRatingFilterOptions = [
    { label: 'Any', value: '' },
    { label: '1 star', value: '1' },
    { label: '2 star', value: '2' },
    { label: '3 star', value: '3' },
    { label: '4 star', value: '4' },
    { label: '5 star', value: '5' }
  ];
  selectedStarRatingFilterOption: any = this.starRatingFilterOptions[0];

  timeSlotOptions: any[] = [];
  originalTimeSlotOptions: any[] = [];
  selectedTimeSlotMainOption: any = null;
  selectedTimeSlotSecondaryOption: any = null;

  startTimeOptions: any[] = [];
  endTimeOptions: any[] = [];
  selectedStartTimeOption: any = null;
  selectedEndTimeOption: any = null;
  selectedStartTimeValue: any = null;
  selectedEndTimeValue: any = null;
  selectedTimezoneSecondaryValue: any = null;

  timezoneOptions: any[] = [];
  selectedTimezoneMainOption: any = null;
  selectedTimezoneSecondaryOption: any = null;
  selectedModalTimezoneOption: any = null;
  validationErrors = {
    startTime: false,
    endTime: false,
    timezone: false
  };

  private getSelectedDisplayTimezone(): string {
    if (this.showModal && this.modalType === 'add-time-slot') {
      const modalRaw = this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary;
      const result = this.timezoneService.resolveToIana(modalRaw);
      return result;
    } else if (this.showModal && this.modalType === 'interview-preview') {
      return this.getCandidateIanaTimezone();
    } else {
      const raw = this.selectedTimezoneMainOption?.value || this.selectedTzMain || this.selectedTz;
      const result = this.timezoneService.resolveToIana(raw);
      return result;
    }
  }

  private convertTimeWithOffset(timeStr: string, fromOffset: string, toOffset: string, dateStr?: string): string {
    try {
      let hours: number;
      let minutes: number;
      const is12Hour = /AM|PM/i.test(timeStr);      
      if (is12Hour) {
        const timeMatch = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
        if (!timeMatch) return timeStr;
        
        hours = Number(timeMatch[1]);
        minutes = Number(timeMatch[2]);
        const ampm = timeMatch[3].toUpperCase();
        
        if (ampm === 'PM' && hours !== 12) {
          hours += 12;
        } else if (ampm === 'AM' && hours === 12) {
          hours = 0;
        }
      } else {
        const timeParts = timeStr.split(':');
        hours = Number(timeParts[0]);
        minutes = Number(timeParts[1] || 0);
      }
      
      if (isNaN(hours) || isNaN(minutes)) return timeStr;

      const parseOffset = (offset: string): number => {
        const sign = offset.charAt(0) === '+' ? 1 : -1;
        const [h, m] = offset.substring(1).split(':').map(Number);
        return sign * (h * 60 + m); 
      };

      const fromMinutes = parseOffset(fromOffset);
      const toMinutes = parseOffset(toOffset);

      let totalMinutes = hours * 60 + minutes - fromMinutes + toMinutes;

      if (totalMinutes >= 24 * 60) totalMinutes -= 24 * 60;
      if (totalMinutes < 0) totalMinutes += 24 * 60;

      const newHours = Math.floor(totalMinutes / 60);
      const newMinutes = totalMinutes % 60;

      return `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
    } catch (error) {
      return '';
    }
  }

  private getCandidateOffset(): string {
    const offset = this.selectedCandidateDetails?.utcOffset;
    return offset;
  }

  private getInterviewerOffset(interviewer: any): string {
    return interviewer?.utcOffset;
  }

  private getDisplayOffset(): string {
    let offset;
    if (this.showModal && this.modalType === 'add-time-slot') {
      const selectedTz = this.selectedTimezoneSecondaryOption?.data || this.timezones.find(tz => tz.timeZoneName === this.selectedTzSecondary);
      offset = selectedTz?.utcOffset;
    } else {
      const selectedTz = this.selectedTimezoneMainOption?.data || this.timezones.find(tz => tz.timeZoneName === this.selectedTzMain);
      offset = selectedTz?.utcOffset;
    }

    if (!offset && this.selectedCandidateDetails?.utcOffset) {
      offset = this.selectedCandidateDetails.utcOffset;
    }
    return offset;
  }

  interviewerSearchQuery = '';
  showInterviewerDropdown = false;
  interviewerSearchResults: Interviewer[] = [];

  showSearchDropdown = false;
  searchResults: Interviewer[] = [];
  isSearching = false;
  noInterviewersFound = false;

  selectedFreelanceInterviewers: Interviewer[] = [];
  isLoadingSelectedFreelancers = false;
  selectedFreelancersError = false;
  private deselectedFreelancerIds = new Set<string>();

  get hasSelectedFreelanceInterviewers(): boolean {
    return this.selectedFreelanceInterviewers && this.selectedFreelanceInterviewers.length > 0;
  }

  searchInterviewers(): void {
    if (!this.interviewerSearchQuery.trim()) {
      this.interviewerSearchResults = [];
      this.showInterviewerDropdown = false;
      return;
    }

    const query = this.interviewerSearchQuery.toLowerCase();
    this.interviewerSearchResults = this.currentInterviewers.filter(interviewer =>
      interviewer.name.toLowerCase().includes(query) ||
      interviewer.userProfiles?.user?.email?.toLowerCase().includes(query)
    ).slice(0, 5);

    this.showInterviewerDropdown = this.interviewerSearchResults.length > 0;
  }

  addToCustomPick(interviewer: Interviewer): void {
    const alreadyExists = this.customPick.some(iv =>
      iv.userProfiles?.userProfileID === interviewer.userProfiles?.userProfileID
    );

    if (!alreadyExists) {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = false;
      this.customPick.push(interviewer);
    }

    this.interviewerSearchQuery = '';
    this.interviewerSearchResults = [];
    this.showInterviewerDropdown = false;

    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.updateTab2ParticipantDisplays();
    }

    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.checkInterviewerAvailability();
    } else if (this.selectedTimeSlotMainOption?.value || (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.showAvailabilityValidationError();
    }

    if (interviewer && !interviewer.hasOwnProperty('isAvailable')) {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = false;
    }
  }

  removeFromCustomPick(interviewer: Interviewer): void {
    this.customPick = this.customPick.filter(iv =>
      iv.userProfiles?.userProfileID !== interviewer.userProfiles?.userProfileID
    );

    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.updateTab2ParticipantDisplays();
    }
  }

  getFooterParticipantsCount(): number {
    if (this.activeTab === 'custom') {
      return (this.customPick?.length || 0) + (this.clientInterviewers?.length || 0);
    }
    return this.getSelectedInterviewersCount();
  }

  onFooterProceed(): void {
    if (this.activeTab === 'custom') {
      const hasAny = (this.customPick && this.customPick.length > 0) || (this.clientInterviewers && this.clientInterviewers.length > 0);
      if (!hasAny) return;
      if (!this.selectedTimeSlotMainOption?.value || !(this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Selection required',
          detail: 'Select time slot and time zone before scheduling.',
          life: 2500
        });
        return;
      }
      this.prepareSelectionsForCustomSchedule();
      this.scheduleInterview();
      return;
    }
    this.proceedWithSelectedInterviewers();
  }

  private prepareSelectionsForCustomSchedule(): void {
    const selected = this.customPick && this.customPick.length > 0 ? this.customPick[0] : null;
    if (!selected) return;

    const userID = selected.userProfiles?.userID || selected.id;
    const email = selected.userProfiles?.user?.email || '';

    const slotValue: string = (this.selectedTimeSlotMainOption?.label || this.selectedTimeSlotMainOption?.value) || this.requiredSlotMain || '';
    let startTime = '';
    let endTime = '';
    if (slotValue && (slotValue.includes('–') || slotValue.includes('-'))) {
      const sep = slotValue.includes('–') ? '–' : '-';
      const parts = slotValue.split(sep).map(p => p.trim());
      if (parts.length === 2) {
        startTime = parts[0];
        endTime = parts[1];
      }
    }

    const dateIso = this.formatDateForAPI(this.selectedDateCustom);

    this.selectedCandidateAvailability = { startTime, endTime };
    this.selectedCandidateInterviewDate = dateIso;

    this.interviewerSelections[userID] = {
      date: dateIso,
      slot: { startTime, endTime },
      email: email,
      hourlyRate: selected.hourlyRate || 0
    };

    this.selectedInteviewer = Number(userID);
    this.selectedInterviewerAvailability = { startTime, endTime };
    this.selectedInterviewerInterviewDate = dateIso;
  }

  allInterviewers: Interviewer[] = [];
  currentInterviewers: Interviewer[] = [];
  isPageLoading = true;
  isLoadingInterviewers = false;
  interviewerLoadError = false;
  highlightedInterviewerEmail: string | null = null;
  isRefreshingOutlookSlots = false;
  outlookBusySlots: Record<string, string[]> = {};
  refreshingOutlookForEmails: Set<string> = new Set();
  isOutlookIntegrationActive = false;
  
  // Infinite scroll pagination properties
  currentPage = 1;
  pageSize = 10;
  totalPages = 0;
  hasMoreData = true;
  isLoadingMore = false;
  private scrollContainer: HTMLElement | null = null;
  expandedInterviewers: { [email: string]: boolean } = {};
  maxVisibleSlots = 8;
  get hasAnyInterviewers(): boolean {
    return this.allInterviewers.length > 0;
  }

  // Loading state management
  private loadingStates = {
    candidateData: false,
    interviewerData: false,
    jobDetails: false,
    timezones: false
  };

  private checkAllDataLoaded(): void {
    const allLoaded = Object.values(this.loadingStates).every(loaded => loaded === true);
    if (allLoaded && this.isPageLoading) {
      this.loader.hideLoading();
      this.isPageLoading = false;
    }
  }

  private setLoadingState(key: keyof typeof this.loadingStates, loaded: boolean): void {
    this.loadingStates[key] = loaded;
    this.checkAllDataLoaded();
  }


  timeSlots: string[] = [];


  customPick: Interviewer[] = [];


  selectedCandidateAvailability: any = null;
  selectedCandidateInterviewDate: any = null;
  selectedInterviewerAvailability: any = null;
  selectedInterviewerInterviewDate: any = null;
  selectedInteviewer: any = null;
  selectedInterviewerEmail: string = '';

  interviewerSelections: { [userID: string]: { date: string; slot: any; email: string; hourlyRate: number; } } = {};

  isComanyHasCreditBalance: boolean = true;
  remainingCreditPoints: number = 0;
  isScheduleInterviewButtonDisabled: boolean = false;
  lowBalanceAlertVisible: boolean = false;
  lowBalanceAlertShown = false;
  remindAdminPopupVisible = false;
  companyAdminEmail: string = '';

  currentActiveRound: number = 1;
  currentRoundToSchedule: number = 1;
  isSpecialRound: boolean = false;
  isManualScheduleRound: boolean = false;
  reasonForSpecialRound: string = '';

  selectedJobDetails: any = null;
  selectedCandidateDetails: any = null;
  interviewScheduleID: number = 0;

  addedClients: { clientEmail: string, clientFirstName: string, clientLastName: string }[] = [];

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private router: Router,
    private route: ActivatedRoute,
    private location: Location,
    private candidateService: CandidateService,
    private timezoneService: TimezoneService,
    private userService: UserService,
    private commonService: CommonService,
    private postJobService: PostJobService,
    private jobPostService: JobPostService,
    private companyService: CompanyService,
    private loader: LoadingSpinnerService,
    private toastService: MessageService,
    private cdr: ChangeDetectorRef
  ) { }

  private lockBodyScroll(): void {
    try { document.body.style.overflow = 'hidden'; } catch { }
  }
  private unlockBodyScroll(): void {
    try { document.body.style.overflow = ''; } catch { }
  }

  private checkCreditBalance(): void {
    try {
      const login = this.loginData;
      if (login?.companyCode) {
        this.jobPostService?.checkCreditSufficient(login.companyCode, 'CREATEJOB').subscribe({
          next: (res: any) => {
            if (res?.message === 'Insufficient Credit points') {
              this.isComanyHasCreditBalance = false;
            }
          },
          error: () => { }
        });
      }
    } catch { }
  }

  private checkAndShowLowBalancePopup(): void {
    const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
    const isCompanyAdmin = loginData?.userType?.[0] === 'COMPANY_ADMIN';
    const isJobOwner = this.checkIfJobOwner();
  
    this.commonService.getMinimumCreditBalance(9999).subscribe(minBalance => {
      this.commonService.creditBalance$.subscribe(creditData => {
        const availableBalance = creditData?.availableBalance ?? 0;
  
        if (isCompanyAdmin && availableBalance < minBalance && !this.lowBalanceAlertShown) {
          this.lowBalanceAlertVisible = true;
          this.lowBalanceAlertShown = true;
        }
  
        if (isJobOwner && !isCompanyAdmin && availableBalance < minBalance) {
          this.remindAdminPopupVisible = true;
        }
      });
    });
  }

  private checkIfJobOwner(): boolean {
    const loginEmail = JSON.parse(localStorage.getItem('loginData') || '{}')?.email;
    const jobPostedBy = sessionStorage.getItem('selectedJobPostedby');
    return loginEmail === jobPostedBy;
  }

  onPayNow(): void {
    this.lowBalanceAlertVisible = false;
    this.router.navigate(['/company/credit-point'], { queryParams: { openAddCredits: true } });
  }

  onRemindCompanyAdmin(): void {
    const companyID = this.loginData?.companyID;
    if (!companyID) {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Company ID missing.' });
        return;
    }

    this.commonService.remindCompanyAdmin(companyID).subscribe({
        next: () => {
            this.remindAdminPopupVisible = false;
            this.toastService.add({
                severity: 'success',
                summary: 'Reminder Sent',
                detail: 'Company Admin has been notified.'
            });
        },
        error: () => {
            this.toastService.add({
                severity: 'error',
                summary: 'Failed',
                detail: 'Unable to notify the Company Admin.'
            });
        }
    });
  }


  scheduleInterview(): void {
    if (!this.isComanyHasCreditBalance) {
      this.toastService.add({
        severity: 'error',
        summary: 'Credit Balance',
        detail: `Please have sufficient credit points to schedule an interview!`,
        life: 3000
      });
      return;
    }

    if (this.activeTab === 'custom') {
      if (!this.selectedTimeSlotMainOption?.value || !(this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Selection required',
          detail: 'Select time slot and time zone before scheduling.',
          life: 2500
        });
        return;
      }
    }

    const selectedInterviewerUserID = Object.keys(this.interviewerSelections)[0];
    const selectedInterviewerData = this.interviewerSelections[selectedInterviewerUserID];
    const hasSelectedInterviewers = this.selectedInterviewers.length > 0 || Object.keys(this.interviewerSelections || {}).length > 0 || (this.customPick?.length || 0) > 0;
    const hasClientInterviewers = (this.clientInterviewers && this.clientInterviewers.length > 0) || (this.addedClients && this.addedClients.length > 0) || (this.modalClientInterviewers && this.modalClientInterviewers.length > 0);

    // Validate that all client interviewers have timezone info
    const clientInterviewersWithoutTimezone: string[] = [];
    
    // Check addedClients (these don't have timezone info by default)
    if (this.addedClients && this.addedClients.length > 0) {
      this.addedClients.forEach(client => {
        clientInterviewersWithoutTimezone.push(`${client.clientFirstName} ${client.clientLastName}`);
      });
    }
    
    // Check clientInterviewers
    if (this.clientInterviewers && this.clientInterviewers.length > 0) {
      this.clientInterviewers.forEach(ci => {
        if (!ci.timezone || ci.timezone.trim() === '') {
          clientInterviewersWithoutTimezone.push(ci.name);
        }
      });
    }
    
    // Check modalClientInterviewers
    if (this.modalClientInterviewers && this.modalClientInterviewers.length > 0) {
      this.modalClientInterviewers.forEach(ci => {
        if (!ci.timezone || ci.timezone.trim() === '') {
          clientInterviewersWithoutTimezone.push(ci.name);
        }
      });
    }
    
    if (clientInterviewersWithoutTimezone.length > 0) {
      const names = clientInterviewersWithoutTimezone.join(', ');
      this.toastService.add({
        severity: 'error',
        summary: 'Timezone Required',
        detail: `Please add timezone information for the following client interviewer(s): ${names}`,
        life: 4000
      });
      return;
    }

    if (!hasSelectedInterviewers) {
      const msg = hasClientInterviewers
        ? 'You added a client interviewer; please add at least one Internal/External interviewer to continue.'
        : 'No interviewers selected - Please select at least one interviewer before scheduling.';
      this.toastService.add({
        severity: 'error',
        summary: 'Availability error',
        detail: msg,
        life: 2500
      });
      return;
    }

    let totalInterviewerRate = 0;
    
    // Calculate from interviewerSelections (main interface)
    Object.keys(this.interviewerSelections || {}).forEach(userID => {
      const interviewer = this.interviewerSelections[userID];
      if (interviewer?.hourlyRate) {
        totalInterviewerRate += Number(interviewer.hourlyRate);
      }
    });
    
    // Calculate from selectedInterviewers (quick tab modals)
    if (this.selectedInterviewers && this.selectedInterviewers.length > 0) {
      this.selectedInterviewers.forEach(interviewer => {
        if (interviewer?.hourlyRate) {
          totalInterviewerRate += Number(interviewer.hourlyRate);
        }
      });
    }
    
    // Calculate from customPick (custom tab modals)
    if (this.customPick && this.customPick.length > 0) {
      this.customPick.forEach(interviewer => {
        if (interviewer?.hourlyRate) {
          totalInterviewerRate += Number(interviewer.hourlyRate);
        }
      });
    }

    if (totalInterviewerRate > this.remainingCreditPoints) {
      this.toastService.add({
        severity: 'error',
        summary: 'Insufficient Credits',
        detail: `You need ${totalInterviewerRate} credits to Schedule Interview but only have ${this.remainingCreditPoints}. Please purchase more credits.`,
        life: 3000
      });
      return;
    }


    if (selectedInterviewerUserID && selectedInterviewerData) {
      this.selectedInteviewer = Number(selectedInterviewerUserID);
      this.selectedInterviewerAvailability = selectedInterviewerData?.slot;
      this.selectedInterviewerInterviewDate = selectedInterviewerData?.date;
    }


    if (!this.selectedCandidateDetails) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Candidate details not available. Please refresh the page and try again.',
        life: 2500
      });
      return;
    }

    this.loader.showLoading();




    if (this.selectedCandidateInterviewDate && this.selectedInterviewerInterviewDate) {
      const candidateDate = this.formatDate(this.selectedCandidateInterviewDate);
      const interviewerDate = this.formatDate(this.selectedInterviewerInterviewDate);

      if (candidateDate !== interviewerDate) {

        this.selectedInterviewerInterviewDate = this.selectedCandidateInterviewDate;
      }
    }

    let temp: any;
    if (isBrowser(this.platformId)) {
      temp = localStorage.getItem('loginData');
      if (temp) temp = JSON.parse(temp);
    }

    let formObject = <any>{};


    formObject.interviewScheduleID = 0;
    formObject.scheduleID = 0;
    const interviewType = this.selectedJobDetails?.jobPostInterviewDetails?.[this.currentActiveRound]?.interviewType
      ?? this.selectedJobDetails?.jobPostInterviewDetails?.[0]?.interviewType
      ?? null;
    formObject.interviewType = interviewType;
    const jobTitle = this.selectedJobDetails?.title || (this as any).jobTitle || 'Interview';
    formObject.title = `${jobTitle} interview for round ${this.currentActiveRound + 1}`;
    const cityFallback = this.selectedJobDetails?.jobPostLocations?.[0]?.cityID
      ?? this.selectedJobDetails?.jobPostLocationsDTO?.[0]?.cityID
      ?? null;
    if (cityFallback !== null && cityFallback !== undefined) {
      formObject.cityID = cityFallback;
    }


    const slotLabel = (this.showModal && this.modalType === 'add-time-slot')
      ? ((this.selectedTimeSlotSecondaryOption?.label || this.selectedTimeSlotSecondaryOption?.value || this.requiredSlotSecondary || '') as string)
      : (this.showModal && this.modalType === 'interview-preview' && this.selectedSlot?.label)
        ? this.selectedSlot.label
        : (this.selectedCandidateAvailability?.startTime && this.selectedCandidateAvailability?.endTime
          ? `${this.selectedCandidateAvailability.startTime}–${this.selectedCandidateAvailability.endTime}`
          : (this.requiredSlotMain || this.selectedTimeSlotMainOption?.label || this.selectedTimeSlotMainOption?.value || ''));
    const hasEnDash = typeof slotLabel === 'string' && slotLabel.includes('–');
    const hasHyphen = typeof slotLabel === 'string' && slotLabel.includes('-');
    const sep = hasEnDash ? '–' : (hasHyphen ? '-' : '–');
    const parts = (typeof slotLabel === 'string' ? slotLabel : '').split(sep).map((p: string) => p.trim());
    const localStart = parts[0] || '';
    const localEnd = (parts.length > 1 ? parts[1] : '') || '';
    if (!localStart || !localEnd) {
      this.loader.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Time slot missing',
        detail: 'Please select a valid time slot before scheduling.',
        life: 2500
      });
      return;
    }

    const displayZone = (this.showModal && this.modalType === 'add-time-slot')
      ? this.timezoneService.resolveToIana(this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary || 'UTC')
      : this.getSelectedDisplayTimezone();
    const activeDateIso = this.formatDateForAPI(this.getCurrentActiveDate());
    const selectedCandidateDateIso = this.normalizeDateOnly(this.selectedCandidateInterviewDate);
    const scheduleDateIso = (this.showModal && this.modalType === 'add-time-slot')
      ? activeDateIso
      : selectedCandidateDateIso;
    const localDateISO = `${scheduleDateIso}T00:00:00`;

    const startUtcClock = this.timezoneService.convertZoneTimeToUtcClock(localStart, displayZone, localDateISO, 'HH:mm');
    const endUtcClock = this.timezoneService.convertZoneTimeToUtcClock(localEnd, displayZone, localDateISO, 'HH:mm');
    if (startUtcClock) formObject.startTime = startUtcClock;
    if (endUtcClock) formObject.endTime = endUtcClock;
    formObject.candidateUserID = this.selectedCandidateDetails.userID;
    formObject.interviewerUserID = this.selectedInteviewer;
    formObject.timeZoneID = 1;
    // Set status based on whether it's a special round or not
    formObject.status = this.isFromSpecialRound ? "SpecialInterviewScheduled" : "InterviewScheduled";
    const interviewDateStr = scheduleDateIso;
    formObject.InteviewDate = `${interviewDateStr}T00:00:00.000Z`;


    const jt = this.selectedJobDetails?.jobPostInterviewDetails || this.selectedJobDetails?.jobPostInterviewDetailsDTO || [];
    const interviewTypeForLookup = jt?.[this.currentActiveRound]?.interviewType
      ?? jt?.[0]?.interviewType
      ?? null;
    if (!interviewTypeForLookup) {
      this.loader.hideLoading();
      this.toastService.add({ severity: 'error', summary: 'Missing interview type', detail: 'Unable to determine interview type from job details.', life: 2500 });
      return;
    }
    this.candidateService.getValue(interviewTypeForLookup, 'interviewTypeID').subscribe({
      next: (e: any) => {
        formObject.interviewLocationType = e;

        this.submitSchedule(formObject, localStart, localEnd);
      },
      error: () => {
        this.loader.hideLoading();
        this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to resolve interview location type.', life: 2500 });
      }
    });

    formObject.jobPostID = Number(this.jobPostID);
    formObject.currentRound = this.currentActiveRound + 1;
    formObject.roomDetails = "";




    formObject.interviewParticipants = [
      {
        interviewParticipantID: 0,
        userID: this.selectedInteviewer,
        userType: 'Interviewer',
        isExternal: true,
        isHost: true,
        interviewScheduleID: 0,
        scheduleID: 0
      },
      {
        interviewParticipantID: 0,
        userID: this.selectedCandidateDetails.userID,
        userType: 'Candidate',
        isExternal: false,
        isHost: false,
        interviewScheduleID: 0,
        scheduleID: 0
      }
    ];

    if (temp?.email) formObject.createdBy = temp.email;
    formObject.createdDate = new Date(Date.now()).toISOString();
    if (temp?.email) formObject.modifiedBy = temp.email;
    formObject.modifiedDate = new Date(Date.now()).toISOString();
    formObject.isActive = true;
    formObject.isDeleted = false;

    let dateToUse = this.selectedCandidateInterviewDate || this.getCurrentActiveDate();
    let dateISOString: string;
    if (dateToUse instanceof Date) {
      const year = dateToUse.getFullYear();
      const month = String(dateToUse.getMonth() + 1).padStart(2, '0');
      const day = String(dateToUse.getDate()).padStart(2, '0');
      dateISOString = `${year}-${month}-${day}`;
    } else if (typeof dateToUse === 'string') {
      dateISOString = dateToUse;
    } else {
      // Fallback to current date if dateToUse is neither Date nor string
      const fallbackDate = this.getCurrentActiveDate();
      const year = fallbackDate.getFullYear();
      const month = String(fallbackDate.getMonth() + 1).padStart(2, '0');
      const day = String(fallbackDate.getDate()).padStart(2, '0');
      dateISOString = `${year}-${month}-${day}`;
    }

    let startTimeUTC = this.timezoneService.toUtcIso(dateISOString, localStart, displayZone);

  }

  private submitSchedule(formObject: any, localStart: string, localEnd: string): void {
    this.loader.showLoading();
    this.isPageLoading = true;

    if (!formObject.interviewParticipants || !Array.isArray(formObject.interviewParticipants) || formObject.interviewParticipants.length === 0) {
      formObject.interviewParticipants = [
        {
          interviewParticipantID: 0,
          userID: this.selectedInteviewer,
          userType: 'Interviewer',
          isExternal: true,
          isHost: true,
          interviewScheduleID: 0,
          scheduleID: 0
        },
        {
          interviewParticipantID: 0,
          userID: this.selectedCandidateDetails.userID,
          userType: 'Candidate',
          isExternal: false,
          isHost: false,
          interviewScheduleID: 0,
          scheduleID: 0
        }
      ];
    }
    if (!formObject.jobPostID && this.jobPostID) {
      formObject.jobPostID = Number(this.jobPostID);
    }
    if (!formObject.currentRound) {
      formObject.currentRound = this.currentActiveRound + 1;
    }
    if (formObject.createdDate && formObject.createdDate instanceof Date) {
      formObject.createdDate = (formObject.createdDate as Date).toISOString();
    }
    if (formObject.modifiedDate && formObject.modifiedDate instanceof Date) {
      formObject.modifiedDate = (formObject.modifiedDate as Date).toISOString();
    }
    if (this.isSpecialRound || this.isManualScheduleRound) {
     
      let duration = this.calculateDuration(localStart, localEnd);
      const interviewerEmailList: string[] = [];
      Object.keys(this.interviewerSelections || {}).forEach(userID => {
        const interviewerData = this.interviewerSelections[userID];
        const interviewerEmail = interviewerData?.email;
        if (interviewerEmail) interviewerEmailList.push(interviewerEmail);
      });
      (this.selectedInterviewers || []).forEach(iv => {
        const email = iv?.userProfiles?.user?.email;
        if (email && !interviewerEmailList.includes(email)) interviewerEmailList.push(email);
      });
      const clientInterviewerList = [
        ...((this.clientInterviewers || []).map(ci => {
          const timezoneInfo = this.getTimezoneInfo(ci.timezone || '');
          return {
            interviewerEmail: ci.email,
            interviewerName: ci.name,
            timeZoneName: timezoneInfo.timeZoneName,
            utcOffset: timezoneInfo.utcOffset
          };
        })),
        ...((this.modalClientInterviewers || []).map(ci => {
          const timezoneInfo = this.getTimezoneInfo(ci.timezone || '');
          return {
            interviewerEmail: ci.email,
            interviewerName: ci.name,
            timeZoneName: timezoneInfo.timeZoneName,
            utcOffset: timezoneInfo.utcOffset
          };
        }))
      ];

      let dateToUse = this.selectedCandidateInterviewDate || this.getCurrentActiveDate();
      let dateISOString: string;
      if (dateToUse instanceof Date) {
        const year = dateToUse.getFullYear();
        const month = String(dateToUse.getMonth() + 1).padStart(2, '0');
        const day = String(dateToUse.getDate()).padStart(2, '0');
        dateISOString = `${year}-${month}-${day}`;
      } else if (typeof dateToUse === 'string') {
        dateISOString = dateToUse;
      } else {
        const fallbackDate = this.getCurrentActiveDate();
        const year = fallbackDate.getFullYear();
        const month = String(fallbackDate.getMonth() + 1).padStart(2, '0');
        const day = String(fallbackDate.getDate()).padStart(2, '0');
        dateISOString = `${year}-${month}-${day}`;
      }

      const displayTimezone = this.getSelectedDisplayTimezone();
      const utcStartTime = this.timezoneService.toUtcIso(dateISOString, localStart, displayTimezone);
      
      if (this.showModal && this.modalType === 'interview-preview') {
      }

      let payload: any = {
        "jobPostCode": this.jobPostCode,
        "startTime": utcStartTime,
        "round":  this.currentRound,
        "candidateEmail": this.selectedCandidateDetails?.user?.email,
        "interviewerEmailList": interviewerEmailList,
        "clientInterviewerList": clientInterviewerList,
        "duration": duration,
        "isforceSchedule": true,
        "isSpecialRound": this.isSpecialRound,
        "specialRoundReason": this.candidate?.note || this.reasonForSpecialRound,
        "createdBy": this.loginData?.email,
        "companyID": this.loginData?.companyID || this.companyID,
        "isReschedule": this.interviewScheduleID > 0 ? true : false,
        "rescheduleInterviewID": this.interviewScheduleID,
      }
      this.jobPostService.scheduleSpecialInterview(payload).subscribe({
        next: (data: any) => {
          this.isScheduleInterviewButtonDisabled = true;
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: data.message,
            life: 2500
          });
          this.showModal = false;
          this.unlockBodyScroll();
          this.clearValidationErrors();
          setTimeout(() => {
            this.goBack();
          }, 3500);
          this.loader.hideLoading();
          this.isPageLoading = false;
        },
        error: (err: any) => {
          let errormessage: any = sessionStorage.getItem('errorMassage');
          // If Outlook error occurs and Outlook is not connected, ignore the error and show success
          const errorText = errormessage || err?.error?.message || err?.message || '';
          const isOutlookError = errorText.toLowerCase().includes('outlook') || 
                                 errorText.toLowerCase().includes('microsoft.graph');
          
          if (isOutlookError && !this.isOutlookIntegrationActive) {
            // Outlook error but Outlook is not connected - treat as success since schedule should work
            this.isScheduleInterviewButtonDisabled = true;
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Interview scheduled successfully.',
              life: 2500
            });
            this.showModal = false;
            this.unlockBodyScroll();
            this.clearValidationErrors();
            setTimeout(() => {
              this.goBack();
            }, 3500);
            this.loader.hideLoading();
            this.isPageLoading = false;
            return;
          }
          
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: errormessage,
            life: 2500
          });
          this.showModal = false;
          this.unlockBodyScroll();
          this.clearValidationErrors();
          this.loader.hideLoading();
          this.isPageLoading = false;
        }
      });
    } else {
      const duration = this.calculateDuration(localStart, localEnd);
      const interviewerEmailList: string[] = [];
      Object.keys(this.interviewerSelections || {}).forEach(userID => {
        const interviewerData = this.interviewerSelections[userID];
        const interviewerEmail = interviewerData?.email;
        if (interviewerEmail) interviewerEmailList.push(interviewerEmail);
      });
      (this.selectedInterviewers || []).forEach(iv => {
        const email = iv?.userProfiles?.user?.email;
        if (email && !interviewerEmailList.includes(email)) interviewerEmailList.push(email);
      });

      const clientInterviewerList2 = [
        ...((this.clientInterviewers || []).map(ci => {
          const timezoneInfo = this.getTimezoneInfo(ci.timezone || '');
          return {
            interviewerEmail: ci.email,
            interviewerName: ci.name,
            timeZoneName: timezoneInfo.timeZoneName,
            utcOffset: timezoneInfo.utcOffset
          };
        })),
        ...((this.modalClientInterviewers || []).map(ci => {
          const timezoneInfo = this.getTimezoneInfo(ci.timezone || '');
          return {
            interviewerEmail: ci.email,
            interviewerName: ci.name,
            timeZoneName: timezoneInfo.timeZoneName,
            utcOffset: timezoneInfo.utcOffset
          };
        }))
      ];

      // Handle dateToUse type checking for the anonymous function
      let dateToUse = this.selectedCandidateInterviewDate || this.getCurrentActiveDate();
      let dateISOString: string;
      if (dateToUse instanceof Date) {
        const year = dateToUse.getFullYear();
        const month = String(dateToUse.getMonth() + 1).padStart(2, '0');
        const day = String(dateToUse.getDate()).padStart(2, '0');
        dateISOString = `${year}-${month}-${day}`;
      } else if (typeof dateToUse === 'string') {
        dateISOString = dateToUse;
      } else {
        // Fallback to current date if dateToUse is neither Date nor string
        const fallbackDate = this.getCurrentActiveDate();
        const year = fallbackDate.getFullYear();
        const month = String(fallbackDate.getMonth() + 1).padStart(2, '0');
        const day = String(fallbackDate.getDate()).padStart(2, '0');
        dateISOString = `${year}-${month}-${day}`;
      }

      const displayTimezone = this.getSelectedDisplayTimezone();
      const utcStartTime = this.timezoneService.toUtcIso(dateISOString, localStart, displayTimezone);
      
      // Debug logging for Interview Preview modal
      if (this.showModal && this.modalType === 'interview-preview') {
      }

      const payload: any = {
        jobPostCode: this.jobPostCode,
        startTime: utcStartTime,
        round:  this.currentRound,
        candidateEmail: this.selectedCandidateDetails?.user?.email,
        interviewerEmailList,
        clientInterviewerList: clientInterviewerList2,
        duration,
        isforceSchedule: true,
        isSpecialRound: this.isSpecialRound,
        specialRoundReason: this.candidate?.note || this.reasonForSpecialRound || '',
        createdBy: this.loginData?.email,
        companyID: this.loginData?.companyID || this.companyID,
        isReschedule: this.interviewScheduleID > 0 ? true : false,
        rescheduleInterviewID: this.interviewScheduleID
      };

      this.jobPostService.scheduleSpecialInterview(payload).subscribe({
        next: (data: any) => {
          this.isScheduleInterviewButtonDisabled = true;
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: data.message,
            life: 2500
          });
          this.showModal = false;
          this.unlockBodyScroll();
          this.clearValidationErrors();
          this.clearPersistedDates();
          setTimeout(() => { this.goBack(); }, 500);
          this.loader.hideLoading();
          this.isPageLoading = false;
        },
        error: (err: any) => {
          let errormessage: any = sessionStorage.getItem('errorMassage');
          // If Outlook error occurs and Outlook is not connected, ignore the error and show success
          const errorText = errormessage || err?.error?.message || err?.message || '';
          const isOutlookError = errorText.toLowerCase().includes('outlook') || 
                                 errorText.toLowerCase().includes('microsoft.graph');
          
          if (isOutlookError && !this.isOutlookIntegrationActive) {
            // Outlook error but Outlook is not connected - treat as success since schedule should work
            this.isScheduleInterviewButtonDisabled = true;
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Interview scheduled successfully.',
              life: 2500
            });
            this.showModal = false;
            this.unlockBodyScroll();
            this.clearValidationErrors();
            this.clearPersistedDates();
            setTimeout(() => { this.goBack(); }, 500);
            this.loader.hideLoading();
            this.isPageLoading = false;
            return;
          }
          
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: err?.error?.message || errormessage || 'Room Creation Failed',
            life: 2500
          });
          this.showModal = false;
          this.unlockBodyScroll();
          this.clearValidationErrors();
          this.clearPersistedDates();
          this.loader.hideLoading();
          this.isPageLoading = false;
        }
      });
    }
  }

  calculateDuration(startTime: string, endTime: string): number {
    const toMinutes = (time: string) => {
      if (!time) return 0;
      const normalized = /am|pm/i.test(time) ? this.convertTo24Hour(time) : time;
      const parts = String(normalized).split(':');
      const hours = Number(parts[0] || 0);
      const minutes = Number(parts[1] || 0);
      return hours * 60 + minutes;
    };
    let startMinutes = toMinutes(startTime);
    let endMinutes = toMinutes(endTime);

    if (endMinutes <= startMinutes) {
      endMinutes += 24 * 60;
    }
    return endMinutes - startMinutes;
  }

  convertTo24Hour(time: string): string {
    if (!time) return '';
    const parts = String(time).trim().split(' ');
    const timePart = parts[0] || '';
    const modifier = (parts[1] || '').toUpperCase();
    let [hours, minutes] = timePart.split(':').map(Number);
    if (isNaN(hours)) hours = 0;
    if (isNaN(minutes)) minutes = 0;
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  get loginData(): any {
    if (typeof window !== 'undefined' && window.localStorage) {
      const data = localStorage.getItem('loginData');
      return data ? JSON.parse(data) : null;
    }
    return null;
  }

  selectInterviewerAvailability(interviewer: any, dateData: any, timeSlot: any) {
    const userID = interviewer.userProfiles.userID;
    const email = interviewer.userProfiles?.user?.email || '';
    const currentSelection = this.interviewerSelections[userID];

    const isAlreadySelected = currentSelection &&
      currentSelection.slot.startTime === timeSlot.startTime &&
      currentSelection.slot.endTime === timeSlot.endTime &&
      currentSelection.date === dateData.date;

    if (isAlreadySelected) {
      delete this.interviewerSelections[userID];
    } else {
      this.interviewerSelections[userID] = {
        date: dateData.date,
        slot: timeSlot,
        email: email,
        hourlyRate: interviewer.hourlyRate || 0
      };
    }
  }

  selectCandidateAvailability(dateData: any, timeSlot: any) {
    this.selectedCandidateAvailability = timeSlot;
    this.selectedCandidateInterviewDate = dateData.date;
    this.selectedInterviewerAvailability = null;
    this.selectedInteviewer = null;
    this.selectedInterviewerEmail = '';
    this.selectedInterviewerInterviewDate = null;
  }

  closeModal(): void {
    this.showModal = false;
    this.unlockBodyScroll();
    this.clearValidationErrors();
  }

  isScheduleButtonEnabled(): boolean {
    const participantCount = this.activeTab === 'quick'
      ? this.selectedInterviewers.length
      : this.getCustomParticipantsCount();
    const hasRegular = this.activeTab === 'quick'
      ? (this.selectedInterviewers.length > 0)
      : ((this.customPick?.length || 0) > 0);
    const hasModalSelections = this.modalType !== 'add-time-slot' || (
      !!this.selectedTimeSlotSecondaryOption?.value && !!this.selectedTimezoneSecondaryOption?.value
    );

    let interviewersAvailable = true;
    if (this.modalType === 'add-time-slot') {
      if (this.activeTab === 'quick') {
        if (this.selectedInterviewers.length > 0) {
          interviewersAvailable = this.selectedInterviewers.every(iv => iv.isAvailable === true);
        }
      } else {
        if (this.customPick && this.customPick.length > 0) {
          interviewersAvailable = this.customPick.every(iv => iv.isAvailable === true);
        }
      }
    }

    const result = hasRegular && participantCount <= 3 && hasModalSelections && interviewersAvailable;

    if (this.activeTab === 'custom' && this.customPick && this.customPick.length > 0 && this.modalType === 'add-time-slot') {
      this.customPick.forEach((iv, index) => {
      });
    }

    return result;
  }

  isInterviewerSlotSelected(interviewer: Interviewer, slot: Slot): boolean {
    const userID = interviewer.userProfiles?.userID || interviewer.id;
    const selectedSlot = this.interviewerSelections[userID];
    if (!selectedSlot) return false;

    if (slot.startTime && slot.endTime) {
      return selectedSlot.slot.startTime === slot.startTime &&
        selectedSlot.slot.endTime === slot.endTime;
    } else {
      return selectedSlot.slot.label === slot.label;
    }
  }

  getScheduleButtonDebugInfo(): string {
    const participantCount = this.getTotalParticipantsCount();

    const issues = [];

    if (participantCount === 0) {
      issues.push('No participants selected');
    } else if (participantCount > 3) {
      issues.push(`Too many participants (currently have ${participantCount}, maximum is 3)`);
    }

    return issues.length > 0 ? issues.join(', ') : 'All requirements met';
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.activeTab = 'quick';
    this.quickScheduleEnabled = true;
    this.customScheduleEnabled = false;
    this.quickScheduleExpanded = true;
    this.customScheduleExpanded = false;

    this.loader.showLoading();
    this.isPageLoading = true;

    // Check for persisted selected dates from sessionStorage
    const persistedSelectedDateQuick = sessionStorage.getItem('selectedDateQuick');
    const persistedSelectedDateCustom = sessionStorage.getItem('selectedDateCustom');
    const persistedActiveTab = sessionStorage.getItem('activeTab');

    if (persistedSelectedDateQuick) {
      const persistedDate = new Date(persistedSelectedDateQuick);
      const today = new Date();
      const sevenDaysAgo = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000));      
      if (persistedDate && !isNaN(persistedDate.getTime()) && persistedDate >= sevenDaysAgo && persistedDate <= today) {
        this.selectedDateQuick = persistedDate;
      } else {
        this.selectedDateQuick = new Date();
        sessionStorage.removeItem('selectedDateQuick');
      }
    } else {
      this.selectedDateQuick = new Date();
    }

    if (persistedSelectedDateCustom) {
      const persistedDate = new Date(persistedSelectedDateCustom);
      const today = new Date();
      const sevenDaysAgo = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000));      
      if (persistedDate && !isNaN(persistedDate.getTime()) && persistedDate >= sevenDaysAgo && persistedDate <= today) {
        this.selectedDateCustom = persistedDate;
      } else {
        this.selectedDateCustom = new Date();
        sessionStorage.removeItem('selectedDateCustom');
      }
    } else {
      this.selectedDateCustom = new Date();
    }

    if (persistedActiveTab && (persistedActiveTab === 'quick' || persistedActiveTab === 'custom')) {
      this.activeTab = persistedActiveTab;
    }

    this.minDate = new Date();
    this.minDateQuick = new Date();
    this.minDateCustom = new Date();

    this.originalTimeSlotOptions = [];

    this.initializeTimeSlots();
    this.initializeStartEndTimeOptions();

    this.loadTimezonesFromMasterData();

    this.initializeRouteParameters();
    this.fetchJobDetails();

    this.checkCreditBalance();
    const companyIdForPlan = this.loginData?.companyID || this.companyID;
    if (companyIdForPlan) {
      try {
        this.commonService.GetCompanySubscriptionPlanDetails(companyIdForPlan).subscribe((res: any) => {
          this.remainingCreditPoints = res?.data?.remainingPoints || 0;
          this.checkAndShowLowBalancePopup();
        });
      } catch { }
    }
    
    if (this.loginData?.companyID) {
      this.companyService.getcompany(this.loginData.companyID).subscribe(admin => {
          this.companyAdminEmail = admin.email;
      });
    }
    this.checkOutlookIntegrationStatus();
    this.getCurrentDesignation();
    this.getCandidateAvailability();
    this.getInterviewerData();
    this.route.queryParams.subscribe(params => {
      const scheduleRound = params['scheduleRound'];

      if (scheduleRound === 'special') {
        this.isFromSpecialRound = true;
        this.isFromManualEntry = false;
        this.isSpecialRound = true;
        const reasonForSpecialRound = localStorage.getItem('reasonForSpecialRound');
        if (reasonForSpecialRound) {
          try {
            const parsedReason = JSON.parse(reasonForSpecialRound);
            this.specialRoundNote = parsedReason || 'Special round interview';
            this.candidate.note = this.specialRoundNote;
          } catch {
            this.specialRoundNote = 'Special round interview';
            this.candidate.note = this.specialRoundNote;
          }
        }
        this.candidate.badge = 'Special round';
      } else {
        this.isFromSpecialRound = false;
        this.isFromManualEntry = true;
        this.candidate.badge = 'Virtual technical round';
        this.candidate.note = '';
      }
    });
    this.refreshCurrentInterviewers();
  }

  ngOnDestroy(): void {
    this.unlockBodyScroll();
    // Clear persisted dates when component is destroyed
    this.clearPersistedDates();
    // Clean up scroll listeners
    if (isPlatformBrowser(this.platformId)) {
      this.removeScrollListener();
    }
  }

  private clearPersistedDates(): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem('selectedDateQuick');
      sessionStorage.removeItem('selectedDateCustom');
      sessionStorage.removeItem('activeTab');
    }
  }
  private resetDatesToCurrent(): void {
    this.selectedDateQuick = new Date();
    this.selectedDateCustom = new Date();
    this.minDate = new Date();
    this.minDateQuick = new Date();
    this.minDateCustom = new Date();
    this.clearPersistedDates();
  }

  private fetchJobDetails(): void {
    if (!this.jobPostID) {
      this.setLoadingState('jobDetails', true);
      return;
    }
    try {
      this.jobPostService.getJobPostByJobPostId(this.jobPostID).subscribe({
        next: (res: any) => {
          this.selectedJobDetails = res?.data || res;
          this.setLoadingState('jobDetails', true);
        },
        error: (_err: any) => {
          this.setLoadingState('jobDetails', true); // Still mark as loaded even on error
        }
      });
    } catch {
      this.setLoadingState('jobDetails', true);
    }
  }
  private initializeTimeSlots(): void {
    this.timeSlots = [];
    this.timeSlotOptions = [];
    this.originalTimeSlotOptions = [];

    for (let hour = 0; hour < 24; hour++) {
      const startTime = hour.toString().padStart(2, '0') + ':00';
      const endTime = ((hour + 1) % 24).toString().padStart(2, '0') + ':00';
      const slotLabel = `${startTime}–${endTime}`;
      this.timeSlots.push(slotLabel);

      const option = {
        label: slotLabel,
        value: slotLabel,
        hour: hour
      };

      this.originalTimeSlotOptions.push(option);
      this.timeSlotOptions.push(option);
    }


    this.selectedTimeSlotMainOption = null as any;
    this.requiredSlotMain = '';
    this.selectedTimeSlotSecondaryOption = null as any;
    this.requiredSlotSecondary = '';

    this.rebuildTimeSlotOptionLabels();
  }

  private initializeStartEndTimeOptions(): void {
    this.startTimeOptions = [];
    this.endTimeOptions = [];    
    const now = new Date();
    const selectedDate = this.getCurrentActiveDate();
    const isToday = this.isSameDay(now, selectedDate);
    let currentHour = 0;
    let currentMinute = 0;    
    if (isToday) {
      currentHour = now.getHours();
      currentMinute = now.getMinutes();
    }    
    for (let hour = 0; hour < 24; hour++) {
      const fullHour = hour.toString().padStart(2, '0') + ':00';
      const halfHour = hour.toString().padStart(2, '0') + ':30';
      const isWithinAllowedWindow = hour >= 6 && hour < 22;
      const isFullHourInPast = isToday && (hour < currentHour || (hour === currentHour && 0 < currentMinute));
      const isHalfHourInPast = isToday && (hour < currentHour || (hour === currentHour && 30 < currentMinute));
      if (isWithinAllowedWindow && !isFullHourInPast) {
        this.startTimeOptions.push({
          label: fullHour,
          value: fullHour,
          hour: hour,
          minute: 0
        });
      }      
      if (isWithinAllowedWindow && !isHalfHourInPast) {
        this.startTimeOptions.push({
          label: halfHour,
          value: halfHour,
          hour: hour,
          minute: 30
        });
      }
    }    
    this.endTimeOptions = [...this.startTimeOptions];
    const hasUpperBound = this.endTimeOptions.some(option => option.hour === 22 && option.minute === 0);
    if (!hasUpperBound) {
      this.endTimeOptions.push({
        label: '22:00',
        value: '22:00',
        hour: 22,
        minute: 0
      });
    }    
    this.selectedStartTimeOption = null;
    this.selectedEndTimeOption = null;
    this.selectedStartTimeValue = null;
    this.selectedEndTimeValue = null;
    this.updateEndTimeOptions();
  }

  private isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  }

  private loadTimezonesFromMasterData(): void {
    this.commonService.getMasterData().subscribe({
      next: (response: any) => {
        this.masterData = response?.data || response;
        
        let timeZones = null;

        if (response?.data?.timeZones && Array.isArray(response.data.timeZones)) {
          timeZones = response.data.timeZones;
        }
        else if (response?.timeZones && Array.isArray(response.timeZones)) {
          timeZones = response.timeZones;
        }
        else if (Array.isArray(response?.data)) {
          timeZones = response.data.filter((item: any) => item.timeZoneName);
        }

        if (timeZones && timeZones.length > 0) {
          this.timezones = timeZones;
          this.timezoneOptions = timeZones.map((tz: any) => {
            let abbreviation = '';
            if (tz.timeZoneName && tz.timeZoneName.includes(' ')) {
              abbreviation = tz.timeZoneName.split(' ').map((word: string) => word.charAt(0)).join('').toUpperCase();
            }            
            return {
              label: `${tz.timeZoneName}-${abbreviation} (UTC${tz.utcOffset})`,
              value: tz.timeZoneName,
              data: tz,
              abbreviation: abbreviation
            };
          });

          this.selectedTz = '' as any;
          this.selectedTzMain = '' as any;
          this.selectedTimezoneMainOption = null as any;
          this.selectedTzSecondary = '';
          this.selectedTimezoneSecondaryOption = null as any;
          this.selectedTimezoneSecondaryValue = null;
          this.selectedModalTimezoneOption = null as any;
        } else {
          this.timezones = [];
        }
        this.setLoadingState('timezones', true);
      },
      error: (error: any) => {
        this.timezones = [];
        this.setLoadingState('timezones', true); // Still mark as loaded even on error
      }
    });
  }

  private initializeRouteParameters(): void {
    this.route.queryParams.subscribe(params => {
      this.userID = params['userID'] || null;
      this.jobPostID = params['jobId'] ? Number(params['jobId']) : null;
      this.jobPostCode = params['jobPostCode'] || null;
      this.interviewScheduleID = Number(params['interviewScheduleID']) || 0;
      this.currentRound = params['currentRound'] !== undefined && params['currentRound'] !== null ? 
        (Number(params['currentRound']) === 0 ? 1 : Number(params['currentRound'])) : 1;
      this.totalRounds = params['totalRounds'] ? Number(params['totalRounds']) : 1;

      if (this.userID) {
        this.selectedCandidateDetails = {
          userID: this.userID,
          user: {
            userID: this.userID,
            email: ''
          }
        };
      }

      if (this.jobPostID) {
        this.fetchJobDetails();
        this.loadSelectedFreelanceInterviewers();
      } else {
        this.selectedFreelanceInterviewers = [];
      }
    });

    this.companyID = this.userService.hasCompanyProfile();

    const login = this.loginData;
    if (login?.companyID && !this.companyID) {
      this.companyID = login.companyID;
    }
  }

  private loadSelectedFreelanceInterviewers(): void {
    if (!this.jobPostID) {
      this.selectedFreelanceInterviewers = [];
      return;
    }

    this.isLoadingSelectedFreelancers = true;
    this.selectedFreelancersError = false;

    const roundParam = this.currentRound || 1;

    this.candidateService.getSelectedFreelanceInterviewers(this.jobPostID, roundParam).subscribe({
      next: (response: any) => {
        const responseData = Array.isArray(response?.data?.availableUsers)
          ? response.data.availableUsers
          : Array.isArray(response?.data)
            ? response.data
            : [];

        const mappedInterviewers = responseData.map((interviewer: any) => this.mapFreelanceInterviewer(interviewer));
        this.selectedFreelanceInterviewers = mappedInterviewers;
        this.ensureFreelancersPreselected(this.selectedFreelanceInterviewers);
        this.resolveSelectedFreelancerAvatars();
        this.isLoadingSelectedFreelancers = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoadingSelectedFreelancers = false;
        this.selectedFreelancersError = true;
        this.selectedFreelanceInterviewers = [];
        this.cdr.detectChanges();
      }
    });
  }

  private mapFreelanceInterviewer(interviewerData: any): Interviewer {
    const zoneIana = this.resolveInterviewerIanaZone(interviewerData) || 'UTC';
    const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
    const zoneLabel = `${zoneIana} (${zoneAbbr})`;

    const interviewer: Interviewer = {
      id: interviewerData?.userProfiles?.userProfileID || interviewerData?.userID || Date.now(),
      name: `${interviewerData?.userProfiles?.user?.firstName || ''} ${interviewerData?.userProfiles?.user?.lastname || ''}`.trim() || '',
      avatar: '',
      timezone: this.getInterviewerTimezone(interviewerData),
      rate: interviewerData?.hourlyRate !== undefined && interviewerData?.hourlyRate !== null ? `$${interviewerData.hourlyRate}/hr` : '',
      score: interviewerData?.score || 0,
      rating: interviewerData?.rating,
      totalRatingCount: interviewerData?.totalRatingCount,
      badge: this.getInterviewerBadge(interviewerData),
      availableSlots: [],
      matchingSlots: [],
      userAvailabilityDateTime: interviewerData?.userAvailabilityDateTime || [],
      userAvailabilityDayTime: interviewerData?.userAvailabilityDayTime || [],
      userProfiles: interviewerData?.userProfiles,
      hourlyRate: interviewerData?.hourlyRate,
      isExternalInterviewer: interviewerData?.isExternalInterviewer,
      timeZoneName: interviewerData?.timeZoneName,
      utcOffset: interviewerData?.utcOffset,
      zoneLabel,
      isAvailable: interviewerData?.isAvailable ?? true,
      availabilityChecked: interviewerData?.availabilityChecked ?? true,
      email: interviewerData?.userProfiles?.user?.email || interviewerData?.email,
      isNewlyAddedFromSearch: false
    };

    const processedSlots = this.processInterviewerSlots(interviewerData) || [];
    const matchingSlots = this.findMatchingSlots(processedSlots, interviewer) || [];

    interviewer.availableSlots = processedSlots;
    interviewer.matchingSlots = matchingSlots;

    interviewer.autoSelectedFromAPI = true;
    const uniqueId = this.getInterviewerUniqueIdentifierValue(interviewer);
    if (uniqueId) {
      interviewer.manuallyDeselected = this.deselectedFreelancerIds.has(uniqueId);
    } else {
      interviewer.manuallyDeselected = false;
    }

    return interviewer;
  }

  private ensureFreelancersPreselected(interviewers: Interviewer[]): void {
    interviewers.forEach(interviewer => {
      interviewer.autoSelectedFromAPI = interviewer.autoSelectedFromAPI ?? true;
      const uniqueId = this.getInterviewerUniqueIdentifierValue(interviewer);
      if (interviewer.manuallyDeselected || (uniqueId && this.deselectedFreelancerIds.has(uniqueId))) {
        interviewer.manuallyDeselected = true;
        return;
      }
      if (!uniqueId) {
        return;
      }
      const alreadySelected = this.selectedInterviewers.some(iv =>
        this.getInterviewerUniqueIdentifierValue(iv) === uniqueId
      );
      if (!alreadySelected) {
        this.selectedInterviewers.push(interviewer);
        this.deselectedFreelancerIds.delete(uniqueId);
        interviewer.manuallyDeselected = false;
      }
    });
  }

  private resolveSelectedFreelancerAvatars(): void {
    try {
      this.selectedFreelanceInterviewers.forEach((interviewer, index) => {
        const profilePath = interviewer?.userProfiles?.user?.profilePhoto;
        if (profilePath) {
          this.commonService.getFiles(profilePath).subscribe({
            next: (res: Blob) => {
              const resolvedUrl = URL.createObjectURL(res);
              this.selectedFreelanceInterviewers[index] = {
                ...this.selectedFreelanceInterviewers[index],
                avatar: resolvedUrl
              };
              this.cdr.detectChanges();
            },
            error: () => { }
          });
        }
      });
    } catch { /* no-op */ }
  }

  retrySelectedFreelancers(): void {
    this.loadSelectedFreelanceInterviewers();
  }

  private getInterviewerData(isLoadMore: boolean = false): void {
    if (!this.jobPostID || !this.companyID) {
      this.setLoadingState('interviewerData', true);
      return;
    }

    if (isLoadMore) {
      this.isLoadingMore = true;
    } else {
    this.isLoadingInterviewers = true;
      this.currentPage = 1;
      this.hasMoreData = true;
    }
    this.interviewerLoadError = false;

    // Preserve newly added interviewers before fetching fresh data
    const newlyAddedInterviewers = this.allInterviewers.filter(iv => iv.isNewlyAddedFromSearch);

    const currentDate = this.getCurrentActiveDate();

    const payload = {
      JobPostID: this.jobPostID,
      CompanyID: this.companyID,
      Round: 1,
      PageOffSet: this.currentPage,
      PageSize: this.pageSize,
      start: this.getUTCDateString(currentDate),
      end: this.getUTCEndDateString(currentDate),
      score: 0,
      name: ''
    };

    this.candidateService.getInterviewerAndAvailabilityV2(payload).subscribe({
      next: (response: any) => {
        this.isLoadingInterviewers = false;
        this.isLoadingMore = false;
        
        if (response && response.data) {
          const newData = response.data;
          
          // Handle pagination metadata if available
          if (response.totalPages) {
            this.totalPages = response.totalPages;
          }
          if (response.totalCount) {
            this.hasMoreData = this.currentPage < this.totalPages;
          } else {
            // Fallback: check if returned data is less than page size
            this.hasMoreData = newData.length >= this.pageSize;
          }
          
          // Process the new data
          if (isLoadMore) {
            // Append new data to existing data, but preserve newly added interviewers at top
            this.processInterviewerResponse(newData, true);
          } else {
            // Replace existing data
            this.processInterviewerResponse(newData, false);
            
            // Restore newly added interviewers after replacing data
          if (newlyAddedInterviewers.length > 0) {
            newlyAddedInterviewers.forEach(interviewer => {
              const existingIndex = this.allInterviewers.findIndex(iv => iv.email === interviewer.email);
              if (existingIndex === -1) {
                this.allInterviewers.unshift(interviewer);
              }
            });
            }
          }
        } else {
          if (!isLoadMore) {
          this.allInterviewers = [];
          // Restore newly added interviewers even if no fresh data
          if (newlyAddedInterviewers.length > 0) {
            this.allInterviewers = [...newlyAddedInterviewers];
          }
          }
          this.hasMoreData = false;
        }

        this.refreshCurrentInterviewers();
        this.setLoadingState('interviewerData', true);
      },
      error: (error) => {
        this.isLoadingInterviewers = false;
        this.isLoadingMore = false;
        this.interviewerLoadError = true;
        
        if (!isLoadMore) {
        this.allInterviewers = [];
        // Restore newly added interviewers even on error
        if (newlyAddedInterviewers.length > 0) {
          this.allInterviewers = [...newlyAddedInterviewers];
        }
        }
        
        this.refreshCurrentInterviewers();
        this.setLoadingState('interviewerData', true); // Still mark as loaded even on error
      }
    });
  }

  private processInterviewerResponse(interviewersData: any[], append: boolean = false): void {
    const processedInterviewers = interviewersData.map((interviewer: any) => {

      const processedSlots = this.processInterviewerSlots(interviewer);
      const matchingSlots = this.findMatchingSlots(processedSlots, interviewer);

      const zoneIana = this.resolveInterviewerIanaZone(interviewer);
      const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
      const zoneLabel = `${zoneIana} (${zoneAbbr})`;

      return {
        id: interviewer.userProfiles?.userProfileID || Date.now(),
        name: `${interviewer.userProfiles?.user?.firstName || ''} ${interviewer.userProfiles?.user?.lastname || ''}`.trim() || '',
        avatar: '',
        timezone: this.getInterviewerTimezone(interviewer),
        rate: interviewer.hourlyRate !== undefined && interviewer.hourlyRate !== null ? `$${interviewer.hourlyRate}/hr` : '',
        score: interviewer.score || 0,
        rating: interviewer.rating,
        totalRatingCount: interviewer.totalRatingCount,
        badge: this.getInterviewerBadge(interviewer),
        availableSlots: processedSlots || [],
        matchingSlots: matchingSlots || [],
        userAvailabilityDateTime: interviewer.userAvailabilityDateTime,
        userAvailabilityDayTime: interviewer.userAvailabilityDayTime,
        userProfiles: interviewer.userProfiles,
        hourlyRate: interviewer.hourlyRate,
        isExternalInterviewer: interviewer.isExternalInterviewer,
        timeZoneName: interviewer.timeZoneName,
        utcOffset: interviewer.utcOffset,
        zoneLabel,
        isAvailable: interviewer.isAvailable,
        availabilityChecked: interviewer.availabilityChecked,
        isNewlyAddedFromSearch: interviewer.isNewlyAddedFromSearch,
        email: interviewer.userProfiles?.user?.email || interviewer.email
      };
    });


    if (append) {
      const newlyAddedInterviewers = this.allInterviewers.filter(iv => iv.isNewlyAddedFromSearch);
      const existingInterviewers = this.allInterviewers.filter(iv => !iv.isNewlyAddedFromSearch);
      this.allInterviewers = [...newlyAddedInterviewers, ...existingInterviewers, ...processedInterviewers];
    } else {
      this.allInterviewers = processedInterviewers;
    }

    try {
      this.allInterviewers.forEach((iv: any, index: number) => {
        const profilePath = iv?.userProfiles?.user?.profilePhoto;
        if (profilePath) {
          this.commonService.getFiles(profilePath).subscribe({
            next: (res: Blob) => {
              const resolvedUrl = URL.createObjectURL(res);
              this.allInterviewers[index].avatar = resolvedUrl;
            },
            error: (error: any) => {

            }
          });
        }
      });
    } catch { /* no-op */ }


    this.updateInterviewerMatchingSlots();


    this.initializeInterviewerAvailabilityStatus();
    setTimeout(() => {
      this.refreshAllInterviewerAvailability();
    }, 1000);
  }


  private initializeInterviewerAvailabilityStatus(): void {
    this.allInterviewers.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = false;
    });
  }

  loadMoreInterviewers(): void {
    if (this.hasMoreData && !this.isLoadingMore && !this.isLoadingInterviewers) {
      this.currentPage++;
      this.getInterviewerData(true);
    }
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.setupScrollListener();
    }
  }


  private setupScrollListener(): void {
    setTimeout(() => {
      const interviewerGrid = document.querySelector('.interviewer-grid');
      if (interviewerGrid) {
        this.scrollContainer = interviewerGrid as HTMLElement;
        this.scrollContainer.addEventListener('scroll', this.onScroll.bind(this));
      }
    }, 100);
  }

  private removeScrollListener(): void {
    if (this.scrollContainer) {
      this.scrollContainer.removeEventListener('scroll', this.onScroll.bind(this));
      this.scrollContainer = null;
    }
  }

  private onScroll(): void {
    if (!this.scrollContainer) return;

    const threshold = 100; 
    const scrollTop = this.scrollContainer.scrollTop;
    const scrollHeight = this.scrollContainer.scrollHeight;
    const clientHeight = this.scrollContainer.clientHeight;

    if (scrollTop + clientHeight >= scrollHeight - threshold) {
      this.loadMoreInterviewers();
    }
  }

  private processInterviewerSlots(interviewer: any): Slot[] {
    const processedSlots: Slot[] = [];
    const selectedMomentDate = new Date(this.getCurrentActiveDate());
    const selectedDayName = selectedMomentDate.toLocaleDateString('en-US', { weekday: 'long' });

    const hasDateAvailability = interviewer.userAvailabilityDateTime?.length > 0;
    const hasDayAvailability = interviewer.userAvailabilityDayTime?.length > 0;

    if (!hasDateAvailability && !hasDayAvailability) {
      return processedSlots;
    }

    const needsTimeFix = this.checkForCorruptedTimeData(interviewer);
    if (needsTimeFix) {
      this.fixCorruptedTimeData(interviewer);
    }

    const dateSpecificAvailability = interviewer.userAvailabilityDateTime?.find(
      (item: any) => {
        const apiDate = new Date(item.date);
        const isMatch = apiDate.toDateString() === selectedMomentDate.toDateString();
        return isMatch;
      }
    );

    if (dateSpecificAvailability && dateSpecificAvailability.availabilityTimeDTO?.length > 0) {
     const interviewerOffset = this.getInterviewerOffset(interviewer);
      const utcOffset = '+00:00';      
      dateSpecificAvailability.availabilityTimeDTO.forEach((slot: any) => {
        if (slot.startTime && slot.endTime && slot.startTime !== 'Invalid date' && slot.endTime !== 'Invalid date') {
          try {
            const startInInterviewerZone = this.convertTimeWithOffset(slot.startTime, utcOffset, interviewerOffset);
            const endInInterviewerZone = this.convertTimeWithOffset(slot.endTime, utcOffset, interviewerOffset);            
            const hourlySlots = this.divideTimeRangeIntoHourlySlots(startInInterviewerZone, endInInterviewerZone);
            processedSlots.push(...hourlySlots);
          } catch (error) {
            const hourlySlots = this.divideTimeRangeIntoHourlySlots(slot.startTime, slot.endTime);
            processedSlots.push(...hourlySlots);
          }
        }
      });
    } else {
      const daySpecificAvailability = interviewer.userAvailabilityDayTime?.find(
        (item: any) => {
          const normalizedApiDay = this.normalizeDayName(item.day);
          const normalizedSelectedDay = this.normalizeDayName(selectedDayName);
          const isMatch = normalizedApiDay === normalizedSelectedDay;
          return isMatch;
        }
      );
      if (daySpecificAvailability && daySpecificAvailability.availabilityTimeDTO?.length > 0) {
        daySpecificAvailability.availabilityTimeDTO.forEach((slot: any) => {
          if (slot.startTime && slot.endTime && slot.startTime !== 'Invalid date' && slot.endTime !== 'Invalid date') {
            const hourlySlots = this.divideTimeRangeIntoHourlySlots(slot.startTime, slot.endTime);
            processedSlots.push(...hourlySlots);
          }
        });
      }
    }
    const uniqueSlots = this.removeDuplicateSlots(processedSlots);
    const filteredSlots = this.filterInterviewerPastTimeSlots(uniqueSlots, interviewer);
    const sortedSlots = this.sortSlotsByTime(filteredSlots);
    return sortedSlots;
  }

  private findMatchingSlots(interviewerSlots: Slot[], interviewer?: Interviewer): Slot[] {
    if (!this.selectedSlot) {

      if (interviewer && this.activeTab === 'quick') {

        const filteredSlots = this.filterInterviewerPastTimeSlots(interviewerSlots, interviewer);

        return filteredSlots;
      } else {

        const filteredSlots = this.filterPastTimeSlots(interviewerSlots);

        return filteredSlots;
      }
    }


    if (interviewer && this.activeTab === 'quick') {
      return this.findMatchingSlotsByTimezone(interviewerSlots, interviewer);
    }


    const normalizeLabel = (label: string) => label.replace(/[–—−-]/g, '-').trim();
    const selectedLabel = normalizeLabel(this.selectedSlot.label);
    const matching = interviewerSlots.filter(s => normalizeLabel(s.label) === selectedLabel);
    return this.filterPastTimeSlots(matching);
  }


  private findMatchingSlotsByTimezone(interviewerSlots: Slot[], interviewer: Interviewer): Slot[] {
    const normalizeLabel = (label: string) => label.replace(/[–—−-]/g, '-').trim();
    const candidateLabel = normalizeLabel(this.selectedSlot.label); 
    const directMatches = interviewerSlots.filter(s => normalizeLabel(s.label) === candidateLabel);
    const filteredDirect = this.filterInterviewerPastTimeSlots(directMatches, interviewer);
    if (filteredDirect.length > 0) return filteredDirect;
    try {
      const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
      const interviewerZone = this.getInterviewerIanaZoneFromAPI(interviewer);
      if (!candidateZone || !interviewerZone || candidateZone === interviewerZone) {
        return filteredDirect;
      } 
      const dateString = this.getCurrentActiveDate().toISOString().split('T')[0];
      const candidateStart = candidateLabel.split('-')[0].trim();
      const convertedTime = this.convertTimeBetweenZones(candidateStart, candidateZone, interviewerZone, dateString);
      if (!convertedTime) return filteredDirect;
      
      const tzMatches = interviewerSlots.filter(s => {
        return normalizeLabel(s.label).split('-')[0].trim() === convertedTime;
      });
      const filtered = this.filterInterviewerPastTimeSlots(tzMatches, interviewer);
      return filtered.map(s => ({ ...s, label: this.convertSlotLabelToInterviewerTimezone(s, interviewer, dateString) }));
    } catch {
      return filteredDirect;
    }
  }


  private convertSlotLabelToInterviewerTimezone(slot: Slot, interviewer: Interviewer, dateString: string): string {
    try {
      const interviewerZone = this.getInterviewerIanaZoneFromAPI(interviewer);


      const [startTime, endTime] = slot.label.split('–').map(t => t.trim());


      return `${startTime}–${endTime}`;
    } catch (error) {
      return '';
    }
  }


  private getInterviewerIanaZoneFromAPI(interviewer: any): string {
    if (interviewer.timeZoneName && interviewer.utcOffset && typeof interviewer.utcOffset === 'string') {

      if (interviewer.timeZoneName === 'India Standard Time' && interviewer.utcOffset === '+05:30') {
        return 'Asia/Kolkata';
      } else if (interviewer.timeZoneName === 'Eastern Standard Time' && interviewer.utcOffset === '-05:00') {
        return 'America/New_York';
      } else if (interviewer.timeZoneName === 'Pacific Standard Time' && interviewer.utcOffset === '-08:00') {
        return 'America/Los_Angeles';
      } else if (interviewer.timeZoneName === 'Central European Time' && interviewer.utcOffset === '+01:00') {
        return 'Europe/Paris';
      } else if (interviewer.timeZoneName === 'Gulf Standard Time' && interviewer.utcOffset === '+04:00') {
        return 'Asia/Dubai';
      } else if (interviewer.timeZoneName === 'Greenwich Mean Time' && interviewer.utcOffset === '+00:00') {
        return 'Europe/London';
      }
    }

    return '';
  }




  private convertTimeBetweenZones(time: string, fromZone: string, toZone: string, dateString: string): string {
    try {

      const fullDateTime = `${dateString}T${time}`;
      const sourceDateTime = DateTime.fromISO(fullDateTime, { zone: fromZone });

      if (!sourceDateTime.isValid) {
        return '';
      }


      const targetDateTime = sourceDateTime.setZone(toZone);


      return targetDateTime.toFormat('HH:mm');
    } catch (error) {
      return '';
    }
  }


  private removeDuplicateSlots(slots: Slot[]): Slot[] {
    const seen = new Set<string>();
    return slots.filter(slot => {
      const key = slot.label;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }


  private sortSlotsByTime(slots: Slot[]): Slot[] {
    return slots.sort((a, b) => {
      const timeA = this.getSlotStartMinutes(a.label);
      const timeB = this.getSlotStartMinutes(b.label);
      return timeA - timeB;
    });
  }


  private divideTimeRangeIntoHourlySlots(startTime: string, endTime: string): Slot[] {
    const slots: Slot[] = [];

    try {

      const startParts = startTime.split(':').map(Number);
      const endParts = endTime.split(':').map(Number);

      if (startParts.length < 2 || endParts.length < 2) {

        return [];
      }

      let startHour = startParts[0];
      let startMinute = startParts[1];
      let endHour = endParts[0];
      let endMinute = endParts[1];


      if (endHour < startHour) {
        endHour += 24;
      }


      const roundedStartHour = startMinute > 0 ? startHour + 1 : startHour;


      const roundedEndHour = endMinute > 0 ? endHour + 1 : endHour;


      for (let hour = roundedStartHour; hour < roundedEndHour; hour++) {
        const actualHour = hour % 24;
        const nextHour = (hour + 1) % 24;

        const slotStart = `${String(actualHour).padStart(2, '0')}:00`;
        const slotEnd = `${String(nextHour).padStart(2, '0')}:00`;

        slots.push({
          label: `${slotStart}–${slotEnd}`,
          isPast: false
        });
      }


      if (slots.length === 0) {
        return [];
      }

      return slots;
    } catch (error) {

      return [];
    }
  }


  private getInterviewerTimezone(interviewer: any): string {
    let location = '';
    let timezone = '';

    if (interviewer.userProfiles?.user?.countryID || interviewer.userProfiles?.userDetails?.stateID) {
      if (interviewer.userProfiles?.userDetails?.stateID && interviewer.userProfiles?.user?.countryID) {
        location = `${interviewer.userProfiles.userDetails.stateID}, ${interviewer.userProfiles.user.countryID}`;
      } else if (interviewer.userProfiles?.user?.countryID) {
        location = `${interviewer.userProfiles.user.countryID}`;
      } else if (interviewer.userProfiles?.userDetails?.stateID) {
        location = `${interviewer.userProfiles.userDetails.stateID}`;
      }
    }

    if (interviewer.timeZoneName && interviewer.utcOffset) {
      const ianaTimezone = this.timezoneService.resolveToIana(interviewer.timeZoneName);
      const abbreviation = this.timezoneService.getTimezoneAbbreviation(ianaTimezone);
      timezone = `${abbreviation} (${interviewer.utcOffset})`;
    } else {
      if (interviewer.userProfiles?.user?.countryID) {
        try {
          const countryTimezone = this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID);
          const abbreviation = this.timezoneService.getTimezoneAbbreviation(countryTimezone);
          timezone = abbreviation;
        } catch (error) {
          timezone = '';
        }
      } else {
        timezone = '';
      }
    }

    if (location && timezone) {
      return `${location}; ${timezone}`;
    } else if (location) {
      return location;
    } else {
      return timezone;
    }
  }


  private getInterviewerBadge(interviewer: any): string {
    const badge = interviewer.isExternalInterviewer ? 'Freelance Interviewer' : 'Internal Interviewer';
    return badge;
  }




  private checkForCorruptedTimeData(interviewer: any): boolean {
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


  private fixCorruptedTimeData(interviewer: any): void {
    if (!interviewer.userAvailabilityDayTime) return;

    for (const dayItem of interviewer.userAvailabilityDayTime) {
      if (dayItem.availabilityTimeDTO) {
        for (const slot of dayItem.availabilityTimeDTO) {
          if (String(slot.startTime) === 'Invalid date') {
            slot.startTime = '';
          }
          if (String(slot.endTime) === 'Invalid date') {
            slot.endTime = '';
          }
        }
      }
    }
  }
  private generateHourlySlots(startTime: string, endTime: string, timezone: string): Slot[] {
    const slots: Slot[] = [];
    try {
      if (!startTime || !endTime || startTime === 'Invalid date' || endTime === 'Invalid date') {
        return slots;
      }
      let startMoment = this.parseTime(startTime);
      let endMoment = this.parseTime(endTime);
      if (!startMoment || !endMoment) {
        return slots;
      }
      if (startMoment.isSameOrAfter(endMoment)) {
        return slots;
      }
      const currentSlot = startMoment.clone();
      while (currentSlot.isBefore(endMoment)) {
        const slotStart = currentSlot.format('HH:mm');
        const slotEnd = currentSlot.clone().add(1, 'hour').format('HH:mm');
        if (currentSlot.clone().add(1, 'hour').isAfter(endMoment)) {
          const slotLabel = `${slotStart}–${endMoment.format('HH:mm')}`;
          slots.push({ label: slotLabel, isPast: false });
        } else {
          const slotLabel = `${slotStart}–${slotEnd}`;
          slots.push({ label: slotLabel, isPast: false });
        }
        currentSlot.add(1, 'hour');
      }
    } catch (error) {
      return [];
    }
    return slots;
  }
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
    return null;
  }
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
  private formatTimeWithTimezone(time: string | Date, timezone: string): string {
    if (!time) return '';
    const zone = this.getSelectedDisplayTimezone();
    const anchorDateUtc = this.getUTCDateString(this.getCurrentActiveDate());
    return this.timezoneService.convertUtcClockToZoneTime(String(time), zone, anchorDateUtc, 'HH:mm');
  }
  private normalizeDayName(day: string): string {
    return day.toLowerCase().trim();
  }
  private refreshCurrentInterviewers(): void {
    const filteredInterviewers = this.getFilteredAndSortedInterviewers();
    this.currentInterviewers = filteredInterviewers;
  }
  onSearchTextChange(): void {
    if (this.searchText && this.searchText.trim().length > 0) {
      this.searchInterviewersByAPI(this.searchText.trim());
    } else {
      this.showSearchDropdown = false;
      this.searchResults = [];
      this.noInterviewersFound = false;
    }
  }
  private searchInterviewersByAPI(searchText: string): void {
    if (!this.companyID) {
      return;
    }
    this.isSearching = true;
    this.showSearchDropdown = true;
    this.noInterviewersFound = false;
    this.companyService.getAllInterviewers(this.companyID, searchText).subscribe({
      next: (response: any) => {
        this.isSearching = false;
        if (response && response.data) {
          if (response.data.length === 0 && response.message === "No interviewers found") {
            this.noInterviewersFound = true;
            this.searchResults = [];
          } else {
            this.noInterviewersFound = false;
          this.searchResults = this.processSearchResults(response.data);
          }
        } else {
          this.noInterviewersFound = false;
          this.searchResults = [];
        }
      },
      error: (error) => {
        this.isSearching = false;
        this.noInterviewersFound = false;
        this.searchResults = [];
      }
    });
  }
  private processSearchResults(data: any[]): Interviewer[] {
    return data.map((interviewer: any) => ({
      id: 0,
      name: `${interviewer.firstName || ''} ${interviewer.lastName || ''}`.trim() || '',
      avatar: '',
      timezone: '',
      rate: '',
      score: 0,
      rating: interviewer.rating,
      totalRatingCount: interviewer.totalRatingCount,
      badge: '',
      available: true,
      availableSlots: [],
      matchingSlots: [],
      userProfiles: null,
      hourlyRate: 0,
      isExternalInterviewer: false,
      timeZoneName: '',
      utcOffset: '',
      zoneLabel: '',
      email: interviewer.email
    }));
  }
  onSearchResultSelect(interviewer: Interviewer): void {
    if (!this.companyID || !interviewer.email || !this.jobPostID) {
      return;
    }
    this.companyService.getAvailabilityForInterviewer(
      interviewer.email,
      this.jobPostID,
      this.currentRound
    ).subscribe({
      next: (response: any) => {
        if (response && response.success && response.data) {
          // Validate and correct timezone name and UTC offset
          const correctedTimezone = this.validateAndCorrectTimezoneData(
            response.data.timeZoneName,
            response.data.utcOffset
          );
          
          // Update response data with corrected timezone info
          const correctedData = {
            ...response.data,
            timeZoneName: correctedTimezone.timeZoneName,
            utcOffset: correctedTimezone.utcOffset
          };
          
          const zoneIana = this.resolveInterviewerIanaZone(correctedData);
          const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
          const zoneLabel = this.createLocationAwareZoneLabel(zoneIana, zoneAbbr, correctedData);

          const fullInterviewer = {
            id: correctedData.userProfiles?.userProfileID || 0,
            name: `${correctedData.userProfiles?.user?.firstName || ''} ${correctedData.userProfiles?.user?.lastname || ''}`.trim() || '',
            avatar: correctedData.userProfiles?.user?.resume || '',
            timezone: correctedData.userProfiles?.userDetails?.timezone || '',
            rate: correctedData.hourlyRate !== undefined && correctedData.hourlyRate !== null ? `$${correctedData.hourlyRate}/hr` : '',
            score: correctedData.score || 0,
            rating: correctedData.rating,
            totalRatingCount: correctedData.totalRatingCount,
            badge: correctedData.isExternalInterviewer ? 'Freelance Interviewer' : 'Internal Interviewer',
            available: true,
            availableSlots: [],
            matchingSlots: [],
            userProfiles: correctedData.userProfiles,
            hourlyRate: correctedData.hourlyRate,
            isExternalInterviewer: correctedData.isExternalInterviewer,
            timeZoneName: correctedTimezone.timeZoneName,
            utcOffset: correctedTimezone.utcOffset,
            zoneLabel: zoneLabel,
            userAvailabilityDateTime: correctedData.userAvailabilityDateTime || [],
            userAvailabilityDayTime: correctedData.userAvailabilityDayTime || [],
            isAvailable: true,
            availabilityChecked: true,
            email: interviewer.email
          };
          this.addInterviewerToMainList(fullInterviewer, correctedData);
        } else {
        }
      },
      error: (error) => {
      }
    });
    this.showSearchDropdown = false;
    this.searchText = '';
    this.searchResults = [];
    this.noInterviewersFound = false;
  }
  private highlightInterviewer(email: string): void {
    this.highlightedInterviewerEmail = email;
    setTimeout(() => {
      this.highlightedInterviewerEmail = null;
      this.cdr.detectChanges();
    }, 1000);
  }
  private refreshInterviewerAvailability(interviewer: Interviewer): void {
    if (!this.companyID || !interviewer.email || !this.jobPostID) {
      return;
    }
    this.companyService.getAvailabilityForInterviewer(
      interviewer.email,
      this.jobPostID,
      this.currentRound
    ).subscribe({
      next: (response: any) => {
        if (response && response.success && response.data) {
          // Validate and correct timezone name and UTC offset
          const correctedTimezone = this.validateAndCorrectTimezoneData(
            response.data.timeZoneName,
            response.data.utcOffset
          );
          
          interviewer.userAvailabilityDateTime = response.data.userAvailabilityDateTime || [];
          interviewer.userAvailabilityDayTime = response.data.userAvailabilityDayTime || [];
          interviewer.timeZoneName = correctedTimezone.timeZoneName || interviewer.timeZoneName;
          interviewer.utcOffset = correctedTimezone.utcOffset || interviewer.utcOffset;
          if (correctedTimezone.timeZoneName && correctedTimezone.utcOffset) {
            const zoneIana = this.resolveInterviewerIanaZone(response.data);
            const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
            interviewer.zoneLabel = this.createLocationAwareZoneLabel(zoneIana, zoneAbbr, response.data);
          }
          const processedSlots = this.processInterviewerSlots(interviewer);
          const matchingSlots = this.findMatchingSlots(processedSlots, interviewer);          
          interviewer.availableSlots = processedSlots;
          interviewer.matchingSlots = matchingSlots;
          interviewer.isAvailable = true;
          interviewer.availabilityChecked = true;          
          this.refreshCurrentInterviewers();
          this.cdr.detectChanges();
        } else {
        }
      },
      error: (error) => {
      }
    });
  }

  private refreshAllInterviewerAvailability(): void {
    this.allInterviewers.forEach(interviewer => {
      if (interviewer.email && !interviewer.isNewlyAddedFromSearch) {
        this.refreshInterviewerAvailability(interviewer);
      }
    });
  }

  private addInterviewerToMainList(interviewer: Interviewer, availabilityData: any): void {
    const existingInterviewerIndex = this.allInterviewers.findIndex(iv => iv.email === interviewer.email);
    if (existingInterviewerIndex !== -1) {
      if (interviewer.email) {
        this.highlightInterviewer(interviewer.email);
      }
      
      const existingInterviewer = this.allInterviewers[existingInterviewerIndex];
      this.allInterviewers.splice(existingInterviewerIndex, 1);
      
      if (availabilityData.timeZoneName) {
        existingInterviewer.timeZoneName = availabilityData.timeZoneName;
      }
      if (availabilityData.utcOffset) {
        existingInterviewer.utcOffset = availabilityData.utcOffset;
      }
      
      if (availabilityData.timeZoneName && availabilityData.utcOffset) {
        const zoneIana = this.resolveInterviewerIanaZone(availabilityData);
        const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
        existingInterviewer.zoneLabel = this.createLocationAwareZoneLabel(zoneIana, zoneAbbr, availabilityData);
      }
      
      existingInterviewer.userAvailabilityDateTime = availabilityData.userAvailabilityDateTime || [];
      existingInterviewer.userAvailabilityDayTime = availabilityData.userAvailabilityDayTime || [];
      
      const processedSlots = this.processInterviewerSlots(existingInterviewer);
      const matchingSlots = this.findMatchingSlots(processedSlots, existingInterviewer);
      
      existingInterviewer.availableSlots = processedSlots;
      existingInterviewer.matchingSlots = matchingSlots;
      existingInterviewer.isAvailable = true;
      existingInterviewer.availabilityChecked = true;
      
      existingInterviewer.isNewlyAddedFromSearch = true;
      this.allInterviewers.unshift(existingInterviewer);
      
      this.refreshCurrentInterviewers();
      this.cdr.detectChanges();
      
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 0);
      return;
    }
    
    const tempInterviewer = {
      ...interviewer,
      userAvailabilityDateTime: availabilityData.userAvailabilityDateTime || [],
      userAvailabilityDayTime: availabilityData.userAvailabilityDayTime || [],
      timeZoneName: availabilityData.timeZoneName || interviewer.timeZoneName,
      utcOffset: availabilityData.utcOffset || interviewer.utcOffset,
      userProfiles: availabilityData.userProfiles || interviewer.userProfiles,
      hourlyRate: availabilityData.hourlyRate || interviewer.hourlyRate,
      isExternalInterviewer: availabilityData.isExternalInterviewer !== undefined ? availabilityData.isExternalInterviewer : interviewer.isExternalInterviewer,
      score: availabilityData.score || interviewer.score,
      rating: availabilityData.rating !== undefined ? availabilityData.rating : interviewer.rating,
      totalRatingCount: availabilityData.totalRatingCount !== undefined ? availabilityData.totalRatingCount : interviewer.totalRatingCount
    };
    
    const processedSlots = this.processInterviewerSlots(tempInterviewer);
    const matchingSlots = this.findMatchingSlots(processedSlots, tempInterviewer);
    
    // Ensure zoneLabel is set with location-aware label if not already set
    let zoneLabel = interviewer.zoneLabel;
    if (availabilityData.timeZoneName && availabilityData.utcOffset) {
      const zoneIana = this.resolveInterviewerIanaZone(availabilityData);
      const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
      zoneLabel = this.createLocationAwareZoneLabel(zoneIana, zoneAbbr, availabilityData);
    }
    
    const processedInterviewer = {
      ...interviewer,
      userAvailabilityDateTime: availabilityData.userAvailabilityDateTime || [],
      userAvailabilityDayTime: availabilityData.userAvailabilityDayTime || [],
      timeZoneName: availabilityData.timeZoneName || interviewer.timeZoneName,
      utcOffset: availabilityData.utcOffset || interviewer.utcOffset,
      zoneLabel: zoneLabel,
      isAvailable: true,
      availabilityChecked: true,
      isNewlyAddedFromSearch: true,
      availableSlots: processedSlots,
      matchingSlots: matchingSlots,
      rating: availabilityData.rating !== undefined ? availabilityData.rating : interviewer.rating,
      totalRatingCount: availabilityData.totalRatingCount !== undefined ? availabilityData.totalRatingCount : interviewer.totalRatingCount
    };
    
    this.allInterviewers.unshift(processedInterviewer);
    this.refreshCurrentInterviewers();
    this.cdr.detectChanges();
    
    if (interviewer.email) {
      this.highlightInterviewer(interviewer.email);
    }
  }
  private formatDateForAPI(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private normalizeDateOnly(dateValue: Date | string | null | undefined): string {
    if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
      return this.formatDateForAPI(dateValue);
    }

    if (typeof dateValue === 'string' && dateValue.trim()) {
      const trimmedDate = dateValue.trim();
      const datePart = trimmedDate.includes('T') ? trimmedDate.split('T')[0] : trimmedDate;

      const parsed = DateTime.fromISO(datePart);
      if (parsed.isValid) {
        return parsed.toFormat('yyyy-LL-dd');
      }

      const fallbackParsed = new Date(trimmedDate);
      if (!isNaN(fallbackParsed.getTime())) {
        return this.formatDateForAPI(fallbackParsed);
      }
    }

    return this.formatDateForAPI(this.getCurrentActiveDate());
  }
  getInitials(name: string): string {
    if (!name) return '';

    const nameParts = name.trim().split(' ');
    if (nameParts.length === 1) {
      return nameParts[0].charAt(0).toUpperCase();
    } else {
      return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
    }
  }


  getInitialsColor(data: any): string {
    const colors = ['#F2D4D4', '#F6EFC6', '#C5EFE9', '#D4D9F2'];


    if (data?.name) {
      let hash = 0;
      for (let i = 0; i < data.name.length; i++) {
        hash = data.name.charCodeAt(i) + ((hash << 5) - hash);
      }
      const index = Math.abs(hash) % colors.length;
      return colors[index];
    }
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[index];
  }

  onSearchInputBlur(): void {
    setTimeout(() => {
      this.showSearchDropdown = false;
      this.noInterviewersFound = false;
    }, 200);
  }

  onMatchingToggleChange(): void {
    this.refreshCurrentInterviewers();
  }

  retryLoadingInterviewers(): void {
    this.getInterviewerData();
  }

  private getCurrentDesignation(): void {
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras?.state) {
      const state = navigation.extras.state as any;
      if (state.currentDesignation) {
        this.candidate.role = state.currentDesignation;
        return;
      }
    }

    const sessionDesignation = sessionStorage.getItem('scheduleCurrentDesignation');
    if (sessionDesignation) {
      this.candidate.role = sessionDesignation;
      return;
    }


    this.route.queryParams.subscribe(params => {
      const currentDesignation = params['currentDesignation'] || params['designation'] || params['role'];
      if (currentDesignation && !this.candidate.role) {
        this.candidate.role = currentDesignation;
      }
    });
  }

  onCandidateSlotClick(index: number, slot: Slot): void {
    if (this.selectedSlotIndex === index) {
      this.selectedSlotIndex = -1;
      this.selectedSlot = null;
      this.selectedCandidateAvailability = null;
      this.selectedCandidateInterviewDate = null;
    } else {
      this.selectedSlotIndex = index;
      this.selectedSlot = slot;
      const dateData = { date: this.formatDateForAPI(this.selectedDateQuick) };
      this.selectCandidateAvailability(dateData, slot);
    }
    this.updateInterviewerMatchingSlots();
  }
  private updateInterviewerMatchingSlots(): void {
    this.allInterviewers.forEach(interviewer => {
      interviewer.matchingSlots = this.findMatchingSlots(interviewer.availableSlots, interviewer);
    });
    // Also update selected freelancers
    this.selectedFreelanceInterviewers.forEach(interviewer => {
      interviewer.matchingSlots = this.findMatchingSlots(interviewer.availableSlots, interviewer);
    });
    this.refreshCurrentInterviewers();
    this.cdr.detectChanges();
  }

  isSlotMatching(interviewer: Interviewer, slot: Slot): boolean {
    if (!this.selectedSlot) return false;
    const normalizeLabel = (label: string) => label.replace(/[–—−-]/g, '-').trim();
    const normalizedSlot = normalizeLabel(slot.label);
    
    // Check matchingSlots array first
    if (interviewer.matchingSlots?.length > 0) {
      if (interviewer.matchingSlots.some(s => normalizeLabel(s.label) === normalizedSlot)) {
        return true;
      }
    }
    
    // Fallback to direct comparison
    return normalizedSlot === normalizeLabel(this.selectedSlot.label);
  }

  getSectionHeading(): string {
    if (this.showOnlyMatching) {
      const hasAnyMatches = this.allInterviewers.some(iv =>
        (iv.matchingSlots || iv.availableSlots)?.some(s =>
          this.candidateSlots.some(cs => cs.label === s.label)
        )
      );
      if (hasAnyMatches) {
        return 'Matching Slots';
      }
    }
    return 'Available Interviewers';
  }

  getInterviewerSlotsTitle(interviewer: Interviewer): string {
    if (!this.selectedSlot) return 'Available timeslot';
    const hasMatchingSlot = interviewer.matchingSlots && interviewer.matchingSlots.length > 0;
    if (hasMatchingSlot) {
      return 'Matching Slots';
    }
    return 'Available timeslot';
  }

  getFilteredAndSortedInterviewers(): Interviewer[] {
    let filtered = [...this.allInterviewers];
    if (this.selectedInterviewerType && this.selectedInterviewerType !== 'All Interviewers') {
      const beforeFilter = filtered.length;
      filtered = filtered.filter(iv => iv.badge === this.selectedInterviewerType);
    }
    if (this.selectedRateFilterOption && this.selectedRateFilterOption.value) {
      const beforeFilter = filtered.length;
      filtered = filtered.filter(iv => {
        const hourlyRate = iv.hourlyRate || 0;
        const rateValue = this.selectedRateFilterOption.value;

        switch (rateValue) {
          case '<10':
            return hourlyRate < 10;
          case '10-50':
            return hourlyRate >= 10 && hourlyRate <= 50;
          case '51-100':
            return hourlyRate >= 51 && hourlyRate <= 100;
          case '101-150':
            return hourlyRate >= 101 && hourlyRate <= 150;
          case '>150':
            return hourlyRate > 150;
          default:
            return true;
        }
      });
    }
    if (this.selectedStarRatingFilterOption && this.selectedStarRatingFilterOption.value) {
      const beforeFilter = filtered.length;
      filtered = filtered.filter(iv => {
        const score = iv.score || 0;
        const ratingValue = this.selectedStarRatingFilterOption.value;

        switch (ratingValue) {
          case '1':
            return score === 1;
          case '2':
            return score === 2;
          case '3':
            return score === 3;
          case '4':
            return score === 4;
          case '5':
            return score === 5;
          default:
            return true;
        }
      });
    }


    if (this.showOnlyMatching) {
      filtered = filtered.filter(iv =>
        (iv.matchingSlots || iv.availableSlots)?.some(s =>
          this.candidateSlots.some(cs => cs.label === s.label)
        )
      );
    }


    const getEarliestStartMinutes = (iv: Interviewer): number => {
      const slots = (iv.matchingSlots && iv.matchingSlots.length > 0) ? iv.matchingSlots : iv.availableSlots || [];
      if (!slots || slots.length === 0) return Number.MAX_SAFE_INTEGER;
      const toMin = (label: string): number => {
        const sep = label.includes('–') ? '–' : (label.includes('-') ? '-' : '–');
        const start = (label.split(sep)[0] || '').trim();
        const [hh, mm] = start.split(':').map(n => Number(n || 0));
        return (hh * 60) + mm;
      };
      return Math.min(...slots.map(s => toMin(String(s.label))));
    };
    const hasAnyAvailable = (iv: Interviewer): boolean => (iv.availableSlots && iv.availableSlots.length > 0) || (iv.matchingSlots && iv.matchingSlots.length > 0);
    const candidateSlotLabels = (this.candidateSlots || []).map(cs => String(cs.label));
    const hasAnyCandidateMatch = (iv: Interviewer): boolean => {
      const allSlots = [...(iv.matchingSlots || []), ...(iv.availableSlots || [])];
      if (!allSlots || allSlots.length === 0) return false;
      return allSlots.some(s => candidateSlotLabels.includes(String(s.label)));
    };
    filtered.sort((a, b) => {
      const aIsNewlyAdded = a.isNewlyAddedFromSearch || false;
      const bIsNewlyAdded = b.isNewlyAddedFromSearch || false;
      if (aIsNewlyAdded !== bIsNewlyAdded) return aIsNewlyAdded ? -1 : 1;

      const aHasSel = this.selectedSlot ? (a.matchingSlots && a.matchingSlots.length > 0) : false;
      const bHasSel = this.selectedSlot ? (b.matchingSlots && b.matchingSlots.length > 0) : false;
      if (aHasSel !== bHasSel) return aHasSel ? -1 : 1;

      if (!this.selectedSlot) {
        const aHasCandMatch = hasAnyCandidateMatch(a);
        const bHasCandMatch = hasAnyCandidateMatch(b);
        if (aHasCandMatch !== bHasCandMatch) return aHasCandMatch ? -1 : 1;
      }
      const aAvail = hasAnyAvailable(a);
      const bAvail = hasAnyAvailable(b);
      if (aAvail !== bAvail) return aAvail ? -1 : 1;

      const aMin = getEarliestStartMinutes(a);
      const bMin = getEarliestStartMinutes(b);
      if (aMin !== bMin) return aMin - bMin;
      return (b.score || 0) - (a.score || 0);
    });
    return filtered;
  }
  countMatchingSlots(interviewer: Interviewer): number {
    const allSlots = [...(interviewer.matchingSlots || []), ...(interviewer.availableSlots || [])];
    if (!this.selectedSlot) {
      const matchingCount = allSlots.filter(slot =>
        this.candidateSlots.some(cs => cs.label === slot.label)
      ).length;
      return matchingCount;
    }
    const matchingCount = allSlots.filter(slot =>
      slot.label === this.selectedSlot?.label
    ).length;
    return matchingCount;
  }
  toggleInterviewerSelection(interviewer: Interviewer): void {
    const uniqueIdentifier = this.getInterviewerUniqueIdentifierValue(interviewer);
    const index = this.selectedInterviewers.findIndex(iv => 
      this.getInterviewerUniqueIdentifierValue(iv) === uniqueIdentifier
    );
    const userID = interviewer.userProfiles?.userID || interviewer.id;
    if (index > -1) {
      this.selectedInterviewers.splice(index, 1);
      delete this.interviewerSelections[userID];
      if (interviewer.autoSelectedFromAPI) {
        interviewer.manuallyDeselected = true;
        if (uniqueIdentifier) {
          this.deselectedFreelancerIds.add(uniqueIdentifier);
        }
      }
    } else {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
      
      this.selectedInterviewers.push(interviewer);
      if (interviewer.autoSelectedFromAPI) {
        interviewer.manuallyDeselected = false;
        if (uniqueIdentifier) {
          this.deselectedFreelancerIds.delete(uniqueIdentifier);
        }
      }
      if (this.selectedSlot && interviewer.matchingSlots?.length > 0) {
        const matchingSlot = interviewer.matchingSlots[0];
        this.interviewerSelections[userID] = {
          date: this.formatDateForAPI(this.getCurrentActiveDate()),
          slot: matchingSlot,
          email: interviewer.userProfiles?.user?.email || '',
          hourlyRate: interviewer.hourlyRate || 0
        };
      }
      
      if (this.selectedTimeSlotSecondaryOption?.value && 
          (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)) {
        this.checkModalInterviewerAvailability();
      }
    }
  }

  isInterviewerSelected(interviewer: Interviewer): boolean {
    const uniqueIdentifier = this.getInterviewerUniqueIdentifierValue(interviewer);
    return this.selectedInterviewers.some(iv => 
      this.getInterviewerUniqueIdentifierValue(iv) === uniqueIdentifier
    );
  }

  hasMatchingSlots(interviewer: Interviewer): boolean {
    if (!this.selectedSlot) return false;


    const matchingSlots = interviewer.matchingSlots || [];
    const hasMatches = matchingSlots.length > 0;

    return hasMatches;
  }


  shouldShowNoMatchingMessage(interviewer: Interviewer): boolean {
    if (!this.selectedSlot) return false;


    const matchingSlots = interviewer.matchingSlots || [];
    const hasMatches = matchingSlots.length > 0;



    return !hasMatches;
  }


  hasAnyInterviewersWithoutMatchingSlots(): boolean {
    if (!this.selectedSlot || !this.currentInterviewers || this.currentInterviewers.length === 0) {
      return false;
    }


    const hasAnyWithoutMatches = this.currentInterviewers.some(interviewer => {
      const matchingSlots = interviewer.matchingSlots || [];
      return matchingSlots.length === 0;
    });



    return hasAnyWithoutMatches;
  }

  getSelectedInterviewersCount(): number {
    return this.selectedInterviewers.length;
  }

  getTotalParticipantsCount(): number {
    return this.selectedInterviewers.length + this.clientInterviewers.length;
  }


  getCustomParticipantsCount(): number {
    return (this.customPick?.length || 0) + (this.clientInterviewers?.length || 0);
  }

  getScheduleButtonMessage(): string {
    const total = this.activeTab === 'quick'
      ? this.selectedInterviewers.length
      : this.getCustomParticipantsCount();
    const hasRegular = this.activeTab === 'quick'
      ? (this.selectedInterviewers.length > 0)
      : ((this.customPick?.length || 0) > 0);
    const hasClients = (this.clientInterviewers?.length || 0) > 0 || (this.addedClients?.length || 0) > 0;
    if (!hasRegular && hasClients) {
      return 'You added a client interviewer; please add at least one Internal/External interviewer to continue.';
    }
    if (total === 0) {
      return 'Select participants to schedule interview';
    } else if (total > 3) {
      return `Remove ${total - 3} participant${total - 3 !== 1 ? 's' : ''} to schedule interview`;
    }
    return '';
  }

  proceedWithSelectedInterviewers(): void {
    const participantCount = this.selectedInterviewers.length;

    if (participantCount === 0) {
      return;
    }

    if (this.selectedSlot) {
      this.modalType = 'interview-preview';
    } else {
      this.modalType = 'add-time-slot';
    }

    this.syncModalDateWithActiveDate();
    this.showModal = true;
    this.lockBodyScroll();

    this.closeClientInterviewerForm();

    if (this.modalType === 'add-time-slot') {
      this.selectedInterviewers.forEach(interviewer => {
        interviewer.isAvailable = undefined;
        interviewer.availabilityChecked = false;
      });      
      this.updateModalTimes();

      this.restoreStartEndTimeSelectionsIfNeeded();
      
      this.restoreTimezoneSelectionIfNeeded();
      
      const hasTimeSlot = this.selectedTimeSlotSecondaryOption?.value || 
                         (this.selectedStartTimeOption && this.selectedEndTimeOption);
      const hasTimezone = this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary;
      
      if (hasTimeSlot && hasTimezone && this.selectedInterviewers.length > 0) {
        if (!this.selectedTimeSlotSecondaryOption?.value && this.selectedStartTimeOption && this.selectedEndTimeOption) {
          this.updateSelectedTimeSlotFromStartEnd();
        }
        
        this.checkModalInterviewerAvailability();
      }
    } else if (this.modalType === 'interview-preview') {
      this.updateModalInterviewerDisplays();
      this.checkModalInterviewerAvailabilityOnOpen();
    }
    
    setTimeout(() => {
      this.cdr.detectChanges();
    }, 0);
  }


  openClientInterviewerModal(): void {
    if (this.showModal) {
      const modalCount = (this.selectedInterviewers?.length || 0) + (this.modalClientInterviewers?.length || 0);
      if (modalCount >= 3) return;
    } else {
      if (this.getCustomParticipantsCount() >= 3) return;
    }
    if (this.showModal) {
      this.showModalClientInterviewerForm = true;
    } else {
      this.showClientInterviewerForm = true;
    }
    this.resetClientInterviewerForm();
  }

  closeClientInterviewerForm(): void {
    this.showClientInterviewerForm = false;
    this.showModalClientInterviewerForm = false;
    this.resetClientInterviewerForm();
  }

  resetClientInterviewerForm(): void {
    this.clientInterviewerForm = {
      name: '',
      email: '',
      timezone: ''
    };
    this.clientInterviewerErrors = {
      name: false,
      email: false,
      timezone: false
    };
  }

  validateClientInterviewerForm(): boolean {
    let isValid = true;

    if (!this.clientInterviewerForm.name.trim()) {
      this.clientInterviewerErrors.name = true;
      isValid = false;
    } else {
      this.clientInterviewerErrors.name = false;
    }

    if (!this.clientInterviewerForm.email.trim() || !this.isValidEmail(this.clientInterviewerForm.email)) {
      this.clientInterviewerErrors.email = true;
      isValid = false;
    } else {
      this.clientInterviewerErrors.email = false;
    }

    if (!this.clientInterviewerForm.timezone) {
      this.clientInterviewerErrors.timezone = true;
      isValid = false;
    } else {
      this.clientInterviewerErrors.timezone = false;
    }

    return isValid;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  addClientInterviewer(): void {
    if (this.validateClientInterviewerForm()) {
      const newClientInterviewer = {
        id: Date.now(),
        name: this.clientInterviewerForm.name.trim(),
        email: this.clientInterviewerForm.email.trim(),
        timezone: this.clientInterviewerForm.timezone,
        type: 'Client Interviewer',
        avatar: '',
        zoneLabel: this.clientInterviewerForm.timezone ? `${this.clientInterviewerForm.timezone} (${this.timezoneService.getTimezoneAbbreviation(this.timezoneService.resolveToIana(this.clientInterviewerForm.timezone))})` : ''
      };
      if (this.showModal) {
        this.modalClientInterviewers.push(newClientInterviewer);
        this.updateModalInterviewerDisplays();
      } else {
        this.clientInterviewers.push(newClientInterviewer);
        if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
          this.updateTab2ParticipantDisplays();
        }
      }
      this.closeClientInterviewerForm();
    }
  }

  removeClientInterviewer(id: number): void {
    this.clientInterviewers = this.clientInterviewers.filter(ci => ci.id !== id);
    this.modalClientInterviewers = this.modalClientInterviewers.filter(ci => ci.id !== id);
  }

  trackByInterviewer(index: number, interviewer: Interviewer): string {
    return interviewer.email || (interviewer.name + interviewer.badge + index);
  }
  toggleSlotExpansion(interviewer: Interviewer): void {
    if (interviewer.email) {
      this.expandedInterviewers[interviewer.email] = !this.expandedInterviewers[interviewer.email];
    }
  }

  isInterviewerExpanded(interviewer: Interviewer): boolean {
    return interviewer.email ? this.expandedInterviewers[interviewer.email] || false : false;
  }

  getVisibleSlots(interviewer: Interviewer): any[] {
    const slots = (interviewer.matchingSlots?.length ? interviewer.matchingSlots : interviewer.availableSlots) || [];
    const isExpanded = this.isInterviewerExpanded(interviewer);
    
    if (isExpanded || slots.length <= this.maxVisibleSlots) {
      return slots;
    }
    
    return slots.slice(0, this.maxVisibleSlots);
  }

  hasMoreSlots(interviewer: Interviewer): boolean {
    const slots = (interviewer.matchingSlots?.length ? interviewer.matchingSlots : interviewer.availableSlots) || [];
    return slots.length > this.maxVisibleSlots;
  }

  getRemainingSlotsCount(interviewer: Interviewer): number {
    const slots = (interviewer.matchingSlots?.length ? interviewer.matchingSlots : interviewer.availableSlots) || [];
    return Math.max(0, slots.length - this.maxVisibleSlots);
  }
  onInterviewerTypeChange(selectedOption: any): void {
    this.selectedInterviewerTypeOption = selectedOption;
    this.selectedInterviewerType = selectedOption.value;
    this.refreshCurrentInterviewers();
  }


  onRateFilterChange(selectedOption: any): void {
    this.selectedRateFilterOption = selectedOption;
    this.refreshCurrentInterviewers();
  }


  onStarRatingFilterChange(selectedOption: any): void {
    this.selectedStarRatingFilterOption = selectedOption;
    this.refreshCurrentInterviewers();
  }
  onTimeSlotMainChange(selectedOption: any): void {
    this.selectedTimeSlotMainOption = selectedOption;
    this.requiredSlotMain = selectedOption.value;    
    this.updateMainTimes();    
    this.recalculateAllDisplaySlots();
    if (this.customPick.length > 0) {
      if (this.selectedTimezoneMainOption?.value || this.selectedTzMain) {
        this.checkInterviewerAvailability();
      } else {
        this.showAvailabilityValidationError();
      }
    }
  }
  onTimezoneMainChange(selectedOption: any): void {
    this.selectedTimezoneMainOption = selectedOption;
    this.selectedTzMain = selectedOption.value;    
    this.updateMainTimes();    
    this.recalculateAllDisplaySlots();
    if (this.customPick.length > 0) {
      if (this.selectedTimeSlotMainOption?.value) {
        this.checkInterviewerAvailability();
      } else {
        this.showAvailabilityValidationError();
      }
    }
  }
  onTimeSlotSecondaryChange(selectedOption: any): void {
    this.selectedTimeSlotSecondaryOption = selectedOption;
    this.requiredSlotSecondary = selectedOption.value;
    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
    });
    this.updateModalTimes();
    if (this.selectedInterviewers.length > 0) {
      if (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary) {
        this.checkModalInterviewerAvailability();
      } else {
        this.validateModalFields();
        this.validateEndTimeAfterStartTimeChange();
      }
    }
  }

  onStartTimeChange(selectedValue: any): void {
    this.selectedStartTimeValue = selectedValue;
    this.selectedStartTimeOption = this.startTimeOptions.find(option => option.value === selectedValue) || null;
    this.validationErrors.startTime = false;
    this.updateEndTimeOptions();
    this.updateSelectedTimeSlotFromStartEnd();
    this.validateEndTimeAfterStartTimeChange();
    
    this.cdr.detectChanges();
  }
  private validateEndTimeAfterStartTimeChange(): void {
    if (this.selectedStartTimeOption && !this.selectedEndTimeOption) {
      this.validationErrors.endTime = true;
    } else if (this.selectedEndTimeOption) {
      this.validationErrors.endTime = false;
    }
  }

  onEndTimeChange(selectedValue: any): void {
    this.selectedEndTimeValue = selectedValue;
    this.selectedEndTimeOption = this.endTimeOptions.find(option => option.value === selectedValue) || null;
    this.validationErrors.endTime = false;
    this.updateSelectedTimeSlotFromStartEnd();
    this.cdr.detectChanges();
  }

  private updateEndTimeOptions(): void {
    if (!this.selectedStartTimeOption) {
      this.endTimeOptions = [...this.startTimeOptions];
      const hasUpperBound = this.endTimeOptions.some(option => option.hour === 22 && option.minute === 0);
      if (!hasUpperBound) {
        this.endTimeOptions.push({
          label: '22:00',
          value: '22:00',
          hour: 22,
          minute: 0
        });
      }
      return;
    }
    const startHour = this.selectedStartTimeOption.hour;
    const startMinute = this.selectedStartTimeOption.minute;
    this.endTimeOptions = this.startTimeOptions.filter(option => {
      if (option.hour > startHour) return true;
      if (option.hour === startHour && option.minute > startMinute) return true;
      return false;
    });
    const hasUpperBound = this.endTimeOptions.some(option => option.hour === 22 && option.minute === 0);
    if (!hasUpperBound && (startHour < 22 || (startHour === 21 && startMinute < 60))) {
      this.endTimeOptions.push({
        label: '22:00',
        value: '22:00',
        hour: 22,
        minute: 0
      });
    }
    if (this.selectedEndTimeOption) {
      const isValid = this.endTimeOptions.some(option => 
        option.value === this.selectedEndTimeOption.value
      );
      if (!isValid) {
        this.selectedEndTimeOption = null;
        this.selectedEndTimeValue = null;
      }
    }
    
    this.cdr.detectChanges();
  }

  private updateSelectedTimeSlotFromStartEnd(): void {
    if (this.selectedStartTimeOption && this.selectedEndTimeOption) {
      const timeSlot = `${this.selectedStartTimeOption.value}–${this.selectedEndTimeOption.value}`;
      this.selectedTimeSlotSecondaryOption = {
        label: timeSlot,
        value: timeSlot,
        hour: this.selectedStartTimeOption.hour
      };
      this.requiredSlotSecondary = timeSlot;
      this.selectedInterviewers.forEach(interviewer => {
        interviewer.isAvailable = undefined;
        interviewer.availabilityChecked = false;
      });
      this.updateModalTimes();      
      if (this.selectedInterviewers.length > 0) {
        if (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary) {
          this.checkModalInterviewerAvailability();
        } else {
          this.showModalAvailabilityValidationError();
        }
      }
    } else {
      this.selectedTimeSlotSecondaryOption = null;
      this.requiredSlotSecondary = '';
    }
  }

  onTimezoneSecondaryChange(selectedValue: any): void {
    this.selectedTimezoneSecondaryValue = selectedValue;
    this.selectedTimezoneSecondaryOption = this.timezoneOptions.find(option => option.value === selectedValue) || null;
    this.selectedTzSecondary = selectedValue;
    this.validationErrors.timezone = false;
    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
    });
    this.updateModalTimes();
    if (this.selectedInterviewers.length > 0) {
      if (this.selectedTimeSlotSecondaryOption?.value) {
        this.checkModalInterviewerAvailability();
      } else {
        this.validateModalFields();
        this.validateEndTimeAfterStartTimeChange();
      }
    }
    
    this.cdr.detectChanges();
  }
  onModalTimezoneChange(selectedOption: any): void {
    this.selectedModalTimezoneOption = selectedOption;
    this.clientInterviewerForm.timezone = selectedOption.value;
    if (this.clientInterviewerErrors.timezone) {
      this.clientInterviewerErrors.timezone = false;
    }
    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.updateTab2ParticipantDisplays();
    }
  }
  setActiveTab(tabName: string): void {
    this.activeTab = tabName;
    if (tabName === 'quick') {
      this.quickScheduleEnabled = true;
      this.customScheduleEnabled = false;
      this.quickScheduleExpanded = true;
      this.customScheduleExpanded = false;
      this.getCandidateAvailability();
      if (this.jobPostID && this.companyID) {
        this.getInterviewerData();
      }
      this.rebuildTimeSlotOptionLabels();
    } else {
      this.quickScheduleEnabled = false;
      this.customScheduleEnabled = true;
      this.quickScheduleExpanded = false;
      this.customScheduleExpanded = true;
      this.getCandidateAvailability();
      if (this.jobPostID && this.companyID) {
        this.getInterviewerData();
      }
      this.rebuildTimeSlotOptionLabels();
      if (this.customPick.length > 0) {
        this.checkMainTabInterviewerAvailabilityOnDemand();
      }
    }
    this.persistSelectedDates();
  }
  goBack(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.clearPersistedDates();
    try {
      this.location.back();
      return;
    } catch { }
    this.router.navigate(['/company/jobs']);
  }
  onDateSelectedQuick(event: any): void {
    this.selectedDateQuick = event;    
    this.selectedModalDate = event;
    this.selectedSlotIndex = -1;
    this.selectedSlot = null;
    this.initializeStartEndTimeOptions();
    this.getCandidateAvailability(); 
    if (this.jobPostID && this.companyID) {
      this.getInterviewerData(); 
    }
    this.rebuildTimeSlotOptionLabels();
    this.updateTab2ParticipantDisplays(); 
    this.recalculateAllDisplaySlots(); 
    this.resetInterviewerAvailabilityStatus();
    this.checkMainTabInterviewerAvailabilityOnDemand();
        if (this.selectedTimeSlotSecondaryOption?.value && 
        (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary) &&
        this.selectedInterviewers.length > 0) {
      this.checkModalInterviewerAvailability();
    }
    
    this.updateMainTimes(); 
    this.updateModalTimes(); 

    this.persistSelectedDates();
  }
  onDateSelectedCustom(event: any): void {
    this.selectedDateCustom = event;
    this.selectedModalDate = event;
    this.selectedSlotIndex = -1;
    this.selectedSlot = null;
    this.initializeStartEndTimeOptions();
    this.getCandidateAvailability();
    if (this.jobPostID && this.companyID) {
      this.getInterviewerData();
    }
    this.rebuildTimeSlotOptionLabels();
    this.updateTab2ParticipantDisplays();
    this.recalculateAllDisplaySlots();
    this.resetInterviewerAvailabilityStatus();
    this.checkMainTabInterviewerAvailabilityOnDemand();
    this.updateMainTimes();
    this.updateModalTimes();
    this.persistSelectedDates();
  }
  private persistSelectedDates(): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('selectedDateQuick', this.selectedDateQuick.toISOString());
      sessionStorage.setItem('selectedDateCustom', this.selectedDateCustom.toISOString());
      sessionStorage.setItem('activeTab', this.activeTab);
    }
  }
  private syncModalDateWithActiveDate(): void {
    const activeDate = this.getCurrentActiveDate();
    this.selectedModalDate = activeDate instanceof Date ? new Date(activeDate) : new Date();
  }
  onModalDateChange(event: any): void {
    const pickedDate = event instanceof Date ? event : new Date(event);
    if (!pickedDate || isNaN(pickedDate.getTime())) {
      return;
    }
    this.selectedModalDate = pickedDate;
    if (this.activeTab === 'quick') {
      this.onDateSelectedQuick(pickedDate);
      return;
    }
    this.onDateSelectedCustom(pickedDate);
  }
  private getCurrentActiveDate(): Date {
    if (this.activeTab === 'quick') {
      return this.selectedDateQuick;
    } else if (this.activeTab === 'custom') {
      return this.selectedDateCustom;
    }
    return new Date();
  }
  private getCandidateAvailability(): void {
    const userID = this.route.snapshot.queryParams['userID'];
    if (userID) {
      const currentDate = this.getCurrentActiveDate();
      this.candidateService.getCandidateAvailabilityV2(userID, this.getUTCDateString(currentDate)).subscribe({
        next: (response: CandidateAvailabilityResponse) => {
          if (response.success && response.data) {
            this.updateCandidateData(response.data);
          }
          this.setLoadingState('candidateData', true);
        },
        error: (error) => {
          this.setLoadingState('candidateData', true);
        }
      });
    } else {
      this.setLoadingState('candidateData', true);
    }
  }

  private updateCandidateData(data: any): void {
   
    this.selectedCandidateDetails = {
      ...this.selectedCandidateDetails,
      ...data,
      userID: data.userProfiles?.user?.userID || this.userID,
      user: data.userProfiles?.user || this.selectedCandidateDetails?.user
    };
    if (data.userProfiles?.user) {
      const user = data.userProfiles.user;
    
      this.candidate.name = `${user.firstName} ${user.lastname}`.trim();
      this.candidate.countryID = user.countryID;      
      this.candidate.timeZoneName = data.timeZoneName || '';
      this.candidate.utcOffset = data.utcOffset || '';
      this.candidate.timezone = this.getTimezoneDisplay(user.countryID);
      this.candidate.avatarUrl = user.profilePhoto || '';
      
      
      try {
        if (user.profilePhoto) {
          this.commonService.getFiles(user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const resolvedUrl = URL.createObjectURL(res);
              this.candidate.avatarUrl = resolvedUrl;
            },
            error: (error: any) => {

            }
          });
        }
      } catch (error) {

      }
    }

    if (data.userProfiles?.userDetails) {
      const userDetails = data.userProfiles.userDetails;
      this.candidate.stateID = userDetails.stateID;
    }
    if (data.userAvailabilityDateTime && data.userAvailabilityDateTime.length > 0) {
      this.updateCandidateSlotsFromDateTime(data.userAvailabilityDateTime);
    } else {
      this.updateCandidateSlots(data.userAvailabilityDayTime);
    }
  }
  private updateCandidateSlotsFromDateTime(dateTimeData: any[]): void {
    if (!dateTimeData || dateTimeData.length === 0) {
      this.candidateSlots = [];
      return;
    }

    const candidateOffset = this.getCandidateOffset();
    const displayOffset = this.getDisplayOffset();
    const slots: Slot[] = [];
    dateTimeData.forEach((entry: any) => {
      const ranges = Array.isArray(entry?.availabilityTimeDTO) && entry.availabilityTimeDTO.length > 0
        ? entry.availabilityTimeDTO
        : [];

      ranges.forEach((r: any) => {
        if (!r?.startTime || !r?.endTime) return;

        try {
          const targetOffset = this.activeTab === 'quick' ? candidateOffset : displayOffset;
          const startLabel = this.convertTimeWithOffset(String(r.startTime), '+00:00', targetOffset);
          const endLabel = this.convertTimeWithOffset(String(r.endTime), '+00:00', targetOffset);
          if (r.startTime === "16:30:00") {
            const manualTest = this.convertTimeWithOffset("16:30:00", "+00:00", "+05:30");
          }

          slots.push({ label: `${startLabel}–${endLabel}`, isPast: false });
        } catch (error) {
        }
      });
    });

    const unique = this.removeDuplicateSlots(slots);
    const filteredSlots = this.filterCandidatePastTimeSlots(unique);
    this.candidateSlots = this.sortSlotsByTime(filteredSlots);
  }
  private filterPastTimeSlots(slots: Slot[]): Slot[] {
    if (this.activeTab === 'quick') {
      return this.filterPastTimeSlotsByTimezone(slots);
    }
    return this.filterPastTimeSlotsByLocalTime(slots);
  }

  private filterCandidatePastTimeSlots(slots: Slot[]): Slot[] {
    if (!this.candidate.timezone) {
      return slots.map(slot => ({ ...slot, isPast: false }));
    }
    try {
      const selectedDate = this.getCurrentActiveDate();
      const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
      if (!candidateZone || candidateZone === 'UTC') {
        return this.filterPastTimeSlotsByLocalTime(slots);
      }
      const now = DateTime.now().setZone(candidateZone);
      const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(candidateZone);
      const isToday = selectedDateInTz.hasSame(now, 'day');
      if (!isToday) {
        return slots.map(slot => ({ ...slot, isPast: false }));
      }
      const currentTimeInTz = now.hour * 60 + now.minute;
      slots.forEach((slot, index) => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
      });
      const filteredSlots = slots.filter(slot => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
        if (!isFuture) {
        }
        return isFuture;
      });
      return filteredSlots.map(slot => ({ ...slot, isPast: false }));
    } catch (error) {
      return this.filterPastTimeSlotsByLocalTime(slots);
    }
  }
  private filterInterviewerPastTimeSlots(slots: Slot[], interviewer: Interviewer): Slot[] {
    let interviewerZone: string;
    
    if (interviewer.timeZoneName) {
      interviewerZone = this.timezoneService.resolveToIana(interviewer.timeZoneName);
      if (interviewerZone && interviewerZone !== 'UTC') {
      } else {
        interviewerZone = '';
      }
    } else {
      if (interviewer.userProfiles?.user?.countryID) {
        try {
          interviewerZone = this.timezoneService.resolveToIana(
            this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID)
          );
        } catch (error) {
          interviewerZone = '';
        }
      } else {
        interviewerZone = '';
      }
    }

    if (!interviewerZone) {
      return slots.map(slot => ({ ...slot, isPast: false }));
    }

    try {
      const selectedDate = this.getCurrentActiveDate();
      const now = DateTime.now().setZone(interviewerZone);
      const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(interviewerZone);

      const isToday = selectedDateInTz.hasSame(now, 'day');

      if (!isToday) {
        return slots.map(slot => ({ ...slot, isPast: false }));
      }
      const currentTimeInTz = now.hour * 60 + now.minute;
      slots.forEach((slot, index) => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
      });
      const filteredSlots = slots.filter(slot => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
        if (!isFuture) {
        }
        return isFuture;
      });
      return filteredSlots.map(slot => ({ ...slot, isPast: false }));
    } catch (error) {
      return this.filterPastTimeSlotsByLocalTime(slots);
    }
  }
  private filterPastTimeSlotsByTimezone(slots: Slot[]): Slot[] {
    const selectedTimezone = this.getSelectedDisplayTimezone();
    if (!selectedTimezone) {
      return slots.map(slot => ({ ...slot, isPast: false }));
    }
    try {
      const selectedDate = this.getCurrentActiveDate();
      const now = DateTime.now().setZone(selectedTimezone);
      const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(selectedTimezone);
      const isToday = selectedDateInTz.hasSame(now, 'day');
      if (!isToday) {
        return slots.map(slot => ({ ...slot, isPast: false }));
      }
      const currentTimeInTz = now.hour * 60 + now.minute;
      return slots.filter(slot => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        return slotStartMinutes > currentTimeInTz;
      }).map(slot => ({ ...slot, isPast: false }));
    } catch (error) {
      return this.filterPastTimeSlotsByLocalTime(slots);
    }
  }
  private filterPastTimeSlotsByLocalTime(slots: Slot[]): Slot[] {
    const selectedDate = this.getCurrentActiveDate();
    const today = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();

    if (!isToday) {
      return slots.map(slot => ({ ...slot, isPast: false }));
    }
    const currentTime = today.getHours() * 60 + today.getMinutes();
    return slots.filter(slot => {
      const slotStartMinutes = this.getSlotStartMinutes(slot.label);
      return slotStartMinutes > currentTime;
    }).map(slot => ({ ...slot, isPast: false }));
  }
  private getSlotStartMinutes(slotLabel: string): number {
    if (!slotLabel) return 0;
    const sep = slotLabel.includes('–') ? '–' : (slotLabel.includes('-') ? '-' : '–');
    const parts = slotLabel.split(sep).map(p => p.trim());
    const start = parts[0] || '00:00';
    const hm = start.split(':');
    const h = Number(hm[0] || 0);
    const m = Number(hm[1] || 0);
    return h * 60 + m;
  }
  private updateCandidateSlots(availabilityData: UserAvailabilityDayTime[]): void {
    if (!availabilityData || availabilityData.length === 0) {

      this.candidateSlots = [];
      return;
    }
    this.candidateSlots = this.generateTimeSlotsForSelectedDate(availabilityData);
    this.convertCandidateSlotsToDisplayTimezone();
    this.candidateSlots = this.sortSlotsByTime(this.candidateSlots);
    this.candidateSlots = this.filterCandidatePastTimeSlots(this.candidateSlots);
    if (this.candidateSlots.length === 0) {
      const selectedDay = this.getCurrentActiveDate().toLocaleDateString('en-US', { weekday: 'long' });
    }
  }
  private generateTimeSlots(availabilityData: UserAvailabilityDayTime[]): Slot[] {
    const slots: Slot[] = [];

    availabilityData.forEach(dayData => {
      if (dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
        dayData.availabilityTimeDTO.forEach(timeRange => {
          const daySlots = this.generateSlotsForTimeRange(
            timeRange.startTime,
            timeRange.endTime,
            dayData.day
          );
          slots.push(...daySlots);
        });
      }
    });
    return slots;
  }
  private generateTimeSlotsForSelectedDate(availabilityData: UserAvailabilityDayTime[]): Slot[] {
    const slots: Slot[] = [];
    const selectedDay = this.getCurrentActiveDate().toLocaleDateString('en-US', { weekday: 'long' });
    const dayData = availabilityData.find(day => day.day === selectedDay);

    if (dayData && dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
      const candidateOffset = this.getCandidateOffset();
      const displayOffset = this.getDisplayOffset();
      dayData.availabilityTimeDTO.forEach(timeRange => {
        try {
          const startInDisplayZone = this.convertTimeWithOffset(timeRange.startTime, candidateOffset, displayOffset);
          const endInDisplayZone = this.convertTimeWithOffset(timeRange.endTime, candidateOffset, displayOffset);
          const daySlots = this.divideTimeRangeIntoHourlySlots(startInDisplayZone, endInDisplayZone);
          slots.push(...daySlots);
        } catch (error) {
          const daySlots = this.generateSlotsForTimeRange(
            timeRange.startTime,
            timeRange.endTime,
            selectedDay
          );
          slots.push(...daySlots);
        }
      });
    }
    if (slots.length === 0) {
      return [];
    }
    return slots;
  }
  private generateSlotsForTimeRange(startTime: string, endTime: string, day: string): Slot[] {
    const slots: Slot[] = [];
    const start = this.parseTimeString(startTime);
    const end = this.parseTimeString(endTime);
    if (!start || !end) {
      return slots;
    }
    let currentTime = { ...start };
    let slotCount = 0;
    const maxSlots = 24;
    while (this.isTimeLessThan(currentTime, end) && slotCount < maxSlots) {
      const slotEndTime = this.addHours(currentTime, 1);
      if (this.isTimeLessThan(slotEndTime, end) || this.isTimeEqual(slotEndTime, end)) {
        const slotLabel = this.formatTimeSlot(currentTime, slotEndTime, day);
        slots.push({ label: slotLabel, isPast: false });
      }
      currentTime = slotEndTime;
      slotCount++;
    }
    return slots;
  }
  private parseTimeString(timeStr: string): { hours: number; minutes: number } | null {
    if (!timeStr) return null;
    const parts = timeStr.split(':');
    if (parts.length < 2) return null;
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return null;
    }
    return { hours, minutes };
  }
  private addHours(time: { hours: number; minutes: number }, hoursToAdd: number): { hours: number; minutes: number } {
    let newHours = time.hours + hoursToAdd;
    if (newHours >= 24) {
      newHours = newHours % 24;
    }
    return { hours: newHours, minutes: time.minutes };
  }
  private isTimeLessThan(time1: { hours: number; minutes: number }, time2: { hours: number; minutes: number }): boolean {
    if (time1.hours !== time2.hours) {
      return time1.hours < time2.hours;
    }
    return time1.minutes < time2.minutes;
  }
  private isTimeEqual(time1: { hours: number; minutes: number }, time2: { hours: number; minutes: number }): boolean {
    return time1.hours === time2.hours && time1.minutes === time2.minutes;
  }
  private formatTimeSlot(start: { hours: number; minutes: number }, end: { hours: number; minutes: number }, day: string): string {
    const utcLabel = `${this.formatTime(start)}–${this.formatTime(end)}`;
    const zone = this.getSelectedDisplayTimezone();
    const anchorDateUtc = this.getUTCDateString(this.getCurrentActiveDate());
    return this.mapUtcLabelToZone(utcLabel, zone, anchorDateUtc);
  }
  private formatTime(time: { hours: number; minutes: number }): string {
    const hours = String(time.hours).padStart(2, '0');
    const minutes = String(time.minutes).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
  private getUTCDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T00:00:00Z`;
  }
  private getUTCEndDateString(date: Date): string {
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    const year = nextDay.getFullYear();
    const month = String(nextDay.getMonth() + 1).padStart(2, '0');
    const day = String(nextDay.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T00:00:00Z`;
  }
  private mapUtcLabelToZone(label: string, zone: string, anchorDateUtc: string): string {
    try {
      const sep = label.includes('–') ? '–' : (label.includes('-') ? '-' : '–');
      const parts = label.split(sep).map(p => p.trim());
      if (parts.length !== 2) return label;
      const [start, end] = parts;
      const startLabel = this.timezoneService.convertUtcClockToZoneTime(start, zone, anchorDateUtc, 'HH:mm');
      const endLabel = this.timezoneService.convertUtcClockToZoneTime(end, zone, anchorDateUtc, 'HH:mm');
      return `${startLabel}–${endLabel}`;
    } catch {
      return '';
    }
  }

  private applyDisplayTimezoneToCandidateSlots(): void {
    const zone = this.getSelectedDisplayTimezone();
    const anchor = this.getUTCDateString(this.getCurrentActiveDate());
    this.candidateSlots = (this.candidateSlots || []).map(s => ({
      label: this.mapUtcLabelToZone(String(s.label), zone, anchor)
    }));
  }

  private recalculateAllDisplaySlots(): void {
    const candidateData = this.selectedCandidateDetails as any;
    if (candidateData?.userAvailabilityDateTime && candidateData.userAvailabilityDateTime.length > 0) {
      this.updateCandidateSlotsFromDateTime(candidateData.userAvailabilityDateTime);
    } else if (candidateData?.userAvailabilityDayTime) {
      this.updateCandidateSlots(candidateData.userAvailabilityDayTime);
    }
    if (this.allInterviewers && this.allInterviewers.length > 0) {
      this.allInterviewers = this.allInterviewers.map((iv: any) => {
        const processedSlots = this.processInterviewerSlots(iv);
        const matchingSlots = this.findMatchingSlots(processedSlots, iv);
        return { ...iv, availableSlots: processedSlots, matchingSlots };
      });
      this.refreshCurrentInterviewers();
    }
    if (!(this.showModal && this.modalType === 'add-time-slot')) {
      this.rebuildTimeSlotOptionLabels();
    }
    this.updateTab2ParticipantDisplays();
  }
  private rebuildTimeSlotOptionLabels(): void {
    let updatedOptions = (this.originalTimeSlotOptions || []).map((opt) => {
      const startHour = opt.hour;
      const endHour = (opt.hour + 1) % 24;
      const start = String(startHour).padStart(2, '0') + ':00';
      const end = String(endHour).padStart(2, '0') + ':00';
      return { ...opt, label: `${start}–${end}` };
    });
    const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
    if (this.activeTab === 'quick') {
      const selectedTimezone = this.getSelectedDisplayTimezone();
      if (selectedTimezone && selectedTimezone !== 'UTC') {
        try {
          const now = DateTime.now().setZone(selectedTimezone);
          const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(selectedTimezone);
          const isToday = selectedDateInTz.hasSame(now, 'day');
          if (isToday) {
            const currentHourInTz = now.hour;
            updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHourInTz);
          }
        } catch (error) {
          const today = new Date();
          const isToday = selectedDate.toDateString() === today.toDateString();
          if (isToday) {
            const currentHour = today.getHours();
            updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
          }
        }
      } else {

        const today = new Date();
        const isToday = selectedDate.toDateString() === today.toDateString();
        if (isToday) {
          const currentHour = today.getHours();
          updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
        }
      }
    } else {
      const today = new Date();
      const isToday = selectedDate.toDateString() === today.toDateString();
      if (isToday) {
        const currentHour = today.getHours();
        updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
      }
    }
    this.timeSlotOptions = updatedOptions;
    if (this.selectedTimeSlotMainOption?.value) {
      const updated = this.timeSlotOptions.find(o => o.value === this.selectedTimeSlotMainOption.value);
      if (updated) {
        this.selectedTimeSlotMainOption = updated;
      } else {
        this.selectedTimeSlotMainOption = null;
        this.requiredSlotMain = '';
      }
    }
    if (this.selectedTimeSlotSecondaryOption?.value) {
      const updated2 = this.timeSlotOptions.find(o => o.value === this.selectedTimeSlotSecondaryOption.value);
      if (updated2) {
        this.selectedTimeSlotSecondaryOption = updated2;
      } else {
        this.selectedTimeSlotSecondaryOption = null;
        this.requiredSlotSecondary = '';
      }
    }
  }
  private rebuildModalTimeSlotOptionLabels(): void {
    if (!this.showModal || this.modalType !== 'add-time-slot') {
      return;
    }
    let updatedOptions = (this.originalTimeSlotOptions || []).map((opt) => {
      const startHour = opt.hour;
      const endHour = (opt.hour + 1) % 24;
      const start = String(startHour).padStart(2, '0') + ':00';
      const end = String(endHour).padStart(2, '0') + ':00';
      return { ...opt, label: `${start}–${end}` };
    });
    const selectedDate = this.getCurrentActiveDate();
    const today = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();
    if (isToday) {
      const currentHour = today.getHours();
      updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
    }
    const currentMainSelection = this.selectedTimeSlotMainOption?.value;
    this.timeSlotOptions = updatedOptions;
    if (currentMainSelection) {
      const mainOption = this.timeSlotOptions.find(o => o.value === currentMainSelection);
      if (mainOption) {
        this.selectedTimeSlotMainOption = mainOption;
      }
    }
    if (this.selectedTimeSlotSecondaryOption?.value) {
      const updated = this.timeSlotOptions.find((o: any) => o.value === this.selectedTimeSlotSecondaryOption.value);
      if (updated) {
        this.selectedTimeSlotSecondaryOption = updated;
      } else {

        this.selectedTimeSlotSecondaryOption = null;
        this.requiredSlotSecondary = '';
      }
    }
  }
  private getTimezoneDisplay(countryID: number): string {
    try {
      if (this.candidate.timeZoneName && this.candidate.timeZoneName.includes(' ')) {
        const words = this.candidate.timeZoneName.split(' ');
        const abbreviation = words.map((word: string) => word.charAt(0)).join('').toUpperCase();
        const result = `${abbreviation} (${this.candidate.timeZoneName})`;  
        return result;
      }
      const timezone = this.timezoneService.getTimezoneByCountryId(countryID);   
      const abbreviation = this.timezoneService.getTimezoneAbbreviation(timezone);
      const result = `${abbreviation} (${abbreviation} Time)`;
      return result;
    } catch (error) {
      return '';
    }
  }
  private convertCandidateSlotsToDisplayTimezone(): void {
    try {
      const candidateOffset = this.getCandidateOffset();
      const displayOffset = this.getDisplayOffset();
      this.candidateSlots = this.candidateSlots.map(slot => {
        try {
          const sep = slot.label.includes('–') ? '–' : (slot.label.includes('-') ? '-' : '–');
          const parts = slot.label.split(sep).map(p => p.trim());
          if (parts.length !== 2) return slot;
          const [startTime, endTime] = parts;
          const convertedStart = this.convertTimeWithOffset(startTime, candidateOffset, displayOffset);
          const convertedEnd = this.convertTimeWithOffset(endTime, candidateOffset, displayOffset);
          return {
            ...slot,
            label: `${convertedStart}–${convertedEnd}`
          };
        } catch (error) {
          return { ...slot, label: '' };
        }
      });
    } catch (error) {
      this.candidateSlots = [];
    }
  }
  private updateTab2ParticipantDisplays(): void {
    try {
      let selectedTimeSlot = this.selectedTimeSlotMainOption;
      let selectedTimezone = this.selectedTimezoneMainOption;
      const zoneFromDropdown = this.timezoneService.resolveToIana(selectedTimezone.value || this.selectedTzMain);
      const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
      let localDate: string;
      if (selectedDate instanceof Date) {
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const day = String(selectedDate.getDate()).padStart(2, '0');
        localDate = `${year}-${month}-${day}`;
      } else {
        localDate = selectedDate;
      }
      const currentLabel = (selectedTimeSlot?.label || selectedTimeSlot?.value || this.requiredSlotMain || '').toString();
      const sep = currentLabel.includes('–') ? '–' : (currentLabel.includes('-') ? '-' : '–');
      const parts = currentLabel.split(sep).map((p: string) => p.trim());
      if (parts.length !== 2) return;
      const utcRange = this.timezoneService.convertLocalSlotToUtcRange(`${localDate}T00:00:00`, parts[0], parts[1], zoneFromDropdown);
      if (this.customPick && this.customPick.length > 0) {
        this.customPick = this.customPick.map((iv: any) => {
          const zone = this.resolveInterviewerIanaZone(iv);
          const s = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const e = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${zone} (${s.abbr})`;
          const updatedIv = { ...iv, tabDisplaySlot: `${s.time}–${e.time}`, tabDisplayZone: s.abbr, tabDisplayZoneFull: zoneFull, tabDisplayDate: s.date, zoneLabel: zoneFull };
          return updatedIv;
        });
      } else {
      }
      if (this.selectedInterviewers && this.selectedInterviewers.length > 0) {
        this.selectedInterviewers = this.selectedInterviewers.map((iv: any, index: number) => {
          const zone = this.resolveInterviewerIanaZone(iv);
          const s = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const e = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${zone} (${s.abbr})`;        
          return { ...iv, tabDisplaySlot: `${s.time}–${e.time}`, tabDisplayZone: s.abbr, tabDisplayZoneFull: zoneFull, tabDisplayDate: s.date, zoneLabel: zoneFull };
        });
      }
      if (this.clientInterviewers && this.clientInterviewers.length > 0) {
        this.clientInterviewers = this.clientInterviewers.map((ci: any) => {
          const czRaw = ci.timezone || this.clientInterviewerForm.timezone || '';
          const cz = this.timezoneService.resolveToIana(czRaw);
          const s = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, cz, 'HH:mm', 'dd MMM yyyy');
          const e = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, cz, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${cz} (${s.abbr})`;
          return { ...ci, tabDisplaySlot: `${s.time}–${e.time}`, tabDisplayZone: s.abbr, tabDisplayZoneFull: zoneFull, tabDisplayDate: s.date, zoneLabel: zoneFull };
        });
      }
      this.cdr.detectChanges();
    } catch { 
      this.cdr.detectChanges();
    }
  }
  private updateMainTimes(): void {
    try {
      const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
      let selectedTimeSlot = this.selectedTimeSlotMainOption;
      let selectedTimezone = this.selectedTimezoneMainOption;
      if (!selectedDate) {
        return;
      }
      const timeSlotLabel = selectedTimeSlot.label || selectedTimeSlot.value || '';
      const timeParts = timeSlotLabel.split(/[–-]/).map((p: string) => p.trim());
      if (timeParts.length !== 2) {
        return;
      }

      const [startTime, endTime] = timeParts;
      const ianaTimezone = this.timezoneService.resolveToIana(selectedTimezone.value);
      const localDateTime = DateTime.fromJSDate(selectedDate).setZone(ianaTimezone, { keepLocalTime: true });
      const year = localDateTime.year;
      const month = String(localDateTime.month).padStart(2, '0');
      const day = String(localDateTime.day).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      let endDateString = dateString;
      if (this.isTimeCrossingMidnight(startTime, endTime)) {
        const nextDayLuxon = localDateTime.plus({ days: 1 });
        const nextYear = nextDayLuxon.year;
        const nextMonth = String(nextDayLuxon.month).padStart(2, '0');
        const nextDayStr = String(nextDayLuxon.day).padStart(2, '0');
        endDateString = `${nextYear}-${nextMonth}-${nextDayStr}`;
      }
      const utcStart = this.timezoneService.toUtcIso(dateString, startTime, ianaTimezone);
      const utcEnd = this.timezoneService.toUtcIso(endDateString, endTime, ianaTimezone);
      this.updateCandidateMainTime(utcStart, utcEnd);
    } catch (error) {
    }
  }
  private updateModalTimes(): void {
    try {
      if (!this.showModal) {
        return;
      }      
      if (this.modalType === 'interview-preview') {
        this.updateModalInterviewerDisplays();
        return;
      }
      if (this.modalType !== 'add-time-slot') {
        return;
      }
      const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
      let selectedTimeSlot = this.selectedTimeSlotSecondaryOption;
      let selectedTimezone = this.selectedTimezoneSecondaryOption;
      if (!selectedDate) {
        return;
      }
      const timeSlotLabel = selectedTimeSlot.label || selectedTimeSlot.value || '';
      const timeParts = timeSlotLabel.split(/[–-]/).map((p: string) => p.trim());
      if (timeParts.length !== 2) {
        return;
      }
      const [startTime, endTime] = timeParts;
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      let endDateString = dateString;
      if (this.isTimeCrossingMidnight(startTime, endTime)) {
        const nextDay = new Date(selectedDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextYear = nextDay.getFullYear();
        const nextMonth = String(nextDay.getMonth() + 1).padStart(2, '0');
        const nextDayStr = String(nextDay.getDate()).padStart(2, '0');
        endDateString = `${nextYear}-${nextMonth}-${nextDayStr}`;
      }
      const ianaTimezone = this.timezoneService.resolveToIana(selectedTimezone.value);
      const utcStart = this.timezoneService.toUtcIso(dateString, startTime, ianaTimezone);
      const utcEnd = this.timezoneService.toUtcIso(endDateString, endTime, ianaTimezone);
      this.updateCandidateModalTime(utcStart, utcEnd);
      this.updateInterviewerModalTimes(utcStart, utcEnd);
      if (this.selectedInterviewers.length > 0 && selectedTimeSlot?.value && selectedTimezone?.value) {
        this.checkModalInterviewerAvailability();
      }
    } catch (error) {
    }
  }
  private updateCandidateMainTime(utcStart: string, utcEnd: string): void {
    try {      
      const candidateTimezone = this.getCandidateIanaTimezone();
      const candidateStartParts = this.timezoneService.convertUtcIsoToZoneParts(
        utcStart,
        candidateTimezone,
        'HH:mm',
        'dd MMM yyyy'
      );
      const candidateEndParts = this.timezoneService.convertUtcIsoToZoneParts(
        utcEnd,
        candidateTimezone,
        'HH:mm',
        'dd MMM yyyy'
      );
      const timezoneAbbr = this.timezoneService.getTimezoneAbbreviation(candidateTimezone);
      this.candidate.time = `${candidateStartParts.time}–${candidateEndParts.time} | ${candidateStartParts.date}`;
    } catch (error) {
      this.candidate.time = '';
    }
  }
  private getCandidateIanaTimezone(): string {
    const stateID = this.candidate.stateID;
    const countryID = this.candidate.countryID;
    
    if (stateID && countryID && this.masterData) {
      try {
        const state = this.masterData.states?.find((s: any) => s.stateID === stateID);
        
        if (state?.stateCode) {
          const country = this.masterData.countries?.find((c: any) => c.countryID === countryID);
          
          if (country?.countryShortCode) {
            const locationBasedZone = this.timezoneService.getTimezoneFromState(country.countryShortCode, state.stateCode);
            
            if (locationBasedZone) {
              return locationBasedZone;
            }
          }
        }
      } catch (error) {
      }
    }
    
    if (this.candidate.timeZoneName) {
      const ianaZone = this.timezoneService.resolveToIana(this.candidate.timeZoneName);
      if (ianaZone && ianaZone !== 'UTC') {
        return ianaZone;
      }
    }
    
    if (countryID) {
      return this.timezoneService.resolveToIana(this.timezoneService.getTimezoneByCountryId(countryID));
    }
    
    return 'UTC';
  }

  private updateCandidateModalTime(utcStart: string, utcEnd: string): void {
    try {
      const candidateTimezone = this.getCandidateIanaTimezone();
      const candidateStartParts = this.timezoneService.convertUtcIsoToZoneParts(
        utcStart,
        candidateTimezone,
        'HH:mm',
        'd MMM yyyy'
      );
      const candidateEndParts = this.timezoneService.convertUtcIsoToZoneParts(
        utcEnd,
        candidateTimezone,
        'HH:mm',
        'd MMM yyyy'
      );
      const timezoneAbbr = this.timezoneService.getTimezoneAbbreviation(candidateTimezone);
      this.candidate.time = `${candidateStartParts.time}–${candidateEndParts.time} | ${candidateStartParts.date}`;
    } catch (error) {
      this.candidate.time = '';
    }
  }
  private updateInterviewerMainTimes(utcStart: string, utcEnd: string): void {
    try {
      if (!this.selectedInterviewers || this.selectedInterviewers.length === 0) {
        return;
      }
      this.selectedInterviewers.forEach(interviewer => {
        try {
          const interviewerTimezone = this.getInterviewerIanaTimezone(interviewer);
          const interviewerStartParts = this.timezoneService.convertUtcIsoToZoneParts(
            utcStart,
            interviewerTimezone,
            'HH:mm',
            'dd MMM yyyy'
          );

          const interviewerEndParts = this.timezoneService.convertUtcIsoToZoneParts(
            utcEnd,
            interviewerTimezone,
            'HH:mm',
            'dd MMM yyyy'
          );
          interviewer.tabDisplaySlot = `${interviewerStartParts.time}–${interviewerEndParts.time}`;
          interviewer.tabDisplayDate = interviewerStartParts.date;

        } catch (error) {
          interviewer.tabDisplaySlot = '';
          interviewer.tabDisplayDate = '';
        }
      });

    } catch (error) {
    }
  }
  private updateInterviewerModalTimes(utcStart: string, utcEnd: string): void {
    try {      
      if (!this.selectedInterviewers || this.selectedInterviewers.length === 0) {
        return;
      }
      this.selectedInterviewers.forEach((interviewer, index) => {
        try {
          const interviewerTimezone = this.getInterviewerIanaTimezone(interviewer);
          const interviewerStartParts = this.timezoneService.convertUtcIsoToZoneParts(
            utcStart,
            interviewerTimezone,
            'HH:mm',
            'dd MMM yyyy'
          );
          const interviewerEndParts = this.timezoneService.convertUtcIsoToZoneParts(
            utcEnd,
            interviewerTimezone,
            'HH:mm',
            'dd MMM yyyy'
          );
          interviewer.modalDisplaySlot = `${interviewerStartParts.time}–${interviewerEndParts.time}`;
          interviewer.modalDisplayDate = interviewerStartParts.date;         
        } catch (error) {
          interviewer.modalDisplaySlot = '';
          interviewer.modalDisplayDate = '';
        }
      });

    } catch (error) {
    }
  }
  private isTimeCrossingMidnight(startTime: string, endTime: string): boolean {
    try {
      const startMinutes = this.timeToMinutes(startTime);
      const endMinutes = this.timeToMinutes(endTime);
      return endMinutes <= startMinutes;
    } catch (error) {
      return false;
    }
  }
  private getInterviewerIanaTimezone(interviewer: any): string {
    try {
      if (interviewer.timeZoneName) {
        const ianaTimezone = this.timezoneService.resolveToIana(interviewer.timeZoneName);
        if (ianaTimezone && ianaTimezone !== 'UTC') {
          return ianaTimezone;
        }
      }
      
      const countryID = interviewer.userProfiles?.user?.countryID;
      if (countryID) {
        const countryTimezone = this.timezoneService.getTimezoneByCountryId(countryID);
        const ianaTimezone = this.timezoneService.resolveToIana(countryTimezone);
        return ianaTimezone;
      }
      
      return 'UTC';
    } catch (error) {
      return 'UTC';
    }
  }
  private updateModalInterviewerDisplays(): void {
    try {
      if (!this.selectedInterviewers || this.selectedInterviewers.length === 0) return;
      let sourceZoneRaw = '';
      let anchorDateLocal = '';
      let startLocal = '';
      let endLocal = '';
      if (this.modalType === 'interview-preview') {       
        if (!this.selectedSlot) {
          return;
        }
        
        if (!this.selectedSlot) {
          return;
        }

        const candidateZone = this.getCandidateIanaTimezone();
        sourceZoneRaw = candidateZone;
        const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
        let localDate: string;
        if (selectedDate instanceof Date) {
          const year = selectedDate.getFullYear();
          const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
          const day = String(selectedDate.getDate()).padStart(2, '0');
          localDate = `${year}-${month}-${day}`;
        } else {
          localDate = selectedDate;
        }
        anchorDateLocal = `${localDate}T00:00:00`;
        
        const slotLabel = this.selectedSlot.label;
        const sep = slotLabel.includes('–') ? '–' : (slotLabel.includes('-') ? '-' : '–');
        const parts = slotLabel.split(sep).map((p: string) => p.trim());
        if (parts.length !== 2) {
          return;
        }
        startLocal = parts[0];
        endLocal = parts[1];
        
      } else {

        const zoneFromDropdown = this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary || this.getSelectedDisplayTimezone();
        sourceZoneRaw = zoneFromDropdown;

        const selectedDate = this.getCurrentActiveDate();
        let localDate: string;
        if (selectedDate instanceof Date) {
          const year = selectedDate.getFullYear();
          const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
          const day = String(selectedDate.getDate()).padStart(2, '0');
          localDate = `${year}-${month}-${day}`;
        } else {
          localDate = selectedDate;
        }
        anchorDateLocal = `${localDate}T00:00:00`;
        const currentLabel = (this.selectedTimeSlotSecondaryOption?.label || this.selectedTimeSlotSecondaryOption?.value || this.requiredSlotSecondary || '').toString();
        if (!currentLabel) return;
        const sep = currentLabel.includes('–') ? '–' : (currentLabel.includes('-') ? '-' : '–');
        const parts = currentLabel.split(sep).map((p: string) => p.trim());
        if (parts.length !== 2) return;
        startLocal = parts[0]; endLocal = parts[1];
      }

      const utcRange = this.timezoneService.convertLocalSlotToUtcRange(anchorDateLocal, startLocal, endLocal, sourceZoneRaw);


      if (this.modalType === 'interview-preview') {
      }

      this.selectedInterviewers = this.selectedInterviewers.map((iv: any, index: number) => {
        const interviewerZone = this.resolveInterviewerIanaZone(iv);
        const ivStartParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, interviewerZone, 'HH:mm', 'dd MMM yyyy');
        const ivEndParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, interviewerZone, 'HH:mm', 'dd MMM yyyy');
        const ivAbbr = ivStartParts.abbr;
        const zoneFull = `${interviewerZone} (${ivAbbr})`;

        return {
          ...iv,
          modalDisplaySlot: `${ivStartParts.time}–${ivEndParts.time}`,
          modalDisplayZone: ivAbbr,
          modalDisplayZoneFull: zoneFull,
          modalDisplayDate: ivStartParts.date,
          zoneLabel: zoneFull
        };
      });


      if (this.modalClientInterviewers && this.modalClientInterviewers.length > 0) {
        this.modalClientInterviewers = this.modalClientInterviewers.map((ci: any) => {

          const clientZoneRaw = ci.timezone || this.clientInterviewerForm.timezone || '';
          const clientZone = this.timezoneService.resolveToIana(clientZoneRaw);
          const cStartParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, clientZone, 'HH:mm', 'dd MMM yyyy');
          const cEndParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, clientZone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${clientZone} (${cStartParts.abbr})`;
          return { ...ci, modalDisplaySlot: `${cStartParts.time}–${cEndParts.time}`, modalDisplayZone: cStartParts.abbr, modalDisplayZoneFull: zoneFull, modalDisplayDate: cStartParts.date, zoneLabel: zoneFull };
        });
      }


      if (this.modalType === 'interview-preview') {
      }

      this.cdr.detectChanges();
    } catch {
      this.cdr.detectChanges();
    }
  }

  private createLocationAwareZoneLabel(zoneIana: string, zoneAbbr: string, interviewer: any): string {
    if (!this.masterData) {
      return `${zoneIana} (${zoneAbbr})`;
    }
    
    const stateID = interviewer?.userProfiles?.userDetails?.stateID;
    const cityID = interviewer?.userProfiles?.userDetails?.cityID;
    const countryID = interviewer?.userProfiles?.user?.countryID;
    
    if (!stateID && !cityID) {
      return `${zoneIana} (${zoneAbbr})`;
    }
    
    try {
      let locationParts: string[] = [];
      
      // Get city name if available
      if (cityID) {
        const city = this.masterData.cities?.find((c: any) => c.cityID === cityID);
        if (city?.cityName) {
          locationParts.push(city.cityName);
        }
      }
      
      // Get state name if available
      if (stateID) {
        const state = this.masterData.states?.find((s: any) => s.stateID === stateID);
        if (state?.stateName) {
          locationParts.push(state.stateName);
        }
      }
      
      // Get country name if available
      if (countryID) {
        const country = this.masterData.countries?.find((c: any) => c.countryID === countryID);
        if (country?.countryName) {
          locationParts.push(country.countryName);
        }
      }
      
      if (locationParts.length > 0) {
        const locationStr = locationParts.join(', ');
        return `${locationStr} (${zoneAbbr})`;
      }
    } catch (error) {
      // If error occurs, fall through to default label
    }
    
    return `${zoneIana} (${zoneAbbr})`;
  }

  private resolveInterviewerIanaZone(interviewer: any): string {
    // Priority 1: Use location data (stateID + countryID) if available
    const stateID = interviewer?.userProfiles?.userDetails?.stateID;
    const countryID = interviewer?.userProfiles?.user?.countryID;
    
    if (stateID && countryID && this.masterData) {
      try {
        // Find state by stateID
        const state = this.masterData.states?.find((s: any) => s.stateID === stateID);
        
        if (state?.stateCode) {
          // Find country by countryID to get country short code (2-letter code like "US")
          const country = this.masterData.countries?.find((c: any) => c.countryID === countryID);
          
          if (country?.countryShortCode) {
            const locationBasedZone = this.timezoneService.getTimezoneFromState(country.countryShortCode, state.stateCode);
            
            if (locationBasedZone) {
              return locationBasedZone;
            }
          }
        }
      } catch (error) {
        // If validation fails, fall through to next priority
      }
    }
    
    if (interviewer?.timeZoneName) {
      const ianaZone = this.timezoneService.resolveToIana(interviewer.timeZoneName);
      if (ianaZone && ianaZone !== 'UTC') {
        return ianaZone;
      }
    }
    
    // Priority 3: Fall back to country-based timezone
    if (countryID) {
      return this.timezoneService.resolveToIana(this.timezoneService.getTimezoneByCountryId(countryID));
    }
    
    return 'UTC';
  }


  private validateAndCorrectTimezoneData(timeZoneName: string | undefined, utcOffset: string | undefined): { timeZoneName: string; utcOffset: string } {
    if (!timeZoneName || !utcOffset) {
      return { timeZoneName: timeZoneName || 'UTC', utcOffset: utcOffset || '+00:00' };
    }

    try {
      // Resolve to IANA timezone (handles DST automatically)
      const ianaZone = this.timezoneService.resolveToIana(timeZoneName);
      
      if (ianaZone && ianaZone !== 'UTC') {
        // Get the actual current UTC offset for this IANA timezone
        const now = DateTime.now().setZone(ianaZone);
        const actualOffsetMinutes = now.offset;
        const actualOffsetHours = Math.floor(Math.abs(actualOffsetMinutes) / 60);
        const actualOffsetMins = Math.abs(actualOffsetMinutes) % 60;
        const actualOffsetSign = actualOffsetMinutes >= 0 ? '+' : '-';
        const actualOffset = `${actualOffsetSign}${String(actualOffsetHours).padStart(2, '0')}:${String(actualOffsetMins).padStart(2, '0')}`;
        
        // Parse API-provided offset
        const apiOffsetMatch = utcOffset.match(/^([+-])(\d{2}):(\d{2})$/);
        if (apiOffsetMatch) {
          const [, apiSign, apiHours, apiMins] = apiOffsetMatch;
          const apiOffsetMinutes = (apiSign === '+' ? 1 : -1) * (parseInt(apiHours) * 60 + parseInt(apiMins));
          
          // If offsets don't match, use the actual current offset (handles DST correctly)
          if (apiOffsetMinutes !== actualOffsetMinutes) {
            // Determine the correct timezone name based on actual offset
            let correctedTimezoneName = timeZoneName;
            
            // For US timezones, update the name to match DST status
            if (ianaZone === 'America/Chicago') {
              correctedTimezoneName = actualOffsetMinutes === -360 ? 'Central Standard Time' : 'Central Daylight Time';
            } else if (ianaZone === 'America/New_York') {
              correctedTimezoneName = actualOffsetMinutes === -300 ? 'Eastern Standard Time' : 'Eastern Daylight Time';
            } else if (ianaZone === 'America/Los_Angeles') {
              correctedTimezoneName = actualOffsetMinutes === -480 ? 'Pacific Standard Time' : 'Pacific Daylight Time';
            } else if (ianaZone === 'America/Denver') {
              correctedTimezoneName = actualOffsetMinutes === -420 ? 'Mountain Standard Time' : 'Mountain Daylight Time';
            }
            
            return { timeZoneName: correctedTimezoneName, utcOffset: actualOffset };
          }
        }
      }
    } catch (error) {
      // If validation fails, return original values
    }
    
    return { timeZoneName, utcOffset };
  }


  isInterviewerSlotAvailable(interviewer: any): boolean {

    if (!this.selectedTimeSlotMainOption?.value) {
      return false;
    }


    const selectedSlot = this.selectedTimeSlotMainOption;
    if (!selectedSlot.startTime || !selectedSlot.endTime) {
      return false;
    }


    const selectedTimezone = this.selectedTimezoneMainOption?.value || this.selectedTzMain;
    if (!selectedTimezone) {
      return false;
    }


    const hasMatchingSlot = this.checkInterviewerSlotMatch(interviewer, selectedSlot, selectedTimezone);

    return hasMatchingSlot;
  }


  private checkInterviewerSlotMatch(interviewer: any, selectedSlot: any, selectedTimezone: string): boolean {

    const interviewerTimezone = this.resolveInterviewerIanaZone(interviewer);


    const selectedSlotInInterviewerZone = this.convertSelectedSlotToInterviewerZone(
      selectedSlot,
      selectedTimezone,
      interviewerTimezone
    );

    if (!selectedSlotInInterviewerZone) return false;


    const hasAvailableMatch = interviewer.availableSlots?.some((slot: any) => {
      return this.compareSlotsWithTimezone(slot, selectedSlotInInterviewerZone, interviewerTimezone);
    });


    const hasMatchingSlot = interviewer.matchingSlots?.some((slot: any) => {
      return this.compareSlotsWithTimezone(slot, selectedSlotInInterviewerZone, interviewerTimezone);
    });

    return hasAvailableMatch || hasMatchingSlot;
  }


  private convertSelectedSlotToInterviewerZone(
    selectedSlot: any,
    dropdownTimezone: string,
    interviewerTimezone: string
  ): any {
    try {

      const referenceDate = this.getCurrentActiveDate();
      const dateString = referenceDate.toISOString().split('T')[0]; 


      const selectedStartDateTime = `${dateString}T${selectedSlot.startTime}`;
      const selectedEndDateTime = `${dateString}T${selectedSlot.endTime}`;


      const selectedStartUtc = this.timezoneService.convertZoneToUtc(selectedStartDateTime, dropdownTimezone);
      const selectedEndUtc = this.timezoneService.convertZoneToUtc(selectedEndDateTime, dropdownTimezone);


      const selectedStartInInterviewerZone = this.timezoneService.convertUtcToZone(
        selectedStartUtc,
        interviewerTimezone,
        'HH:mm:ss'
      );
      const selectedEndInInterviewerZone = this.timezoneService.convertUtcToZone(
        selectedEndUtc,
        interviewerTimezone,
        'HH:mm:ss'
      );

      return {
        startTime: selectedStartInInterviewerZone,
        endTime: selectedEndInInterviewerZone
      };
    } catch (error) {
      return null;
    }
  }


  private compareSlotsWithTimezone(interviewerSlot: any, selectedSlot: any, interviewerTimezone: string): boolean {
    if (!interviewerSlot.startTime || !interviewerSlot.endTime) return false;


    const hourlySegments = this.divideSlotIntoHourlySegments(
      interviewerSlot.startTime,
      interviewerSlot.endTime,
      interviewerTimezone
    );


    return hourlySegments.some(segment => {
      return this.slotsOverlap(segment, selectedSlot);
    });
  }


  private divideSlotIntoHourlySegments(startTime: string, endTime: string, timezone: string): any[] {
    try {
      const segments = [];
      const referenceDate = this.getCurrentActiveDate();
      const dateString = referenceDate.toISOString().split('T')[0]; 


      const startDateTime = DateTime.fromFormat(`${dateString} ${startTime}`, 'yyyy-MM-dd HH:mm:ss', { zone: timezone });
      const endDateTime = DateTime.fromFormat(`${dateString} ${endTime}`, 'yyyy-MM-dd HH:mm:ss', { zone: timezone });

      if (!startDateTime.isValid || !endDateTime.isValid) return [];


      let currentTime = startDateTime;
      while (currentTime < endDateTime) {
        const segmentEnd = currentTime.plus({ hours: 1 });
        if (segmentEnd > endDateTime) break;

        segments.push({
          startTime: currentTime.toFormat('HH:mm:ss'),
          endTime: segmentEnd.toFormat('HH:mm:ss')
        });

        currentTime = segmentEnd;
      }

      return segments;
    } catch (error) {
      return [];
    }
  }


  private slotsOverlap(slot1: any, slot2: any): boolean {
    if (!slot1.startTime || !slot1.endTime || !slot2.startTime || !slot2.endTime) return false;


    const slot1Start = this.timeToMinutes(slot1.startTime);
    const slot1End = this.timeToMinutes(slot1.endTime);
    const slot2Start = this.timeToMinutes(slot2.startTime);
    const slot2End = this.timeToMinutes(slot2.endTime);


    return (slot1Start < slot2End && slot1End > slot2Start);
  }


  private timeToMinutes(timeString: string): number {
    if (!timeString) return 0;


    let time = timeString;
    if (timeString.includes('T')) {
      time = timeString.split('T')[1];
    }

    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }


  isClientInterviewerSlotAvailable(clientInterviewer: any): boolean {

    if (!this.selectedTimeSlotMainOption?.value) {
      return false;
    }



    if (clientInterviewer.timezone) {
      return true;
    }

    return false;
  }


  private checkInterviewerAvailability(): void {
    if (!this.selectedTimeSlotMainOption?.value || !(this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.showAvailabilityValidationError();
      return;
    }

    const allInterviewerIDs = [
      ...this.customPick.map(iv => iv.userProfiles?.userID || iv.id),
      ...this.selectedInterviewers.map(iv => iv.userProfiles?.userID || iv.id)
    ].filter(id => id);

    if (allInterviewerIDs.length === 0) return;

    try {

      const utcTime = this.convertSelectedTimeToUTC();

      this.postJobService.checkUserAvailability(allInterviewerIDs, utcTime)
        .subscribe({
          next: (response) => {
            this.updateInterviewerAvailabilityStatus(response);
          },
          error: (error) => {

            this.markAllInterviewersAsAvailable();
          }
        });
    } catch (error) {

      this.markAllInterviewersAsAvailable();
    }
  }


  private convertSelectedTimeToUTC(): string {
    try {
      const selectedDate = this.getCurrentActiveDate();      
      if (!selectedDate || !this.selectedTimeSlotMainOption?.value) {
        throw new Error('Date or time slot not selected');
      }


      const selectedTimezone = this.selectedTimezoneMainOption?.value || this.selectedTzMain;
      if (!selectedTimezone) {
        throw new Error('Timezone not selected');
      }


      const resolvedTimezone = this.timezoneService.resolveToIana(selectedTimezone);


      const timeSlot = this.selectedTimeSlotMainOption.value;
      const timeMatch = timeSlot.match(/(\d{1,2}):(\d{2})/);

      if (!timeMatch) {
        throw new Error('Invalid time slot format');
      }

      const hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);

      let dateString: string;
      if (selectedDate instanceof Date) {
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const day = String(selectedDate.getDate()).padStart(2, '0');
        dateString = `${year}-${month}-${day}`;
      } else {
        dateString = selectedDate;
      }
      const datePart = DateTime.fromISO(dateString, { zone: resolvedTimezone });
      if (!datePart.isValid) {
        throw new Error('Invalid date format');
      }
      const localDateTime = datePart.set({
        hour: hours,
        minute: minutes,
        second: 0,
        millisecond: 0
      });
      const utcTime = localDateTime.toUTC().toISO();
      return utcTime;
    } catch (error) {
      throw error;
    }
  }
  private updateInterviewerAvailabilityStatus(response: any): void {
    try {
      if (!response || !response.location) {
        return;
      }
      this.customPick.forEach(interviewer => {
        const userID = interviewer.userProfiles?.userID || interviewer.id;
        const availabilityData = response.location.find((item: any) => item.userID === userID);

        if (availabilityData) {
          interviewer.isAvailable = availabilityData.isAvailable || false;
          interviewer.availabilityChecked = true;
        } else {
          interviewer.isAvailable = true;
          interviewer.availabilityChecked = true;
        }
      });
      this.selectedInterviewers.forEach(interviewer => {
        const userID = interviewer.userProfiles?.userID || interviewer.id;
        const availabilityData = response.location.find((item: any) => item.userID === userID);

        if (availabilityData) {
          interviewer.isAvailable = availabilityData.isAvailable || false;
          interviewer.availabilityChecked = true;
        } else {
          interviewer.isAvailable = true;
          interviewer.availabilityChecked = true;
        }
      });
    } catch (error) {
      this.markAllInterviewersAsAvailable();
    }
  }

  private markAllInterviewersAsAvailable(): void {
    this.customPick.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = true;
    });

    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = true;
    });
  }

  private showAvailabilityValidationError(): void {
    const missingFields = [];
    if (!this.selectedTimeSlotMainOption?.value) {
      missingFields.push('Time Slot');
    }
    if (!this.selectedTimezoneMainOption?.value && !this.selectedTzMain) {
      missingFields.push('Timezone');
    }
    if (missingFields.length > 0) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Selection Required',
        detail: `Please select both ${missingFields.join(' and ')} to check interviewer availability.`,
        life: 4000
      });
    }
  }

  private showModalAvailabilityValidationError(): void {
    this.validateModalFields();
  }

  private validateModalFields(): void {
    this.validationErrors = {
      startTime: false,
      endTime: false,
      timezone: false
    };

    if (!this.selectedStartTimeOption?.value) {
      this.validationErrors.startTime = true;
    }

    if (this.selectedStartTimeOption?.value && !this.selectedEndTimeOption?.value) {
      this.validationErrors.endTime = true;
    }

    if (!this.selectedTimezoneSecondaryOption?.value && !this.selectedTzSecondary) {
      this.validationErrors.timezone = true;
    }
  }

  private clearValidationErrors(): void {
    this.validationErrors = {
      startTime: false,
      endTime: false,
      timezone: false
    };
  }

  private hasValidationErrors(): boolean {
    return this.validationErrors.startTime || this.validationErrors.endTime || this.validationErrors.timezone;
  }

  private checkModalInterviewerAvailability(): void {
    this.validateModalFields();
    
    this.validateEndTimeAfterStartTimeChange();
    
    if (this.hasValidationErrors()) {
      return;
    }
    const modalInterviewerIDs = this.selectedInterviewers.map(iv => iv.userProfiles?.userID || iv.id).filter(id => id);
    if (modalInterviewerIDs.length === 0) return;
    try {
      const utcTime = this.convertModalTimeToUTC();
      this.postJobService.checkUserAvailability(modalInterviewerIDs, utcTime)
        .subscribe({
          next: (response) => {
            this.updateModalInterviewerAvailabilityStatus(response);
          },
          error: (error) => {

            this.markModalInterviewersAsAvailable();
          }
        });
    } catch (error) {

      this.markModalInterviewersAsAvailable();
    }
  }
  private convertModalTimeToUTC(): string {
    try {
      const selectedDate = this.getCurrentActiveDate();      
      if (!selectedDate || !this.selectedTimeSlotSecondaryOption?.value) {
        throw new Error('Modal date or time slot not selected');
      }
      const selectedTimezone = this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary;
      if (!selectedTimezone) {
        throw new Error('Modal timezone not selected');
      }
      const resolvedTimezone = this.timezoneService.resolveToIana(selectedTimezone);
      const timeSlot = this.selectedTimeSlotSecondaryOption.value;
      const timeMatch = timeSlot.match(/(\d{1,2}):(\d{2})/);
      if (!timeMatch) {
        throw new Error('Invalid modal time slot format');
      }
      const hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);
      let dateString: string;
      if (selectedDate instanceof Date) {
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const day = String(selectedDate.getDate()).padStart(2, '0');
        dateString = `${year}-${month}-${day}`;
      } else {
        dateString = selectedDate;
      }
      const datePart = DateTime.fromISO(dateString, { zone: resolvedTimezone });
      if (!datePart.isValid) {
        throw new Error('Invalid date format');
      }
      const localDateTime = datePart.set({
        hour: hours,
        minute: minutes,
        second: 0,
        millisecond: 0
      });
      const utcTime = localDateTime.toUTC().toISO();
      return utcTime;
    } catch (error) {
      throw error;
    }
  }
  private updateModalInterviewerAvailabilityStatus(response: any): void {
    try {
      if (!response || !response.location) return;
      this.selectedInterviewers.forEach(interviewer => {
        const userID = interviewer.userProfiles?.userID || interviewer.id;
        const availabilityData = response.location.find((item: any) => item.userID === userID);
        if (availabilityData) {
          interviewer.isAvailable = availabilityData.isAvailable || false;
          interviewer.availabilityChecked = true;
        } else {
          interviewer.isAvailable = true;
          interviewer.availabilityChecked = true;
        }
      });
    } catch (error) {
      this.markModalInterviewersAsAvailable();
    }
  }

  private markModalInterviewersAsAvailable(): void {
    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = true;
    });
  }

  private checkModalInterviewerAvailabilityOnOpen(): void {
    
    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
    });

    this.clearValidationErrors();

    if (this.selectedTimeSlotSecondaryOption?.value && (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)) {
      this.checkModalInterviewerAvailability();
    }
  }

  private restoreStartEndTimeSelectionsIfNeeded(): void {
    if (this.selectedTimeSlotSecondaryOption?.value && (!this.selectedStartTimeOption || !this.selectedEndTimeOption)) {
      const timeSlot = this.selectedTimeSlotSecondaryOption.value;
      
      if (timeSlot.includes('–')) {
        const parts = timeSlot.split('–').map((p: string) => p.trim());
        if (parts.length === 2) {
          const startTime = parts[0];
          const endTime = parts[1];
          
          const startOption = this.startTimeOptions.find(opt => opt.value === startTime);
          const endOption = this.endTimeOptions.find(opt => opt.value === endTime);
          
          if (startOption) {
            this.selectedStartTimeOption = startOption;
            this.selectedStartTimeValue = startOption.value;
          }
          if (endOption) {
            this.selectedEndTimeOption = endOption;
            this.selectedEndTimeValue = endOption.value;
          }
          
          if (this.selectedStartTimeOption) {
            this.updateEndTimeOptions();
          }
          
          this.cdr.detectChanges();
        }
      }
    }
  }

  private restoreTimezoneSelectionIfNeeded(): void {
    if (this.selectedTzSecondary && !this.selectedTimezoneSecondaryOption) {
      const timezoneOption = this.timezoneOptions.find(option => option.value === this.selectedTzSecondary);
      if (timezoneOption) {
        this.selectedTimezoneSecondaryOption = timezoneOption;
        this.selectedTimezoneSecondaryValue = timezoneOption.value;
        
        this.cdr.detectChanges();
      }
    }
  }

  private resetInterviewerAvailabilityStatus(): void {
    this.customPick.forEach(interviewer => {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
    });

    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
    });
  }

  private resetNewModalInterviewerAvailabilityStatus(): void {
    this.selectedInterviewers.forEach(interviewer => {
      if (!interviewer.availabilityChecked) {
        interviewer.isAvailable = undefined;
        interviewer.availabilityChecked = false;
      } else {
      }
    });
  }

  private checkMainTabInterviewerAvailabilityOnDemand(): void {
    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      const uncheckedInterviewers = this.customPick.filter(iv => !iv.availabilityChecked);
      if (uncheckedInterviewers.length > 0) {
        this.checkInterviewerAvailability();
      } else {
      }
    } else {
    }
  }

  private getInterviewerUniqueIdentifierValue(interviewer: any): string {
    if (!interviewer) {
      return '';
    }
    const identifier = interviewer.email
      || interviewer.userProfiles?.user?.email
      || interviewer.userProfiles?.userID
      || interviewer.userID
      || interviewer.id;
    return identifier !== undefined && identifier !== null ? String(identifier) : '';
  }

  private getTimezoneInfo(timezoneString: string): { timeZoneName: string; utcOffset: string } {
    if (!timezoneString) {
      return { timeZoneName: '', utcOffset: '' };
    }
    
    // Find matching timezone in the timezones array
    const timezoneObj = this.timezones.find(tz => 
      tz.timeZoneName === timezoneString || 
      tz.timeZoneName?.toLowerCase() === timezoneString?.toLowerCase()
    );
    
    if (timezoneObj) {
      return {
        timeZoneName: timezoneObj.timeZoneName || '',
        utcOffset: timezoneObj.utcOffset || ''
      };
    }
    
    // Fallback: try to resolve IANA and get from timezone service
    try {
      const ianaZone = this.timezoneService.resolveToIana(timezoneString);
      const foundTz = this.timezones.find(tz => {
        const tzIana = this.timezoneService.resolveToIana(tz.timeZoneName);
        return tzIana === ianaZone;
      });
      
      if (foundTz) {
        return {
          timeZoneName: foundTz.timeZoneName || '',
          utcOffset: foundTz.utcOffset || ''
        };
      }
    } catch (error) {
      // Ignore errors
    }
    
    return { timeZoneName: '', utcOffset: '' };
  }

  isFreelancerSelected(interviewer: Interviewer): boolean {
    if (interviewer?.manuallyDeselected) {
      return false;
    }
    return this.isInterviewerSelected(interviewer);
  }

  toggleFreelancerSelection(interviewer: Interviewer): void {
    this.toggleInterviewerSelection(interviewer);
    // Trigger change detection for template bindings
    this.selectedFreelanceInterviewers = [...this.selectedFreelanceInterviewers];
  }

  private checkOutlookIntegrationStatus(): void {
    const companyID = this.loginData?.companyID || this.companyID;
    if (!companyID) {
      this.isOutlookIntegrationActive = false;
      return;
    }

    this.commonService.getAppIntegration(companyID).subscribe({
      next: (response: any) => {
        const integrationData = response?.data || response;
        const outlookIntegration = Array.isArray(integrationData)
          ? integrationData.find((item: any) => (item?.appName || item?.AppName)?.toLowerCase() === 'outlook')
          : integrationData;

        const isActive = outlookIntegration?.isActive ?? outlookIntegration?.IsActive ?? false;
        this.isOutlookIntegrationActive = isActive === true;
      },
      error: () => {
        this.isOutlookIntegrationActive = false;
      }
    });
  }

  isRefreshingOutlookSlotsForInterviewer(email: string | undefined): boolean {
    return email ? this.refreshingOutlookForEmails.has(email) : false;
  }

  refreshOutlookSlotsForInterviewer(
    interviewer: Interviewer,
    options: { showToast?: boolean; onComplete?: () => void } = {}
  ): void {
    const { showToast = true, onComplete } = options;

    if (!interviewer.email) {
      if (showToast) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Email required',
          detail: 'Interviewer email is required to refresh Outlook availability.'
        });
      }
      onComplete?.();
      return;
    }

    const email = interviewer.email;
    if (!this.refreshingOutlookForEmails.has(email)) {
      this.refreshingOutlookForEmails.add(email);
      this.cdr.detectChanges();
    }

    // Get the selected date (fallback to today)
    const selectedDate = this.getCurrentActiveDate() || new Date();
    // Create start time: selected date at 00:00:00 UTC
    const startOfDay = new Date(Date.UTC(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      0, 0, 0, 0
    ));
    // Create end time: next day at 10:00:00 UTC
    const endOfDay = new Date(Date.UTC(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate() + 1,
      10, 0, 0, 0
    ));

    // Get timezone from interviewer or use default
    const timeZone = interviewer.timeZoneName || interviewer.timezone || "";

    const payload = {
      emails: [email],
      start: startOfDay.toISOString(),
      end: endOfDay.toISOString(),
      timeZone: timeZone,
      intervalMinutes: 60,
      companyID: this.loginData?.companyID || this.companyID
    };

    const finalize = () => {
      this.refreshingOutlookForEmails.delete(email);
      this.cdr.detectChanges();
      onComplete?.();
    };

    if (!this.isOutlookIntegrationActive) {
      if (showToast) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Outlook not enabled',
          detail: 'Outlook integration is not active for this company.'
        });
      }
      finalize();
      return;
    }

    this.companyService.getoutlookavailability(payload).subscribe({
      next: (response: any[]) => {
        // Calculate non-busy slots from busy slots
        const outlookSlots = this.calculateNonBusySlots(
          response,
          email,
          selectedDate,
          timeZone,
          interviewer.utcOffset
        );
        
        // Update the interviewer's outlook slots
        const interviewerIndex = this.allInterviewers.findIndex(iv => iv.email === email);
        if (interviewerIndex !== -1) {
          this.allInterviewers[interviewerIndex].outlookSlots = outlookSlots;
        }

        // Also update in selected freelancers if present
        const selectedIndex = this.selectedFreelanceInterviewers.findIndex(iv => iv.email === email);
        if (selectedIndex !== -1) {
          this.selectedFreelanceInterviewers[selectedIndex].outlookSlots = outlookSlots;
        }

        finalize();

        if (showToast) {
          this.toastService.add({
            severity: 'success',
            summary: 'Outlook availability refreshed',
            detail: `Outlook availability updated for ${interviewer.name || email}`
          });
        }
      },
      error: () => {
        finalize();

        if (showToast) {
          this.toastService.add({
            severity: 'error',
            summary: 'Refresh failed',
            detail: 'Unable to refresh Outlook availability. Please try again.'
          });
        }
      }
    });
  }

  refreshOutlookSlots(): void {
    if (this.isRefreshingOutlookSlots) {
      return;
    }

    if (!this.isOutlookIntegrationActive) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Outlook not enabled',
        detail: 'Outlook integration is not active for this company.'
      });
      return;
    }

    const interviewersWithEmail = this.allInterviewers.filter(iv => iv.email);

    if (!interviewersWithEmail.length) {
      this.toastService.add({
        severity: 'warn',
        summary: 'No interviewers found',
        detail: 'No interviewer emails available to refresh Outlook availability.'
      });
      return;
    }

    this.isRefreshingOutlookSlots = true;
    this.cdr.detectChanges();

    let remaining = interviewersWithEmail.length;
    const onComplete = () => {
      remaining -= 1;
      if (remaining <= 0) {
        this.isRefreshingOutlookSlots = false;
        this.cdr.detectChanges();
        this.toastService.add({
          severity: 'success',
          summary: 'Outlook availability refreshed',
          detail: 'Outlook availability updated for available interviewers.'
        });
      }
    };

    interviewersWithEmail.forEach(iv => {
      this.refreshOutlookSlotsForInterviewer(iv, {
        showToast: false,
        onComplete
      });
    });
  }

  private calculateNonBusySlots(
    busySlotsResponse: any[],
    email: string,
    selectedDate: Date,
    timeZone?: string,
    utcOffset?: string
  ): any[] {
    if (!Array.isArray(busySlotsResponse) || !email) {
      return [];
    }

    const targetEmailEntry = busySlotsResponse.find(entry => entry?.email === email);
    const busyEntries = Array.isArray(targetEmailEntry?.busy) ? targetEmailEntry.busy : [];

    // Use utcOffset to create a fixed offset zone, or fallback to resolvedZone
    let displayZone: string;
    let offsetHours: number = 0;
    let offsetMinutes: number = 0;
    
    if (utcOffset) {
      // Parse utcOffset like "+05:30" or "-05:00"
      const offsetMatch = utcOffset.match(/([+-])(\d{2}):(\d{2})/);
      if (offsetMatch) {
        const sign = offsetMatch[1] === '+' ? 1 : -1;
        offsetHours = sign * parseInt(offsetMatch[2], 10);
        offsetMinutes = sign * parseInt(offsetMatch[3], 10);
        // Create fixed offset zone in Luxon format (e.g., "UTC+5:30" or "UTC-5:0")
        const absHours = Math.abs(offsetHours);
        const absMinutes = Math.abs(offsetMinutes);
        const offsetSign = offsetHours >= 0 ? '+' : '-';
        displayZone = `UTC${offsetSign}${absHours}:${absMinutes.toString().padStart(2, '0')}`;
      } else {
        // Fallback to resolvedZone if utcOffset format is invalid
        displayZone = (timeZone ? this.timezoneService.resolveToIana(timeZone) : null) || 'UTC';
      }
    } else {
      // Fallback to resolvedZone if no utcOffset
      displayZone = (timeZone ? this.timezoneService.resolveToIana(timeZone) : null) || 'UTC';
    }

    // Create day start and end in the interviewer's timezone (using utcOffset)
    const dayStart = DateTime.fromObject(
      {
        year: selectedDate.getFullYear(),
        month: selectedDate.getMonth() + 1,
        day: selectedDate.getDate(),
        hour: 0,
        minute: 0,
        second: 0
      },
      { zone: displayZone }
    );
    const dayEnd = dayStart.plus({ days: 1 });

    // Parse busy slots - they are in UTC format, convert to interviewer's timezone using utcOffset
    // Format: "2025-11-17T06:30:00" (UTC time, needs conversion based on utcOffset)
    const busyIntervals: { start: DateTime; end: DateTime }[] = busyEntries
      .map((busy: any) => {
        // Parse busy slots as UTC first (even if no 'Z' suffix)
        const startStr = String(busy.start);
        const endStr = String(busy.end);
        
        // Parse as UTC first
        let startUTC: DateTime;
        let endUTC: DateTime;
        
        if (startStr.endsWith('Z')) {
          startUTC = DateTime.fromISO(startStr, { zone: 'UTC' });
        } else {
          // No timezone indicator, treat as UTC and parse explicitly
          startUTC = DateTime.fromISO(startStr + 'Z', { zone: 'UTC' });
        }
        
        if (endStr.endsWith('Z')) {
          endUTC = DateTime.fromISO(endStr, { zone: 'UTC' });
        } else {
          // No timezone indicator, treat as UTC and parse explicitly
          endUTC = DateTime.fromISO(endStr + 'Z', { zone: 'UTC' });
        }
        
        // Convert from UTC to interviewer's local timezone using utcOffset
        let start: DateTime;
        let end: DateTime;
        
        if (utcOffset && (offsetHours !== 0 || offsetMinutes !== 0)) {
          // Manually add the offset: UTC time + offset = local time
          // Example: 06:30 UTC + 05:30 = 12:00 IST
          // Create new DateTime in displayZone with the adjusted time
          const startLocal = startUTC.plus({ hours: offsetHours, minutes: offsetMinutes });
          const endLocal = endUTC.plus({ hours: offsetHours, minutes: offsetMinutes });
          
          // Create DateTime in the displayZone with the local time values
          start = DateTime.fromObject({
            year: startLocal.year,
            month: startLocal.month,
            day: startLocal.day,
            hour: startLocal.hour,
            minute: startLocal.minute,
            second: startLocal.second
          }, { zone: displayZone });
          
          end = DateTime.fromObject({
            year: endLocal.year,
            month: endLocal.month,
            day: endLocal.day,
            hour: endLocal.hour,
            minute: endLocal.minute,
            second: endLocal.second
          }, { zone: displayZone });
        } else if (displayZone !== 'UTC') {
          // Fallback to setZone if no utcOffset but we have a timezone
          start = startUTC.setZone(displayZone);
          end = endUTC.setZone(displayZone);
        } else {
          start = startUTC;
          end = endUTC;
        }
        
        if (!start.isValid || !end.isValid) {
          return null;
        }
        return { start, end };
      })
      .filter(
        (interval: { start: DateTime; end: DateTime } | null): interval is { start: DateTime; end: DateTime } =>
          !!interval
      );

    const nowInZone = DateTime.now().setZone(displayZone);
    const availableSlots: { label: string; isPast: boolean }[] = [];

    // Generate hourly slots from 00:00 to 23:00 in the interviewer's timezone
    for (let hour = 0; hour < 24; hour++) {
      const slotStart = dayStart.plus({ hours: hour });
      const slotEnd = slotStart.plus({ hours: 1 });

      if (slotEnd > dayEnd) {
        break;
      }

      // Check if this hourly slot overlaps with any busy interval
      const overlapsBusy = busyIntervals.some((interval: { start: DateTime; end: DateTime }) => {
        return interval.start < slotEnd && interval.end > slotStart;
      });

      // Only include slots that are not busy and not past
      if (!overlapsBusy) {
        const isPast = slotEnd <= nowInZone;
        // Filter out past slots - only show available future slots
        if (!isPast) {
          const label = `${slotStart.toFormat('HH:mm')}-${slotEnd.toFormat('HH:mm')}`;
          availableSlots.push({
            label,
            isPast: false
          });
        }
      }
    }

    return availableSlots;
  }

  private formatTimeFromDate(date: Date): string {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  onOutlookSlotClick(interviewer: Interviewer, slot: any): void {
    // Only allow clicks when Outlook refresh is enabled, interviewer is selected, and slot is not past
    if (!this.isOutlookIntegrationActive || !this.isFreelancerSelected(interviewer) || slot.isPast) {
      return;
    }

    // Parse the slot label to extract start and end times
    // Format: "13:00-14:00" or "13:00–14:00"
    const slotLabel = slot.label || '';
    const hasEnDash = slotLabel.includes('–');
    const hasHyphen = slotLabel.includes('-');
    const separator = hasEnDash ? '–' : (hasHyphen ? '-' : '–');
    const timeParts = slotLabel.split(separator).map((p: string) => p.trim());
    
    if (timeParts.length !== 2) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Invalid slot format',
        detail: 'Unable to parse time slot. Please try another slot.',
        life: 2500
      });
      return;
    }

    const startTime = timeParts[0];
    const endTime = timeParts[1];

    // Ensure the interviewer is in selectedInterviewers
    const uniqueIdentifier = this.getInterviewerUniqueIdentifierValue(interviewer);
    const isAlreadySelected = this.selectedInterviewers.some(
      iv => this.getInterviewerUniqueIdentifierValue(iv) === uniqueIdentifier
    );

    if (!isAlreadySelected) {
      // Add interviewer to selectedInterviewers
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
      this.selectedInterviewers.push(interviewer);
      this.cdr.detectChanges();
    }

    // Get interviewer's timezone
    const interviewerTimezone = interviewer.timeZoneName || interviewer.timezone || '';
    
    // Find the timezone option that matches the interviewer's timezone
    let selectedTimezoneOption = null;
    if (interviewerTimezone) {
      selectedTimezoneOption = this.timezoneOptions.find(
        opt => opt.value === interviewerTimezone || 
        opt.data?.timeZoneName === interviewerTimezone
      );
    }

    // Set modal type to 'add-time-slot'
    this.modalType = 'add-time-slot';

    // Initialize time options if not already done
    if (this.startTimeOptions.length === 0 || this.endTimeOptions.length === 0) {
      this.initializeStartEndTimeOptions();
    }

    // Find matching start and end time options
    const startTimeOption = this.startTimeOptions.find(opt => opt.value === startTime);
    const endTimeOption = this.endTimeOptions.find(opt => opt.value === endTime);

    if (!startTimeOption || !endTimeOption) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Time slot not available',
        detail: 'The selected time slot is not available in the time options.',
        life: 2500
      });
      return;
    }

    // Set the selected start and end times
    this.selectedStartTimeValue = startTimeOption.value;
    this.selectedStartTimeOption = startTimeOption;
    this.selectedEndTimeValue = endTimeOption.value;
    this.selectedEndTimeOption = endTimeOption;

    // Update end time options based on selected start time
    this.updateEndTimeOptions();

    // Set the timezone (auto-picked from interviewer, but user can change)
    if (selectedTimezoneOption) {
      this.selectedTimezoneSecondaryValue = selectedTimezoneOption.value;
      this.selectedTimezoneSecondaryOption = selectedTimezoneOption;
      this.selectedTzSecondary = selectedTimezoneOption.value;
    } else if (interviewerTimezone) {
      // Fallback: try to find by timezone name
      const fallbackOption = this.timezoneOptions.find(
        opt => opt.value.toLowerCase().includes(interviewerTimezone.toLowerCase()) ||
        opt.data?.timeZoneName?.toLowerCase() === interviewerTimezone.toLowerCase()
      );
      if (fallbackOption) {
        this.selectedTimezoneSecondaryValue = fallbackOption.value;
        this.selectedTimezoneSecondaryOption = fallbackOption;
        this.selectedTzSecondary = fallbackOption.value;
      }
    }

    // Update the time slot option from start/end times
    this.updateSelectedTimeSlotFromStartEnd();

    // Reset availability status for selected interviewers
    this.selectedInterviewers.forEach(iv => {
      iv.isAvailable = undefined;
      iv.availabilityChecked = false;
    });

    // Open the modal
    this.syncModalDateWithActiveDate();
    this.showModal = true;
    this.lockBodyScroll();
    this.closeClientInterviewerForm();

    // Update modal times and check availability
    this.updateModalTimes();
    
    if (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary) {
      this.checkModalInterviewerAvailability();
    }

    setTimeout(() => {
      this.cdr.detectChanges();
    }, 0);
  }
}