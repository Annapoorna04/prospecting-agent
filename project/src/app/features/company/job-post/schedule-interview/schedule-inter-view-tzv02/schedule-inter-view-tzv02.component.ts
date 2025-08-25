import { Component, Inject, PLATFORM_ID, OnInit } from '@angular/core';
import { isPlatformBrowser, Location } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { CandidateService } from '../../../../candidate/candidate.service';
import { TimezoneService } from '../../../../../shared/services/timezone.service';
import { UserService } from '../../../../../shared/services/user.service';
import { CommonService } from '../../../../../shared/services/common.service';
import { CustomDropdownComponent } from '../../../../../shared/custom-dropdown/custom-dropdown.component';
import { PostJobService } from '../../post-job.service';
import { JobPostService } from '../../job-post.service';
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
  
  showModal = false;
  modalType: 'interview-preview' | 'add-time-slot' = 'interview-preview';
  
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
    avatarUrl: 'assets/images-v2/image-preview.svg',
    badge: '',
    note: '',
    time: '',
    tz: '',
    countryID: null as number | null,
    stateID: null as number | null,
    timezone: ''
  };
  
  candidateSlots = [
    { label: '9:00–10:00' },
    { label: '10:00–11:00' },
    { label: '11:00–12:00' },
    { label: '14:00–15:00' },
    { label: '15:00–16:00' }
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
    private loader: LoadingSpinnerService,
    private toastService: MessageService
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
    return hasRegular && participantCount <= 3 && hasModalSelections;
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

    // Show global loading spinner
    this.loader.showLoading();
    this.isPageLoading = true;

    // Initialize both tab dates independently with current date
    this.selectedDateQuick = new Date();
    this.selectedDateCustom = new Date();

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

    for (let hour = 0; hour < 24; hour++) {
      const startTime = hour.toString().padStart(2, '0') + ':00';
      const endTime = ((hour + 1) % 24).toString().padStart(2, '0') + ':00';
      const slotLabel = `${startTime}–${endTime}`;
      this.timeSlots.push(slotLabel);

      // Add to options for custom dropdown
      this.timeSlotOptions.push({
        label: slotLabel, // will be converted to selected zone later
        value: slotLabel  // keep value as UTC label (source-of-truth)
      });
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
      const matchingSlots = this.findMatchingSlots(processedSlots);
      // Compute stable zone label (IANA + abbreviation) for display anywhere
      const zoneIana = this.resolveInterviewerIanaZone(interviewer);
      const zoneAbbr = this.timezoneService.getTimezoneAbbreviation(zoneIana);
      const zoneLabel = `${zoneIana} (${zoneAbbr})`;
      
      return {
        id: interviewer.userProfiles?.userProfileID || Date.now(),
        name: `${interviewer.userProfiles?.user?.firstName || ''} ${interviewer.userProfiles?.user?.lastname || ''}`.trim() || 'Unknown Interviewer',
        avatar: 'assets/images-v2/image-preview.svg', // Will be resolved to actual URL if profilePhoto exists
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
        zoneLabel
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
      // Use date-specific availability directly (API times are UTC)
      const anchorDateUtc = dateSpecificAvailability.date;
      const zone = this.getSelectedDisplayTimezone();
      dateSpecificAvailability.availabilityTimeDTO.forEach((slot: any) => {
        const startLabel = this.timezoneService.convertUtcClockToZoneTime(String(slot.startTime), zone, anchorDateUtc, 'HH:mm');
        const endLabel = this.timezoneService.convertUtcClockToZoneTime(String(slot.endTime), zone, anchorDateUtc, 'HH:mm');
        processedSlots.push({ label: `${startLabel}–${endLabel}` });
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
        // Generate 1-hour slots from time ranges (UTC), then map to selected zone
        const timezone = 'UTC';
        const zone = this.getSelectedDisplayTimezone();
        const anchorDateUtc = this.getUTCDateString(this.getCurrentActiveDate());

        daySpecificAvailability.availabilityTimeDTO.forEach((slot: any, index: number) => {
          // Check if times are valid
          if (slot.startTime && slot.endTime && slot.startTime !== 'Invalid date' && slot.endTime !== 'Invalid date') {
            // Generate 1-hour slots from the time range
            const hourlySlots = this.generateHourlySlots(slot.startTime, slot.endTime, timezone);
            const mapped = hourlySlots.map((s: any) => ({
              label: this.mapUtcLabelToZone(s.label, zone, anchorDateUtc)
            }));
            processedSlots.push(...mapped);
          } else {
            // Try to provide fallback slots if the data format is different
            if (slot.startTime && typeof slot.startTime === 'string' && slot.startTime.includes(':')) {
              // Try to extract time from string if it contains time-like format
              const timeMatch = slot.startTime.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
              if (timeMatch) {
                const fixedStartTime = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}:${timeMatch[3] || '00'}`;
                // Similar for end time
                if (slot.endTime && typeof slot.endTime === 'string' && slot.endTime.includes(':')) {
                  const endTimeMatch = slot.endTime.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
                  if (endTimeMatch) {
                    const fixedEndTime = `${endTimeMatch[1].padStart(2, '0')}:${endTimeMatch[2]}:${endTimeMatch[3] || '00'}`;
                    const hourlySlots = this.generateHourlySlots(fixedStartTime, fixedEndTime, timezone);
                    const mapped = hourlySlots.map((s: any) => ({
                      label: this.mapUtcLabelToZone(s.label, zone, anchorDateUtc)
                    }));
                    processedSlots.push(...mapped);
                  }
                }
              }
            }
          }
        });
      } else {
        
      }
    }
    return processedSlots;
  }
  
  // Find matching slots between interviewer and candidate
  private findMatchingSlots(interviewerSlots: Slot[]): Slot[] {
    if (!this.selectedSlot) return interviewerSlots; // Show all slots when no candidate slot is selected
    
    return interviewerSlots.filter(slot => 
      slot.label === this.selectedSlot.label
    );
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
          slots.push({ label: slotLabel });
        } else {
          // Normal 1-hour slot
          const slotLabel = `${slotStart}–${slotEnd}`;
          slots.push({ label: slotLabel });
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
    // For search, we just filter the existing data without making API calls
    this.refreshCurrentInterviewers();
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
      interviewer.matchingSlots = this.findMatchingSlots(interviewer.availableSlots);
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

    // Apply search filter
    if (this.searchText.trim()) {
      filtered = filtered.filter(iv => 
        iv.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
        iv.badge?.toLowerCase().includes(this.searchText.toLowerCase())
      );
    }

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
    
    const allSlots = [...(interviewer.matchingSlots || []), ...(interviewer.availableSlots || [])];
    return allSlots.some(slot => slot.label === this.selectedSlot?.label);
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
    this.updateCandidateCardDisplay();
    this.updateModalInterviewerDisplays();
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
        avatar: 'assets/images-v2/image-preview.svg',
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
  }

  // Timezone main change handler for custom dropdown
  onTimezoneMainChange(selectedOption: any): void {
    this.selectedTimezoneMainOption = selectedOption;
    this.selectedTzMain = selectedOption.value;
    this.recalculateAllDisplaySlots();
    this.updateCandidateCardDisplay();
  }

  // Time slot secondary change handler for custom dropdown
  onTimeSlotSecondaryChange(selectedOption: any): void {
    this.selectedTimeSlotSecondaryOption = selectedOption;
    this.requiredSlotSecondary = selectedOption.value;
    this.updateCandidateCardDisplay();
    this.updateModalInterviewerDisplays();
  }

  // Timezone secondary change handler for custom dropdown
  onTimezoneSecondaryChange(selectedOption: any): void {
    this.selectedTimezoneSecondaryOption = selectedOption;
    this.selectedTzSecondary = selectedOption.value;
    this.recalculateAllDisplaySlots();
    this.updateCandidateCardDisplay();
    this.updateModalInterviewerDisplays();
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
  }

  onDateSelectedCustom(event: any): void {
    this.selectedDateCustom = event;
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
      // Set avatar from API response or use fallback
      this.candidate.avatarUrl = user.profilePhoto || 'assets/images-v2/image-preview.svg';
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
    
    const zone = this.getSelectedDisplayTimezone();
    const slots: Slot[] = [];
    
    // dateTimeData may be either a flat list of {startTime,endTime} or a list of {date, availabilityTimeDTO: [{startTime,endTime}]}
    dateTimeData.forEach((entry: any) => {
      const anchorDateUtc = entry?.date || this.getUTCDateString(this.getCurrentActiveDate());
      const ranges = Array.isArray(entry?.availabilityTimeDTO) && entry.availabilityTimeDTO.length > 0
        ? entry.availabilityTimeDTO
        : (entry?.startTime && entry?.endTime ? [{ startTime: entry.startTime, endTime: entry.endTime, isInterviewScheduled: entry.isInterviewScheduled }] : []);
      ranges.forEach((r: any) => {
        if (!r?.startTime || !r?.endTime) return;
        const startLabel = this.timezoneService.convertUtcClockToZoneTime(String(r.startTime), zone, anchorDateUtc, 'HH:mm');
        const endLabel = this.timezoneService.convertUtcClockToZoneTime(String(r.endTime), zone, anchorDateUtc, 'HH:mm');
        if (startLabel && endLabel) slots.push({ label: `${startLabel}–${endLabel}` });
      });
    });
    // De-duplicate by label and sort by time
    const seen = new Set<string>();
    const unique = slots.filter(s => {
      const key = s.label;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    this.candidateSlots = this.sortSlotsByTime(unique);
    this.updateCandidateCardDisplay();
  }

  private sortSlotsByTime(slots: Slot[]): Slot[] {
    const toMinutes = (label: string): number => {
      if (!label) return 0;
      const sep = label.includes('–') ? '–' : (label.includes('-') ? '-' : '–');
      const parts = label.split(sep).map(p => p.trim());
      const start = parts[0] || '00:00';
      const hm = start.split(':');
      const h = Number(hm[0] || 0);
      const m = Number(hm[1] || 0);
      return h * 60 + m;
    };
    return [...(slots || [])].sort((a, b) => toMinutes(a.label) - toMinutes(b.label));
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
    this.applyDisplayTimezoneToCandidateSlots();
    this.candidateSlots = this.sortSlotsByTime(this.candidateSlots);
    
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
      
      dayData.availabilityTimeDTO.forEach(timeRange => {
        const daySlots = this.generateSlotsForTimeRange(
          timeRange.startTime, 
          timeRange.endTime, 
          selectedDay
        );
        slots.push(...daySlots);
      });
    } else {
      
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
        slots.push({ label: slotLabel });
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
      this.allInterviewers = this.allInterviewers.map((iv: any) => {
        const processedSlots = this.processInterviewerSlots(iv);
        const matchingSlots = this.findMatchingSlots(processedSlots);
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
    if (!(this.showModal && this.modalType === 'add-time-slot')) {
      this.updateTab2ParticipantDisplays();
    }
  }

  // Rebuilds display labels for timeSlotOptions from their UTC values for current zone
  private rebuildTimeSlotOptionLabels(): void {
    // Always show 24 on-the-hour local slots like HH:00–HH+1:00 for UI clarity
    // Keep the underlying value unchanged (UTC label) for reference; conversions use the label
    this.timeSlotOptions = (this.timeSlotOptions || []).map((opt, idx) => {
      const startHour = idx % 24;
      const endHour = (idx + 1) % 24;
      const start = String(startHour).padStart(2, '0') + ':00';
      const end = String(endHour).padStart(2, '0') + ':00';
      return { ...opt, label: `${start}–${end}` };
    });

    // Keep selected option objects coherent with updated labels
    if (this.selectedTimeSlotMainOption?.value) {
      const updated = this.timeSlotOptions.find(o => o.value === this.selectedTimeSlotMainOption.value);
      if (updated) this.selectedTimeSlotMainOption = updated;
    }
    if (this.selectedTimeSlotSecondaryOption?.value) {
      const updated2 = this.timeSlotOptions.find(o => o.value === this.selectedTimeSlotSecondaryOption.value);
      if (updated2) this.selectedTimeSlotSecondaryOption = updated2;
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
      // this.candidate.time = `${candStartParts.time}–${candEndParts.time} | ${candStartParts.date} ${candStartParts.abbr}`;
      this.candidate.time = `${candStartParts.time}–${candEndParts.time} | ${candStartParts.date}`;
      this.candidate.tz = ``;
    } catch {
      // Safely ignore display update errors
    }
  }

  // Tab 2: use main dropdowns to compute display for selected participants
  private updateTab2ParticipantDisplays(): void {
    try {
      // Require main dropdown selections
      if (!this.selectedTimeSlotMainOption?.value || !(this.selectedTimezoneMainOption?.value || this.selectedTzMain)) return;
      const zoneFromDropdown = this.timezoneService.resolveToIana(this.selectedTimezoneMainOption?.value || this.selectedTzMain || 'UTC');
      const localDate = this.selectedDateCustom.toISOString().split('T')[0];
      const currentLabel = (this.selectedTimeSlotMainOption?.label || this.selectedTimeSlotMainOption?.value || this.requiredSlotMain || '').toString();
      const sep = currentLabel.includes('–') ? '–' : (currentLabel.includes('-') ? '-' : '–');
      const parts = currentLabel.split(sep).map((p: string) => p.trim());
      if (parts.length !== 2) return;
      const utcRange = this.timezoneService.convertLocalSlotToUtcRange(`${localDate}T00:00:00`, parts[0], parts[1], zoneFromDropdown);

      // Custom pick interviewers (Tab 2 list)
      if (this.customPick && this.customPick.length > 0) {
        this.customPick = this.customPick.map((iv: any) => {
          const zone = this.resolveInterviewerIanaZone(iv);
          const s = this.timezoneService.convertUtcIsoToZoneParts(utcRange.startUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const e = this.timezoneService.convertUtcIsoToZoneParts(utcRange.endUtcIso, zone, 'HH:mm', 'dd MMM yyyy');
          const zoneFull = `${zone} (${s.abbr})`;
          return { ...iv, tabDisplaySlot: `${s.time}–${e.time}`, tabDisplayZone: s.abbr, tabDisplayZoneFull: zoneFull, tabDisplayDate: s.date, zoneLabel: zoneFull };
        });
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
        anchorDateLocal = `${this.getCurrentActiveDate().toISOString().split('T')[0]}T00:00:00`;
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
}
