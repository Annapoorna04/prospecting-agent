import { Component, Inject, PLATFORM_ID, OnInit, ChangeDetectorRef } from '@angular/core';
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
  badge?: string;
  available?: boolean;
  availableSlots: any[];
  matchingSlots: any[];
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
  isHighlighted?: boolean;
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
export class ScheduleInterViewTZV02Component implements OnInit {

  title = 'Schedule Interview';
  requiredSlot = '';
  requiredSlotMain = '';
  requiredSlotSecondary = '';
  timezones: any[] = [];
  selectedTz = '';
  selectedTzMain = '';
  selectedTzSecondary = '';

  selectedDate: Date = new Date();
  selectedDateQuick: Date = new Date();
  selectedDateCustom: Date = new Date();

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
    timezone: ''
  };

  candidateSlots: Slot[] = [];

  selectedSlotIndex = -1;
  selectedSlot: any = null;

  searchText = '';
  showOnlyMatching = false;
  selectedInterviewerType = '';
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

  timezoneOptions: any[] = [];
  selectedTimezoneMainOption: any = null;
  selectedTimezoneSecondaryOption: any = null;
  selectedModalTimezoneOption: any = null;

  private getSelectedDisplayTimezone(): string {
    const modalRaw = (this.showModal && this.modalType === 'add-time-slot')
      ? (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)
      : null;
    const raw = modalRaw || this.selectedTimezoneMainOption?.value || this.selectedTzMain || this.selectedTz;
    return this.timezoneService.resolveToIana(raw);
  }

  // Simple UTC offset-based time conversion utility
  private convertTimeWithOffset(timeStr: string, fromOffset: string, toOffset: string, dateStr?: string): string {
    try {
      // Parse time (handle formats like "16:30:00" or "16:30")
      const timeParts = timeStr.split(':');
      const hours = Number(timeParts[0]);
      const minutes = Number(timeParts[1] || 0);
      if (isNaN(hours) || isNaN(minutes)) return timeStr;

      // Parse offsets (format: "+05:30" or "-05:00")
      const parseOffset = (offset: string): number => {
        const sign = offset.charAt(0) === '+' ? 1 : -1;
        const [h, m] = offset.substring(1).split(':').map(Number);
        return sign * (h * 60 + m); // Return total minutes
      };

      const fromMinutes = parseOffset(fromOffset);
      const toMinutes = parseOffset(toOffset);

      // Convert to UTC first, then to target timezone
      let totalMinutes = hours * 60 + minutes - fromMinutes + toMinutes;

      // Handle day overflow/underflow
      if (totalMinutes >= 24 * 60) totalMinutes -= 24 * 60;
      if (totalMinutes < 0) totalMinutes += 24 * 60;

      const newHours = Math.floor(totalMinutes / 60);
      const newMinutes = totalMinutes % 60;

      return `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
    } catch (error) {
      return '';
    }
  }

  // Get offset from candidate or interviewer data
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

    const dateIso = this.selectedDateCustom.toISOString().split('T')[0];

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
    const hasClientInterviewers = (this.clientInterviewers && this.clientInterviewers.length > 0) || (this.addedClients && this.addedClients.length > 0);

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
    const localDateISO = `${(this.showModal && this.modalType === 'add-time-slot')
      ? (this.getCurrentActiveDate().toISOString().split('T')[0])
      : (this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0])}T00:00:00`;

    const startUtcClock = this.timezoneService.convertZoneTimeToUtcClock(localStart, displayZone, localDateISO, 'HH:mm');
    const endUtcClock = this.timezoneService.convertZoneTimeToUtcClock(localEnd, displayZone, localDateISO, 'HH:mm');
    if (startUtcClock) formObject.startTime = startUtcClock;
    if (endUtcClock) formObject.endTime = endUtcClock;
    formObject.candidateUserID = this.selectedCandidateDetails.userID;
    formObject.interviewerUserID = this.selectedInteviewer;
    formObject.timeZoneID = 1;
    formObject.status = "InterviewScheduled";
    const interviewDateStr = (this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0]);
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
      if (this.isManualScheduleRound) {
        this.isSpecialRound = false;
      }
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
        ...((this.addedClients || []).map(client => ({
          interviewerEmail: client.clientEmail,
          interviewerName: `${client.clientFirstName} ${client.clientLastName}`
        }))),
        ...((this.clientInterviewers || []).map(ci => ({
          interviewerEmail: ci.email,
          interviewerName: ci.name
        }))),
        ...((this.modalClientInterviewers || []).map(ci => ({
          interviewerEmail: ci.email,
          interviewerName: ci.name
        })))
      ];

      let payload: any = {
        "jobPostCode": this.jobPostCode,
        "startTime": this.timezoneService.toUtcIso( (dateToUse => { const year = dateToUse.getFullYear(); const month = String(dateToUse.getMonth() + 1).padStart(2, '0'); const day = String(dateToUse.getDate()).padStart(2, '0'); return `${year}-${month}-${day}`; })(this.selectedCandidateInterviewDate || this.getCurrentActiveDate()), localStart, this.getSelectedDisplayTimezone()),
        "round": this.currentRoundToSchedule,
        "candidateEmail": this.selectedCandidateDetails?.user?.email,
        "interviewerEmailList": interviewerEmailList,
        "clientInterviewerList": clientInterviewerList,
        "duration": duration,
        "isforceSchedule": true,
        "isSpecialRound": this.isSpecialRound,
        "specialRoundReason": this.candidate?.note || this.reasonForSpecialRound,
        "createdBy": this.loginData?.email,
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
          setTimeout(() => {
            this.goBack();
          }, 3500);
          this.loader.hideLoading();
          this.isPageLoading = false;
        },
        error: (err: any) => {
          let errormessage: any = sessionStorage.getItem('errorMassage');
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: errormessage,
            life: 2500
          });
          this.showModal = false;
          this.unlockBodyScroll();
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
        ...((this.addedClients || []).map(client => ({
          interviewerEmail: client.clientEmail,
          interviewerName: `${client.clientFirstName} ${client.clientLastName}`
        }))),
        ...((this.clientInterviewers || []).map(ci => ({
          interviewerEmail: ci.email,
          interviewerName: ci.name
        }))),
        ...((this.modalClientInterviewers || []).map(ci => ({
          interviewerEmail: ci.email,
          interviewerName: ci.name
        })))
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

      const payload: any = {
        jobPostCode: this.jobPostCode,
        startTime: this.timezoneService.toUtcIso(dateISOString, localStart, this.getSelectedDisplayTimezone()),
        round: this.currentRoundToSchedule,
        candidateEmail: this.selectedCandidateDetails?.user?.email,
        interviewerEmailList,
        clientInterviewerList: clientInterviewerList2,
        duration,
        isforceSchedule: true,
        isSpecialRound: false,
        specialRoundReason: this.candidate?.note || this.reasonForSpecialRound || '',
        createdBy: this.loginData?.email,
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
          setTimeout(() => { this.goBack(); }, 500);
          this.loader.hideLoading();
          this.isPageLoading = false;
        },
        error: (err: any) => {
          let errormessage: any = sessionStorage.getItem('errorMassage');
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: err?.error?.message || errormessage || 'Room Creation Failed',
            life: 2500
          });
          this.showModal = false;
          this.unlockBodyScroll();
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

    this.selectedDateQuick = new Date();
    this.selectedDateCustom = new Date();

    this.minDate = new Date();
    this.minDateQuick = new Date();
    this.minDateCustom = new Date();

    this.originalTimeSlotOptions = [];

    this.initializeTimeSlots();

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
    this.getCurrentDesignation();
    this.getCandidateAvailability();
    this.getInterviewerData();
    this.route.queryParams.subscribe(params => {
      const scheduleRound = params['scheduleRound'];

      if (scheduleRound === 'special') {
        this.isFromSpecialRound = true;
        this.isFromManualEntry = false;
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

  private loadTimezonesFromMasterData(): void {
    this.commonService.getMasterData().subscribe({
      next: (response: any) => {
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
          this.timezoneOptions = timeZones.map((tz: any) => ({
            label: `${tz.timeZoneName} (UTC${tz.utcOffset})`,
            value: tz.timeZoneName,
            data: tz
          }));

          this.selectedTz = '' as any;
          this.selectedTzMain = '' as any;
          this.selectedTimezoneMainOption = null as any;
          this.selectedTzSecondary = '';
          this.selectedTimezoneSecondaryOption = null as any;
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
      this.currentRound = params['currentRound'] ? Number(params['currentRound']) : 1;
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
      }
    });

    this.companyID = this.userService.hasCompanyProfile();

    const login = this.loginData;
    if (login?.companyID && !this.companyID) {
      this.companyID = login.companyID;
    }
  }

  private getInterviewerData(): void {
    if (!this.jobPostID || !this.companyID) {
      this.setLoadingState('interviewerData', true);
      return;
    }

    this.isLoadingInterviewers = true;
    this.interviewerLoadError = false;

    // Preserve newly added interviewers before fetching fresh data
    const newlyAddedInterviewers = this.allInterviewers.filter(iv => iv.isNewlyAddedFromSearch);

    const currentDate = this.getCurrentActiveDate();

    const payload = {
      JobPostID: this.jobPostID,
      CompanyID: this.companyID,
      Round: 1,
      PageOffSet: 1,
      PageSize: 100,
      start: this.getUTCDateString(currentDate),
      end: this.getUTCDateString(currentDate),
      score: 0,
      name: ''
    };

    this.candidateService.getInterviewerAndAvailabilityV2(payload).subscribe({
      next: (response: any) => {
        this.isLoadingInterviewers = false;
        if (response && response.data) {
          this.processInterviewerResponse(response.data);
          // Restore newly added interviewers after processing fresh data
          if (newlyAddedInterviewers.length > 0) {
            newlyAddedInterviewers.forEach(interviewer => {
              const existingIndex = this.allInterviewers.findIndex(iv => iv.email === interviewer.email);
              if (existingIndex === -1) {
                this.allInterviewers.unshift(interviewer);
              }
            });
          }
        } else {
          this.allInterviewers = [];
          // Restore newly added interviewers even if no fresh data
          if (newlyAddedInterviewers.length > 0) {
            this.allInterviewers = [...newlyAddedInterviewers];
          }
        }

        this.refreshCurrentInterviewers();
        this.setLoadingState('interviewerData', true);
      },
      error: (error) => {
        this.isLoadingInterviewers = false;
        this.interviewerLoadError = true;
        this.allInterviewers = [];
        // Restore newly added interviewers even on error
        if (newlyAddedInterviewers.length > 0) {
          this.allInterviewers = [...newlyAddedInterviewers];
        }
        this.refreshCurrentInterviewers();
        this.setLoadingState('interviewerData', true); // Still mark as loaded even on error
      }
    });
  }

  private processInterviewerResponse(interviewersData: any[]): void {
    this.allInterviewers = interviewersData.map((interviewer: any) => {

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
  }


  private initializeInterviewerAvailabilityStatus(): void {
    this.allInterviewers.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = false;
    });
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
        return apiDate.toDateString() === selectedMomentDate.toDateString();
      }
    );

    if (dateSpecificAvailability && dateSpecificAvailability.availabilityTimeDTO?.length > 0) {
      // Use simple offset conversion for date-specific availability
      const interviewerOffset = this.getInterviewerOffset(interviewer);
      const displayOffset = this.getDisplayOffset();

      dateSpecificAvailability.availabilityTimeDTO.forEach((slot: any) => {
        const startLabel = this.convertTimeWithOffset(String(slot.startTime), interviewerOffset, displayOffset);
        const endLabel = this.convertTimeWithOffset(String(slot.endTime), interviewerOffset, displayOffset);
        processedSlots.push({ label: `${startLabel}–${endLabel}`, isPast: false });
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
        // Use simple offset conversion for day-specific availability
        const interviewerOffset = this.getInterviewerOffset(interviewer);
        const displayOffset = this.getDisplayOffset();

        daySpecificAvailability.availabilityTimeDTO.forEach((slot: any) => {
          if (slot.startTime && slot.endTime && slot.startTime !== 'Invalid date' && slot.endTime !== 'Invalid date') {
            try {
              const startInDisplayZone = this.convertTimeWithOffset(slot.startTime, interviewerOffset, displayOffset);
              const endInDisplayZone = this.convertTimeWithOffset(slot.endTime, interviewerOffset, displayOffset);

              const hourlySlots = this.divideTimeRangeIntoHourlySlots(startInDisplayZone, endInDisplayZone);
              processedSlots.push(...hourlySlots);
            } catch (error) {
              const hourlySlots = this.divideTimeRangeIntoHourlySlots(slot.startTime, slot.endTime);
              processedSlots.push(...hourlySlots);
            }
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


    const matchingSlots = interviewerSlots.filter(slot =>
      slot.label === this.selectedSlot.label
    );



    const filteredMatchingSlots = this.filterPastTimeSlots(matchingSlots);

    return filteredMatchingSlots;
  }


  private findMatchingSlotsByTimezone(interviewerSlots: Slot[], interviewer: Interviewer): Slot[] {
    try {

      const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
      const interviewerZone = this.getInterviewerIanaZoneFromAPI(interviewer);
      const selectedDate = this.getCurrentActiveDate();
      const dateString = selectedDate.toISOString().split('T')[0];
      const candidateSlotStart = this.selectedSlot.label.split('–')[0].trim();
      const candidateTimeInInterviewerZone = this.convertTimeBetweenZones(
        candidateSlotStart,
        candidateZone,
        interviewerZone,
        dateString
      );
      const matchingSlots = interviewerSlots.filter(slot => {
        const slotStart = slot.label.split('–')[0].trim();
        return slotStart === candidateTimeInInterviewerZone;
      });
      const filteredMatchingSlots = this.filterInterviewerPastTimeSlots(matchingSlots, interviewer);
      const convertedMatchingSlots = filteredMatchingSlots.map(slot => ({
        ...slot,
        label: this.convertSlotLabelToInterviewerTimezone(slot, interviewer, dateString)
      }));
      return convertedMatchingSlots;
    } catch (error) {
      return [];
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

      const timezoneParts = interviewer.timeZoneName.split(' ');
      const cityRegion = timezoneParts[0];
      const offset = interviewer.utcOffset;

      timezone = `${cityRegion} (${offset})`;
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


  private testTimeFormatting(): void { }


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
    const newlyAddedInterviewers = this.allInterviewers.filter(iv => iv.isNewlyAddedFromSearch);
    const combinedInterviewers = [...newlyAddedInterviewers];
    filteredInterviewers.forEach(iv => {
      if (!iv.isNewlyAddedFromSearch) {
        combinedInterviewers.push(iv);
      }
    });
    this.currentInterviewers = combinedInterviewers;
  }
  onSearchTextChange(): void {
    if (this.searchText && this.searchText.trim().length > 0) {
      this.searchInterviewersByAPI(this.searchText.trim());
    } else {
      this.showSearchDropdown = false;
      this.searchResults = [];
      this.noInterviewersFound = false;
      // Don't call getInterviewerData() when clearing search to avoid visible refresh
      // The base interviewer data is already loaded and newly added cards are preserved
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
          // Check if the response indicates no interviewers found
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
          // Apply the same timezone formatting logic as existing interviewers
          const zoneIana = this.resolveInterviewerIanaZone(response.data);
          const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
          const zoneLabel = `${zoneIana} (${zoneAbbr})`;

          const fullInterviewer = {
            id: response.data.userProfiles?.userProfileID || 0,
            name: `${response.data.userProfiles?.user?.firstName || ''} ${response.data.userProfiles?.user?.lastname || ''}`.trim() || '',
            avatar: response.data.userProfiles?.user?.resume || '',
            timezone: response.data.userProfiles?.userDetails?.timezone || '',
            rate: response.data.hourlyRate !== undefined && response.data.hourlyRate !== null ? `$${response.data.hourlyRate}/hr` : '',
            score: response.data.score || 0,
            badge: response.data.isExternalInterviewer ? 'Freelance Interviewer' : 'Internal Interviewer',
            available: true,
            availableSlots: [],
            matchingSlots: [],
            userProfiles: response.data.userProfiles,
            hourlyRate: response.data.hourlyRate,
            isExternalInterviewer: response.data.isExternalInterviewer,
            timeZoneName: response.data.timeZoneName,
            utcOffset: response.data.utcOffset,
            zoneLabel: zoneLabel,
            userAvailabilityDateTime: response.data.userAvailabilityDateTime || [],
            userAvailabilityDayTime: response.data.userAvailabilityDayTime || [],
            isAvailable: true,
            availabilityChecked: true,
            email: interviewer.email
          };
          this.addInterviewerToMainList(fullInterviewer, response.data);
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
  private addInterviewerToMainList(interviewer: Interviewer, availabilityData: any): void {
    const existingInterviewerIndex = this.allInterviewers.findIndex(iv => iv.email === interviewer.email);
    if (existingInterviewerIndex !== -1) {
      if (interviewer.email) {
        this.highlightInterviewer(interviewer.email);
      }
      const existingInterviewer = this.allInterviewers[existingInterviewerIndex];
      this.allInterviewers.splice(existingInterviewerIndex, 1);
      this.allInterviewers.unshift(existingInterviewer);
      this.refreshCurrentInterviewers();
      this.cdr.detectChanges();
      return;
    }
    const processedInterviewer = {
      ...interviewer,
      userAvailabilityDateTime: availabilityData.userAvailabilityDateTime || [],
      userAvailabilityDayTime: availabilityData.userAvailabilityDayTime || [],
      isAvailable: true,
      availabilityChecked: true,
      isNewlyAddedFromSearch: true,
      availableSlots: interviewer.availableSlots || [],
      matchingSlots: interviewer.matchingSlots || []
    };
    this.allInterviewers.unshift(processedInterviewer);
    this.refreshCurrentInterviewers();
    this.cdr.detectChanges();
    
    // Highlight newly added interviewer from search
    if (interviewer.email) {
      this.highlightInterviewer(interviewer.email);
    }
  }
  private formatDateForAPI(date: Date): string {
    return date.toISOString().split('T')[0];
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
      const dateData = { date: this.selectedDateQuick.toISOString().split('T')[0] };
      this.selectCandidateAvailability(dateData, slot);
    }
    this.updateInterviewerMatchingSlots();
  }
  private updateInterviewerMatchingSlots(): void {
    this.allInterviewers.forEach(interviewer => {
      interviewer.matchingSlots = this.findMatchingSlots(interviewer.availableSlots, interviewer);
    });
    this.refreshCurrentInterviewers();
  }

  isSlotMatching(interviewer: Interviewer, slot: Slot): boolean {
    if (!this.selectedSlot) return false;
    return slot.label === this.selectedSlot.label;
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
    // Check if there are actual matching slots in the matchingSlots array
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
    // Use email as the unique identifier, fallback to userID if email is not available
    const uniqueIdentifier = interviewer.email || interviewer.userProfiles?.userID || interviewer.id;
    const index = this.selectedInterviewers.findIndex(iv => 
      (iv.email || iv.userProfiles?.userID || iv.id) === uniqueIdentifier
    );
    const userID = interviewer.userProfiles?.userID || interviewer.id;
    if (index > -1) {
      this.selectedInterviewers.splice(index, 1);
      delete this.interviewerSelections[userID];
    } else {
      this.selectedInterviewers.push(interviewer);
      if (this.selectedSlot && interviewer.matchingSlots?.length > 0) {
        const matchingSlot = interviewer.matchingSlots[0];
        this.interviewerSelections[userID] = {
          date: this.getCurrentActiveDate().toISOString().split('T')[0],
          slot: matchingSlot,
          email: interviewer.userProfiles?.user?.email || '',
          hourlyRate: interviewer.hourlyRate || 0
        };
      }
    }
  }

  isInterviewerSelected(interviewer: Interviewer): boolean {
    // Use email as the unique identifier, fallback to userID if email is not available
    const uniqueIdentifier = interviewer.email || interviewer.userProfiles?.userID || interviewer.id;
    return this.selectedInterviewers.some(iv => 
      (iv.email || iv.userProfiles?.userID || iv.id) === uniqueIdentifier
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

    console.log('=== proceedWithSelectedInterviewers START ===');
    console.log('proceedWithSelectedInterviewers - participantCount:', participantCount);
    console.log('proceedWithSelectedInterviewers - selectedSlot:', this.selectedSlot);

    if (participantCount === 0) {
      console.log('proceedWithSelectedInterviewers - no participants, returning');
      return;
    }

    if (this.selectedSlot) {
      this.modalType = 'interview-preview';
      console.log('proceedWithSelectedInterviewers - setting modalType to interview-preview');
    } else {
      this.modalType = 'add-time-slot';
      console.log('proceedWithSelectedInterviewers - setting modalType to add-time-slot');
    }

    this.showModal = true;
    this.lockBodyScroll();

    this.closeClientInterviewerForm();

    if (this.modalType === 'add-time-slot') {
      // this.updateModalCandidateCardDisplay();
      // Update modal times when opening the modal
      this.updateModalTimes();
    } else if (this.modalType === 'interview-preview') {
      // Update modal interviewer displays when opening the interview-preview modal
    this.updateModalInterviewerDisplays();
    }

    this.rebuildModalTimeSlotOptionLabels();

    if (this.selectedInterviewers.length > 0) {
      this.resetNewModalInterviewerAvailabilityStatus();
      this.checkModalInterviewerAvailabilityOnOpen();
    }
    
    console.log('=== proceedWithSelectedInterviewers END ===');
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
    return interviewer.name + interviewer.badge;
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
    console.log('onTimeSlotMainChange - selectedOption:', selectedOption);
    this.selectedTimeSlotMainOption = selectedOption;
    this.requiredSlotMain = selectedOption.value;
    
    // Update main times immediately when time slot changes (before other updates)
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
    console.log('onTimezoneMainChange - selectedOption:', selectedOption);
    this.selectedTimezoneMainOption = selectedOption;
    this.selectedTzMain = selectedOption.value;
    
    // Update main times immediately when timezone changes (before other updates)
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

    // Update modal times immediately when time slot changes
    this.updateModalTimes();

    // Removed: this.updateModalInterviewerDisplays(); // Let updateModalTimes() handle modal updates


    if (this.selectedInterviewers.length > 0) {
      if (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary) {
        this.checkModalInterviewerAvailability();
      } else {
        this.showModalAvailabilityValidationError();
      }
    }
  }


  onTimezoneSecondaryChange(selectedOption: any): void {
    this.selectedTimezoneSecondaryOption = selectedOption;
    this.selectedTzSecondary = selectedOption.value;

    // Update modal times immediately when timezone changes
    this.updateModalTimes();

    // Removed: this.updateModalInterviewerDisplays(); // Let updateModalTimes() handle modal updates


    if (this.selectedInterviewers.length > 0) {
      if (this.selectedTimeSlotSecondaryOption?.value) {
        this.checkModalInterviewerAvailability();
      } else {
        this.showModalAvailabilityValidationError();
      }
    }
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
  }

  goBack(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    try {
      this.location.back();
      return;
    } catch { }

    this.router.navigate(['/company/jobs']);
  }

  onDateSelectedQuick(event: any): void {
        console.log('onDateSelectedQuick - event:', event);
    console.log('onDateSelectedQuick - event type:', typeof event);
    console.log('onDateSelectedQuick - event instanceof Date:', event instanceof Date);
    console.log('onDateSelectedQuick - selectedTimeSlotMainOption before:', this.selectedTimeSlotMainOption);
        console.log('onDateSelectedQuick - selectedTimezoneMainOption before:', this.selectedTimezoneMainOption);
    
        // Locate this line and ensure it's present and looks like this:
    this.selectedDateQuick = event;
        // *** ADD THIS NEW LINE IMMEDIATELY AFTER THE ABOVE ASSIGNMENT ***
        console.log('onDateSelectedQuick - this.selectedDateQuick AFTER assignment:', this.selectedDateQuick);
    
        // Removed: this.selectedSlotIndex = -1;
        // Removed: this.selectedSlot = null;
    
        this.getCandidateAvailability(); // This might trigger updates, but we need final display

    if (this.jobPostID && this.companyID) {
          this.getInterviewerData(); // This might trigger updates, but we need final display
    }

    this.rebuildTimeSlotOptionLabels();
        this.updateTab2ParticipantDisplays(); // Re-calculate interviewer displays

        this.recalculateAllDisplaySlots(); // Re-calculate all slots and their displays

    this.resetInterviewerAvailabilityStatus();

    this.checkMainTabInterviewerAvailabilityOnDemand();

    // Removed: this.updateModalInterviewerDisplays(); // Let updateModalTimes() handle modal updates

        // Update main times LAST to ensure it's not overridden by other methods
        this.updateMainTimes(); // Ensure final display update after all other processing
  }

  onDateSelectedCustom(event: any): void {
       console.log('onDateSelectedCustom - event:', event);
    console.log('onDateSelectedCustom - event type:', typeof event);
    console.log('onDateSelectedCustom - event instanceof Date:', event instanceof Date);
    console.log('onDateSelectedCustom - selectedTimeSlotMainOption before:', this.selectedTimeSlotMainOption);
    console.log('onDateSelectedCustom - selectedTimezoneMainOption before:', this.selectedTimezoneMainOption);
    this.selectedDateCustom = event;

    // Removed: this.selectedSlotIndex = -1;
    // Removed: this.selectedSlot = null;

    this.getCandidateAvailability(); // This might trigger updates, but we need final display

    if (this.jobPostID && this.companyID) {
      this.getInterviewerData(); // This might trigger updates, but we need final display
    2779    }

    this.rebuildTimeSlotOptionLabels();
    this.updateTab2ParticipantDisplays(); // Re-calculate interviewer displays

    this.recalculateAllDisplaySlots(); // Re-calculate all slots and their displays

    this.resetInterviewerAvailabilityStatus();

    this.checkMainTabInterviewerAvailabilityOnDemand();

    // Removed: this.updateModalInterviewerDisplays(); // Let updateModalTimes() handle modal updates

    // Update main times LAST to ensure it's not overridden by other methods
    this.updateMainTimes(); // Ensure final display update after all other processing

    // Update modal times LAST to ensure it's not overridden by other methods
    this.updateModalTimes(); // Ensure final display update after all other processing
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
    this.route.queryParams.subscribe(params => {
      const userID = params['userID'];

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
            this.setLoadingState('candidateData', true); // Still mark as loaded even on error
          }
        });
      } else {
        this.setLoadingState('candidateData', true);
      }
    });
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
    // Removed: this.updateCandidateCardDisplay(); // Let updateMainTimes() handle candidate time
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

    if (interviewer.timeZoneName && interviewer.utcOffset) {

      interviewerZone = this.getInterviewerIanaZoneFromAPI(interviewer);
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
    // Removed: this.updateCandidateCardDisplay(); // Let updateMainTimes() handle candidate time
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


    // Return empty array if no slots found
    return slots;
  }


  private generateTimeSlotsForSelectedDate(availabilityData: UserAvailabilityDayTime[]): Slot[] {
    const slots: Slot[] = [];

    // Get the selected day name
    const selectedDay = this.getCurrentActiveDate().toLocaleDateString('en-US', { weekday: 'long' });

    // Find availability for the selected day
    const dayData = availabilityData.find(day => day.day === selectedDay);

    if (dayData && dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
      // Use simple offset conversion
      const candidateOffset = this.getCandidateOffset();
      const displayOffset = this.getDisplayOffset();

      dayData.availabilityTimeDTO.forEach(timeRange => {
        try {
          // Convert from candidate timezone to display timezone using simple offset conversion
          const startInDisplayZone = this.convertTimeWithOffset(timeRange.startTime, candidateOffset, displayOffset);
          const endInDisplayZone = this.convertTimeWithOffset(timeRange.endTime, candidateOffset, displayOffset);

          // Divide the time range into hourly slots
          const daySlots = this.divideTimeRangeIntoHourlySlots(startInDisplayZone, endInDisplayZone);
          slots.push(...daySlots);
        } catch (error) {
          // Fallback to original times if conversion fails
          const daySlots = this.generateSlotsForTimeRange(
            timeRange.startTime,
            timeRange.endTime,
            selectedDay
          );
          slots.push(...daySlots);
        }
      });
    }

    // Return empty array if no slots found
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

      const timezone = this.timezoneService.getTimezoneByCountryId(countryID);

      const abbreviation = this.timezoneService.getTimezoneAbbreviation(timezone);

      if (abbreviation === 'IST') {
        return 'IST (+05:30)';
      } else if (abbreviation === 'GMT') {
        return 'GMT (+00:00)';
      } else if (abbreviation === 'EST') {
        return 'EST (-05:00)';
      } else if (abbreviation === 'PST') {
        return 'PST (-08:00)';
      }

      return `${abbreviation} (${abbreviation} Time)`;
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
      console.log('=== updateTab2ParticipantDisplays START ===');
      
      // Get selected values with defaults
      let selectedTimeSlot = this.selectedTimeSlotMainOption;
      let selectedTimezone = this.selectedTimezoneMainOption;

      // Use default values if none selected
      if (!selectedTimeSlot) {
        selectedTimeSlot = {
          label: '16:00–17:00',
          value: '16:00–17:00'
        };
      }

      if (!selectedTimezone) {
        selectedTimezone = {
          label: 'Central Standard Time (UTC-06:00)',
          value: 'Central Standard Time'
        };
      }

      const zoneFromDropdown = this.timezoneService.resolveToIana(selectedTimezone.value || this.selectedTzMain);

      // Get the correct selected date based on active tab
      const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
      
      console.log('updateTab2ParticipantDisplays - selectedDate:', selectedDate);
      console.log('updateTab2ParticipantDisplays - activeTab:', this.activeTab);
      
      // Construct local date string from date components to prevent UTC shifting
      let localDate: string;
      if (selectedDate instanceof Date) {
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const day = String(selectedDate.getDate()).padStart(2, '0');
        localDate = `${year}-${month}-${day}`;
      } else {
        localDate = selectedDate;
      }
      
      console.log('updateTab2ParticipantDisplays - localDate:', localDate);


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
        console.log('updateTab2ParticipantDisplays - processing selectedInterviewers, count:', this.selectedInterviewers.length);
        this.selectedInterviewers = this.selectedInterviewers.map((iv: any, index: number) => {
          const zone = this.resolveInterviewerIanaZone(iv);
          const s = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const e = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${zone} (${s.abbr})`;
          
          console.log(`updateTab2ParticipantDisplays - interviewer ${index} (${iv.name}) - tabDisplaySlot: ${s.time}–${e.time}, tabDisplayDate: ${s.date}`);
          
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


      console.log('=== updateTab2ParticipantDisplays END ===');
      this.cdr.detectChanges();
    } catch { 
      this.cdr.detectChanges();
    }
  }


  /**
   * Updates main interface times for both candidate and interviewers when dropdowns change
   */
  private updateMainTimes(): void {
    try {
      // Get selected values - use the actual selected date from UI, not system date
      const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
      let selectedTimeSlot = this.selectedTimeSlotMainOption;
      let selectedTimezone = this.selectedTimezoneMainOption;

      // Debug logging
      console.log('=== updateMainTimes START ===');
      console.log('updateMainTimes - selectedDate:', selectedDate);
      console.log('updateMainTimes - selectedDate type:', typeof selectedDate);
      console.log('updateMainTimes - selectedDate instanceof Date:', selectedDate instanceof Date);
      console.log('updateMainTimes - selectedDate.toISOString():', selectedDate?.toISOString());
      console.log('updateMainTimes - selectedDate.toDateString():', selectedDate?.toDateString());
      console.log('updateMainTimes - activeTab:', this.activeTab);
      console.log('updateMainTimes - selectedTimeSlot:', selectedTimeSlot);
      console.log('updateMainTimes - selectedTimezone:', selectedTimezone);
      console.log('updateMainTimes - this.selectedDateQuick:', this.selectedDateQuick);
      console.log('updateMainTimes - this.selectedDateCustom:', this.selectedDateCustom);

      // If no date is selected, return early
      if (!selectedDate) {
        console.log('updateMainTimes - no date selected, returning early');
        console.log('=== updateMainTimes END (no date) ===');
        return;
      }

      // Use default time slot if none selected (16:00-17:00 as per user's example)
      if (!selectedTimeSlot) {
        selectedTimeSlot = {
          label: '16:00–17:00',
          value: '16:00–17:00'
        };
        console.log('updateMainTimes - using default time slot:', selectedTimeSlot);
      }

      // Use default timezone if none selected (Central Standard Time as per user's example)
      if (!selectedTimezone) {
        selectedTimezone = {
          label: 'Central Standard Time (UTC-06:00)',
          value: 'Central Standard Time'
        };
        console.log('updateMainTimes - using default timezone:', selectedTimezone);
      }

      // Parse time slot (e.g., "09:00–10:00")
      const timeSlotLabel = selectedTimeSlot.label || selectedTimeSlot.value || '';
      const timeParts = timeSlotLabel.split(/[–-]/).map((p: string) => p.trim());
      if (timeParts.length !== 2) {
        console.log('updateMainTimes - invalid time slot format:', timeSlotLabel);
        console.log('=== updateMainTimes END (invalid time slot) ===');
        return;
      }

      const [startTime, endTime] = timeParts;
      console.log('updateMainTimes - selectedDate.toISOString():', selectedDate.toISOString());
      console.log('updateMainTimes - selectedDate.toISOString().split(\'T\')[0]:', selectedDate.toISOString().split('T')[0]);
      
      // Create date string in the selected timezone instead of converting to UTC
      // Removed: const year = selectedDate.getFullYear();
      // Removed: const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      // Removed: const day = String(selectedDate.getDate()).padStart(2, '0');
      // Removed: const dateString = `${year}-${month}-${day}`;


      // Handle midnight crossing (e.g., "23:00-00:00")
      // Removed: let endDateString = dateString;
      // Removed: if (this.isTimeCrossingMidnight(startTime, endTime)) {
      // Removed:   // If end time is earlier than start time, it crosses midnight
      // Removed:   const nextDay = new Date(selectedDate);
      // Removed:   nextDay.setDate(nextDay.getDate() + 1);
      // Removed:   const nextYear = nextDay.getFullYear();
      // Removed:   const nextMonth = String(nextDay.getMonth() + 1).padStart(2, '0');
      // Removed:   const nextDayStr = String(nextDay.getDate()).padStart(2, '0');
      // Removed:   endDateString = `${nextYear}-${nextMonth}-${nextDayStr}`;
      // Removed: }

      // Resolve timezone to IANA format
      const ianaTimezone = this.timezoneService.resolveToIana(selectedTimezone.value);
      console.log('updateMainTimes - ianaTimezone:', ianaTimezone);

      // Create Luxon DateTime object in the selected timezone
      const localDateTime = DateTime.fromJSDate(selectedDate).setZone(ianaTimezone, { keepLocalTime: true });
      // Construct date strings from Luxon DateTime to prevent UTC shifting
      const year = localDateTime.year;
      const month = String(localDateTime.month).padStart(2, '0');
      const day = String(localDateTime.day).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      console.log('updateMainTimes - dateString (local from Luxon):', dateString);

      // Handle midnight crossing (e.g., "23:00-00:00")
      let endDateString = dateString;
      if (this.isTimeCrossingMidnight(startTime, endTime)) {
        // If end time is earlier than start time, it crosses midnight
        const nextDayLuxon = localDateTime.plus({ days: 1 });
        const nextYear = nextDayLuxon.year;
        const nextMonth = String(nextDayLuxon.month).padStart(2, '0');
        const nextDayStr = String(nextDayLuxon.day).padStart(2, '0');
        endDateString = `${nextYear}-${nextMonth}-${nextDayStr}`;
      }

      // Debug logs before UTC conversion

      console.log('updateMainTimes - startTime:', startTime, 'endTime:', endTime);
      console.log('updateMainTimes - selectedTimezone.value:', selectedTimezone.value);
      console.log('updateMainTimes - ianaTimezone:', ianaTimezone);

      // Convert to UTC using the resolved IANA timezone
      const utcStart = this.timezoneService.toUtcIso(dateString, startTime, ianaTimezone);
      const utcEnd = this.timezoneService.toUtcIso(endDateString, endTime, ianaTimezone);

      console.log('updateMainTimes - utcStart:', utcStart, 'utcEnd:', utcEnd);
      console.log('=== updateMainTimes END ===');

      // Update candidate time display
      console.log('DEBUG: Calling updateCandidateMainTime with utcStart:', utcStart, 'utcEnd:', utcEnd);
      this.updateCandidateMainTime(utcStart, utcEnd);

      // Removed: this.updateInterviewerMainTimes(utcStart, utcEnd); // Let updateTab2ParticipantDisplays() handle interviewer times

    } catch (error) {
      console.error('Error updating main times:', error);
    }
  }

  /**
   * Updates modal times for both candidate and interviewers when dropdowns change
   */
  private updateModalTimes(): void {
    try {
      if (!this.showModal || this.modalType !== 'add-time-slot') {
        return;
      }

      console.log('=== updateModalTimes START ===');
      console.log('updateModalTimes - activeTab:', this.activeTab);
      console.log('updateModalTimes - selectedDateQuick:', this.selectedDateQuick);
      console.log('updateModalTimes - selectedDateCustom:', this.selectedDateCustom);

      // Get selected values - use the actual selected date from UI, not just custom tab
      const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
      let selectedTimeSlot = this.selectedTimeSlotSecondaryOption;
      let selectedTimezone = this.selectedTimezoneSecondaryOption;

      // If no date is selected, return early
      if (!selectedDate) {
        return;
      }

      // Use default time slot if none selected (16:00-17:00 as per user's example)
      if (!selectedTimeSlot) {
        selectedTimeSlot = {
          label: '16:00–17:00',
          value: '16:00–17:00'
        };
      }

      // Use default timezone if none selected (Central Standard Time as per user's example)
      if (!selectedTimezone) {
        selectedTimezone = {
          label: 'Central Standard Time (UTC-06:00)',
          value: 'Central Standard Time'
        };
      }

      // Parse time slot (e.g., "09:00–10:00")
      const timeSlotLabel = selectedTimeSlot.label || selectedTimeSlot.value || '';
      const timeParts = timeSlotLabel.split(/[–-]/).map((p: string) => p.trim());
      if (timeParts.length !== 2) {
        return;
      }

      const [startTime, endTime] = timeParts;
      
      // Create date string in the selected timezone instead of converting to UTC
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;

      // Handle midnight crossing (e.g., "23:00-00:00")
      let endDateString = dateString;
      if (this.isTimeCrossingMidnight(startTime, endTime)) {
        // If end time is earlier than start time, it crosses midnight
        const nextDay = new Date(selectedDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextYear = nextDay.getFullYear();
        const nextMonth = String(nextDay.getMonth() + 1).padStart(2, '0');
        const nextDayStr = String(nextDay.getDate()).padStart(2, '0');
        endDateString = `${nextYear}-${nextMonth}-${nextDayStr}`;
      }

      // Resolve timezone to IANA format
      const ianaTimezone = this.timezoneService.resolveToIana(selectedTimezone.value);

      // Convert to UTC using the resolved IANA timezone
      const utcStart = this.timezoneService.toUtcIso(dateString, startTime, ianaTimezone);
      const utcEnd = this.timezoneService.toUtcIso(endDateString, endTime, ianaTimezone);

      console.log('updateModalTimes - selectedDate:', selectedDate);
      console.log('updateModalTimes - utcStart:', utcStart);
      console.log('updateModalTimes - utcEnd:', utcEnd);

      // Update candidate time display
      this.updateCandidateModalTime(utcStart, utcEnd);

      // Update interviewer times
      this.updateInterviewerModalTimes(utcStart, utcEnd);

      console.log('=== updateModalTimes END ===');

    } catch (error) {
      console.error('Error updating modal times:', error);
    }
  }

  /**
   * Updates candidate time display in main interface
   */
  private updateCandidateMainTime(utcStart: string, utcEnd: string): void {
    try {
      console.log('=== updateCandidateMainTime START ===');
      console.log('updateCandidateMainTime - utcStart:', utcStart, 'utcEnd:', utcEnd);
      console.log('updateCandidateMainTime - this.candidate.countryID:', this.candidate.countryID);
      
      // Get candidate timezone
      const candidateTimezone = this.timezoneService.resolveToIana(
        this.timezoneService.getTimezoneByCountryId(this.candidate.countryID || 0)
      );
      
      console.log('updateCandidateMainTime - candidateTimezone:', candidateTimezone);

      // Convert UTC times to candidate timezone using proper UTC conversion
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

      console.log('updateCandidateMainTime - candidateStartParts:', candidateStartParts);
      console.log('updateCandidateMainTime - candidateEndParts:', candidateEndParts);

      const timezoneAbbr = this.timezoneService.getTimezoneAbbreviation(candidateTimezone);
      console.log('updateCandidateMainTime - timezoneAbbr:', timezoneAbbr);

      // Format candidate time display with consistent date format
      this.candidate.time = `${candidateStartParts.time}–${candidateEndParts.time} | ${candidateStartParts.date}`;
      
      console.log('updateCandidateMainTime - final candidate.time:', this.candidate.time);
      console.log('=== updateCandidateMainTime END ===');

    } catch (error) {
      console.error('Error updating candidate main time:', error);
      this.candidate.time = '';
    }
  }

  /**
   * Updates candidate time display in modal
   */
  private updateCandidateModalTime(utcStart: string, utcEnd: string): void {
    try {
      // Get candidate timezone
      const candidateTimezone = this.timezoneService.resolveToIana(
        this.timezoneService.getTimezoneByCountryId(this.candidate.countryID || 0)
      );

      // Convert UTC times to candidate timezone using proper UTC conversion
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

      // Format candidate time display with consistent date format
      this.candidate.time = `${candidateStartParts.time}–${candidateEndParts.time} | ${candidateStartParts.date}`;

    } catch (error) {
      console.error('Error updating candidate modal time:', error);
      this.candidate.time = '';
    }
  }

  /**
   * Updates interviewer main times
   */
  private updateInterviewerMainTimes(utcStart: string, utcEnd: string): void {
    try {
      if (!this.selectedInterviewers || this.selectedInterviewers.length === 0) {
        return;
      }

      this.selectedInterviewers.forEach(interviewer => {
        try {
          // Get interviewer timezone
          const interviewerTimezone = this.getInterviewerIanaTimezone(interviewer);

          // Convert UTC times to interviewer timezone using proper UTC conversion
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

          // Update interviewer main display properties with consistent format
          interviewer.tabDisplaySlot = `${interviewerStartParts.time}–${interviewerEndParts.time}`;
          interviewer.tabDisplayDate = interviewerStartParts.date;

        } catch (error) {
          console.error(`Error updating interviewer ${interviewer.name} main time:`, error);
          interviewer.tabDisplaySlot = '';
          interviewer.tabDisplayDate = '';
        }
      });

    } catch (error) {
      console.error('Error updating interviewer main times:', error);
    }
  }

  /**
   * Updates interviewer modal times
   */
  private updateInterviewerModalTimes(utcStart: string, utcEnd: string): void {
    try {
      console.log('=== updateInterviewerModalTimes START ===');
      console.log('updateInterviewerModalTimes - utcStart:', utcStart, 'utcEnd:', utcEnd);
      console.log('updateInterviewerModalTimes - selectedInterviewers.length:', this.selectedInterviewers?.length);
      
      if (!this.selectedInterviewers || this.selectedInterviewers.length === 0) {
        console.log('updateInterviewerModalTimes - no selected interviewers, returning');
        return;
      }

      this.selectedInterviewers.forEach((interviewer, index) => {
        try {
          console.log(`updateInterviewerModalTimes - processing interviewer ${index}:`, interviewer.name);
          
          // Get interviewer timezone
          const interviewerTimezone = this.getInterviewerIanaTimezone(interviewer);
          console.log(`updateInterviewerModalTimes - interviewer ${index} timezone:`, interviewerTimezone);

          // Convert UTC times to interviewer timezone using proper UTC conversion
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

          console.log(`updateInterviewerModalTimes - interviewer ${index} startParts:`, interviewerStartParts);
          console.log(`updateInterviewerModalTimes - interviewer ${index} endParts:`, interviewerEndParts);

          // Update interviewer modal display properties with consistent format
          interviewer.modalDisplaySlot = `${interviewerStartParts.time}–${interviewerEndParts.time}`;
          interviewer.modalDisplayDate = interviewerStartParts.date;
          
          console.log(`updateInterviewerModalTimes - interviewer ${index} final modalDisplaySlot:`, interviewer.modalDisplaySlot);
          console.log(`updateInterviewerModalTimes - interviewer ${index} final modalDisplayDate:`, interviewer.modalDisplayDate);

        } catch (error) {
          console.error(`Error updating interviewer ${interviewer.name} modal time:`, error);
          interviewer.modalDisplaySlot = '';
          interviewer.modalDisplayDate = '';
        }
      });

      console.log('=== updateInterviewerModalTimes END ===');
    } catch (error) {
      console.error('Error updating interviewer modal times:', error);
    }
  }

  /**
   * Checks if a time range crosses midnight
   */
  private isTimeCrossingMidnight(startTime: string, endTime: string): boolean {
    try {
      const startMinutes = this.timeToMinutes(startTime);
      const endMinutes = this.timeToMinutes(endTime);
      return endMinutes <= startMinutes;
    } catch (error) {
      return false;
    }
  }

  /**
   * Gets IANA timezone for interviewer using Windows to IANA mapping
   */
  private getInterviewerIanaTimezone(interviewer: any): string {
    try {
      console.log('getInterviewerIanaTimezone - interviewer:', interviewer.name);
      console.log('getInterviewerIanaTimezone - timeZoneName:', interviewer.timeZoneName);
      console.log('getInterviewerIanaTimezone - countryID:', interviewer.userProfiles?.user?.countryID);
      
      // If interviewer has timeZoneName (Windows timezone), convert to IANA
      if (interviewer.timeZoneName) {
        const ianaTimezone = this.timezoneService.resolveToIana(interviewer.timeZoneName);
        console.log('getInterviewerIanaTimezone - resolved from timeZoneName:', ianaTimezone);
        return ianaTimezone;
      }

      // Fallback to existing method
      const countryTimezone = this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles?.user?.countryID || 0);
      const ianaTimezone = this.timezoneService.resolveToIana(countryTimezone);
      console.log('getInterviewerIanaTimezone - resolved from countryID:', ianaTimezone);
      return ianaTimezone;
    } catch (error) {
      console.error('Error getting interviewer IANA timezone:', error);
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

        console.log('=== updateModalInterviewerDisplays - interview-preview START ===');
        
        // Use candidate slot selection for interview-preview modal
        console.log('updateModalInterviewerDisplays - interview-preview - selectedSlot:', this.selectedSlot);
        console.log('updateModalInterviewerDisplays - interview-preview - selectedCandidateAvailability:', this.selectedCandidateAvailability);
        
        if (!this.selectedSlot) {
          console.log('updateModalInterviewerDisplays - interview-preview - no selectedSlot, returning');
          return;
        }

        const candidateZone = this.timezoneService.resolveToIana(
          this.timezoneService.getTimezoneByCountryId(this.candidate.countryID || 0)
        );
        sourceZoneRaw = candidateZone;
        
        // Use the same date source as the main interface for consistency
        const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
        
        // Construct local date string from date components to prevent UTC shifting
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
        
        // Use the selected slot from candidate
        const slotLabel = this.selectedSlot.label;
        const sep = slotLabel.includes('–') ? '–' : (slotLabel.includes('-') ? '-' : '–');
        const parts = slotLabel.split(sep).map((p: string) => p.trim());
        if (parts.length !== 2) {
          console.log('updateModalInterviewerDisplays - interview-preview - invalid slot format:', slotLabel);
          return;
        }
        startLocal = parts[0];
        endLocal = parts[1];
        
        console.log('updateModalInterviewerDisplays - interview-preview - selectedDate:', selectedDate);
        console.log('updateModalInterviewerDisplays - interview-preview - localDate:', localDate);
        console.log('updateModalInterviewerDisplays - interview-preview - startLocal:', startLocal, 'endLocal:', endLocal);
      } else {

        const zoneFromDropdown = this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary || this.getSelectedDisplayTimezone();
        sourceZoneRaw = zoneFromDropdown;

        const selectedDate = this.selectedDateCustom || this.selectedDateQuick;
        // Construct local date string from date components to prevent UTC shifting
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
        console.log('updateModalInterviewerDisplays - interview-preview - utcRange:', utcRange);
      }

      this.selectedInterviewers = this.selectedInterviewers.map((iv: any, index: number) => {
        const interviewerZone = this.resolveInterviewerIanaZone(iv);
        const ivStartParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, interviewerZone, 'HH:mm', 'dd MMM yyyy');
        const ivEndParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, interviewerZone, 'HH:mm', 'dd MMM yyyy');
        const ivAbbr = ivStartParts.abbr;
        const zoneFull = `${interviewerZone} (${ivAbbr})`;

        if (this.modalType === 'interview-preview') {
          console.log(`updateModalInterviewerDisplays - interview-preview - interviewer ${index} (${iv.name}) - modalDisplaySlot: ${ivStartParts.time}–${ivEndParts.time}, modalDisplayDate: ${ivStartParts.date}`);
        }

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
        console.log('=== updateModalInterviewerDisplays - interview-preview END ===');
      }

      this.cdr.detectChanges();
    } catch {
      this.cdr.detectChanges();
    }
  }

  private resolveInterviewerIanaZone(interviewer: any): string {

    const byApi = interviewer?.timeZoneName ? this.timezoneService.resolveToIana(interviewer.timeZoneName) : null;
    if (byApi) return byApi;
    const countryId = interviewer?.userProfiles?.user?.countryID;
    if (countryId) return this.timezoneService.resolveToIana(this.timezoneService.getTimezoneByCountryId(countryId));
    return '';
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
      const dateString = referenceDate.toISOString().split('T')[0]; // YYYY-MM-DD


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
      const dateString = referenceDate.toISOString().split('T')[0]; // YYYY-MM-DD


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
      const selectedDate = this.selectedDateCustom || this.selectedDateQuick;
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



      const dateString = selectedDate instanceof Date ? selectedDate.toISOString().split('T')[0] : selectedDate;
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
    const missingFields = [];

    if (!this.selectedTimeSlotSecondaryOption?.value) {
      missingFields.push('Time Slot');
    }

    if (!this.selectedTimezoneSecondaryOption?.value && !this.selectedTzSecondary) {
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

  private checkModalInterviewerAvailability(): void {

    if (!this.selectedTimeSlotSecondaryOption?.value || !(this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)) {
      this.showModalAvailabilityValidationError();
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
      const selectedDate = this.selectedDateCustom || this.selectedDateQuick;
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



      const dateString = selectedDate instanceof Date ? selectedDate.toISOString().split('T')[0] : selectedDate;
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

    if (this.selectedTimeSlotSecondaryOption?.value && (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)) {

      const uncheckedInterviewers = this.selectedInterviewers.filter(iv => !iv.availabilityChecked);

      if (uncheckedInterviewers.length > 0) {
        this.checkModalInterviewerAvailability();
      } else {
      }
    } else {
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

}