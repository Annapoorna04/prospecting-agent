import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TimezoneService, TimezoneInfo } from '../../../../../../shared/services/timezone.service';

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

interface Interviewer {
  score: number;
  userAvailabilityDayTime: any[];
  userAvailabilityDateTime: any[];
  userProfiles: UserProfile;
  hourlyRate: number;
  isExternalInterviewer: boolean;
  processedSlots: string[];
  matchingSlots: string[];
}

interface ClientInterviewer {
  id: string;
  name: string;
  email: string;
  timezone: string;
  timeSlot: string;
  countryID?: number;
  countryName?: string; // User-typed country name
  stateCode?: string; // ISO/state code when applicable (e.g., US-CA => CA)
}

interface Country {
  countryID: number;
  countryName: string;
  countryCode: string;
  timezone: string;
}

@Component({
  selector: 'app-set-interview-modal',
  templateUrl: './set-interview-modal.component.html',
  styleUrls: ['./set-interview-modal.component.scss']
})
export class SetInterviewModalComponent implements OnChanges {
  @Input() isVisible: boolean = false;
  @Input() selectedInterviewers: Interviewer[] = [];
  @Input() candidate: any;
  @Input() countries: Country[] = [];
  @Output() closeModal = new EventEmitter<void>();
  @Output() confirmInterview = new EventEmitter<any>();
  @Output() goBackToSelection = new EventEmitter<Interviewer[]>();
  @Output() modalCanceled = new EventEmitter<void>();

  interviewForm: FormGroup;
  clientInterviewers: ClientInterviewer[] = [];
  selectedClientInterviewers: ClientInterviewer[] = [];
  showClientForm: boolean = false;
  maxParticipants: number = 4; // 1 candidate + 3 interviewers
  showMaxParticipantsMessage: boolean = false;
  maxParticipantsMessageText: string = '';

  // Track selected interviewers for this modal
  selectedInterviewersForModal: Interviewer[] = [];
  
  // New client interviewer form data
  newClientInterviewer: ClientInterviewer = {
    id: '',
    name: '',
    email: '',
    timezone: '',
    timeSlot: '',
    countryID: undefined,
    countryName: '',
    stateCode: ''
  };

  // Timezone data
  availableTimezones: TimezoneInfo[] = [];
  popularTimezones: TimezoneInfo[] = [];
  timezonesByRegion: { [region: string]: TimezoneInfo[] } = {};
  timezoneOptions: any[] = []; // Transformed data for custom dropdown

  constructor(private fb: FormBuilder, private timezoneService: TimezoneService, private cdr: ChangeDetectorRef) {
    this.interviewForm = this.fb.group({
      requiredTimeSlot: ['', [Validators.required, Validators.pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)]],
      timezone: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    // Load timezone data
    this.loadTimezoneData();
    
    // Initialize with user's current timezone or default
    const currentTimezone = this.timezoneService.getCurrentTimezone();
    // Find the matching option in timezoneOptions
    const defaultOption = this.timezoneOptions.find(option => option.value === currentTimezone.name);
    this.interviewForm.patchValue({ timezone: defaultOption || currentTimezone.name });
    
    // Subscribe to timezone changes to update conversions (skip initial value)
    this.interviewForm.get('timezone')?.valueChanges.pipe(
      // Note: not using skip(1) to catch all changes including initial
    ).subscribe((newValue) => {
      console.log('📡 Timezone valueChanges triggered with:', newValue);
      if (newValue) { // Only trigger if there's a value
        this.onTimezoneChange();
      }
    });
    
    // Subscribe to time slot changes to update conversions
    this.interviewForm.get('requiredTimeSlot')?.valueChanges.subscribe((newValue) => {
      console.log('📡 Time slot valueChanges triggered with:', newValue);
      if (newValue) { // Only trigger if there's a value
        this.updateClientInterviewerTimes();
        this.cdr.markForCheck(); // Force change detection
      }
    });
  }

  private loadTimezoneData(): void {
    // Load popular timezones for quick selection
    this.popularTimezones = this.timezoneService.getPopularTimezones();
    
    // Load all timezones grouped by region
    this.timezonesByRegion = this.timezoneService.getTimezonesByRegion();
    
    // Load all timezones for search functionality
    this.availableTimezones = this.timezoneService.getAllTimezones();

    // Transform timezone data for custom dropdown
    this.transformTimezoneDataForDropdown();
  }

  private transformTimezoneDataForDropdown(): void {
    this.timezoneOptions = [];

    // Add popular timezones first
    this.popularTimezones.forEach(tz => {
      this.timezoneOptions.push({
        label: tz.displayName,
        value: tz.name,
        group: 'Popular Timezones'
      });
    });

    // Add all other timezones grouped by region
    Object.keys(this.timezonesByRegion).forEach(region => {
      this.timezonesByRegion[region].forEach(tz => {
        // Skip if already added in popular timezones
        if (!this.popularTimezones.some(popTz => popTz.name === tz.name)) {
          this.timezoneOptions.push({
            label: tz.displayName,
            value: tz.name,
            group: region
          });
        }
      });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedInterviewers'] && this.selectedInterviewers) {
      // availableInterviewers is a getter that returns selectedInterviewers
      console.log('📝 Available interviewers updated:', this.availableInterviewers.length);
    }
    
    if (changes['candidate'] && this.candidate) {
      console.log('📝 Candidate data received:', this.candidate);
    }
    
    if (changes['isVisible'] && this.isVisible) {
      this.initializeModalState();
      this.preventBodyScroll();
    } else if (changes['isVisible'] && !this.isVisible) {
      this.restoreBodyScroll();
    }
  }

  private preventBodyScroll(): void {
    document.body.style.overflow = 'hidden';
  }

  private restoreBodyScroll(): void {
    document.body.style.overflow = '';
  }

  get availableInterviewers(): Interviewer[] {
    return this.selectedInterviewers || [];
  }

  get totalParticipants(): number {
    // Participants counted are the selected ones (not merely listed)
    return 1 + this.selectedInterviewersForModal.length + this.selectedClientInterviewers.length;
  }

  get canAddClientInterviewer(): boolean {
    return this.totalParticipants < this.maxParticipants;
  }

  get participantCount(): number {
    return this.totalParticipants;
  }

  getInterviewerFullName(interviewer: Interviewer): string {
    return `${interviewer.userProfiles.user.firstName} ${interviewer.userProfiles.user.lastname}`;
  }

  getInterviewerTime(interviewer: Interviewer): string {
    const baseTime = this.interviewForm.get('requiredTimeSlot')?.value;
    if (!baseTime) {
      console.log('No base time, returning --:--');
      return '--:--';
    }
    
    const selectedOption = this.interviewForm.get('timezone')?.value;
    const selectedTimezone = selectedOption?.value || selectedOption; // Handle both object and string values
    if (!selectedTimezone) {
      console.log('No selected timezone, returning base time:', baseTime);
      return baseTime;
    }
    
    const interviewerTimezone = this.getInterviewerTimezone(interviewer);
    console.log(`🕐 Interviewer ${interviewer.userProfiles.user.firstName} - Base: ${baseTime}, Selected TZ: ${selectedTimezone}, Interviewer TZ: ${interviewerTimezone}`);
    
    if (!interviewerTimezone || interviewerTimezone === 'UTC') {
      console.warn(`⚠️ No valid timezone for interviewer ${interviewer.userProfiles.user.firstName}, using base time`);
      return baseTime;
    }
    
    const convertedTime = this.convertTimeToTimezone(baseTime, selectedTimezone, interviewerTimezone);
    console.log(`✅ Converted time for ${interviewer.userProfiles.user.firstName}: ${convertedTime}`);
    return convertedTime;
  }

  getCandidateTime(): string {
    const baseTime = this.interviewForm.get('requiredTimeSlot')?.value;
    if (!baseTime) {
      console.log('No base time for candidate, returning --:--');
      return '--:--';
    }
    
    const selectedOption = this.interviewForm.get('timezone')?.value;
    const selectedTimezone = selectedOption?.value || selectedOption; // Handle both object and string values
    if (!selectedTimezone) {
      console.log('No selected timezone for candidate, returning base time:', baseTime);
      return baseTime;
    }
    
    const candidateTimezone = this.getCandidateTimezone();
    console.log(`👤 Candidate - Base: ${baseTime}, Selected TZ: ${selectedTimezone}, Candidate TZ: ${candidateTimezone}`);
    
    if (!candidateTimezone || candidateTimezone === 'UTC') {
      console.warn(`⚠️ No valid timezone for candidate, using base time. Candidate TZ: ${candidateTimezone}`);
      return baseTime;
    }
    
    const convertedTime = this.convertTimeToTimezone(baseTime, selectedTimezone, candidateTimezone);
    console.log(`✅ Converted time for candidate: ${convertedTime}`);
    return convertedTime;
  }

  convertTimeToTimezone(baseTime: string, fromTimezone: string, toTimezone: string): string {
    if (!baseTime || !fromTimezone || !toTimezone) {
      console.warn('⚠️ Missing parameters for time conversion:', { baseTime, fromTimezone, toTimezone });
      return baseTime || '--:--';
    }
    
    console.log(`⏰ Converting time: "${baseTime}" from "${fromTimezone}" to "${toTimezone}"`);
    
    try {
      const result = this.timezoneService.convertTime(baseTime, fromTimezone, toTimezone);
      console.log(`✅ Conversion result: "${result}"`);
      return result;
    } catch (error) {
      console.error('❌ Error in timezone conversion:', error);
      return baseTime;
    }
  }

  getTimezoneOffset(timezone: string): number {
    return this.timezoneService.getTimezoneOffset(timezone);
  }

  getInterviewerTimezone(interviewer: Interviewer): string {
    if (interviewer?.userProfiles?.user?.countryID) {
      const countryId = interviewer.userProfiles.user.countryID;
      // 1) Prefer explicit timezone on user, if present
      const explicitTz: string | undefined = (interviewer.userProfiles.user as any)?.timezone;
      if (explicitTz) {
        console.log(`Interviewer ${interviewer.userProfiles.user.firstName} explicit timezone: ${explicitTz}`);
        return explicitTz;
      }

      // 2) Use countries input mapping when available (avoids mismatched numeric IDs)
      const countryFromInput = Array.isArray(this.countries)
        ? this.countries.find(c => c.countryID === countryId)
        : undefined;
      if (countryFromInput?.timezone) {
        console.log(`Interviewer ${interviewer.userProfiles.user.firstName} mapped via countries[] to: ${countryFromInput.timezone}`);
        return countryFromInput.timezone;
      }

      // 3) Fallback to legacy numeric map
      const fallbackTz = this.timezoneService.getTimezoneByCountryId(countryId);
      console.log(`Interviewer ${interviewer.userProfiles.user.firstName} (Country ID: ${countryId}) -> Fallback Timezone: ${fallbackTz}`);
      return fallbackTz;
    }
    console.warn(`No country ID for interviewer ${interviewer.userProfiles.user.firstName}, using UTC`);
    return 'UTC';
  }

  getCandidateTimezone(): string {
    console.log('Candidate data:', this.candidate);

    // 1) Prefer explicit timezone
    const explicitTz: string | undefined = (this.candidate as any)?.timezone
      || (this.candidate?.user as any)?.timezone
      || (this.candidate?.userProfiles?.user as any)?.timezone;
    if (explicitTz) {
      return explicitTz;
    }

    // 2) Resolve country id (try multiple shapes)
    const countryId: number | undefined = this.candidate?.countryID
      ?? this.candidate?.user?.countryID
      ?? this.candidate?.userProfiles?.user?.countryID;

    if (countryId != null) {
      // 2a) Prefer mapping via countries[] input when available
      const countryFromInput = Array.isArray(this.countries)
        ? this.countries.find(c => c.countryID === countryId)
        : undefined;
      if (countryFromInput?.timezone) {
        return countryFromInput.timezone;
      }

      // 2b) Fallback to legacy numeric map
      return this.timezoneService.getTimezoneByCountryId(countryId);
    }

    console.warn(`No country ID found for candidate, using UTC. Candidate:`, this.candidate);
    return 'UTC';
  }

  getInterviewerTimezoneAbbreviation(interviewer: Interviewer): string {
    if (interviewer?.userProfiles?.user?.countryID) {
      const timezone = this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID);
      return this.timezoneService.getTimezoneAbbreviation(timezone);
    }
    return 'UTC';
  }

  getCandidateTimezoneAbbreviation(): string {
    const tz = this.getCandidateTimezone();
    return this.timezoneService.getTimezoneAbbreviation(tz || 'UTC');
  }

  getTimezoneAbbreviation(timezone: string): string {
    return this.timezoneService.getTimezoneAbbreviation(timezone);
  }

  getTimezoneFromCountry(countryID: number): string {
    return this.timezoneService.getTimezoneByCountryId(countryID);
  }

  getClientInterviewerTime(client: ClientInterviewer): string {
    const baseTime = this.interviewForm.get('requiredTimeSlot')?.value;
    if (!baseTime) return '--:--';
    
    const selectedOption = this.interviewForm.get('timezone')?.value;
    const selectedTimezone = selectedOption?.value || selectedOption; // Handle both object and string values
    if (!selectedTimezone || !client.timezone) return baseTime;
    
    return this.convertTimeToTimezone(baseTime, selectedTimezone, client.timezone);
  }

  getClientInterviewerTimezoneAbbreviation(client: ClientInterviewer): string {
    if (client.timezone) {
      return this.timezoneService.getTimezoneAbbreviation(client.timezone);
    }
    return 'UTC';
  }

  getCandidateFullName(): string {
    // Try common shapes in order
    const directFirst = this.candidate?.firstName;
    const directLast = this.candidate?.lastName;
    if (directFirst || directLast) {
      return [directFirst, directLast].filter(Boolean).join(' ').trim() || 'Candidate Name Not Available';
    }

    const userFirst = this.candidate?.user?.firstName;
    const userLast = this.candidate?.user?.lastName || this.candidate?.user?.lastname;
    if (userFirst || userLast) {
      return [userFirst, userLast].filter(Boolean).join(' ').trim() || 'Candidate Name Not Available';
    }

    const profileFirst = this.candidate?.userProfiles?.user?.firstName;
    const profileLast = this.candidate?.userProfiles?.user?.lastName || this.candidate?.userProfiles?.user?.lastname;
    if (profileFirst || profileLast) {
      return [profileFirst, profileLast].filter(Boolean).join(' ').trim() || 'Candidate Name Not Available';
    }

    return 'Candidate Name Not Available';
  }

  getCandidatePhotoUrl(): string {
    const direct = this.candidate?.profilePhoto;
    const userLevel = this.candidate?.user?.profilePhoto;
    const profileLevel = this.candidate?.userProfiles?.user?.profilePhoto;
    return profileLevel || userLevel || direct || 'assets/images-v2/Avatar.png';
  }

  onRemoveInterviewer(interviewer: Interviewer): void {
    // Remove from selected interviewers for modal
    const selectedIndex = this.selectedInterviewersForModal.findIndex(
      (selected: Interviewer) => selected.userProfiles.userProfileID === interviewer.userProfiles.userProfileID
    );
    if (selectedIndex > -1) {
      this.selectedInterviewersForModal.splice(selectedIndex, 1);
      this.showMaxParticipantsMessage = false;
    }
  }

  onInterviewerSelect(interviewer: Interviewer, index: number): void {
    const isSelected = this.isInterviewerSelected(interviewer);
    if (isSelected) {
      // Remove if already selected
      const selectedIndex = this.selectedInterviewersForModal.findIndex(
        selected => selected.userProfiles.userProfileID === interviewer.userProfiles.userProfileID
      );
      if (selectedIndex > -1) {
        this.selectedInterviewersForModal.splice(selectedIndex, 1);
      }
    } else {
      // Add if under combined participant limit (3 total interviewers/clients)
      if (this.getSelectedParticipantsCount() < 3) {
        this.selectedInterviewersForModal.push(interviewer);
      } else {
        this.maxParticipantsMessageText = 'Remove one participant to select another.';
        this.showMaxParticipantsMessage = true;
      }
    }
  }

  isInterviewerSelected(interviewer: Interviewer): boolean {
    return this.selectedInterviewersForModal.some(
      selected => selected.userProfiles.userProfileID === interviewer.userProfiles.userProfileID
    );
  }

  getSelectedParticipantsCount(): number {
    return this.selectedInterviewersForModal.length + this.selectedClientInterviewers.length;
  }

  onRemoveClientInterviewer(client: ClientInterviewer): void {
    const index = this.clientInterviewers.findIndex(c => c.id === client.id);
    if (index > -1) {
      this.clientInterviewers.splice(index, 1);
      this.showMaxParticipantsMessage = false;
    }
  }

  onAddClientInterviewer(): void {
    if (this.getSelectedParticipantsCount() < 3) {
      this.showClientForm = true;
      this.newClientInterviewer = {
        id: '',
        name: '',
        email: '',
        timezone: '',
        timeSlot: '',
        countryID: undefined,
        countryName: '',
        stateCode: ''
      };
    } else {
      // Specific copy when trying to add a client but already at 3 participants
      this.maxParticipantsMessageText = 'Remove one interviewer to add client interviewer.';
      this.showMaxParticipantsMessage = true; // Persist until user closes
    }
  }

  addClientInterviewer(): void {
    if (!this.newClientInterviewer.name?.trim() || !this.newClientInterviewer.email?.trim() || !this.newClientInterviewer.timezone?.trim()) {
      return;
    }

    // Convert the base time to client's timezone
    const baseTime = this.interviewForm.get('requiredTimeSlot')?.value;
    const selectedOption = this.interviewForm.get('timezone')?.value;
    const selectedTimezone = selectedOption?.value || selectedOption; // Handle both object and string values
    let convertedTime = '--:--';
    
    if (baseTime && selectedTimezone && this.newClientInterviewer.timezone) {
      convertedTime = this.convertTimeToTimezone(baseTime, selectedTimezone, this.newClientInterviewer.timezone);
    }
    
    const clientInterviewer: ClientInterviewer = {
      id: Date.now().toString(), // Simple ID generation
      name: this.newClientInterviewer.name,
      email: this.newClientInterviewer.email,
      timezone: this.newClientInterviewer.timezone,
      timeSlot: convertedTime,
      countryID: this.newClientInterviewer.countryID,
      countryName: this.newClientInterviewer.countryName,
      stateCode: this.newClientInterviewer.stateCode
    };
    
    // Add to list under interviewers section
    this.clientInterviewers.unshift(clientInterviewer);
    this.showClientForm = false;
    this.showMaxParticipantsMessage = false;
  }

  onClientSelect(client: ClientInterviewer): void {
    const idx = this.selectedClientInterviewers.findIndex(c => c.id === client.id);
    if (idx > -1) {
      // Deselect
      this.selectedClientInterviewers.splice(idx, 1);
      return;
    }
    // Select if under limit
    if (this.getSelectedParticipantsCount() < 3) {
      this.selectedClientInterviewers.push(client);
    } else {
      this.maxParticipantsMessageText = 'Remove one participant to select another.';
      this.showMaxParticipantsMessage = true;
    }
  }

  isClientSelected(client: ClientInterviewer): boolean {
    return this.selectedClientInterviewers.some(c => c.id === client.id);
  }

  onClientCountryNameChange(): void {
    // Reset timezone when country changes; recompute timezone based on country name
    this.newClientInterviewer.timezone = '';
    if (this.newClientInterviewer.countryName) {
      const timezone = this.getTimezoneFromCountryName(this.newClientInterviewer.countryName);
      if (timezone) {
        this.newClientInterviewer.timezone = timezone;
        console.log(`Client country "${this.newClientInterviewer.countryName}" -> timezone: ${timezone}`);
      }
    }
  }

  onClientStateChange(): void {
    // Recompute timezone if country and state are provided
    if (this.newClientInterviewer.countryName && this.newClientInterviewer.stateCode) {
      const countryCode = this.getCountryCodeFromName(this.newClientInterviewer.countryName);
      if (countryCode) {
        const tz = this.timezoneService.getTimezoneFromState(countryCode, this.newClientInterviewer.stateCode);
        if (tz) {
          this.newClientInterviewer.timezone = tz;
          console.log(`Client state "${this.newClientInterviewer.stateCode}" in "${this.newClientInterviewer.countryName}" -> timezone: ${tz}`);
        }
      }
    }
  }

  private getCountryCodeFromName(countryName: string): string | null {
    const lowerName = countryName.toLowerCase().trim();
    const countryMap: { [key: string]: string } = {
      'united states': 'US',
      'usa': 'US',
      'us': 'US',
      'america': 'US',
      'canada': 'CA',
      'india': 'IN',
      'united kingdom': 'GB',
      'uk': 'GB',
      'britain': 'GB',
      'australia': 'AU',
      'germany': 'DE',
      'france': 'FR',
      'japan': 'JP',
      'china': 'CN',
      'brazil': 'BR',
      'russia': 'RU',
      'italy': 'IT',
      'spain': 'ES',
      'mexico': 'MX',
      'netherlands': 'NL',
      'south korea': 'KR',
      'korea': 'KR'
    };
    return countryMap[lowerName] || null;
  }

  private getTimezoneFromCountryName(countryName: string): string | null {
    const countryCode = this.getCountryCodeFromName(countryName);
    if (!countryCode) return null;

    const timezoneMap: { [key: string]: string } = {
      'US': 'America/New_York',
      'CA': 'America/Toronto', 
      'IN': 'Asia/Kolkata',
      'GB': 'Europe/London',
      'AU': 'Australia/Sydney',
      'DE': 'Europe/Berlin',
      'FR': 'Europe/Paris',
      'JP': 'Asia/Tokyo',
      'CN': 'Asia/Shanghai',
      'BR': 'America/Sao_Paulo',
      'RU': 'Europe/Moscow',
      'IT': 'Europe/Rome',
      'ES': 'Europe/Madrid',
      'MX': 'America/Mexico_City',
      'NL': 'Europe/Amsterdam',
      'KR': 'Asia/Seoul'
    };
    return timezoneMap[countryCode] || null;
  }

  onBack(): void {
    // Don't emit selected interviewers when going back
    // Just emit an empty array to trigger the back navigation
    this.goBackToSelection.emit([]);
  }

  onCancel(): void {
    // Clear selected interviewers when canceling
    this.resetModalState();
    this.restoreBodyScroll();
    this.modalCanceled.emit(); // Emit cancel event to parent
    this.closeModal.emit();
  }

  onTimeSlotInput(event: any): void {
    let value = event.target.value;
    
    // Remove any non-digit characters except colon
    value = value.replace(/[^\d:]/g, '');
    
    // Ensure only one colon
    const colonCount = (value.match(/:/g) || []).length;
    if (colonCount > 1) {
      value = value.replace(/:/g, (match: string, index: number) => {
        return index === value.indexOf(':') ? ':' : '';
      });
    }
    
    // Auto-insert colon after 2 digits
    if (value.length === 2 && !value.includes(':')) {
      value = value + ':';
    }
    
    // Limit to 5 characters (HH:MM)
    if (value.length > 5) {
      value = value.substring(0, 5);
    }
    
    // Validate hours (00-23)
    if (value.includes(':')) {
      const [hours, minutes] = value.split(':');
      if (hours && parseInt(hours) > 23) {
        value = '23:' + (minutes || '');
      }
      if (minutes && parseInt(minutes) > 59) {
        value = hours + ':59';
      }
    }
    
    this.interviewForm.patchValue({ requiredTimeSlot: value });
    
    // Update client interviewer times when base time changes
    this.updateClientInterviewerTimes();
  }

  onTimezoneChange(): void {
    const selectedOption = this.interviewForm.get('timezone')?.value;
    const selectedTimezone = selectedOption?.value || selectedOption; // Handle both object and string values
    console.log('🔄 Timezone changed to:', selectedTimezone);
    
    // Update client interviewer times when timezone changes
    this.updateClientInterviewerTimes();
    
    // Force change detection to update the UI
    this.cdr.detectChanges();
    
    // Additional trigger to force UI refresh
    setTimeout(() => {
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    }, 100);
    
    console.log('✅ Timezone change processing completed');
  }

  private updateClientInterviewerTimes(): void {
    const baseTime = this.interviewForm.get('requiredTimeSlot')?.value;
    const selectedOption = this.interviewForm.get('timezone')?.value;
    const selectedTimezone = selectedOption?.value || selectedOption; // Handle both object and string values
    
    if (baseTime && selectedTimezone) {
      this.clientInterviewers.forEach(client => {
        if (client.timezone) {
          client.timeSlot = this.convertTimeToTimezone(baseTime, selectedTimezone, client.timezone);
        }
      });
    }
  }

  onConfirm(): void {
    // Directly submit the interview without review
    this.submitInterview();
  }

  submitInterview(): void {
    if (!this.interviewForm.valid || this.participantCount === 0) return;
    const selectedOption = this.interviewForm.get('timezone')?.value;
    const selectedTimezone = selectedOption?.value || selectedOption; // Handle both object and string values

      const interviewData = {
        requiredTimeSlot: this.interviewForm.get('requiredTimeSlot')?.value,
      timezone: selectedTimezone,
        candidate: this.candidate,
        interviewers: this.selectedInterviewersForModal,
        clientInterviewers: this.clientInterviewers,
        totalParticipants: this.participantCount
      };
      this.restoreBodyScroll();
      this.confirmInterview.emit(interviewData);
  }

  initializeModalState(): void {
    // Start with no selected interviewers - user must explicitly select them
    this.selectedInterviewersForModal = [];
    this.clientInterviewers = [];
    this.showClientForm = false;
    this.showMaxParticipantsMessage = false;
    this.interviewForm.reset();
    
    // Set default timezone to user's current timezone
    const currentTimezone = this.timezoneService.getCurrentTimezone();
    // Find the matching option in timezoneOptions
    const defaultOption = this.timezoneOptions.find(option => option.value === currentTimezone.name);
    this.interviewForm.patchValue({ timezone: defaultOption || currentTimezone.name });
    
    // Trigger initial timezone change
    setTimeout(() => {
      this.onTimezoneChange();
    }, 100);
  }

  resetModalState(): void {
    // Clear all data when canceling
    this.selectedInterviewersForModal = [];
    this.clientInterviewers = [];
    this.showClientForm = false;
    this.showMaxParticipantsMessage = false;
    this.interviewForm.reset();
    
    // Set default timezone to user's current timezone
    const currentTimezone = this.timezoneService.getCurrentTimezone();
    // Find the matching option in timezoneOptions
    const defaultOption = this.timezoneOptions.find(option => option.value === currentTimezone.name);
    this.interviewForm.patchValue({ timezone: defaultOption || currentTimezone.name });
  }

  // Helper method to get timezone display name
  getTimezoneDisplayName(timezoneName: string): string {
    const timezoneInfo = this.availableTimezones.find(tz => tz.name === timezoneName);
    return timezoneInfo ? timezoneInfo.displayName : timezoneName;
  }

  // Helper method to get current time in a timezone
  getCurrentTimeInTimezone(timezoneName: string): string {
    return this.timezoneService.convertTime(
      new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      this.timezoneService.getCurrentTimezone().name,
      timezoneName
    );
  }
} 