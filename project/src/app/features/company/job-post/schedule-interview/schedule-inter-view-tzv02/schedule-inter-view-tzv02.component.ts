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

// ============================================================================
// INTERFACES
// ============================================================================

interface Slot {
  label: string;
  startTime?: string;
  endTime?: string;
  isPast?: boolean; // Indicates if this slot is in the past for today's date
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
  // API response properties
  userAvailabilityDateTime?: any[];
  userAvailabilityDayTime?: any[];
  userProfiles?: any;
  hourlyRate?: number;
  isExternalInterviewer?: boolean;
  // Timezone properties from API
  timeZoneName?: string;
  utcOffset?: string;
  // Modal display fields (computed)
  modalDisplaySlot?: string;
  modalDisplayZone?: string;
  modalDisplayZoneFull?: string;
  modalDisplayDate?: string;
  // Tab 2 display fields (computed)
  tabDisplaySlot?: string;
  tabDisplayZone?: string;
  tabDisplayZoneFull?: string;
  tabDisplayDate?: string;
  // General label for zone (IANA (ABBR)) used in Tab 1
  zoneLabel?: string;
  // Availability check properties
  isAvailable?: boolean; // New property for availability status from API
  availabilityChecked?: boolean; // Track if availability was checked
  // Search result properties
  email?: string; // Email from search results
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
  
  // ============================================================================
  // PROPERTIES
  // ============================================================================
  
  title = 'Schedule Interview';
  requiredSlot = '';
  requiredSlotMain = ''; // For main scheduling time slot
  requiredSlotSecondary = ''; // For secondary scheduling time slot
  timezones: any[] = [];
  selectedTz = '';
  selectedTzMain = ''; // For main scheduling timezone
  selectedTzSecondary = ''; // For secondary scheduling timezone
  
  // Date picker property
  selectedDate: Date = new Date();
  selectedDateQuick: Date = new Date(); // Date for Quick Schedule tab
  selectedDateCustom: Date = new Date(); // Date for Custom Schedule tab

  // Minimum date restrictions (disable past dates)
  minDate: Date = new Date(); // Today's date as minimum
  minDateQuick: Date = new Date(); // For Quick Schedule tab
  minDateCustom: Date = new Date(); // For Custom Schedule tab
  
  // Entry type properties
  isFromSpecialRound: boolean = false;
  isFromManualEntry: boolean = false;
  specialRoundNote: string = '';
  
  // ============================================================================
  // API INTEGRATION PROPERTIES
  // ============================================================================
  
  jobPostID: number | null = null;
  companyID: number | null = null;
  currentRound: number = 1;
  totalRounds: number = 1;
  userID: string | null = null;
  jobPostCode: string = '';
  
  // ============================================================================
  // INTERVIEWER SELECTION PROPERTIES
  // ============================================================================
  
  selectedInterviewers: Interviewer[] = [];
  clientInterviewers: any[] = [];
  showModalClientInterviewerForm = false;
  // Client interviewers added inside Add time slot modal (kept independent from Tab 2)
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
  
  // ============================================================================
  // MODAL PROPERTIES
  // ============================================================================
  
  private _showModal = false;
  
  get showModal(): boolean {
    return this._showModal;
  }
  
  set showModal(value: boolean) {
    if (this._showModal !== value) {
      this._showModal = value;
      // Reset client interviewer form state when modal opens/closes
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
      // Reset client interviewer form state when modal type changes
      this.closeClientInterviewerForm();
    }
  }
  
  // ============================================================================
  // TAB PROPERTIES
  // ============================================================================
  
  activeTab = 'quick';
  quickScheduleEnabled = true;
  customScheduleEnabled = true;
  quickScheduleExpanded = true;
  customScheduleExpanded = false;
  
  // ============================================================================
  // CANDIDATE & INTERVIEWER DATA
  // ============================================================================
  
  candidate = {
    name: '',
    role: '', // Will be populated from query params only
    avatarUrl: '', // Empty string to show initials instead of default image
    badge: '',
    note: '',
    time: '',
    tz: '',
    countryID: null as number | null,
    stateID: null as number | null,
    timezone: ''
  };
  
  candidateSlots: Slot[] = [
    { label: '9:00–10:00', isPast: false },
    { label: '10:00–11:00', isPast: false },
    { label: '11:00–12:00', isPast: false },
    { label: '14:00–15:00', isPast: false },
    { label: '15:00–16:00', isPast: false }
  ];
  
  selectedSlotIndex = -1;
  selectedSlot: any = null;
  
  // ============================================================================
  // INTERVIEWER FILTERING & SEARCH
  // ============================================================================
  
  searchText = '';
  showOnlyMatching = false;
  selectedInterviewerType = '';
  interviewerTypes = ['All Interviewers', 'Internal Interviewer', 'Freelance Interviewer'];

  // Interviewer type options for custom dropdown
  interviewerTypeOptions = [
    { label: 'All Interviewers', value: '' },
    { label: 'Internal Interviewer', value: 'Internal Interviewer' },
    { label: 'Freelance Interviewer', value: 'Freelance Interviewer' }
  ];

  // Selected interviewer type option for custom dropdown
  selectedInterviewerTypeOption: any = this.interviewerTypeOptions[0];

  // Rate filter options for custom dropdown
  rateFilterOptions = [
    { label: 'Any rate', value: '' },
    { label: '<$10', value: '<10' },
    { label: '$10-$50', value: '10-50' },
    { label: '$51-$100', value: '51-100' },
    { label: '$101-$150', value: '101-150' },
    { label: '>$150', value: '>150' }
  ];
  selectedRateFilterOption: any = this.rateFilterOptions[0];

  // Star rating filter options for custom dropdown
  starRatingFilterOptions = [
    { label: 'Any', value: '' },
    { label: '1 star', value: '1' },
    { label: '2 star', value: '2' },
    { label: '3 star', value: '3' },
    { label: '4 star', value: '4' },
    { label: '5 star', value: '5' }
  ];
  selectedStarRatingFilterOption: any = this.starRatingFilterOptions[0];

  // Time slot options for custom dropdown
  timeSlotOptions: any[] = [];
  originalTimeSlotOptions: any[] = []; // Store the full set of 24 options
  selectedTimeSlotMainOption: any = null;
  selectedTimeSlotSecondaryOption: any = null;

  // Timezone options for custom dropdown
  timezoneOptions: any[] = [];
  selectedTimezoneMainOption: any = null;
  selectedTimezoneSecondaryOption: any = null;
  selectedModalTimezoneOption: any = null;

  // Selected display timezone (IANA) used to render all visible times
  private getSelectedDisplayTimezone(): string {
    // Prefer modal's secondary timezone when add-time-slot modal is open
    const modalRaw = (this.showModal && this.modalType === 'add-time-slot')
      ? (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)
      : null;
    const raw = modalRaw || this.selectedTimezoneMainOption?.value || this.selectedTzMain || this.selectedTz || 'UTC';
    return this.timezoneService.resolveToIana(raw);
  }

  // Interviewer search functionality
  interviewerSearchQuery = '';
  showInterviewerDropdown = false;
  interviewerSearchResults: Interviewer[] = [];

  // Search dropdown properties
  showSearchDropdown = false;
  searchResults: Interviewer[] = [];
  isSearching = false;

  // Search interviewers from the loaded data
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
    ).slice(0, 5); // Limit to 5 results

    this.showInterviewerDropdown = this.interviewerSearchResults.length > 0;
  }

  // Add interviewer to custom pick list
  addToCustomPick(interviewer: Interviewer): void {
    // Check if already in the list
    const alreadyExists = this.customPick.some(iv =>
      iv.userProfiles?.userProfileID === interviewer.userProfiles?.userProfileID
    );

    if (!alreadyExists) {
      // Initialize availability status for new interviewer
      interviewer.isAvailable = true; // Default to available
      interviewer.availabilityChecked = false; // Not checked yet
      this.customPick.push(interviewer);
    }

    // Clear search
    this.interviewerSearchQuery = '';
    this.interviewerSearchResults = [];
    this.showInterviewerDropdown = false;

    // If Tab 2 has both selections, compute display for Tab 2 rows
    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.updateTab2ParticipantDisplays();
    }
    
    // NEW: Check availability if both time slot and timezone are selected
    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.checkInterviewerAvailability();
    } else if (this.selectedTimeSlotMainOption?.value || (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      // Show validation error if only one field is selected
      this.showAvailabilityValidationError();
    }
    
    // NEW: Also check if this interviewer needs availability status initialized
    // This ensures newly added interviewers get proper availability tracking
    if (interviewer && !interviewer.hasOwnProperty('isAvailable')) {
      interviewer.isAvailable = true; // Default to available
      interviewer.availabilityChecked = false; // Not checked yet
    }
  }

  // Remove interviewer from custom pick list
  removeFromCustomPick(interviewer: Interviewer): void {
    this.customPick = this.customPick.filter(iv =>
      iv.userProfiles?.userProfileID !== interviewer.userProfiles?.userProfileID
    );

    // Recompute Tab 2 displays after removal
    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.updateTab2ParticipantDisplays();
    }
  }

  // Footer participants count varies by tab
  getFooterParticipantsCount(): number {
    if (this.activeTab === 'custom') {
      return (this.customPick?.length || 0) + (this.clientInterviewers?.length || 0);
    }
    return this.getSelectedInterviewersCount();
  }

  // Footer proceed click handler: direct schedule in Custom tab, modal flow in Quick tab
  onFooterProceed(): void {
    if (this.activeTab === 'custom') {
      const hasAny = (this.customPick && this.customPick.length > 0) || (this.clientInterviewers && this.clientInterviewers.length > 0);
      if (!hasAny) return;
      // Block if required time slot or timezone not selected in Tab 2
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

  // Prepare required fields to schedule using Custom tab selections without affecting Quick tab state
  private prepareSelectionsForCustomSchedule(): void {
    // Use first interviewer from customPick
    const selected = this.customPick && this.customPick.length > 0 ? this.customPick[0] : null;
    if (!selected) return;

    const userID = selected.userProfiles?.userID || selected.id;
    const email = selected.userProfiles?.user?.email || '';

    // Parse required time slot from main dropdown or stored string
    const slotValue: string = (this.selectedTimeSlotMainOption?.label || this.selectedTimeSlotMainOption?.value) || this.requiredSlotMain || '';
    let startTime = '09:00';
    let endTime = '10:00';
    if (slotValue && (slotValue.includes('–') || slotValue.includes('-'))) {
      const sep = slotValue.includes('–') ? '–' : '-';
      const parts = slotValue.split(sep).map(p => p.trim());
      if (parts.length === 2) {
        startTime = parts[0];
        endTime = parts[1];
      }
    }

    const dateIso = this.selectedDateCustom.toISOString().split('T')[0];

    // Set candidate availability to required slot for scheduling
    this.selectedCandidateAvailability = { startTime, endTime };
    this.selectedCandidateInterviewDate = dateIso;

    // Prepare interviewerSelections for scheduling validation and email list
    this.interviewerSelections[userID] = {
      date: dateIso,
      slot: { startTime, endTime },
      email: email,
      hourlyRate: selected.hourlyRate || 0
    };

    // Also set selected interviewer fields consumed by scheduleInterview()
    this.selectedInteviewer = Number(userID);
    this.selectedInterviewerAvailability = { startTime, endTime };
    this.selectedInterviewerInterviewDate = dateIso;
  }
  
  // ============================================================================
  // INTERVIEWER DATA
  // ============================================================================
  
  allInterviewers: Interviewer[] = [];
  currentInterviewers: Interviewer[] = [];
  isPageLoading = true; // Global page loading state
  isLoadingInterviewers = false;
  interviewerLoadError = false;
  
  // ============================================================================
  // TIME SLOTS DATA
  // ============================================================================

  // Time slots for dropdown (24 hours in 1-hour intervals)
  timeSlots: string[] = [];
  
  // ============================================================================
  // CUSTOM SCHEDULE DATA
  // ============================================================================
  
  customPick: Interviewer[] = [];

  // ============================================================================
  // SCHEDULING INTERVIEW PROPERTIES
  // ============================================================================

  // Selected data for scheduling
  selectedCandidateAvailability: any = null;
  selectedCandidateInterviewDate: any = null;
  selectedInterviewerAvailability: any = null;
  selectedInterviewerInterviewDate: any = null;
  selectedInteviewer: any = null;
  selectedInterviewerEmail: string = '';

  // Interviewer selections (key: userID, value: {date, slot, email, hourlyRate})
  interviewerSelections: { [userID: string]: { date: string; slot: any; email: string; hourlyRate: number; } } = {};

  // Credit balance and validation
  isComanyHasCreditBalance: boolean = true;
  remainingCreditPoints: number = 0;
  isScheduleInterviewButtonDisabled: boolean = false;

  // Round information
  currentActiveRound: number = 1;
  currentRoundToSchedule: number = 1;
  isSpecialRound: boolean = false;
  isManualScheduleRound: boolean = false;
  reasonForSpecialRound: string = '';

  // Job and candidate details
  selectedJobDetails: any = null;
  selectedCandidateDetails: any = null;
  interviewScheduleID: number = 0;

  // Client interviewers added for special rounds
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
  ) {}

  private lockBodyScroll(): void {
    try { document.body.style.overflow = 'hidden'; } catch {}
  }
  private unlockBodyScroll(): void {
    try { document.body.style.overflow = ''; } catch {}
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
          error: () => {}
        });
      }
    } catch {}
  }

  // ============================================================================
  // SCHEDULING INTERVIEW METHODS
  // ============================================================================

  // Main method to schedule interview
  scheduleInterview(): void {
    // 1. Credit balance validation
    if (!this.isComanyHasCreditBalance) {
      this.toastService.add({
        severity: 'error',
        summary: 'Credit Balance',
        detail: `Please have sufficient credit points to schedule an interview!`,
        life: 3000
      });
      return;
    }

    // 2. Selection validation: Tab 2 must have time slot and zone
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

    // 3. Interviewer/client selection validation
    const selectedInterviewerUserID = Object.keys(this.interviewerSelections)[0];
    const selectedInterviewerData = this.interviewerSelections[selectedInterviewerUserID];
    const hasSelectedInterviewers = this.selectedInterviewers.length > 0 || Object.keys(this.interviewerSelections || {}).length > 0 || (this.customPick?.length || 0) > 0;
    const hasClientInterviewers = (this.clientInterviewers && this.clientInterviewers.length > 0) || (this.addedClients && this.addedClients.length > 0);

    // Require at least one regular interviewer even if clients are present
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

    // 4. Calculate total interviewer rate
    let totalInterviewerRate = 0;
    Object.keys(this.interviewerSelections || {}).forEach(userID => {
      const interviewer = this.interviewerSelections[userID];
      if (interviewer?.hourlyRate) {
        totalInterviewerRate += Number(interviewer.hourlyRate);
      }
    });

    // 5. Credit sufficiency check
    if (totalInterviewerRate > this.remainingCreditPoints) {
      this.toastService.add({
        severity: 'error',
        summary: 'Insufficient Credits',
        detail: `You need ${totalInterviewerRate} credits to Schedule Interview but only have ${this.remainingCreditPoints}. Please purchase more credits.`,
        life: 3000
      });
      return;
    }

    // 6. Set selected interviewer data
    if (selectedInterviewerUserID && selectedInterviewerData) {
      this.selectedInteviewer = Number(selectedInterviewerUserID);
      this.selectedInterviewerAvailability = selectedInterviewerData?.slot;
      this.selectedInterviewerInterviewDate = selectedInterviewerData?.date;
    }

    // Validate that we have candidate details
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



    // Ensure both dates are set to the same date
    if (this.selectedCandidateInterviewDate && this.selectedInterviewerInterviewDate) {
      const candidateDate = this.formatDate(this.selectedCandidateInterviewDate);
      const interviewerDate = this.formatDate(this.selectedInterviewerInterviewDate);

      if (candidateDate !== interviewerDate) {
        // If dates don't match, use the candidate's date for both
        this.selectedInterviewerInterviewDate = this.selectedCandidateInterviewDate;
      }
    }

    let temp: any;
    if (isBrowser(this.platformId)) {
      temp = localStorage.getItem('loginData');
      if (temp) temp = JSON.parse(temp);
    }

    let formObject = <any>{};

    // Build form object for regular interview scheduling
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
    // Convert selected local zone slot to UTC clock strings for API
    // Use modal secondary selection when scheduling from Add time slot modal
    const slotLabel = (this.showModal && this.modalType === 'add-time-slot')
      ? ((this.selectedTimeSlotSecondaryOption?.label || this.selectedTimeSlotSecondaryOption?.value || this.requiredSlotSecondary || '') as string)
      : (this.selectedCandidateAvailability?.startTime && this.selectedCandidateAvailability?.endTime
        ? `${this.selectedCandidateAvailability.startTime}–${this.selectedCandidateAvailability.endTime}`
        : (this.requiredSlotMain || this.selectedTimeSlotMainOption?.label || this.selectedTimeSlotMainOption?.value || '09:00–10:00'));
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
    // Respect modal vs main zone source for conversion
    const displayZone = (this.showModal && this.modalType === 'add-time-slot')
      ? this.timezoneService.resolveToIana(this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary || 'UTC')
      : this.getSelectedDisplayTimezone();
    const localDateISO = `${(this.showModal && this.modalType === 'add-time-slot')
      ? (this.getCurrentActiveDate().toISOString().split('T')[0])
      : (this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0])}T00:00:00`;
    // Ensure start/end are always UTC clock strings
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

    // Get interview location type and schedule only once it's resolved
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
        // Proceed to schedule after location type is set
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

    // interviewerEmailList will be derived in submitSchedule when needed

    // Build interview participants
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

    let startTimeUTC = this.timezoneService.toUtcIso(this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0], localStart, displayZone);

    // Note: submitSchedule is called inside the candidateService.getValue subscription above
    // to ensure it only runs after the interview location type is resolved
  }

  private submitSchedule(formObject: any, localStart: string, localEnd: string): void {
    // Show loading spinner for scheduling API call
    this.loader.showLoading();
    this.isPageLoading = true;
    
    // Ensure required fields exist on the payload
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
    // Handle special rounds vs regular scheduling
    if (this.isSpecialRound || this.isManualScheduleRound) {
      if (this.isManualScheduleRound) {
        this.isSpecialRound = false;
      }
      let duration = this.calculateDuration(localStart, localEnd);
      // Build interviewer email list here to avoid TDZ issues
      const interviewerEmailList: string[] = [];
      // From specific selections
      Object.keys(this.interviewerSelections || {}).forEach(userID => {
        const interviewerData = this.interviewerSelections[userID];
        const interviewerEmail = interviewerData?.email;
        if (interviewerEmail) interviewerEmailList.push(interviewerEmail);
      });
      // From selectedInterviewers (main)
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
        "startTime": this.timezoneService.toUtcIso(this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0], localStart, this.getSelectedDisplayTimezone()),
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
      // Regular scheduling must use scheduleinterviewv2 per requirement
      const duration = this.calculateDuration(localStart, localEnd);
      const interviewerEmailList: string[] = [];
      // From specific selections (search click)
      Object.keys(this.interviewerSelections || {}).forEach(userID => {
        const interviewerData = this.interviewerSelections[userID];
        const interviewerEmail = interviewerData?.email;
        if (interviewerEmail) interviewerEmailList.push(interviewerEmail);
      });
      // From selectedInterviewers (main cards)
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

      const payload: any = {
        jobPostCode: this.jobPostCode,
        startTime: this.timezoneService.toUtcIso(this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0], localStart, this.getSelectedDisplayTimezone()),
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

  // Helper method to calculate duration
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

  // Convert 12-hour format to 24-hour format
  convertTo24Hour(time: string): string {
    if (!time) return '00:00';
    const parts = String(time).trim().split(' ');
    const timePart = parts[0] || '00:00';
    const modifier = (parts[1] || '').toUpperCase();
    let [hours, minutes] = timePart.split(':').map(Number);
    if (isNaN(hours)) hours = 0;
    if (isNaN(minutes)) minutes = 0;
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  // Format date to YYYY-MM-DD
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // Get login data from localStorage
  get loginData(): any {
    if (typeof window !== 'undefined' && window.localStorage) {
      const data = localStorage.getItem('loginData');
      return data ? JSON.parse(data) : null;
    }
    return null;
  }

  // Method to select interviewer availability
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

  // Method to select candidate availability
  selectCandidateAvailability(dateData: any, timeSlot: any) {
    this.selectedCandidateAvailability = timeSlot;
    this.selectedCandidateInterviewDate = dateData.date;
    this.selectedInterviewerAvailability = null;
    this.selectedInteviewer = null;
    this.selectedInterviewerEmail = '';
    this.selectedInterviewerInterviewDate = null;
  }

  // Close modal method
  closeModal(): void {
    this.showModal = false;
    this.unlockBodyScroll();
  }

  // Check if schedule button should be enabled (Quick modal uses Quick count; Custom schedules directly)
  isScheduleButtonEnabled(): boolean {
    const participantCount = this.activeTab === 'quick'
      ? this.selectedInterviewers.length
      : this.getCustomParticipantsCount();
    // Must have at least one regular interviewer (non-client)
    const hasRegular = this.activeTab === 'quick'
      ? (this.selectedInterviewers.length > 0)
      : ((this.customPick?.length || 0) > 0);
    // Require slot and timezone selection in add-time-slot modal before enabling
    const hasModalSelections = this.modalType !== 'add-time-slot' || (
      !!this.selectedTimeSlotSecondaryOption?.value && !!this.selectedTimezoneSecondaryOption?.value
    );
    
    // Check if interviewers are available (only for add-time-slot modal, not for interview-preview)
    let interviewersAvailable = true;
    if (this.modalType === 'add-time-slot') {
    if (this.activeTab === 'quick') {
      // For quick tab, check if selected interviewers are available
      if (this.selectedInterviewers.length > 0) {
        interviewersAvailable = this.selectedInterviewers.every(iv => iv.isAvailable === true);
      }
    } else {
      // For custom tab, check if custom pick interviewers are available
      if (this.customPick && this.customPick.length > 0) {
        interviewersAvailable = this.customPick.every(iv => iv.isAvailable === true);
        }
      }
    }
    
    const result = hasRegular && participantCount <= 3 && hasModalSelections && interviewersAvailable;
    
    if (this.activeTab === 'custom' && this.customPick && this.customPick.length > 0 && this.modalType === 'add-time-slot') {
      console.log('isScheduleButtonEnabled - customPick availability status:');
      this.customPick.forEach((iv, index) => {
        console.log(`  Interviewer ${index + 1} (${iv.name}): isAvailable = ${iv.isAvailable}, availabilityChecked = ${iv.availabilityChecked}`);
      });
    }
    
    return result;
  }

  // Check if a specific interviewer slot is selected
  isInterviewerSlotSelected(interviewer: Interviewer, slot: Slot): boolean {
    const userID = interviewer.userProfiles?.userID || interviewer.id;
    const selectedSlot = this.interviewerSelections[userID];
    if (!selectedSlot) return false;

    // Compare by startTime and endTime if available, otherwise by label
    if (slot.startTime && slot.endTime) {
      return selectedSlot.slot.startTime === slot.startTime &&
             selectedSlot.slot.endTime === slot.endTime;
    } else {
      return selectedSlot.slot.label === slot.label;
    }
  }

  // Get debug info for why button is disabled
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

    // Force Tab 1 (Quick Schedule) to always be active since Tab 2 is hidden
    this.activeTab = 'quick';
    this.quickScheduleEnabled = true;
    this.customScheduleEnabled = false;
    this.quickScheduleExpanded = true;
    this.customScheduleExpanded = false;

    // Show global loading spinner
    this.loader.showLoading();
    this.isPageLoading = true;

    // Initialize both tab dates independently with current date
    this.selectedDateQuick = new Date();
    this.selectedDateCustom = new Date();

    // Initialize minDate to prevent past date selection
    this.minDate = new Date();
    this.minDateQuick = new Date();
    this.minDateCustom = new Date();

    // Initialize original time slot options array
    this.originalTimeSlotOptions = [];

    // Initialize time slots for dropdown
    this.initializeTimeSlots();

    // Load timezones from master data
    this.loadTimezonesFromMasterData();
    
    // Get route parameters and initialize API properties
    this.initializeRouteParameters();
    // Fetch job post details once we have the jobPostID
    this.fetchJobDetails();
    
    // Credit balance and plan details (required to enable scheduling)
    this.checkCreditBalance();
    const companyIdForPlan = this.loginData?.companyID || this.companyID;
    if (companyIdForPlan) {
      try {
        this.commonService.GetCompanySubscriptionPlanDetails(companyIdForPlan).subscribe((res: any) => {
          this.remainingCreditPoints = res?.data?.remainingPoints || 0;
        });
      } catch {}
    }
    
    // Get Current Designation from multiple sources
    this.getCurrentDesignation();
    
    // Get candidate availability data
    this.getCandidateAvailability();
    
    // Get interviewer data from API
    this.getInterviewerData();
    
    // Check entry type from query parameters
    this.route.queryParams.subscribe(params => {
      const scheduleRound = params['scheduleRound'];
      
      if (scheduleRound === 'special') {
        this.isFromSpecialRound = true;
        this.isFromManualEntry = false;
        
        // Get special round note from localStorage if available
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
        
        // Update badge for special round
        this.candidate.badge = 'Special round';
      } else {
        this.isFromSpecialRound = false;
        this.isFromManualEntry = true;
        
        // Update badge for manual entry
        this.candidate.badge = 'Virtual technical round';
        
        // Hide note for manual entry
        this.candidate.note = '';
      }
    });
    
    // Initialize current interviewers
    this.refreshCurrentInterviewers();
    
    // Hide loading spinner after a short delay to ensure all data is rendered
    setTimeout(() => {
      this.loader.hideLoading();
      this.isPageLoading = false;
    }, 1000);
  }

  ngOnDestroy(): void {
    this.unlockBodyScroll();
  }

  private fetchJobDetails(): void {
    if (!this.jobPostID) return;
    try {
      this.jobPostService.getJobPostByJobPostId(this.jobPostID).subscribe({
        next: (res: any) => {
          // Normalize shape to match other component's expectations
          this.selectedJobDetails = res?.data || res;
        },
        error: (_err: any) => {
          // ignore fetch error; UI continues with available data
        }
      });
    } catch {}
  }
  
  // Initialize time slots for dropdown (24 hours in 1-hour intervals)
  private initializeTimeSlots(): void {
    this.timeSlots = [];
    this.timeSlotOptions = [];
    this.originalTimeSlotOptions = [];

    for (let hour = 0; hour < 24; hour++) {
      const startTime = hour.toString().padStart(2, '0') + ':00';
      const endTime = ((hour + 1) % 24).toString().padStart(2, '0') + ':00';
      const slotLabel = `${startTime}–${endTime}`;
      this.timeSlots.push(slotLabel);

      // Create option object
      const option = {
        label: slotLabel, // will be converted to selected zone later
        value: slotLabel, // keep value as UTC label (source-of-truth)
        hour: hour // Store the original hour for filtering
      };

      // Add to both arrays - original and working copy
      this.originalTimeSlotOptions.push(option);
      this.timeSlotOptions.push(option);
    }

    // Do not preselect Tab 2 or modal. Force explicit selection and placeholders
    this.selectedTimeSlotMainOption = null as any;
    this.requiredSlotMain = '';
    this.selectedTimeSlotSecondaryOption = null as any;
    this.requiredSlotSecondary = '';

    // Convert labels to current selected zone for display
    this.rebuildTimeSlotOptionLabels();
  }

  // Load timezones from master data
  private loadTimezonesFromMasterData(): void {
    this.commonService.getMasterData().subscribe({
      next: (response: any) => {
        // Try different response structures
        let timeZones = null;

        // Check for nested data structure
        if (response?.data?.timeZones && Array.isArray(response.data.timeZones)) {
          timeZones = response.data.timeZones;
        }
        // Check for direct timeZones property
        else if (response?.timeZones && Array.isArray(response.timeZones)) {
          timeZones = response.timeZones;
        }
        // Check for direct data array
        else if (Array.isArray(response?.data)) {
          timeZones = response.data.filter((item: any) => item.timeZoneName);
        }

        if (timeZones && timeZones.length > 0) {
          this.timezones = timeZones;
          // Create timezone options for custom dropdown
          this.timezoneOptions = timeZones.map((tz: any) => ({
            label: `${tz.timeZoneName} (UTC${tz.utcOffset})`,
            value: tz.timeZoneName,
            data: tz
          }));

          // Do not preselect Tab 2 timezone; require explicit selection
          this.selectedTz = '' as any;
          this.selectedTzMain = '' as any;
          this.selectedTimezoneMainOption = null as any;
          // Modal defaults cleared
          this.selectedTzSecondary = '';
          this.selectedTimezoneSecondaryOption = null as any;
          this.selectedModalTimezoneOption = null as any;
        } else {
          this.timezones = [];
        }
      },
      error: (error: any) => {
        this.timezones = [];
      }
    });
  }
  
  // Initialize route parameters for API calls
  private initializeRouteParameters(): void {
    this.route.queryParams.subscribe(params => {
      this.userID = params['userID'] || null;
      this.jobPostID = params['jobId'] ? Number(params['jobId']) : null;
      this.jobPostCode = params['jobPostCode'] || null;
      this.currentRound = params['currentRound'] ? Number(params['currentRound']) : 1;
      this.totalRounds = params['totalRounds'] ? Number(params['totalRounds']) : 1;

      // Set basic candidate details from route params
      if (this.userID) {
        this.selectedCandidateDetails = {
          userID: this.userID,
          user: {
            userID: this.userID,
            email: '' // Will be set when candidate data is fetched
          }
        };
      }

      // Now that we have jobPostID from params, fetch job details
      if (this.jobPostID) {
        this.fetchJobDetails();
      }
    });

    // Get company ID from user service
    this.companyID = this.userService.hasCompanyProfile();

    // Also try to fill companyID/loginData for credit checks
    const login = this.loginData;
    if (login?.companyID && !this.companyID) {
      this.companyID = login.companyID;
    }
  }
  
  // Get interviewer data from API
  private getInterviewerData(): void {
    if (!this.jobPostID || !this.companyID) {
      return;
    }
    
    // Set loading state
    this.isLoadingInterviewers = true;
    this.interviewerLoadError = false;
    
    // Get the current active date based on active tab
    const currentDate = this.getCurrentActiveDate();
    
    // Prepare payload for API call
    const payload = {
      JobPostID: this.jobPostID,
      CompanyID: this.companyID,
      Round: 1, // Always send Round 1 as requested
      PageOffSet: 1,
      PageSize: 100,
      start: this.getUTCDateString(currentDate),
      end: this.getUTCDateString(currentDate),
      score: 0, // Default score filter
      name: '' // Default name filter
    };
    
    // Call the API
    this.candidateService.getInterviewerAndAvailabilityV2(payload).subscribe({
      next: (response: any) => {
        this.isLoadingInterviewers = false;
        if (response && response.data) {
          this.processInterviewerResponse(response.data);
        } else {
          this.allInterviewers = [];
        }
        
        // Update current interviewers
        this.refreshCurrentInterviewers();
      },
      error: (error) => {
        this.isLoadingInterviewers = false;
        this.interviewerLoadError = true;
        // Hide global loading spinner on error
        this.loader.hideLoading();
        this.isPageLoading = false;
        // Fallback to empty array
        this.allInterviewers = [];
        this.refreshCurrentInterviewers();
      }
    });
  }
  
  // Process interviewer API response
  private processInterviewerResponse(interviewersData: any[]): void {
    this.allInterviewers = interviewersData.map((interviewer: any) => {
      // Process availability slots
      const processedSlots = this.processInterviewerSlots(interviewer);
      const matchingSlots = this.findMatchingSlots(processedSlots, interviewer);
      // Compute stable zone label (IANA + abbreviation) for display anywhere
      const zoneIana = this.resolveInterviewerIanaZone(interviewer);
      const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
      const zoneLabel = `${zoneIana} (${zoneAbbr})`;
      
      return {
        id: interviewer.userProfiles?.userProfileID || Date.now(),
        name: `${interviewer.userProfiles?.user?.firstName || ''} ${interviewer.userProfiles?.user?.lastname || ''}`.trim() || 'Unknown Interviewer',
        avatar: '', // Empty string to show initials instead of default image
        timezone: this.getInterviewerTimezone(interviewer),
        rate: `$${interviewer.hourlyRate || 0}/hr`,
        score: interviewer.score || 0,
        badge: this.getInterviewerBadge(interviewer),
        availableSlots: processedSlots || [],
        matchingSlots: matchingSlots || [],
        // Keep API response properties for slot processing
        userAvailabilityDateTime: interviewer.userAvailabilityDateTime,
        userAvailabilityDayTime: interviewer.userAvailabilityDayTime,
        userProfiles: interviewer.userProfiles,
        hourlyRate: interviewer.hourlyRate,
        isExternalInterviewer: interviewer.isExternalInterviewer,
        // Timezone properties from API
        timeZoneName: interviewer.timeZoneName,
        utcOffset: interviewer.utcOffset,
        // Stable zone label for quick display (e.g., Asia/Kolkata (IST))
        zoneLabel,
        // Availability check properties
        isAvailable: interviewer.isAvailable,
        availabilityChecked: interviewer.availabilityChecked
      };
    });
    
    // Resolve interviewer avatar URLs from backend file paths when available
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
              // Keep fallback avatar on error
            }
          });
        }
      });
    } catch { /* no-op */ }

    // Update matching slots for all interviewers after processing
    this.updateInterviewerMatchingSlots();
    
    // Initialize availability status for all interviewers
    this.initializeInterviewerAvailabilityStatus();
  }
  
  // Initialize availability status for all interviewers
  private initializeInterviewerAvailabilityStatus(): void {
    this.allInterviewers.forEach(interviewer => {
      interviewer.isAvailable = true; // Default to available
      interviewer.availabilityChecked = false; // Not checked yet
    });
  }
  
  // Process interviewer time slots based on availability logic
  private processInterviewerSlots(interviewer: any): Slot[] {
    const processedSlots: Slot[] = [];
    const selectedMomentDate = new Date(this.getCurrentActiveDate());
    const selectedDayName = selectedMomentDate.toLocaleDateString('en-US', { weekday: 'long' });

    // Debug: Check if interviewer has any availability data at all
    const hasDateAvailability = interviewer.userAvailabilityDateTime?.length > 0;
    const hasDayAvailability = interviewer.userAvailabilityDayTime?.length > 0;

    if (!hasDateAvailability && !hasDayAvailability) {
      return processedSlots; // Return empty array
    }

    // Check if time data is corrupted (from tz-v2 component)
    const needsTimeFix = this.checkForCorruptedTimeData(interviewer);
    if (needsTimeFix) {
      this.fixCorruptedTimeData(interviewer);
    }
    
    // 1. Check userAvailabilityDateTime for the selected date
    const dateSpecificAvailability = interviewer.userAvailabilityDateTime?.find(
      (item: any) => {
        const apiDate = new Date(item.date);
        return apiDate.toDateString() === selectedMomentDate.toDateString();
      }
    );

    if (dateSpecificAvailability && dateSpecificAvailability.availabilityTimeDTO?.length > 0) {
      // Use date-specific availability directly (API times are already in the correct timezone)
      const anchorDateUtc = dateSpecificAvailability.date;
      const zone = this.getSelectedDisplayTimezone();
      dateSpecificAvailability.availabilityTimeDTO.forEach((slot: any) => {
        const startLabel = this.timezoneService.convertUtcClockToZoneTime(String(slot.startTime), zone, anchorDateUtc, 'HH:mm');
        const endLabel = this.timezoneService.convertUtcClockToZoneTime(String(slot.endTime), zone, anchorDateUtc, 'HH:mm');
        processedSlots.push({ label: `${startLabel}–${endLabel}`, isPast: false });
      });
    } else {
      // 2. Fallback to userAvailabilityDayTime for the matching day
       
      const daySpecificAvailability = interviewer.userAvailabilityDayTime?.find(
        (item: any) => {
          const normalizedApiDay = this.normalizeDayName(item.day);
          const normalizedSelectedDay = this.normalizeDayName(selectedDayName);
           const isMatch = normalizedApiDay === normalizedSelectedDay;
           return isMatch;
        }
      );

      if (daySpecificAvailability && daySpecificAvailability.availabilityTimeDTO?.length > 0) {
        // IMPORTANT: The backend times are already in the interviewer's timezone, NOT UTC
        // We need to convert them to the display timezone and divide into 1-hour slots
        
        // Get the interviewer's timezone from the API response
        const interviewerTimezone = this.getInterviewerIanaZoneFromAPI(interviewer);
        
        // Use the currently selected date as reference
        const selectedDate = this.getCurrentActiveDate();
        const dateString = selectedDate.toISOString().split('T')[0];
        
        // Debug logging for timezone resolution
        console.log(`🌍 Interviewer Timezone Debug:`);
        console.log(`  API timeZoneName: ${interviewer.timeZoneName}`);
        console.log(`  API utcOffset: ${interviewer.utcOffset}`);
        console.log(`  Resolved IANA: ${interviewerTimezone}`);
        console.log(`  Display timezone: ${this.getSelectedDisplayTimezone()}`);
        console.log(`  Date: ${dateString}`);
        
        // Process each time range and divide into 1-hour slots
        daySpecificAvailability.availabilityTimeDTO.forEach((slot: any) => {
          if (slot.startTime && slot.endTime && slot.startTime !== 'Invalid date' && slot.endTime !== 'Invalid date') {
            try {
              // First, convert the time range from interviewer's timezone to display timezone
              const startInDisplayZone = this.convertTimeBetweenZones(
                slot.startTime, 
                interviewerTimezone, 
                this.getSelectedDisplayTimezone(),
                dateString
              );
              const endInDisplayZone = this.convertTimeBetweenZones(
                slot.endTime, 
                interviewerTimezone, 
                this.getSelectedDisplayTimezone(),
                dateString
              );
              
              if (startInDisplayZone && endInDisplayZone) {
                // Now divide this time range into 1-hour slots
                const hourlySlots = this.divideTimeRangeIntoHourlySlots(startInDisplayZone, endInDisplayZone);
                processedSlots.push(...hourlySlots);
              }
            } catch (error) {
              console.warn('Error converting time slot:', error);
              // Fallback: divide original times into hourly slots
              const hourlySlots = this.divideTimeRangeIntoHourlySlots(slot.startTime, slot.endTime);
              processedSlots.push(...hourlySlots);
            }
          }
        });
      }
    }

    // Remove duplicate slots (backend is sending duplicates)
    const uniqueSlots = this.removeDuplicateSlots(processedSlots);

    // Filter out past time slots based on interviewer's timezone
    const filteredSlots = this.filterInterviewerPastTimeSlots(uniqueSlots, interviewer);

    // Sort slots by time order (00:00, 01:00, 02:00, ..., 23:00)
    const sortedSlots = this.sortSlotsByTime(filteredSlots);

    console.log(`Interviewer slots processed: ${processedSlots.length} → ${uniqueSlots.length} unique → ${filteredSlots.length} filtered → ${sortedSlots.length} sorted slots`);
    console.log(`Past slots in interviewer: ${sortedSlots.filter((s: any) => s.isPast).length}`);

    return sortedSlots;
  }
  
  // Find matching slots between interviewer and candidate
  private findMatchingSlots(interviewerSlots: Slot[], interviewer?: Interviewer): Slot[] {
    if (!this.selectedSlot) {
      // Filter out past slots when no candidate slot is selected
      if (interviewer && this.activeTab === 'quick') {
        // For Tab 1, filter based on interviewer's timezone
        const filteredSlots = this.filterInterviewerPastTimeSlots(interviewerSlots, interviewer);
        console.log(`🔍 No candidate slot selected: showing ${filteredSlots.length} interviewer slots (filtered by interviewer timezone)`);
        return filteredSlots;
          } else {
        // For other cases, use display timezone or local time
        const filteredSlots = this.filterPastTimeSlots(interviewerSlots);
        console.log(`🔍 No candidate slot selected: showing ${filteredSlots.length} interviewer slots`);
        return filteredSlots;
      }
    }

    // For Tab 1 (Quick Schedule), we need to convert the candidate slot to the interviewer's timezone
    if (interviewer && this.activeTab === 'quick') {
      return this.findMatchingSlotsByTimezone(interviewerSlots, interviewer);
    }

    // For other tabs, use the old exact label matching
    const matchingSlots = interviewerSlots.filter(slot =>
      slot.label === this.selectedSlot.label
    );

    console.log(`🎯 Matching Slots Debug (Exact Label Match):`);
    console.log(`  Candidate slot: ${this.selectedSlot.label}`);
    console.log(`  Total interviewer slots: ${interviewerSlots.length}`);
    console.log(`  Found matching: ${matchingSlots.length}`);
    console.log(`  Matching labels:`, matchingSlots.map(s => s.label));

    const filteredMatchingSlots = this.filterPastTimeSlots(matchingSlots);
    console.log(`🎯 Candidate slot selected (${this.selectedSlot.label}): ${filteredMatchingSlots.length} matching interviewer slots`);
    return filteredMatchingSlots;
  }

  // Find matching slots by converting candidate slot to interviewer's timezone (Tab 1 only)
  private findMatchingSlotsByTimezone(interviewerSlots: Slot[], interviewer: Interviewer): Slot[] {
    try {
      // Get candidate's timezone and interviewer's timezone
      const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
      const interviewerZone = this.getInterviewerIanaZoneFromAPI(interviewer);
      const selectedDate = this.getCurrentActiveDate();
      const dateString = selectedDate.toISOString().split('T')[0];

      console.log(`🌍 Timezone-Based Matching Debug:`);
      console.log(`  Candidate zone: ${candidateZone}`);
      console.log(`  Interviewer zone: ${interviewerZone}`);
      console.log(`  Date: ${dateString}`);

      // Extract start time from candidate slot (e.g., "13:00-14:00" → "13:00")
      const candidateSlotStart = this.selectedSlot.label.split('–')[0].trim();
      
      // Convert candidate slot time to interviewer's timezone
      const candidateTimeInInterviewerZone = this.convertTimeBetweenZones(
        candidateSlotStart, 
        candidateZone, 
        interviewerZone, 
        dateString
      );

      console.log(`🕐 Timezone Conversion for Matching:`);
      console.log(`  Candidate slot: ${this.selectedSlot.label} (${candidateZone})`);
      console.log(`  Converted to ${interviewerZone}: ${candidateTimeInInterviewerZone}`);

      // Find interviewer slots that match the converted time
      const matchingSlots = interviewerSlots.filter(slot => {
        const slotStart = slot.label.split('–')[0].trim();
        return slotStart === candidateTimeInInterviewerZone;
      });

      console.log(`🎯 Timezone-Based Matching Results:`);
      console.log(`  Looking for: ${candidateTimeInInterviewerZone} in ${interviewerZone}`);
      console.log(`  Found matching: ${matchingSlots.length}`);
      console.log(`  Matching labels:`, matchingSlots.map(s => s.label));

      // Filter out past slots based on interviewer's timezone
      const filteredMatchingSlots = this.filterInterviewerPastTimeSlots(matchingSlots, interviewer);
      
      // Convert the matching slots to show times in the interviewer's timezone
      const convertedMatchingSlots = filteredMatchingSlots.map(slot => ({
        ...slot,
        label: this.convertSlotLabelToInterviewerTimezone(slot, interviewer, dateString)
      }));

      console.log(`🎯 Final Matching Slots (${interviewerZone}):`);
      console.log(`  Converted labels:`, convertedMatchingSlots.map(s => s.label));

      return convertedMatchingSlots;

    } catch (error) {
      console.warn('Error in timezone-based matching, falling back to exact label match:', error);
      
      // Fallback to exact label matching
      const matchingSlots = interviewerSlots.filter(slot =>
        slot.label === this.selectedSlot.label
      );
      
      return this.filterInterviewerPastTimeSlots(matchingSlots, interviewer);
    }
  }

  // Convert slot label to show time in interviewer's timezone
  private convertSlotLabelToInterviewerTimezone(slot: Slot, interviewer: Interviewer, dateString: string): string {
    try {
      const interviewerZone = this.getInterviewerIanaZoneFromAPI(interviewer);
      
      // Extract start and end times from the slot
      const [startTime, endTime] = slot.label.split('–').map(t => t.trim());
      
      // The slot times are already in the interviewer's timezone, so we just return them as-is
      // This method is called to ensure consistency, but no conversion is needed
      return `${startTime}–${endTime}`;
    } catch (error) {
      console.warn('Error in slot label conversion:', error);
      return slot.label; // Return original if conversion fails
    }
  }
  
  // Get interviewer's IANA timezone from API response (timeZoneName + utcOffset)
  private getInterviewerIanaZoneFromAPI(interviewer: any): string {
    if (interviewer.timeZoneName && interviewer.utcOffset && typeof interviewer.utcOffset === 'string') {
      // Map common timezone names to IANA format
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
      } else if (interviewer.utcOffset && typeof interviewer.utcOffset === 'string') {
        // For other timezones, try to construct from offset
        const offsetHours = parseInt(interviewer.utcOffset.replace(':', ''));
        if (!isNaN(offsetHours)) {
          // Create a custom timezone based on offset
          const sign = offsetHours >= 0 ? '+' : '-';
          const absHours = Math.abs(offsetHours);
          const hours = Math.floor(absHours / 100);
          const minutes = absHours % 100;
          const offsetString = `${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
          return `UTC${offsetString}`;
        }
      }
    }
    
    // Fallback to country-based timezone
    if (interviewer.userProfiles?.user?.countryID) {
      try {
        return this.timezoneService.resolveToIana(
          this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID)
        );
      } catch (error) {
        console.warn('Error resolving country timezone:', error);
      }
    }
    
    // Final fallback
    return 'UTC';
  }



  // Convert time between two timezones
  private convertTimeBetweenZones(time: string, fromZone: string, toZone: string, dateString: string): string {
    try {
      // Create a DateTime object in the source timezone
      const fullDateTime = `${dateString}T${time}`;
      const sourceDateTime = DateTime.fromISO(fullDateTime, { zone: fromZone });
      
      if (!sourceDateTime.isValid) {
        console.warn('Invalid source datetime:', fullDateTime, 'in zone:', fromZone);
        return time;
      }
      
      // Convert to target timezone
      const targetDateTime = sourceDateTime.setZone(toZone);
      
      // Debug logging for timezone conversion
      console.log(`🕐 Timezone Conversion Debug:`);
      console.log(`  From: ${time} in ${fromZone}`);
      console.log(`  To: ${targetDateTime.toFormat('HH:mm')} in ${toZone}`);
      console.log(`  Date: ${dateString}`);
      console.log(`  Source ISO: ${sourceDateTime.toISO()}`);
      console.log(`  Target ISO: ${targetDateTime.toISO()}`);
      
      // Return time in HH:mm format
      return targetDateTime.toFormat('HH:mm');
    } catch (error) {
      console.warn('Error converting time between zones:', error);
      return time;
    }
  }

  // Remove duplicate time slots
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

  // Sort slots by time order (00:00, 01:00, 02:00, ..., 23:00)
  private sortSlotsByTime(slots: Slot[]): Slot[] {
    return slots.sort((a, b) => {
      const timeA = this.getSlotStartMinutes(a.label);
      const timeB = this.getSlotStartMinutes(b.label);
      return timeA - timeB;
    });
  }

  // Divide a time range into 1-hour slots (e.g., 16:30-17:30 becomes 16:00-17:00, 17:00-18:00)
  private divideTimeRangeIntoHourlySlots(startTime: string, endTime: string): Slot[] {
    const slots: Slot[] = [];
    
    try {
      // Parse start and end times
      const startParts = startTime.split(':').map(Number);
      const endParts = endTime.split(':').map(Number);
      
      if (startParts.length < 2 || endParts.length < 2) {
        // Invalid time format, return original as single slot
        return [{ label: `${startTime}–${endTime}`, isPast: false }];
      }
      
      let startHour = startParts[0];
      let startMinute = startParts[1];
      let endHour = endParts[0];
      let endMinute = endParts[1];
      
      // Handle day overflow (e.g., 23:00 to 01:00 next day)
      if (endHour < startHour) {
        endHour += 24;
      }
      
      // Round start time down to the nearest hour
      const roundedStartHour = startMinute > 0 ? startHour + 1 : startHour;
      
      // Round end time up to the nearest hour
      const roundedEndHour = endMinute > 0 ? endHour + 1 : endHour;
      
      // Generate 1-hour slots
      for (let hour = roundedStartHour; hour < roundedEndHour; hour++) {
        const actualHour = hour % 24; // Handle 24-hour overflow
        const nextHour = (hour + 1) % 24;
        
        const slotStart = `${String(actualHour).padStart(2, '0')}:00`;
        const slotEnd = `${String(nextHour).padStart(2, '0')}:00`;
        
        slots.push({
          label: `${slotStart}–${slotEnd}`,
          isPast: false
        });
      }
      
      // If no slots were generated (e.g., very short time range), return original
      if (slots.length === 0) {
        return [{ label: `${startTime}–${endTime}`, isPast: false }];
      }
      
      return slots;
    } catch (error) {
      console.warn('Error dividing time range into hourly slots:', error);
      // Return original as single slot on error
      return [{ label: `${startTime}–${endTime}`, isPast: false }];
    }
  }
  
  // Get interviewer timezone with location and timezone shortcut
  private getInterviewerTimezone(interviewer: any): string {
    let location = '';
    let timezone = '';
    
    // Get location (Country, State) - this will be resolved by the pipe in HTML
    if (interviewer.userProfiles?.user?.countryID || interviewer.userProfiles?.userDetails?.stateID) {
      // Return a format that can be used with the pipe in HTML
      if (interviewer.userProfiles?.userDetails?.stateID && interviewer.userProfiles?.user?.countryID) {
        location = `${interviewer.userProfiles.userDetails.stateID}, ${interviewer.userProfiles.user.countryID}`;
      } else if (interviewer.userProfiles?.user?.countryID) {
        location = `${interviewer.userProfiles.user.countryID}`;
      } else if (interviewer.userProfiles?.userDetails?.stateID) {
        location = `${interviewer.userProfiles.userDetails.stateID}`;
      }
    }
    
    // Get timezone shortcut (like "Europe/London (GMT)")
    if (interviewer.timeZoneName && interviewer.utcOffset) {
      // Extract city/region from timezone name
      const timezoneParts = interviewer.timeZoneName.split(' ');
      const cityRegion = timezoneParts[0]; // "India" from "India Standard Time"
      const offset = interviewer.utcOffset; // "+05:30"
      
      timezone = `${cityRegion} (${offset})`;
    } else {
      // Fallback to country-based timezone
      if (interviewer.userProfiles?.user?.countryID) {
        try {
          const countryTimezone = this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID);
          const abbreviation = this.timezoneService.getTimezoneAbbreviation(countryTimezone);
          timezone = abbreviation || 'UTC';
        } catch (error) {
          timezone = 'UTC';
        }
      } else {
        timezone = 'UTC';
      }
    }
    
    // Return location and timezone
    if (location && timezone) {
      return `${location}; ${timezone}`;
    } else if (location) {
      return location;
    } else {
      return timezone;
    }
  }
  
  // Get interviewer badge based on experience or type
  private getInterviewerBadge(interviewer: any): string {
    const badge = interviewer.isExternalInterviewer ? 'Freelance Interviewer' : 'Internal Interviewer';
    return badge;
  }
  
  // Test method to verify time formatting and slot generation
  private testTimeFormatting(): void {}

  // Check if interviewer has corrupted time data (from tz-v2 component)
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

  // Fix corrupted time data by reconstructing from known patterns (from tz-v2 component)
  private fixCorruptedTimeData(interviewer: any): void {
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

    // Generate 1-hour slots from start time to end time (improved version)
  private generateHourlySlots(startTime: string, endTime: string, timezone: string): Slot[] {
    const slots: Slot[] = [];

    try {
      // Check for invalid date strings
      if (!startTime || !endTime || startTime === 'Invalid date' || endTime === 'Invalid date') {
        return slots; // Return empty array
      }

      // Use moment for robust time parsing (like tz-v2 component)
      let startMoment = this.parseTime(startTime);
      let endMoment = this.parseTime(endTime);

      if (!startMoment || !endMoment) {
        return slots;
      }

      // Ensure start is before end
      if (startMoment.isSameOrAfter(endMoment)) {
        return slots;
      }

      

      // Generate hourly slots
      const currentSlot = startMoment.clone();

      while (currentSlot.isBefore(endMoment)) {
        const slotStart = currentSlot.format('HH:mm');
        const slotEnd = currentSlot.clone().add(1, 'hour').format('HH:mm');

        // Only add slot if it doesn't exceed the end time
        if (currentSlot.clone().add(1, 'hour').isAfter(endMoment)) {
          // This is the last slot - adjust end time to match actual end time
          const slotLabel = `${slotStart}–${endMoment.format('HH:mm')}`;
          slots.push({ label: slotLabel, isPast: false });
        } else {
          // Normal 1-hour slot
          const slotLabel = `${slotStart}–${slotEnd}`;
          slots.push({ label: slotLabel, isPast: false });
        }

        currentSlot.add(1, 'hour');
      }

    } catch (error) {

    }
    return slots;
  }

  // Helper to parse time with multiple formats (from tz-v2 component)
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

  // Alternative slot splitting method (from tz-v2 component)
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
  
  // Format time with timezone consideration
  private formatTimeWithTimezone(time: string | Date, timezone: string): string {
    if (!time) return '';
    const zone = this.getSelectedDisplayTimezone();
    const anchorDateUtc = this.getUTCDateString(this.getCurrentActiveDate());
    return this.timezoneService.convertUtcClockToZoneTime(String(time), zone, anchorDateUtc, 'HH:mm');
  }
  
  // Normalize day names for comparison
  private normalizeDayName(day: string): string {
    return day.toLowerCase().trim();
  }
  
  // Refresh current interviewers based on filters
  private refreshCurrentInterviewers(): void {
    this.currentInterviewers = this.getFilteredAndSortedInterviewers();
  }
  
  // Handle search text changes
  onSearchTextChange(): void {
    // Use the new API to search for interviewers
    if (this.searchText && this.searchText.trim().length > 0) {
      this.searchInterviewersByAPI(this.searchText.trim());
    } else {
      // If search is empty, hide dropdown and reload all interviewers
      this.showSearchDropdown = false;
      this.searchResults = [];
      this.getInterviewerData();
    }
  }

  // Search interviewers using the new API
  private searchInterviewersByAPI(searchText: string): void {
    if (!this.companyID) {
      return;
    }

    this.isSearching = true;
    this.showSearchDropdown = true;

    this.companyService.getAllInterviewers(this.companyID, searchText).subscribe({
      next: (response: any) => {
        this.isSearching = false;
        if (response && response.data) {
          // Process the search results for dropdown display
          this.searchResults = this.processSearchResults(response.data);
        } else {
          this.searchResults = [];
        }
        // Don't refresh the main list - keep it unchanged
      },
      error: (error) => {
        this.isSearching = false;
        this.searchResults = [];
        console.error('Error searching interviewers:', error);
      }
    });
  }

  // Process search results for dropdown display
  // The API returns an array of email strings, so we create minimal Interviewer objects
  private processSearchResults(data: any[]): Interviewer[] {
    return data.map((email: string) => ({
      id: 0, // Will be set when we get full details
      name: email, // Use email as name for display
      avatar: '', // Empty string to show initials instead of default image
      timezone: 'UTC',
      rate: 'N/A',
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
      email: email // Store the email for later use
    }));
  }

  // Handle search result selection
  onSearchResultSelect(interviewer: Interviewer): void {
    if (!this.companyID || !interviewer.email || !this.jobPostID) {
      console.error('Missing companyID, email, or jobPostID for availability check');
      return;
    }

    // Call the existing API to get availability and user details in one call
    this.companyService.getAvailabilityForInterviewer(
      interviewer.email, 
      this.jobPostID, 
      1  // Always send round = 1 as requested
    ).subscribe({
      next: (response: any) => {
        if (response && response.success && response.data) {
          // Create a full interviewer object from the API response
          const fullInterviewer = {
            id: response.data.userProfiles?.userProfileID || 0,
            name: response.data.userProfiles?.user?.firstName && response.data.userProfiles?.user?.lastname ? 
              `${response.data.userProfiles.user.firstName} ${response.data.userProfiles.user.lastname}` : 
              response.data.userProfiles?.user?.email || interviewer.name,
            avatar: response.data.userProfiles?.user?.resume || '',
            timezone: response.data.userProfiles?.userDetails?.timezone || 'UTC',
            rate: response.data.hourlyRate ? `$${response.data.hourlyRate}/hr` : 'N/A',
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
            zoneLabel: response.data.timeZoneName || 'UTC',
            userAvailabilityDateTime: response.data.userAvailabilityDateTime || [],
            userAvailabilityDayTime: response.data.userAvailabilityDayTime || [],
            isAvailable: true,
            availabilityChecked: true,
            email: interviewer.email
          };
          
          // Add to main list at the top
          this.addInterviewerToMainList(fullInterviewer, response.data);
        } else {
          console.error('Failed to get availability for interviewer:', response?.message);
        }
      },
      error: (error) => {
        console.error('Error getting availability for interviewer:', error);
      }
    });

    // Hide search dropdown and clear search
    this.showSearchDropdown = false;
    this.searchText = '';
    this.searchResults = [];
  }

  // Add interviewer to main list after availability check
  private addInterviewerToMainList(interviewer: Interviewer, availabilityData: any): void {
    // Process availability data similar to processInterviewerResponse
    const processedInterviewer = {
      ...interviewer,
      userAvailabilityDateTime: availabilityData.userAvailabilityDateTime || [],
      userAvailabilityDayTime: availabilityData.userAvailabilityDayTime || [],
      isAvailable: true,
      availabilityChecked: true
    };

    // Add to the beginning of the allInterviewers list (at the top)
    this.allInterviewers.unshift(processedInterviewer);
    
    // Get the filtered and sorted interviewers (excluding the newly added one)
    const filteredInterviewers = this.getFilteredAndSortedInterviewers();
    
    // Add the newly added interviewer at the very top of the filtered results
    this.currentInterviewers = [processedInterviewer, ...filteredInterviewers];
  }
  
  // Format date for API call
  private formatDateForAPI(date: Date): string {
    return date.toISOString().split('T')[0]; // Format: YYYY-MM-DD
  }

  // Get initials from name (first letter of first and last name)
  getInitials(name: string): string {
    if (!name) return '';
    
    const nameParts = name.trim().split(' ');
    if (nameParts.length === 1) {
      return nameParts[0].charAt(0).toUpperCase();
    } else {
      return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
    }
  }

  // Get consistent color for initials based on name
  getInitialsColor(data: any): string {
    const colors = ['#F2D4D4', '#F6EFC6', '#C5EFE9', '#D4D9F2'];
    
    // Use name to generate consistent color for each person
    if (data?.name) {
      let hash = 0;
      for (let i = 0; i < data.name.length; i++) {
        hash = data.name.charCodeAt(i) + ((hash << 5) - hash);
      }
      const index = Math.abs(hash) % colors.length;
      return colors[index];
    }
    
    // Fallback to userID if name is not available
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[index];
  }

  // Hide search dropdown when clicking outside
  onSearchInputBlur(): void {
    // Use setTimeout to allow click events on dropdown items to fire first
    setTimeout(() => {
      this.showSearchDropdown = false;
    }, 200);
  }


  

  
  // Handle matching toggle changes
  onMatchingToggleChange(): void {
    this.refreshCurrentInterviewers();
  }
  
  // Retry loading interviewer data
  retryLoadingInterviewers(): void {
    this.getInterviewerData();
  }
  
  // Get Current Designation from multiple sources
  private getCurrentDesignation(): void {
    // 1. Try to get from router state first
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras?.state) {
      const state = navigation.extras.state as any;
      if (state.currentDesignation) {
        this.candidate.role = state.currentDesignation;
        return;
      }
    }
    
    // 2. Try to get from sessionStorage
    const sessionDesignation = sessionStorage.getItem('scheduleCurrentDesignation');
    if (sessionDesignation) {
      this.candidate.role = sessionDesignation;
      return;
    }
    
    // 3. Try to get from query parameters as fallback
    this.route.queryParams.subscribe(params => {
      const currentDesignation = params['currentDesignation'] || params['designation'] || params['role'];
      if (currentDesignation && !this.candidate.role) {
        this.candidate.role = currentDesignation;
      }
    });
  }

  // ============================================================================
  // SLOT MATCHING METHODS
  // ============================================================================

  onCandidateSlotClick(index: number, slot: Slot): void {
    // If clicking the same slot, deselect it
    if (this.selectedSlotIndex === index) {
      this.selectedSlotIndex = -1;
      this.selectedSlot = null;
      this.selectedCandidateAvailability = null;
      this.selectedCandidateInterviewDate = null;
    } else {
      // Select the new slot
      this.selectedSlotIndex = index;
      this.selectedSlot = slot;

      // Set the candidate availability for scheduling
      const dateData = { date: this.selectedDateQuick.toISOString().split('T')[0] };
      this.selectCandidateAvailability(dateData, slot);
    }

    // Update matching slots for all interviewers when candidate slot changes
    this.updateInterviewerMatchingSlots();
  }
  
  // Update matching slots for all interviewers based on selected candidate slot
  private updateInterviewerMatchingSlots(): void {
    this.allInterviewers.forEach(interviewer => {
      interviewer.matchingSlots = this.findMatchingSlots(interviewer.availableSlots, interviewer);
    });
    
    // Refresh the current interviewers list
    this.refreshCurrentInterviewers();
  }

  isSlotMatching(interviewer: Interviewer, slot: Slot): boolean {
    if (!this.selectedSlot) return false;
    return slot.label === this.selectedSlot.label;
  }

  getSectionHeading(): string {
    // Show "Matching Slots" when toggle is ON and there are any matching interviewers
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
    
    // Default heading
    return 'Available Interviewers';
  }

  getInterviewerSlotsTitle(interviewer: Interviewer): string {
    if (!this.selectedSlot) return 'Available timeslot';
    
    const hasMatchingSlot = (interviewer.matchingSlots || interviewer.availableSlots)?.some(
      s => s.label === this.selectedSlot?.label
    );
    
    // Show "Matching Slots" when there's a selected slot and this interviewer has a match
    if (hasMatchingSlot) {
      return 'Matching Slots';

    }
    
    return 'Available timeslot';
  }

  getFilteredAndSortedInterviewers(): Interviewer[] {
    let filtered = [...this.allInterviewers];

    // Note: Search filter is now handled by API call in onSearchTextChange()
    // The allInterviewers array is already filtered by the API response

    // Apply interviewer type filter
    if (this.selectedInterviewerType && this.selectedInterviewerType !== 'All Interviewers') {
      filtered = filtered.filter(iv => iv.badge === this.selectedInterviewerType);
    }

    // Apply rate filter
    if (this.selectedRateFilterOption && this.selectedRateFilterOption.value) {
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

    // Apply star rating filter
    if (this.selectedStarRatingFilterOption && this.selectedStarRatingFilterOption.value) {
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

    // Apply matching toggle filter - show interviewers with ANY matching slots
    if (this.showOnlyMatching) {
      filtered = filtered.filter(iv => 
        (iv.matchingSlots || iv.availableSlots)?.some(s => 
          this.candidateSlots.some(cs => cs.label === s.label)
        )
      );
    }

    // Sort groups:
    // 1) If a candidate slot is selected: interviewers with that slot on top
    // 2) Interviewers with any available slots
    // 3) Remaining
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
      const aHasSel = this.selectedSlot ? (a.matchingSlots || a.availableSlots)?.some(s => s.label === this.selectedSlot?.label) : false;
      const bHasSel = this.selectedSlot ? (b.matchingSlots || b.availableSlots)?.some(s => s.label === this.selectedSlot?.label) : false;
      if (aHasSel !== bHasSel) return aHasSel ? -1 : 1;
      // When no specific candidate slot is selected, prioritize interviewers
      // who have any slot matching the candidate's slots
      if (!this.selectedSlot) {
        const aHasCandMatch = hasAnyCandidateMatch(a);
        const bHasCandMatch = hasAnyCandidateMatch(b);
        if (aHasCandMatch !== bHasCandMatch) return aHasCandMatch ? -1 : 1;
      }
      const aAvail = hasAnyAvailable(a);
      const bAvail = hasAnyAvailable(b);
      if (aAvail !== bAvail) return aAvail ? -1 : 1;
      // Within same bucket, earlier slot first, then higher score
      const aMin = getEarliestStartMinutes(a);
      const bMin = getEarliestStartMinutes(b);
      if (aMin !== bMin) return aMin - bMin;
      return (b.score || 0) - (a.score || 0);
    });

    return filtered;
  }

  // Helper method to count total matching slots for an interviewer
  countMatchingSlots(interviewer: Interviewer): number {
    const allSlots = [...(interviewer.matchingSlots || []), ...(interviewer.availableSlots || [])];
    
    // If no candidate slot is selected, count all slots that match ANY candidate slot
    if (!this.selectedSlot) {
      const matchingCount = allSlots.filter(slot => 
        this.candidateSlots.some(cs => cs.label === slot.label)
      ).length;
      
      return matchingCount;
    }
    
    // If a specific candidate slot is selected, only count slots that match that specific time
    const matchingCount = allSlots.filter(slot => 
      slot.label === this.selectedSlot?.label
    ).length;
    
    return matchingCount;
  }

  // ============================================================================
  // INTERVIEWER SELECTION METHODS
  // ============================================================================

  toggleInterviewerSelection(interviewer: Interviewer): void {
    const index = this.selectedInterviewers.findIndex(iv => iv.name === interviewer.name);
    const userID = interviewer.userProfiles?.userID || interviewer.id;

    if (index > -1) {
      // Remove interviewer if already selected
      this.selectedInterviewers.splice(index, 1);

      // Also remove from interviewerSelections
      delete this.interviewerSelections[userID];
    } else {
      // Add interviewer if not selected
      this.selectedInterviewers.push(interviewer);

      // Only auto-select a slot if a candidate slot is selected AND there's a matching slot
      if (this.selectedSlot && interviewer.matchingSlots?.length > 0) {
        // Only auto-select if there's an exact matching slot
        const matchingSlot = interviewer.matchingSlots[0];
        
        this.interviewerSelections[userID] = {
          date: this.getCurrentActiveDate().toISOString().split('T')[0],
          slot: matchingSlot,
          email: interviewer.userProfiles?.user?.email || '',
          hourlyRate: interviewer.hourlyRate || 0
        };
      }
      // If no candidate slot is selected OR no matching slot exists, don't auto-select any slot
    }
  }

  isInterviewerSelected(interviewer: Interviewer): boolean {
    return this.selectedInterviewers.some(iv => iv.name === interviewer.name);
  }

  hasMatchingSlots(interviewer: Interviewer): boolean {
    if (!this.selectedSlot) return false;
    
    // Check if there are any matching slots specifically
    const matchingSlots = interviewer.matchingSlots || [];
    const hasMatches = matchingSlots.length > 0;
    
    console.log(`🔍 hasMatchingSlots check for ${interviewer.name}:`);
    console.log(`  Selected slot: ${this.selectedSlot.label}`);
    console.log(`  Matching slots count: ${matchingSlots.length}`);
    console.log(`  Matching slot labels:`, matchingSlots.map(s => s.label));
    console.log(`  Has matches: ${hasMatches}`);
    
    return hasMatches;
  }

  // Check if interviewer should show "No Matching Slots" message
  shouldShowNoMatchingMessage(interviewer: Interviewer): boolean {
    if (!this.selectedSlot) return false;
    
    // Show message for all displayed interviewers when there are no matching slots
    const matchingSlots = interviewer.matchingSlots || [];
    const hasMatches = matchingSlots.length > 0;
    
    console.log(`🔍 shouldShowNoMatchingMessage check for ${interviewer.name}:`);
    console.log(`  Selected slot: ${this.selectedSlot.label}`);
    console.log(`  Matching slots count: ${matchingSlots.length}`);
    console.log(`  Should show message: ${!hasMatches}`);
    
    return !hasMatches;
  }

  // Check if any interviewers in the current view have no matching slots
  hasAnyInterviewersWithoutMatchingSlots(): boolean {
    if (!this.selectedSlot || !this.currentInterviewers || this.currentInterviewers.length === 0) {
      return false;
    }
    
    // Check if any interviewer has no matching slots
    const hasAnyWithoutMatches = this.currentInterviewers.some(interviewer => {
      const matchingSlots = interviewer.matchingSlots || [];
      return matchingSlots.length === 0;
    });
    
    console.log(`🔍 hasAnyInterviewersWithoutMatchingSlots check:`);
    console.log(`  Total interviewers: ${this.currentInterviewers.length}`);
    console.log(`  Has any without matches: ${hasAnyWithoutMatches}`);
    
    return hasAnyWithoutMatches;
  }

  getSelectedInterviewersCount(): number {
    return this.selectedInterviewers.length;
  }

  getTotalParticipantsCount(): number {
    return this.selectedInterviewers.length + this.clientInterviewers.length;
  }

  // Custom tab only participants (do not include Quick tab selections)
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

    // Only block when none selected; allow proceed even if > 3 per user request
    if (participantCount === 0) {
      return; // Don't open modal if no participants
    }

    // Determine modal type based on whether a candidate slot is selected
    if (this.selectedSlot) {
      this.modalType = 'interview-preview';
    } else {
      this.modalType = 'add-time-slot';
    }

    this.showModal = true;
    this.lockBodyScroll();
    
    // Reset client interviewer form state when modal type changes
    this.closeClientInterviewerForm();
    
    // Only update modal-specific displays when opening modal
    if (this.modalType === 'add-time-slot') {
      this.updateModalCandidateCardDisplay();
    }
    this.updateModalInterviewerDisplays();
    
    // Ensure time slot options are properly filtered for the current date when modal opens
    // Only rebuild modal-specific options to avoid affecting main page
    this.rebuildModalTimeSlotOptionLabels();
    
    // NEW: Reset availability status for newly added interviewers and check availability when modal opens
    // This ensures newly added interviewers get availability status even if time slot/timezone were already selected
    if (this.selectedInterviewers.length > 0) {
      this.resetNewModalInterviewerAvailabilityStatus();
      this.checkModalInterviewerAvailabilityOnOpen();
    }
  }

  // ============================================================================
  // CLIENT INTERVIEWER METHODS
  // ============================================================================

  openClientInterviewerModal(): void {
    // Enforce limit based on context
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
        avatar: '', // Empty string to show initials instead of default image
        zoneLabel: this.clientInterviewerForm.timezone ? `${this.clientInterviewerForm.timezone} (${this.timezoneService.getTimezoneAbbreviation(this.timezoneService.resolveToIana(this.clientInterviewerForm.timezone))})` : ''
      };
      // If in any modal (add-time-slot or interview-preview), push to modal list; otherwise Tab 2 list
      if (this.showModal) {
        this.modalClientInterviewers.push(newClientInterviewer);
        // Always recompute modal displays (Preview uses candidate slot; Add-time-slot uses dropdowns)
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
    // Remove from both lists to keep UI consistent
    this.clientInterviewers = this.clientInterviewers.filter(ci => ci.id !== id);
    this.modalClientInterviewers = this.modalClientInterviewers.filter(ci => ci.id !== id);
  }

  trackByInterviewer(index: number, interviewer: Interviewer): string {
    return interviewer.name + interviewer.badge;
  }

  // ============================================================================
  // INTERVIEWER TYPE FILTER METHODS
  // ============================================================================

  // Note: Old methods removed - now using custom dropdown component

  // New method for custom dropdown
  onInterviewerTypeChange(selectedOption: any): void {
    this.selectedInterviewerTypeOption = selectedOption;
    this.selectedInterviewerType = selectedOption.value;
    this.refreshCurrentInterviewers();
  }

  // Rate filter change handler for custom dropdown
  onRateFilterChange(selectedOption: any): void {
    this.selectedRateFilterOption = selectedOption;
    this.refreshCurrentInterviewers();
  }

  // Star rating filter change handler for custom dropdown
  onStarRatingFilterChange(selectedOption: any): void {
    this.selectedStarRatingFilterOption = selectedOption;
    this.refreshCurrentInterviewers();
  }

  // Time slot main change handler for custom dropdown
  onTimeSlotMainChange(selectedOption: any): void {
    this.selectedTimeSlotMainOption = selectedOption;
    this.requiredSlotMain = selectedOption.value;
    this.recalculateAllDisplaySlots();
    this.updateCandidateCardDisplay();
    
    // NEW: Check availability for all added interviewers if both fields are selected
    if (this.customPick.length > 0) {
      if (this.selectedTimezoneMainOption?.value || this.selectedTzMain) {
        this.checkInterviewerAvailability();
      } else {
        this.showAvailabilityValidationError();
      }
    }
  }

  // Timezone main change handler for custom dropdown
  onTimezoneMainChange(selectedOption: any): void {
    this.selectedTimezoneMainOption = selectedOption;
    this.selectedTzMain = selectedOption.value;
    this.recalculateAllDisplaySlots();
    this.updateCandidateCardDisplay();
    
    // NEW: Check availability for all added interviewers if both fields are selected
    if (this.customPick.length > 0) {
      if (this.selectedTimeSlotMainOption?.value) {
        this.checkInterviewerAvailability();
      } else {
        this.showAvailabilityValidationError();
      }
    }
  }

  // Time slot secondary change handler for custom dropdown
  onTimeSlotSecondaryChange(selectedOption: any): void {
    this.selectedTimeSlotSecondaryOption = selectedOption;
    this.requiredSlotSecondary = selectedOption.value;
    // Only update modal-specific displays, don't affect main page
    this.updateModalCandidateCardDisplay();
    this.updateModalInterviewerDisplays();
    
    // NEW: Check availability for modal interviewers if both fields are selected
    if (this.selectedInterviewers.length > 0) {
      if (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary) {
        this.checkModalInterviewerAvailability();
      } else {
        this.showModalAvailabilityValidationError();
      }
    }
  }

  // Timezone secondary change handler for custom dropdown
  onTimezoneSecondaryChange(selectedOption: any): void {
    this.selectedTimezoneSecondaryOption = selectedOption;
    this.selectedTzSecondary = selectedOption.value;
    // Only update modal displays, don't affect main page
    this.updateModalCandidateCardDisplay();
    this.updateModalInterviewerDisplays();
    
    // NEW: Check availability for modal interviewers if both fields are selected
    if (this.selectedInterviewers.length > 0) {
      if (this.selectedTimeSlotSecondaryOption?.value) {
        this.checkModalInterviewerAvailability();
      } else {
        this.showModalAvailabilityValidationError();
      }
    }
  }

  // Modal timezone change handler for custom dropdown
  onModalTimezoneChange(selectedOption: any): void {
    this.selectedModalTimezoneOption = selectedOption;
    this.clientInterviewerForm.timezone = selectedOption.value;
    // Clear timezone error when user selects a timezone
    if (this.clientInterviewerErrors.timezone) {
      this.clientInterviewerErrors.timezone = false;
    }
    // If Tab 2 has selections, recompute its displays too, since client timezone may be used there
    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      this.updateTab2ParticipantDisplays();
    }
  }

  // Note: @HostListener removed - custom dropdown handles its own click outside behavior

  setActiveTab(tabName: string): void {
    this.activeTab = tabName;
    
    if (tabName === 'quick') {
      this.quickScheduleEnabled = true;
      this.customScheduleEnabled = false;
      this.quickScheduleExpanded = true;
      this.customScheduleExpanded = false;
      
      // No date syncing - keep tabs independent
      
      // Refresh data for the quick tab date
      this.getCandidateAvailability();
      if (this.jobPostID && this.companyID) {
        this.getInterviewerData();
      }
      
      // Ensure time slot options are properly filtered for the current date
      this.rebuildTimeSlotOptionLabels();
    } else {
      this.quickScheduleEnabled = false;
      this.customScheduleEnabled = true;
      this.quickScheduleExpanded = false;
      this.customScheduleExpanded = true;
      
      // No date syncing - keep tabs independent
      
      // Refresh data for the custom tab date
      this.getCandidateAvailability();
      if (this.jobPostID && this.companyID) {
        this.getInterviewerData();
      }
      
      // Ensure time slot options are properly filtered for the current date
      this.rebuildTimeSlotOptionLabels();
      
      // NEW: Check availability for any newly added interviewers when switching to custom tab
      // This ensures interviewers added via modal get availability checked when returning to main tab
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
    } catch {}
    
    this.router.navigate(['/company/jobs']);
  }
  
  // Date selection event handlers - each tab has its own independent handler

  onDateSelectedQuick(event: any): void {
    this.selectedDateQuick = event;
    // No global date syncing - keep tabs independent
    
    // Reset selected slot when date changes
    this.selectedSlotIndex = -1;
    this.selectedSlot = null;
    
    // Refresh candidate availability for the new date
    this.getCandidateAvailability();
    
    // Refresh interviewer data for the new date (only if we have required parameters)
    if (this.jobPostID && this.companyID) {
      this.getInterviewerData();
    }

    // Update displayed dropdown labels for the new date anchor
    this.rebuildTimeSlotOptionLabels();
    this.updateCandidateCardDisplay();
    this.updateTab2ParticipantDisplays();

    // Update interviewer slots for the new date
    this.recalculateAllDisplaySlots();

    // Reset availability status since date has changed
    this.resetInterviewerAvailabilityStatus();

    // Check interviewer availability for the new date if time slot and timezone are already selected
    this.checkMainTabInterviewerAvailabilityOnDemand();
    
    // Update modal interviewer displays if modal is open (to reflect new date)
    if (this.showModal && this.selectedInterviewers.length > 0) {
      this.updateModalInterviewerDisplays();
    }
  }

  onDateSelectedCustom(event: any): void {
    console.log('onDateSelectedCustom called with event:', event);
    this.selectedDateCustom = event;
    console.log('selectedDateCustom set to:', this.selectedDateCustom);
    // No global date syncing - keep tabs independent
    
    // Reset selected slot when date changes
    this.selectedSlotIndex = -1;
    this.selectedSlot = null;
    
    // Refresh candidate availability for the new date
    this.getCandidateAvailability();
    
    // Refresh interviewer data for the new date (only if we have required parameters)
    if (this.jobPostID && this.companyID) {
      this.getInterviewerData();
    }

    // Update displayed dropdown labels for the new date anchor
    this.rebuildTimeSlotOptionLabels();
    this.updateCandidateCardDisplay();
    this.updateTab2ParticipantDisplays();

    // Update interviewer slots for the new date
    this.recalculateAllDisplaySlots();

    // Reset availability status since date has changed
    this.resetInterviewerAvailabilityStatus();

    // Check interviewer availability for the new date if time slot and timezone are already selected
    this.checkMainTabInterviewerAvailabilityOnDemand();
    
    // Update modal interviewer displays if modal is open (to reflect new date)
    if (this.showModal && this.selectedInterviewers.length > 0) {
      this.updateModalInterviewerDisplays();
    }
    
    console.log('onDateSelectedCustom - method completed');
  }

  // Helper method to get the current active date based on active tab
  private getCurrentActiveDate(): Date {
    if (this.activeTab === 'quick') {
      return this.selectedDateQuick;
    } else if (this.activeTab === 'custom') {
      return this.selectedDateCustom;
    }
    // This should never happen, but return a safe default
    return new Date();
  }

  // Get candidate availability from API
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
          },
          error: (error) => {
            // Hide global loading spinner on error
            this.loader.hideLoading();
            this.isPageLoading = false;
          }
        });
      }
    });
  }
  
  // Update candidate data from API response
  private updateCandidateData(data: any): void {
    // Update selectedCandidateDetails with full data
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
      // Set avatar from API response or use empty string to show initials
      this.candidate.avatarUrl = user.profilePhoto || '';
      try {
        if (user.profilePhoto) {
          this.commonService.getFiles(user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const resolvedUrl = URL.createObjectURL(res);
              this.candidate.avatarUrl = resolvedUrl;
            },
            error: (error: any) => {
              /* keep fallback */
            }
          });
        }
      } catch (error) {
        /* no-op */
      }
    }

    if (data.userProfiles?.userDetails) {
      const userDetails = data.userProfiles.userDetails;
      this.candidate.stateID = userDetails.stateID;
    }

    // Update candidate slots based on availability
    // Priority: userAvailabilityDateTime first, then userAvailabilityDayTime
    if (data.userAvailabilityDateTime && data.userAvailabilityDateTime.length > 0) {
      // If we have specific date-time slots, use those
      this.updateCandidateSlotsFromDateTime(data.userAvailabilityDateTime);
    } else {
      // Otherwise, generate slots from day-based availability
      this.updateCandidateSlots(data.userAvailabilityDayTime);
    }
  }
  
  // Update candidate slots from specific date-time availability
  private updateCandidateSlotsFromDateTime(dateTimeData: any[]): void {
    if (!dateTimeData || dateTimeData.length === 0) {
      this.updateCandidateSlots([]);
      return;
    }
    
    const displayZone = this.getSelectedDisplayTimezone();
    const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
    const slots: Slot[] = [];
    
    // dateTimeData may be either a flat list of {startTime,endTime} or a list of {date, availabilityTimeDTO: [{startTime,endTime}]}
    dateTimeData.forEach((entry: any) => {
      const anchorDateUtc = entry?.date || this.getUTCDateString(this.getCurrentActiveDate());
      const ranges = Array.isArray(entry?.availabilityTimeDTO) && entry.availabilityTimeDTO.length > 0
        ? entry.availabilityTimeDTO
        : (entry?.startTime && entry?.endTime ? [{ startTime: entry.startTime, endTime: entry.endTime, isInterviewScheduled: entry.isInterviewScheduled }] : []);
      ranges.forEach((r: any) => {
        if (!r?.startTime || !r?.endTime) return;
        
        try {
          // Convert from candidate's timezone to display timezone
          const startLabel = this.convertTimeBetweenZones(String(r.startTime), candidateZone, displayZone, anchorDateUtc.split('T')[0]);
          const endLabel = this.convertTimeBetweenZones(String(r.endTime), candidateZone, displayZone, anchorDateUtc.split('T')[0]);
          if (startLabel && endLabel) slots.push({ label: `${startLabel}–${endLabel}`, isPast: false });
        } catch (error) {
          console.warn('Error converting candidate time slot:', error);
          // Fallback: use original times
          slots.push({ label: `${r.startTime}–${r.endTime}`, isPast: false });
        }
      });
    });
    
    // De-duplicate by label and sort by time
    const unique = this.removeDuplicateSlots(slots);

    // Filter out past time slots based on candidate's timezone
    const filteredSlots = this.filterCandidatePastTimeSlots(unique);
    this.candidateSlots = this.sortSlotsByTime(filteredSlots);
    this.updateCandidateCardDisplay();
  }



  // Filter out past time slots based on individual timezones (Tab 1 only)
  private filterPastTimeSlots(slots: Slot[]): Slot[] {
    // For Tab 1, use timezone-aware filtering
    if (this.activeTab === 'quick') {
      return this.filterPastTimeSlotsByTimezone(slots);
    }
    
    // For other tabs, fall back to local time filtering
    return this.filterPastTimeSlotsByLocalTime(slots);
  }

  // Filter candidate slots based on candidate's timezone
  private filterCandidatePastTimeSlots(slots: Slot[]): Slot[] {
    if (!this.candidate.timezone) {
      // If no candidate timezone, show all slots
      return slots.map(slot => ({ ...slot, isPast: false }));
    }

    try {
      const selectedDate = this.getCurrentActiveDate();
      const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
      
      if (!candidateZone || candidateZone === 'UTC') {
        // Fallback to local time if timezone resolution fails
        return this.filterPastTimeSlotsByLocalTime(slots);
      }

      const now = DateTime.now().setZone(candidateZone);
      const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(candidateZone);
      
      const isToday = selectedDateInTz.hasSame(now, 'day');
      
      console.log(`📅 Date Comparison Debug (${candidateZone}):`);
      console.log(`  Selected date: ${selectedDate.toDateString()}`);
      console.log(`  Current time in ${candidateZone}: ${now.toISO()}`);
      console.log(`  Selected date in ${candidateZone}: ${selectedDateInTz.toISO()}`);
      console.log(`  Is today? ${isToday}`);
      console.log(`  Current hour in ${candidateZone}: ${now.hour}`);
      console.log(`  Current minute in ${candidateZone}: ${now.minute}`);
      console.log(`  Current time in minutes: ${now.hour * 60 + now.minute}`);
      
      if (!isToday) {
        // For future dates, all slots are available
        console.log(`  📅 Not today - showing all ${slots.length} slots`);
        return slots.map(slot => ({ ...slot, isPast: false }));
      }
      
      console.log(`  📅 Today - filtering past slots`);
      
      // For today's date, filter based on candidate's timezone time
      const currentTimeInTz = now.hour * 60 + now.minute;
      
      console.log(`  🔍 Filtering ${slots.length} slots:`);
      slots.forEach((slot, index) => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
        console.log(`    Slot ${index + 1}: ${slot.label} → ${slotStartMinutes} minutes (${isFuture ? 'FUTURE' : 'PAST'})`);
      });
      
      // IMPORTANT: Completely filter out past slots, don't just mark them
      const filteredSlots = slots.filter(slot => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
        
        // Debug each slot
        if (!isFuture) {
          console.log(`  ❌ Filtering out past slot: ${slot.label} (${slotStartMinutes} minutes vs current ${currentTimeInTz} minutes)`);
        }
        
        return isFuture;
      });
      
      console.log(`⏰ Candidate Past Time Filtering (${candidateZone}):`);
      console.log(`  Current time in ${candidateZone}: ${now.hour}:${now.minute.toString().padStart(2, '0')}`);
      console.log(`  Total slots: ${slots.length}`);
      console.log(`  Future slots: ${filteredSlots.length}`);
      console.log(`  Past slots filtered out: ${slots.length - filteredSlots.length}`);
      
      // Mark remaining slots as not past
      return filteredSlots.map(slot => ({ ...slot, isPast: false }));
    } catch (error) {
      console.warn('Error filtering candidate slots by timezone, falling back to local time:', error);
      return this.filterPastTimeSlotsByLocalTime(slots);
    }
  }

  // Filter interviewer slots based on interviewer's timezone
  private filterInterviewerPastTimeSlots(slots: Slot[], interviewer: Interviewer): Slot[] {
    console.log(`🚀 filterInterviewerPastTimeSlots called for ${interviewer.name || 'unknown'}`);
    console.log(`  Input slots: ${slots.length}`);
    console.log(`  Interviewer timezone: ${interviewer.timeZoneName} (${interviewer.utcOffset})`);
    
    // Get interviewer timezone - try API data first, then fallback to country-based
    let interviewerZone: string;
    
    if (interviewer.timeZoneName && interviewer.utcOffset) {
      // Use API timezone data
      interviewerZone = this.getInterviewerIanaZoneFromAPI(interviewer);
      console.log(`  ✅ Using API timezone: ${interviewerZone}`);
    } else {
      // Fallback to country-based timezone
      if (interviewer.userProfiles?.user?.countryID) {
        try {
          interviewerZone = this.timezoneService.resolveToIana(
            this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID)
          );
          console.log(`  🔄 Fallback to country-based timezone: ${interviewerZone} (Country ID: ${interviewer.userProfiles.user.countryID})`);
        } catch (error) {
          console.warn('Error resolving country timezone:', error);
          interviewerZone = 'UTC';
        }
      } else {
        interviewerZone = 'UTC';
      }
    }
    
    if (!interviewerZone || interviewerZone === 'UTC') {
      // If no timezone can be resolved, show all slots
      console.log(`  ❌ No timezone resolved - showing all ${slots.length} slots`);
      return slots.map(slot => ({ ...slot, isPast: false }));
    }

    try {
      const selectedDate = this.getCurrentActiveDate();
      
      // interviewerZone is already set above, no need to redeclare

      const now = DateTime.now().setZone(interviewerZone);
      const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(interviewerZone);
      
      const isToday = selectedDateInTz.hasSame(now, 'day');
      
      console.log(`📅 Date Comparison Debug (${interviewerZone}):`);
      console.log(`  Selected date: ${selectedDate.toDateString()}`);
      console.log(`  Current time in ${interviewerZone}: ${now.toISO()}`);
      console.log(`  Selected date in ${interviewerZone}: ${selectedDateInTz.toISO()}`);
      console.log(`  Is today? ${isToday}`);
      console.log(`  Current hour in ${interviewerZone}: ${now.hour}`);
      console.log(`  Current minute in ${interviewerZone}: ${now.minute}`);
      console.log(`  Current time in minutes: ${now.hour * 60 + now.minute}`);
      
      if (!isToday) {
        // For future dates, all slots are available
        console.log(`  📅 Not today - showing all ${slots.length} slots`);
        return slots.map(slot => ({ ...slot, isPast: false }));
      }
      
      console.log(`  📅 Today - filtering past slots`);
      
      // For today's date, filter based on interviewer's timezone time
      const currentTimeInTz = now.hour * 60 + now.minute;
      
      console.log(`  🔍 Filtering ${slots.length} slots:`);
      slots.forEach((slot, index) => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
        console.log(`    Slot ${index + 1}: ${slot.label} → ${slotStartMinutes} minutes (${isFuture ? 'FUTURE' : 'PAST'})`);
      });
      
      // IMPORTANT: Completely filter out past slots, don't just mark them
      const filteredSlots = slots.filter(slot => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        const isFuture = slotStartMinutes > currentTimeInTz;
        
        // Debug each slot
        if (!isFuture) {
          console.log(`  ❌ Filtering out past slot: ${slot.label} (${slotStartMinutes} minutes vs current ${currentTimeInTz} minutes)`);
        }
        
        return isFuture;
      });
      
      console.log(`⏰ Interviewer Past Time Filtering (${interviewerZone}):`);
      console.log(`  Current time in ${interviewerZone}: ${now.hour}:${now.minute.toString().padStart(2, '0')}`);
      console.log(`  Total slots: ${slots.length}`);
      console.log(`  Future slots: ${filteredSlots.length}`);
      console.log(`  Past slots filtered out: ${slots.length - filteredSlots.length}`);
      
      // Mark remaining slots as not past
      return filteredSlots.map(slot => ({ ...slot, isPast: false }));
    } catch (error) {
      console.warn('Error filtering interviewer slots by timezone, falling back to local time:', error);
      return this.filterPastTimeSlotsByLocalTime(slots);
    }
  }

  // Filter slots based on the selected display timezone (for Tab 1)
  private filterPastTimeSlotsByTimezone(slots: Slot[]): Slot[] {
    const selectedTimezone = this.getSelectedDisplayTimezone();
    
    if (!selectedTimezone || selectedTimezone === 'UTC') {
      // If no timezone selected, show all slots
      return slots.map(slot => ({ ...slot, isPast: false }));
    }

    try {
      const selectedDate = this.getCurrentActiveDate();
      const now = DateTime.now().setZone(selectedTimezone);
      const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(selectedTimezone);
      
      const isToday = selectedDateInTz.hasSame(now, 'day');
      
      if (!isToday) {
        // For future dates, all slots are available
        return slots.map(slot => ({ ...slot, isPast: false }));
      }
      
      // For today's date, filter based on selected timezone time
      const currentTimeInTz = now.hour * 60 + now.minute;
      
      return slots.filter(slot => {
        const slotStartMinutes = this.getSlotStartMinutes(slot.label);
        return slotStartMinutes > currentTimeInTz;
      }).map(slot => ({ ...slot, isPast: false }));
    } catch (error) {
      console.warn('Error filtering slots by selected timezone, falling back to local time:', error);
      return this.filterPastTimeSlotsByLocalTime(slots);
    }
  }

  // Fallback method using local browser time
  private filterPastTimeSlotsByLocalTime(slots: Slot[]): Slot[] {
    const selectedDate = this.getCurrentActiveDate();
    const today = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();

    if (!isToday) {
      // For future dates, all slots are available (not past)
      return slots.map(slot => ({ ...slot, isPast: false }));
    }

    // For today's date, filter out past time slots completely
    const currentTime = today.getHours() * 60 + today.getMinutes(); // Current time in minutes

    return slots.filter(slot => {
      const slotStartMinutes = this.getSlotStartMinutes(slot.label);
      return slotStartMinutes > currentTime; // Only keep future slots
    }).map(slot => ({ ...slot, isPast: false })); // Mark remaining slots as not past
  }

  // Helper to get start time of a slot in minutes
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
  
  // Update candidate slots from availability data
  private updateCandidateSlots(availabilityData: UserAvailabilityDayTime[]): void {
    if (!availabilityData || availabilityData.length === 0) {
      // If no availability data, show no slots
      this.candidateSlots = [];
      return;
    }
    
    // Generate slots only for the selected date
    this.candidateSlots = this.generateTimeSlotsForSelectedDate(availabilityData);
    
    // Convert slots from candidate's timezone to display timezone
    this.convertCandidateSlotsToDisplayTimezone();
    
    this.candidateSlots = this.sortSlotsByTime(this.candidateSlots);

    // Filter out past time slots based on candidate's timezone
    this.candidateSlots = this.filterCandidatePastTimeSlots(this.candidateSlots);
    
    // If no slots were generated for the selected date, show a message
    if (this.candidateSlots.length === 0) {
      const selectedDay = this.getCurrentActiveDate().toLocaleDateString('en-US', { weekday: 'long' });
    }
    this.updateCandidateCardDisplay();
  }
  
  // Generate 1-hour time slots from availability data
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
    
    // If no slots generated, return default slots
    if (slots.length === 0) {
      return [
        { label: '9:00–10:00' },
        { label: '10:00–11:00' },
        { label: '11:00–12:00' },
        { label: '14:00–15:00' },
        { label: '15:00–16:00' }
      ];
    }
    
    return slots;
  }
  
  // Generate 1-hour time slots only for the selected date
  private generateTimeSlotsForSelectedDate(availabilityData: UserAvailabilityDayTime[]): Slot[] {
    const slots: Slot[] = [];
    
    // Get the day name for the selected date
    const selectedDay = this.getCurrentActiveDate().toLocaleDateString('en-US', { weekday: 'long' });
    
    // Find availability data for the selected day only
    const dayData = availabilityData.find(day => day.day === selectedDay);
    
    if (dayData && dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
      
              // Get candidate's timezone and display timezone
        const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
        const displayZone = this.getSelectedDisplayTimezone();
        const selectedDate = this.getCurrentActiveDate();
        const dateString = selectedDate.toISOString().split('T')[0];
        
        // Debug logging for candidate timezone resolution
        console.log(`👤 Candidate Timezone Debug:`);
        console.log(`  Candidate timezone: ${this.candidate.timezone}`);
        console.log(`  Resolved IANA: ${candidateZone}`);
        console.log(`  Display timezone: ${displayZone}`);
        console.log(`  Date: ${dateString}`);
      
      dayData.availabilityTimeDTO.forEach(timeRange => {
        try {
          // First convert from candidate's timezone to display timezone
          const startInDisplayZone = this.convertTimeBetweenZones(
            timeRange.startTime, 
            candidateZone, 
            displayZone,
            dateString
          );
          const endInDisplayZone = this.convertTimeBetweenZones(
            timeRange.endTime, 
            candidateZone, 
            displayZone,
            dateString
          );
          
          if (startInDisplayZone && endInDisplayZone) {
            // Now divide into 1-hour slots
            const daySlots = this.divideTimeRangeIntoHourlySlots(startInDisplayZone, endInDisplayZone);
            slots.push(...daySlots);
          }
        } catch (error) {
          console.warn('Error converting candidate time range:', error);
          // Fallback: use original method
        const daySlots = this.generateSlotsForTimeRange(
          timeRange.startTime, 
          timeRange.endTime, 
          selectedDay
        );
        slots.push(...daySlots);
        }
      });
    }
    
    // If no slots generated for the selected date, return empty array (no availability)
    if (slots.length === 0) {
      return [];
    }
    
    return slots;
  }
  
  // Generate 1-hour slots for a specific time range
  private generateSlotsForTimeRange(startTime: string, endTime: string, day: string): Slot[] {
    const slots: Slot[] = [];
    
    // Parse start and end times
    const start = this.parseTimeString(startTime);
    const end = this.parseTimeString(endTime);
    
    if (!start || !end) {
      return slots;
    }
    
    // Handle case where end time is 00:00:00 (midnight) - this means until end of day
    if (end.hours === 0 && end.minutes === 0) {
      end.hours = 23;
      end.minutes = 59;
    }
    
    // Generate slots
    let currentTime = { ...start };
    let slotCount = 0;
    const maxSlots = 24; // Prevent infinite loops
    
    while (this.isTimeLessThan(currentTime, end) && slotCount < maxSlots) {
      const slotEndTime = this.addHours(currentTime, 1);
      
      // Only add slot if it doesn't exceed the end time
      if (this.isTimeLessThan(slotEndTime, end) || this.isTimeEqual(slotEndTime, end)) {
        const slotLabel = this.formatTimeSlot(currentTime, slotEndTime, day);
        slots.push({ label: slotLabel, isPast: false });
      }
      
      currentTime = slotEndTime;
      slotCount++;
    }
    
    
    return slots;
  }
  
  // Parse time string (HH:MM:SS) to hours and minutes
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
  
  // Add hours to a time
  private addHours(time: { hours: number; minutes: number }, hoursToAdd: number): { hours: number; minutes: number } {
    let newHours = time.hours + hoursToAdd;
    
    // Handle day overflow (24-hour format)
    if (newHours >= 24) {
      newHours = newHours % 24;
    }
    
    return { hours: newHours, minutes: time.minutes };
  }
  
  // Check if time1 is less than time2
  private isTimeLessThan(time1: { hours: number; minutes: number }, time2: { hours: number; minutes: number }): boolean {
    // Handle edge case where time2 is midnight (00:00) - treat it as end of day
    if (time2.hours === 0 && time2.minutes === 0) {
      return true; // Any time is less than midnight (end of day)
    }
    
    if (time1.hours !== time2.hours) {
      return time1.hours < time2.hours;
    }
    return time1.minutes < time2.minutes;
  }
  
  // Check if two times are equal
  private isTimeEqual(time1: { hours: number; minutes: number }, time2: { hours: number; minutes: number }): boolean {
    return time1.hours === time2.hours && time1.minutes === time2.minutes;
  }
  
  // Format time slot label
  private formatTimeSlot(start: { hours: number; minutes: number }, end: { hours: number; minutes: number }, day: string): string {
    const utcLabel = `${this.formatTime(start)}–${this.formatTime(end)}`;
    const zone = this.getSelectedDisplayTimezone();
    const anchorDateUtc = this.getUTCDateString(this.getCurrentActiveDate());
    return this.mapUtcLabelToZone(utcLabel, zone, anchorDateUtc);
  }
  
  // Format time to HH:MM
  private formatTime(time: { hours: number; minutes: number }): string {
    const hours = String(time.hours).padStart(2, '0');
    const minutes = String(time.minutes).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
  
  // Convert date to UTC string format
  private getUTCDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T00:00:00Z`;
  }

  // Map an UTC slot label like "HH:mm–HH:mm" to selected display timezone using a reference UTC date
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
      return label;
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
    // Recompute candidate slots from original data if present
    const candidateData = this.selectedCandidateDetails as any;
    if (candidateData?.userAvailabilityDateTime && candidateData.userAvailabilityDateTime.length > 0) {
      this.updateCandidateSlotsFromDateTime(candidateData.userAvailabilityDateTime);
    } else if (candidateData?.userAvailabilityDayTime) {
      this.updateCandidateSlots(candidateData.userAvailabilityDayTime);
    }

    // Rebuild interviewer slots for all interviewers
    if (this.allInterviewers && this.allInterviewers.length > 0) {
      console.log(`Processing ${this.allInterviewers.length} interviewers for slot updates`);
      this.allInterviewers = this.allInterviewers.map((iv: any) => {
        const processedSlots = this.processInterviewerSlots(iv);
        const matchingSlots = this.findMatchingSlots(processedSlots, iv);
        console.log(`Interviewer ${iv.name}: ${processedSlots.length} available slots, ${matchingSlots.length} matching slots`);
        return { ...iv, availableSlots: processedSlots, matchingSlots };
      });
      this.refreshCurrentInterviewers();
    }

    // Rebuild dropdown slot labels based on selected zone for Tab 2 only
    if (!(this.showModal && this.modalType === 'add-time-slot')) {
      this.rebuildTimeSlotOptionLabels();
    }
    this.updateCandidateCardDisplay();

    // Compute Tab 2 display for selected interviewers and client interviewers (same as modal but using main dropdowns)
    // Always update Tab 2 displays when date changes, regardless of modal state
      this.updateTab2ParticipantDisplays();
  }

  // Rebuilds display labels for timeSlotOptions from their UTC values for current zone
  private rebuildTimeSlotOptionLabels(): void {
    // Always start with a fresh copy of the original 24 options
    // This ensures we don't lose options when switching between dates
    let updatedOptions = (this.originalTimeSlotOptions || []).map((opt) => {
      const startHour = opt.hour;
      const endHour = (opt.hour + 1) % 24;
      const start = String(startHour).padStart(2, '0') + ':00';
      const end = String(endHour).padStart(2, '0') + ':00';
      return { ...opt, label: `${start}–${end}` };
    });

    // Filter out past time slots if selected date is today
    const selectedDate = this.activeTab === 'quick' ? this.selectedDateQuick : this.selectedDateCustom;
    
    if (this.activeTab === 'quick') {
      // For Tab 1, use timezone-aware filtering
      const selectedTimezone = this.getSelectedDisplayTimezone();
      if (selectedTimezone && selectedTimezone !== 'UTC') {
        try {
          const now = DateTime.now().setZone(selectedTimezone);
          const selectedDateInTz = DateTime.fromJSDate(selectedDate).setZone(selectedTimezone);
          const isToday = selectedDateInTz.hasSame(now, 'day');
          
          if (isToday) {
            const currentHourInTz = now.hour;
            // Filter out past slots based on selected timezone
            updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHourInTz);
          }
        } catch (error) {
          console.warn('Error filtering by timezone, falling back to local time:', error);
          // Fallback to local time
          const today = new Date();
          const isToday = selectedDate.toDateString() === today.toDateString();
          if (isToday) {
            const currentHour = today.getHours();
            updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
          }
        }
      } else {
        // No timezone selected, use local time
        const today = new Date();
        const isToday = selectedDate.toDateString() === today.toDateString();
        if (isToday) {
          const currentHour = today.getHours();
          updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
        }
      }
    } else {
      // For other tabs, use local time
      const today = new Date();
      const isToday = selectedDate.toDateString() === today.toDateString();
      if (isToday) {
        const currentHour = today.getHours();
        updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
      }
    }

    console.log(`rebuildTimeSlotOptionLabels: ${updatedOptions.length} slots processed`);

    this.timeSlotOptions = updatedOptions;

    // Clear invalid time slot selections when options are filtered
    if (this.selectedTimeSlotMainOption?.value) {
      const updated = this.timeSlotOptions.find(o => o.value === this.selectedTimeSlotMainOption.value);
      if (updated) {
        this.selectedTimeSlotMainOption = updated;
      } else {
        // Clear selection if the previously selected time slot is no longer available
        this.selectedTimeSlotMainOption = null;
        this.requiredSlotMain = '';
      }
    }
    if (this.selectedTimeSlotSecondaryOption?.value) {
      const updated2 = this.timeSlotOptions.find(o => o.value === this.selectedTimeSlotSecondaryOption.value);
      if (updated2) {
        this.selectedTimeSlotSecondaryOption = updated2;
      } else {
        // Clear selection if the previously selected time slot is no longer available
        this.selectedTimeSlotSecondaryOption = null;
        this.requiredSlotSecondary = '';
      }
    }
  }

  // Modal-specific time slot option labels rebuild that doesn't affect main page
  private rebuildModalTimeSlotOptionLabels(): void {
    // Only rebuild modal time slot options when in modal mode
    if (!this.showModal || this.modalType !== 'add-time-slot') {
      return;
    }

    // Always start with a fresh copy of the original 24 options
    // This ensures we don't lose options when switching between dates
    let updatedOptions = (this.originalTimeSlotOptions || []).map((opt) => {
      const startHour = opt.hour;
      const endHour = (opt.hour + 1) % 24;
      const start = String(startHour).padStart(2, '0') + ':00';
      const end = String(endHour).padStart(2, '0') + ':00';
      return { ...opt, label: `${start}–${end}` };
    });

    // Filter out past time slots if selected date is today
    const selectedDate = this.getCurrentActiveDate();
    
    // Use local time for modal filtering
    const today = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();
    if (isToday) {
      const currentHour = today.getHours();
      updatedOptions = updatedOptions.filter((opt) => opt.hour > currentHour);
    }

    console.log(`rebuildModalTimeSlotOptionLabels: ${updatedOptions.length} slots processed`);

    // Update the timeSlotOptions but preserve main page selections
    // This ensures modal works while not affecting main page
    const currentMainSelection = this.selectedTimeSlotMainOption?.value;
    this.timeSlotOptions = updatedOptions;
    
    // Restore main page selection if it was affected
    if (currentMainSelection) {
      const mainOption = this.timeSlotOptions.find(o => o.value === currentMainSelection);
      if (mainOption) {
        this.selectedTimeSlotMainOption = mainOption;
      }
    }

    // Clear invalid modal time slot selections when options are filtered
    if (this.selectedTimeSlotSecondaryOption?.value) {
      const updated = this.timeSlotOptions.find((o: any) => o.value === this.selectedTimeSlotSecondaryOption.value);
      if (updated) {
        this.selectedTimeSlotSecondaryOption = updated;
      } else {
        // Clear selection if the previously selected time slot is no longer available
        this.selectedTimeSlotSecondaryOption = null;
        this.requiredSlotSecondary = '';
      }
    }
  }

  // Get timezone display using the existing TimezoneService
  private getTimezoneDisplay(countryID: number): string {
    try {
      // Get timezone from the service
      const timezone = this.timezoneService.getTimezoneByCountryId(countryID);
      
      // Get timezone abbreviation
      const abbreviation = this.timezoneService.getTimezoneAbbreviation(timezone);
      
      // Return format like "IST (+05:30)" for consistency
      if (abbreviation === 'IST') {
        return 'IST (+05:30)';
      } else if (abbreviation === 'GMT') {
        return 'GMT (+00:00)';
      } else if (abbreviation === 'EST') {
        return 'EST (-05:00)';
      } else if (abbreviation === 'PST') {
        return 'PST (-08:00)';
      }
      
      // Default format
      return `${abbreviation} (${abbreviation} Time)`;
    } catch (error) {
      return 'UTC (+00:00)';
    }
  }

  // Convert candidate slots from candidate's timezone to display timezone
  private convertCandidateSlotsToDisplayTimezone(): void {
    if (!this.candidate.timezone) return;
    
    try {
      const candidateZone = this.timezoneService.resolveToIana(this.candidate.timezone);
      const displayZone = this.getSelectedDisplayTimezone();
      const selectedDate = this.getCurrentActiveDate();
      const dateString = selectedDate.toISOString().split('T')[0];
      
      this.candidateSlots = this.candidateSlots.map(slot => {
        try {
          const sep = slot.label.includes('–') ? '–' : (slot.label.includes('-') ? '-' : '–');
          const parts = slot.label.split(sep).map(p => p.trim());
          if (parts.length !== 2) return slot;
          
          const [startTime, endTime] = parts;
          const convertedStart = this.convertTimeBetweenZones(startTime, candidateZone, displayZone, dateString);
          const convertedEnd = this.convertTimeBetweenZones(endTime, candidateZone, displayZone, dateString);
          
          return {
            ...slot,
            label: `${convertedStart}–${convertedEnd}`
          };
        } catch (error) {
          console.warn('Error converting candidate slot timezone:', error);
          return slot;
        }
      });
    } catch (error) {
      console.warn('Error in convertCandidateSlotsToDisplayTimezone:', error);
    }
  }

  // Update candidate card's time and date based on selected dropdown zone -> UTC -> candidate zone
  private updateCandidateCardDisplay(): void {
    try {
      // Use the proper zone and slot for the current context
      const zoneFromDropdown = (this.showModal && this.modalType === 'add-time-slot')
        ? this.timezoneService.resolveToIana(this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary || 'UTC')
        : this.getSelectedDisplayTimezone();
      const localDate = (this.showModal && this.modalType === 'add-time-slot')
        ? this.getCurrentActiveDate().toISOString().split('T')[0]
        : (this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0]);

      // Determine the selected slot label from dropdown or candidate selection
      const currentLabel = (this.showModal && this.modalType === 'add-time-slot')
        ? (this.selectedTimeSlotSecondaryOption?.label || this.selectedTimeSlotSecondaryOption?.value || this.requiredSlotSecondary || '')
        : (this.selectedTimeSlotMainOption?.label || this.selectedTimeSlotMainOption?.value || this.requiredSlotMain || this.selectedSlot?.label || '');
      
      const sep = currentLabel.includes('–') ? '–' : (currentLabel.includes('-') ? '-' : '–');
      const parts = currentLabel.split(sep).map((p: string) => p.trim());
      if (parts.length !== 2) {
        this.candidate.time = '';
        this.candidate.tz = '';
        return;
      }
      const [localStart, localEnd] = parts;

      // Normalize via UTC using robust local->UTC range conversion
      const utcRange = this.timezoneService.convertLocalSlotToUtcRange(`${localDate}T00:00:00`, localStart, localEnd, zoneFromDropdown);

      // Now convert UTC clocks -> candidate zone clocks for display
      const candidateZone = this.timezoneService.resolveToIana(this.timezoneService.getTimezoneByCountryId(this.candidate.countryID || 0));
      const candStartParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, candidateZone, 'HH:mm', 'dd MMM yyyy');
      const candEndParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, candidateZone, 'HH:mm', 'dd MMM yyyy');

      // Set candidate card display values
      // this.candidate.time = `${candStartParts.time}–${candEndParts.time} | {{candStartParts.date} ${candStartParts.abbr}`;
      this.candidate.time = `${candStartParts.time}–${candEndParts.time} | ${candStartParts.date}`;
      this.candidate.tz = ``;
    } catch {
      // Safely ignore display update errors
    }
  }

  // Modal-specific candidate card display update that doesn't affect main page
  private updateModalCandidateCardDisplay(): void {
    try {
      // Only update candidate card when in modal mode
      if (!this.showModal || this.modalType !== 'add-time-slot') {
        return;
      }

      const zoneFromDropdown = this.timezoneService.resolveToIana(this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary || 'UTC');
      const localDate = this.getCurrentActiveDate().toISOString().split('T')[0];

      // Determine the selected slot label from dropdown
      const currentLabel = this.selectedTimeSlotSecondaryOption?.label || this.selectedTimeSlotSecondaryOption?.value || this.requiredSlotSecondary || '';
      
      const sep = currentLabel.includes('–') ? '–' : (currentLabel.includes('-') ? '-' : '–');
      const parts = currentLabel.split(sep).map((p: string) => p.trim());
      if (parts.length !== 2) {
        this.candidate.time = '';
        this.candidate.tz = '';
        return;
      }
      const [localStart, localEnd] = parts;

      // Normalize via UTC using robust local->UTC range conversion
      const utcRange = this.timezoneService.convertLocalSlotToUtcRange(`${localDate}T00:00:00`, localStart, localEnd, zoneFromDropdown);

      // Now convert UTC clocks -> candidate zone clocks for display
      const candidateZone = this.timezoneService.resolveToIana(this.timezoneService.getTimezoneByCountryId(this.candidate.countryID || 0));
      const candStartParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, candidateZone, 'HH:mm', 'dd MMM yyyy');
      const candEndParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, candidateZone, 'HH:mm', 'dd MMM yyyy');

      // Set candidate card display values for modal only
      this.candidate.time = `${candStartParts.time}–${candEndParts.time} | ${candStartParts.date}`;
      this.candidate.tz = ``;
    } catch {
      // Safely ignore display update errors
    }
  }

  // Tab 2: use main dropdowns to compute display for selected participants
  private updateTab2ParticipantDisplays(): void {
    try {
      console.log('updateTab2ParticipantDisplays called');
      console.log('selectedTimeSlotMainOption:', this.selectedTimeSlotMainOption);
      console.log('selectedTimezoneMainOption:', this.selectedTimezoneMainOption);
      console.log('selectedTzMain:', this.selectedTzMain);
      
      // Require main dropdown selections
      if (!this.selectedTimeSlotMainOption?.value || !(this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
        console.log('Missing required selections, returning early');
        return;
      }
      const zoneFromDropdown = this.timezoneService.resolveToIana(this.selectedTimezoneMainOption?.value || this.selectedTzMain || 'UTC');
      
      // Use the currently selected date from the calendar
      const selectedDate = this.selectedDateCustom || this.selectedDateQuick;
      const localDate = selectedDate instanceof Date ? selectedDate.toISOString().split('T')[0] : selectedDate;
      console.log('updateTab2ParticipantDisplays - selectedDate:', selectedDate);
      console.log('updateTab2ParticipantDisplays - localDate:', localDate);
      
      const currentLabel = (this.selectedTimeSlotMainOption?.label || this.selectedTimeSlotMainOption?.value || this.requiredSlotMain || '').toString();
      const sep = currentLabel.includes('–') ? '–' : (currentLabel.includes('-') ? '-' : '–');
      const parts = currentLabel.split(sep).map((p: string) => p.trim());
      if (parts.length !== 2) return;
      const utcRange = this.timezoneService.convertLocalSlotToUtcRange(`${localDate}T00:00:00`, parts[0], parts[1], zoneFromDropdown);

      // Custom pick interviewers (Tab 2 list)
      if (this.customPick && this.customPick.length > 0) {
        console.log('updateTab2ParticipantDisplays - processing customPick:', this.customPick.length, 'interviewers');
        this.customPick = this.customPick.map((iv: any) => {
          const zone = this.resolveInterviewerIanaZone(iv);
          const s = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const e = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${zone} (${s.abbr})`;
          const updatedIv = { ...iv, tabDisplaySlot: `${s.time}–${e.time}`, tabDisplayZone: s.abbr, tabDisplayZoneFull: zoneFull, tabDisplayDate: s.date, zoneLabel: zoneFull };
          console.log('updateTab2ParticipantDisplays - updated interviewer:', iv.name, 'tabDisplayDate:', updatedIv.tabDisplayDate);
          return updatedIv;
        });
      } else {
        console.log('updateTab2ParticipantDisplays - no customPick interviewers to process');
      }

      // Selected interviewers
      if (this.selectedInterviewers && this.selectedInterviewers.length > 0) {
        this.selectedInterviewers = this.selectedInterviewers.map((iv: any) => {
          const zone = this.resolveInterviewerIanaZone(iv);
          const s = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const e = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${zone} (${s.abbr})`;
          return { ...iv, tabDisplaySlot: `${s.time}–${e.time}`, tabDisplayZone: s.abbr, tabDisplayZoneFull: zoneFull, tabDisplayDate: s.date, zoneLabel: zoneFull };
        });
      }

      // Client interviewers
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
      
      // Force change detection to ensure UI updates
      this.cdr.detectChanges();
    } catch {}
  }

  // Update interviewer cards shown in the add-time-slot modal with slot and zone identifier (matching Tab 2 style)
  private updateModalInterviewerDisplays(): void {
    try {
      if (!this.selectedInterviewers || this.selectedInterviewers.length === 0) return;

      let sourceZoneRaw = '';
      let anchorDateLocal = '';
      let startLocal = '';
      let endLocal = '';

      if (this.modalType === 'interview-preview') {
        // Use candidate's selected slot and zone
        const candidateZone = this.timezoneService.resolveToIana(
          this.timezoneService.getTimezoneByCountryId(this.candidate.countryID || 0)
        );
        sourceZoneRaw = candidateZone;
        anchorDateLocal = `${(this.selectedCandidateInterviewDate || this.getCurrentActiveDate().toISOString().split('T')[0])}T00:00:00`;
        if (this.selectedCandidateAvailability?.startTime && this.selectedCandidateAvailability?.endTime) {
          startLocal = this.selectedCandidateAvailability.startTime;
          endLocal = this.selectedCandidateAvailability.endTime;
        } else if (this.selectedSlot?.label) {
          const lbl: string = String(this.selectedSlot.label);
          const sep = lbl.includes('–') ? '–' : (lbl.includes('-') ? '-' : '–');
          const parts = lbl.split(sep).map((p: string) => p.trim());
          if (parts.length === 2) { startLocal = parts[0]; endLocal = parts[1]; }
        }
        if (!startLocal || !endLocal) return;
      } else {
        // Add time slot modal: use secondary dropdowns
        const zoneFromDropdown = this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary || this.getSelectedDisplayTimezone();
        sourceZoneRaw = zoneFromDropdown;
        // Use the selected date from calendar instead of current active date
        const selectedDate = this.selectedDateCustom || this.selectedDateQuick;
        anchorDateLocal = `${selectedDate instanceof Date ? selectedDate.toISOString().split('T')[0] : selectedDate}T00:00:00`;
        const currentLabel = (this.selectedTimeSlotSecondaryOption?.label || this.selectedTimeSlotSecondaryOption?.value || this.requiredSlotSecondary || '').toString();
        if (!currentLabel) return;
        const sep = currentLabel.includes('–') ? '–' : (currentLabel.includes('-') ? '-' : '–');
        const parts = currentLabel.split(sep).map((p: string) => p.trim());
        if (parts.length !== 2) return;
        startLocal = parts[0]; endLocal = parts[1];
      }

      const utcRange = this.timezoneService.convertLocalSlotToUtcRange(anchorDateLocal, startLocal, endLocal, sourceZoneRaw);

      // For each selected interviewer, display slot converted to that interviewer's zone
      this.selectedInterviewers = this.selectedInterviewers.map((iv: any) => {
        const interviewerZone = this.resolveInterviewerIanaZone(iv);
        const ivStartParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, interviewerZone, 'HH:mm', 'dd MMM yyyy');
        const ivEndParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, interviewerZone, 'HH:mm', 'dd MMM yyyy');
        const ivAbbr = ivStartParts.abbr;
        const zoneFull = `${interviewerZone} (${ivAbbr})`;
        // Attach display-only fields; UI can pick these if needed
        return {
          ...iv,
          modalDisplaySlot: `${ivStartParts.time}–${ivEndParts.time}`,
          modalDisplayZone: ivAbbr,
          modalDisplayZoneFull: zoneFull,
          modalDisplayDate: ivStartParts.date,
          zoneLabel: zoneFull
        };
      });

      // Compute for client interviewers using their specified zone (from modal form)
      if (this.modalClientInterviewers && this.modalClientInterviewers.length > 0) {
        this.modalClientInterviewers = this.modalClientInterviewers.map((ci: any) => {
          // Prefer clientInterviewerForm.timezone (IANA or Windows), else ci.timezone text
          const clientZoneRaw = ci.timezone || this.clientInterviewerForm.timezone || '';
          const clientZone = this.timezoneService.resolveToIana(clientZoneRaw);
          const cStartParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, clientZone, 'HH:mm', 'dd MMM yyyy');
          const cEndParts = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, clientZone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${clientZone} (${cStartParts.abbr})`;
          return { ...ci, modalDisplaySlot: `${cStartParts.time}–${cEndParts.time}`, modalDisplayZone: cStartParts.abbr, modalDisplayZoneFull: zoneFull, modalDisplayDate: cStartParts.date, zoneLabel: zoneFull };
        });
      }
      
      // Force change detection to ensure UI updates
      this.cdr.detectChanges();
    } catch {
      // ignore display errors
    }
  }

  private resolveInterviewerIanaZone(interviewer: any): string {
    // Prefer API timeZoneName if present; else fallback by country ID; else UTC
    const byApi = interviewer?.timeZoneName ? this.timezoneService.resolveToIana(interviewer.timeZoneName) : null;
    if (byApi) return byApi;
    const countryId = interviewer?.userProfiles?.user?.countryID;
    if (countryId) return this.timezoneService.resolveToIana(this.timezoneService.getTimezoneByCountryId(countryId));
    return 'UTC';
  }

  // Check if interviewer has the selected slot available
  isInterviewerSlotAvailable(interviewer: any): boolean {
    // If no slot is selected, return false (will show neutral state)
    if (!this.selectedTimeSlotMainOption?.value) {
      return false;
    }

    // Get the selected slot's start and end times
    const selectedSlot = this.selectedTimeSlotMainOption;
    if (!selectedSlot.startTime || !selectedSlot.endTime) {
      return false;
    }

    // Get the selected timezone from dropdown
    const selectedTimezone = this.selectedTimezoneMainOption?.value || this.selectedTzMain;
    if (!selectedTimezone) {
      return false;
    }

    // Check if interviewer has any matching slots using timezone-aware comparison
    const hasMatchingSlot = this.checkInterviewerSlotMatch(interviewer, selectedSlot, selectedTimezone);
    
    return hasMatchingSlot;
  }

  // New method: Check if interviewer slot matches selected slot with timezone conversion
  private checkInterviewerSlotMatch(interviewer: any, selectedSlot: any, selectedTimezone: string): boolean {
    // Get interviewer's timezone
    const interviewerTimezone = this.resolveInterviewerIanaZone(interviewer);
    
    // Convert selected slot to UTC first, then to interviewer's timezone
    const selectedSlotInInterviewerZone = this.convertSelectedSlotToInterviewerZone(
      selectedSlot, 
      selectedTimezone, 
      interviewerTimezone
    );
    
    if (!selectedSlotInInterviewerZone) return false;

    // Check available slots
    const hasAvailableMatch = interviewer.availableSlots?.some((slot: any) => {
      return this.compareSlotsWithTimezone(slot, selectedSlotInInterviewerZone, interviewerTimezone);
    });

    // Check matching slots
    const hasMatchingSlot = interviewer.matchingSlots?.some((slot: any) => {
      return this.compareSlotsWithTimezone(slot, selectedSlotInInterviewerZone, interviewerTimezone);
    });

    return hasAvailableMatch || hasMatchingSlot;
  }

  // New method: Convert selected slot from dropdown timezone to interviewer's timezone
  private convertSelectedSlotToInterviewerZone(
    selectedSlot: any, 
    dropdownTimezone: string, 
    interviewerTimezone: string
  ): any {
    try {
      // Get the reference date (today or selected date)
      const referenceDate = this.getCurrentActiveDate();
      const dateString = referenceDate.toISOString().split('T')[0]; // YYYY-MM-DD
      
      // Create full datetime strings in the dropdown timezone
      const selectedStartDateTime = `${dateString}T${selectedSlot.startTime}`;
      const selectedEndDateTime = `${dateString}T${selectedSlot.endTime}`;
      
      // Convert from dropdown timezone to UTC
      const selectedStartUtc = this.timezoneService.convertZoneToUtc(selectedStartDateTime, dropdownTimezone);
      const selectedEndUtc = this.timezoneService.convertZoneToUtc(selectedEndDateTime, dropdownTimezone);
      
      // Convert from UTC to interviewer's timezone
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
      console.error('Error converting slot timezone:', error);
      return null;
    }
  }

  // New method: Compare slots with timezone-aware slot division
  private compareSlotsWithTimezone(interviewerSlot: any, selectedSlot: any, interviewerTimezone: string): boolean {
    if (!interviewerSlot.startTime || !interviewerSlot.endTime) return false;
    
    // Divide the interviewer's slot into 1-hour segments
    const hourlySegments = this.divideSlotIntoHourlySegments(
      interviewerSlot.startTime, 
      interviewerSlot.endTime, 
      interviewerTimezone
    );
    
    // Check if any 1-hour segment matches the selected slot
    return hourlySegments.some(segment => {
      return this.slotsOverlap(segment, selectedSlot);
    });
  }

  // New method: Divide a slot into 1-hour segments
  private divideSlotIntoHourlySegments(startTime: string, endTime: string, timezone: string): any[] {
    try {
      const segments = [];
      const referenceDate = this.getCurrentActiveDate();
      const dateString = referenceDate.toISOString().split('T')[0]; // YYYY-MM-DD
      
      // Parse start and end times
      const startDateTime = DateTime.fromFormat(`${dateString} ${startTime}`, 'yyyy-MM-dd HH:mm:ss', { zone: timezone });
      const endDateTime = DateTime.fromFormat(`${dateString} ${endTime}`, 'yyyy-MM-dd HH:mm:ss', { zone: timezone });
      
      if (!startDateTime.isValid || !endDateTime.isValid) return [];
      
      // Create 1-hour segments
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
      console.error('Error dividing slot into hourly segments:', error);
      return [];
    }
  }

  // New method: Check if two slots overlap
  private slotsOverlap(slot1: any, slot2: any): boolean {
    if (!slot1.startTime || !slot1.endTime || !slot2.startTime || !slot2.endTime) return false;
    
    // Convert times to minutes for comparison
    const slot1Start = this.timeToMinutes(slot1.startTime);
    const slot1End = this.timeToMinutes(slot1.endTime);
    const slot2Start = this.timeToMinutes(slot2.startTime);
    const slot2End = this.timeToMinutes(slot2.endTime);
    
    // Check for overlap
    return (slot1Start < slot2End && slot1End > slot2Start);
  }

  // Helper method to convert time string to minutes
  private timeToMinutes(timeString: string): number {
    if (!timeString) return 0;
    
    // Handle different time formats
    let time = timeString;
    if (timeString.includes('T')) {
      time = timeString.split('T')[1];
    }
    
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  // Check if client interviewer has the selected slot available
  isClientInterviewerSlotAvailable(clientInterviewer: any): boolean {
    // If no slot is selected, return false (will show neutral state)
    if (!this.selectedTimeSlotMainOption?.value) {
      return false;
    }

    // For client interviewers, we only check if they have a timezone set
    // since they don't have backend slots to compare against
    if (clientInterviewer.timezone) {
      return true; // Client is considered available if they have a timezone set
    }

    return false;
  }

  // Check interviewer availability using the new API
  private checkInterviewerAvailability(): void {
    // VALIDATION: Both time slot and timezone must be selected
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
      // Convert selected time to UTC
      const utcTime = this.convertSelectedTimeToUTC();
      
      this.postJobService.checkUserAvailability(allInterviewerIDs, utcTime)
        .subscribe({
          next: (response) => {
            this.updateInterviewerAvailabilityStatus(response);
          },
          error: (error) => {
            console.error('Availability check failed:', error);
            // Mark all as available to avoid blocking UI
            this.markAllInterviewersAsAvailable();
          }
        });
    } catch (error) {
      console.error('Error preparing availability check:', error);
      // Mark all as available to avoid blocking UI
      this.markAllInterviewersAsAvailable();
    }
  }

  // Convert selected time slot to UTC for API call
  private convertSelectedTimeToUTC(): string {
    try {
      const selectedDate = this.selectedDateCustom || this.selectedDateQuick;
      if (!selectedDate || !this.selectedTimeSlotMainOption?.value) {
        throw new Error('Date or time slot not selected');
      }

      // Check for timezone selection (either from custom dropdown or direct selection)
      const selectedTimezone = this.selectedTimezoneMainOption?.value || this.selectedTzMain;
      if (!selectedTimezone) {
        throw new Error('Timezone not selected');
      }
      
      // Resolve timezone to IANA format for proper conversion
      const resolvedTimezone = this.timezoneService.resolveToIana(selectedTimezone);

      // Parse the time slot (e.g., "09:00–10:00")
      const timeSlot = this.selectedTimeSlotMainOption.value;
      const timeMatch = timeSlot.match(/(\d{1,2}):(\d{2})/);
      
      if (!timeMatch) {
        throw new Error('Invalid time slot format');
      }

      const hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);
      
      // Use the same logic as timezoneService.toUtcIso() for consistency
      // Create a DateTime object in the selected timezone
      const dateString = selectedDate instanceof Date ? selectedDate.toISOString().split('T')[0] : selectedDate;
      const datePart = DateTime.fromISO(dateString, { zone: resolvedTimezone });
      if (!datePart.isValid) {
        throw new Error('Invalid date format');
      }
      
      // Set the time on that date in the selected timezone
      const localDateTime = datePart.set({ 
        hour: hours, 
        minute: minutes, 
        second: 0, 
        millisecond: 0 
      });
      
      // Convert to UTC
      const utcTime = localDateTime.toUTC().toISO();
      
      console.log(`Converting ${hours}:${minutes} in ${resolvedTimezone} to UTC: ${utcTime}`);
      return utcTime;
    } catch (error) {
      console.error('Error converting time to UTC:', error);
      throw error; // Re-throw to let caller handle it
    }
  }

  // Update interviewer availability status based on API response
  private updateInterviewerAvailabilityStatus(response: any): void {
    try {
      console.log('updateInterviewerAvailabilityStatus called with response:', response);
      if (!response || !response.location) {
        console.log('updateInterviewerAvailabilityStatus - invalid response, returning');
        return;
      }
      
      console.log('updateInterviewerAvailabilityStatus - processing customPick interviewers:', this.customPick.length);
      // Update custom pick interviewers
      this.customPick.forEach(interviewer => {
        const userID = interviewer.userProfiles?.userID || interviewer.id;
        const availabilityData = response.location.find((item: any) => item.userID === userID);
        
        if (availabilityData) {
          interviewer.isAvailable = availabilityData.isAvailable || false;
          interviewer.availabilityChecked = true;
          console.log(`updateInterviewerAvailabilityStatus - ${interviewer.name}: isAvailable = ${interviewer.isAvailable}`);
        } else {
          interviewer.isAvailable = true; // Default to available if not found
          interviewer.availabilityChecked = true;
          console.log(`updateInterviewerAvailabilityStatus - ${interviewer.name}: defaulted to available`);
        }
      });
      
      // Update modal interviewers
      this.selectedInterviewers.forEach(interviewer => {
        const userID = interviewer.userProfiles?.userID || interviewer.id;
        const availabilityData = response.location.find((item: any) => item.userID === userID);
        
        if (availabilityData) {
          interviewer.isAvailable = availabilityData.isAvailable || false;
          interviewer.availabilityChecked = true;
        } else {
          interviewer.isAvailable = true; // Default to available if not found
          interviewer.availabilityChecked = true;
        }
      });
    } catch (error) {
      console.error('Error updating availability status:', error);
      this.markAllInterviewersAsAvailable();
    }
  }

  // Mark all interviewers as available (fallback method)
  private markAllInterviewersAsAvailable(): void {
    console.log('markAllInterviewersAsAvailable called');
    this.customPick.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = true;
      console.log(`markAllInterviewersAsAvailable - ${interviewer.name}: set to available`);
    });
    
    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = true;
      console.log(`markAllInterviewersAsAvailable - ${interviewer.name}: set to available`);
    });
  }

  // Show validation error for missing time slot or timezone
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

  // Show validation error for modal fields (secondary dropdowns)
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

  // Check modal interviewer availability using the new API
  private checkModalInterviewerAvailability(): void {
    // VALIDATION: Both time slot and timezone must be selected for modal
    if (!this.selectedTimeSlotSecondaryOption?.value || !(this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)) {
      this.showModalAvailabilityValidationError();
      return;
    }
    
    const modalInterviewerIDs = this.selectedInterviewers.map(iv => iv.userProfiles?.userID || iv.id).filter(id => id);
    
    if (modalInterviewerIDs.length === 0) return;
    
    try {
      // Convert selected modal time to UTC
      const utcTime = this.convertModalTimeToUTC();
      
      this.postJobService.checkUserAvailability(modalInterviewerIDs, utcTime)
        .subscribe({
          next: (response) => {
            this.updateModalInterviewerAvailabilityStatus(response);
          },
          error: (error) => {
            console.error('Modal availability check failed:', error);
            // Mark all as available to avoid blocking UI
            this.markModalInterviewersAsAvailable();
          }
        });
    } catch (error) {
      console.error('Error preparing modal availability check:', error);
      // Mark all as available to avoid blocking UI
      this.markModalInterviewersAsAvailable();
    }
  }

  // Convert selected modal time slot to UTC for API call
  private convertModalTimeToUTC(): string {
    try {
      const selectedDate = this.selectedDateCustom || this.selectedDateQuick;
      if (!selectedDate || !this.selectedTimeSlotSecondaryOption?.value) {
        throw new Error('Modal date or time slot not selected');
      }

      // Check for timezone selection (either from custom dropdown or direct selection)
      const selectedTimezone = this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary;
      if (!selectedTimezone) {
        throw new Error('Modal timezone not selected');
      }
      
      // Resolve timezone to IANA format for proper conversion
      const resolvedTimezone = this.timezoneService.resolveToIana(selectedTimezone);

      // Parse the time slot (e.g., "09:00–10:00")
      const timeSlot = this.selectedTimeSlotSecondaryOption.value;
      const timeMatch = timeSlot.match(/(\d{1,2}):(\d{2})/);
      
      if (!timeMatch) {
        throw new Error('Invalid modal time slot format');
      }

      const hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);
      
      // Use the same logic as timezoneService.toUtcIso() for consistency
      // Create a DateTime object in the selected timezone
      const dateString = selectedDate instanceof Date ? selectedDate.toISOString().split('T')[0] : selectedDate;
      const datePart = DateTime.fromISO(dateString, { zone: resolvedTimezone });
      if (!datePart.isValid) {
        throw new Error('Invalid date format');
      }
      
      // Set the time on that date in the selected timezone
      const localDateTime = datePart.set({ 
        hour: hours, 
        minute: minutes, 
        second: 0, 
        millisecond: 0 
      });
      
      // Convert to UTC
      const utcTime = localDateTime.toUTC().toISO();
      
      console.log(`Converting modal ${hours}:${minutes} in ${resolvedTimezone} to UTC: ${utcTime}`);
      return utcTime;
    } catch (error) {
      console.error('Error converting modal time to UTC:', error);
      throw error;
    }
  }

  // Update modal interviewer availability status based on API response
  private updateModalInterviewerAvailabilityStatus(response: any): void {
    try {
      if (!response || !response.location) return;
      
      // Update modal interviewers
      this.selectedInterviewers.forEach(interviewer => {
        const userID = interviewer.userProfiles?.userID || interviewer.id;
        const availabilityData = response.location.find((item: any) => item.userID === userID);
        
        if (availabilityData) {
          interviewer.isAvailable = availabilityData.isAvailable || false;
          interviewer.availabilityChecked = true;
        } else {
          interviewer.isAvailable = true; // Default to available if not found
          interviewer.availabilityChecked = true;
        }
      });
    } catch (error) {
      console.error('Error updating modal availability status:', error);
      this.markModalInterviewersAsAvailable();
    }
  }

  // Mark all modal interviewers as available (fallback)
  private markModalInterviewersAsAvailable(): void {
    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = true;
      interviewer.availabilityChecked = true;
    });
  }

  // Check modal interviewer availability when modal opens (if fields are already selected)
  private checkModalInterviewerAvailabilityOnOpen(): void {
    // Only check if both time slot and timezone are already selected
    if (this.selectedTimeSlotSecondaryOption?.value && (this.selectedTimezoneSecondaryOption?.value || this.selectedTzSecondary)) {
      console.log('Modal opened with pre-selected fields - checking availability for interviewers');
      
      // Check if there are any interviewers that haven't been checked yet
      const uncheckedInterviewers = this.selectedInterviewers.filter(iv => !iv.availabilityChecked);
      
      if (uncheckedInterviewers.length > 0) {
        console.log(`Found ${uncheckedInterviewers.length} unchecked modal interviewers - checking availability`);
        this.checkModalInterviewerAvailability();
      } else {
        console.log('All modal interviewers already have availability status');
      }
    } else {
      console.log('Modal opened without pre-selected fields - availability check will happen when fields are selected');
    }
  }

  // Reset availability status for all interviewers when date changes
  private resetInterviewerAvailabilityStatus(): void {
    console.log('resetInterviewerAvailabilityStatus called');
    // Reset main tab interviewers
    this.customPick.forEach(interviewer => {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
      console.log(`resetInterviewerAvailabilityStatus - ${interviewer.name}: reset availability`);
    });

    // Reset modal interviewers
    this.selectedInterviewers.forEach(interviewer => {
      interviewer.isAvailable = undefined;
      interviewer.availabilityChecked = false;
      console.log(`resetInterviewerAvailabilityStatus - ${interviewer.name}: reset availability`);
    });

    console.log('Reset availability status for all interviewers due to date change');
  }

  // Reset availability status for newly added modal interviewers only
  private resetNewModalInterviewerAvailabilityStatus(): void {
    console.log('resetNewModalInterviewerAvailabilityStatus called');
    
    // Only reset availability for interviewers that don't have availabilityChecked = true
    // This ensures we don't re-check already verified interviewers
    this.selectedInterviewers.forEach(interviewer => {
      if (!interviewer.availabilityChecked) {
        interviewer.isAvailable = undefined;
        interviewer.availabilityChecked = false;
        console.log(`resetNewModalInterviewerAvailabilityStatus - ${interviewer.name}: reset availability for new interviewer`);
      } else {
        console.log(`resetNewModalInterviewerAvailabilityStatus - ${interviewer.name}: keeping existing availability status`);
      }
    });
  }

  // Check if there are any interviewers that need availability checking on the main tab
  private checkMainTabInterviewerAvailabilityOnDemand(): void {
    console.log('checkMainTabInterviewerAvailabilityOnDemand called');
    console.log('selectedTimeSlotMainOption:', this.selectedTimeSlotMainOption);
    console.log('selectedTimezoneMainOption:', this.selectedTimezoneMainOption);
    console.log('selectedTzMain:', this.selectedTzMain);
    
    // Only check if both time slot and timezone are already selected
    if (this.selectedTimeSlotMainOption?.value && (this.selectedTimezoneMainOption?.value || this.selectedTzMain)) {
      // Check if there are any interviewers that haven't been checked yet
      const uncheckedInterviewers = this.customPick.filter(iv => !iv.availabilityChecked);
      
      if (uncheckedInterviewers.length > 0) {
        console.log(`Found ${uncheckedInterviewers.length} unchecked interviewers - checking availability`);
        this.checkInterviewerAvailability();
      } else {
        console.log('All main tab interviewers already have availability status');
      }
    } else {
      console.log('Missing required selections for availability check');
    }
  }

}