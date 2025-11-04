import { Component, HostListener, Input, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserData, UserDetails, UserSkill, UserEmployment, UserJobPreferences, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification, CandidatePayload } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonService } from '../../../shared/services/common.service';
import { PostJobService } from '../job-post/post-job.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, Inject } from '@angular/core';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TimezoneService } from '../../../shared/services/timezone.service';
import { CompanyService } from '../services/company.service';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';


@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss']
})
export class CandidateProfileViewComponent implements OnInit {
  activeTabIndex = 0;
  @Input() candidateID!: any;
  @Input() fromInnerTab = false
  Math = Math; // Add Math property for template usage
  masterData: any; // Master data for mapping IDs to names

  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = ['html', 'css', 'java', 'angular'];
  user: UserData = {} as UserData;
  userDetails: UserDetails = {} as UserDetails;
  userSkills: UserSkill[] = [];
  userEmployments: UserEmployment[] = [];
  currentCompanies: Array<UserEmployment> = [];
  userJobPreferences: UserJobPreferences = {} as UserJobPreferences;
  userEducations: UserEducation[] = [];
  userWorkPermits: Array<UserWorkPermit> = [];
  userLocationPreferences: UserLocationPreference[] = [];
  userQualifications: UserQualification[] = [];
  candidatePayload: CandidatePayload = {} as CandidatePayload;
  basicDetailsForm: any = {};
  showBasicDetailsModal = false;
  receivedUserId: any = null;
  safePdfUrl: SafeResourceUrl = '' as SafeResourceUrl;
  showPdfDialog: boolean = false;
  userImageUrl: any = null;
  userType: string = '';
  validImage = false;
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };

  isExpiring: {
    isExpiringSoon: boolean,
    daysUntilExpiration: string
  } = {
      isExpiringSoon: false,
      daysUntilExpiration: ''
    };

  // New properties for interviews tab
  interviewList: any[] = [];
  currentPage = 1;
  totalPages = 1;
  totalRecords = 0;
  pageSize = 10;
  filterForm: FormGroup = new FormGroup({});

  // Sort options for interviews - only date sorting
  sortOptions = [
    { label: 'Ascending by date', value: true },
    { label: 'Descending by date', value: false }
  ];

  // Filter options for interviews - based on actual data
  statusOptions = [
    { label: 'All', value: 'all' },
    { label: 'Shortlisted', value: 'Shortlisted' },
    { label: 'Not Shortlisted', value: 'NotShortlisted' },
    { label: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
    { label: 'Cancelled By Interviewer', value: 'CancelledByInterviewer' },
    { label: 'Cancelled By Company', value: 'CancelledByCompany' },
    { label: 'Interview Scheduled', value: 'InterviewScheduled' },
    { label: 'Interview Completed', value: 'InterviewCompleted' },
    { label: 'Feedback Pending', value: 'FeedbackPending' },
    { label: 'Rescheduled', value: 'Rescheduled' },
    { label: 'Pending', value: 'Pending' },
    { label: 'Email Sent', value: 'EmailSent' },
    { label: 'Selected', value: 'Selected' },
    { label: 'Rejected', value: 'Rejected' },
    { label: 'On Hold', value: 'OnHold' },
    { label: 'Final Review', value: 'FinalReview' },
    { label: 'No Show', value: 'NoShow' }
  ];

  roundOptions = [
    { label: 'All', value: 'all' },
    { label: 'Round 0', value: 0 },
    { label: 'Round 1', value: 1 },
    { label: 'Round 2', value: 2 },
    { label: 'Round 3', value: 3 },
    { label: 'Round 4', value: 4 },
    { label: 'Round 5', value: 5 },
    { label: 'Special Round', value: 99 }
  ];

  interviewTypeOptions = [
    { label: 'All', value: 'all' },
    { label: 'Bot', value: 1 },
    { label: 'Virtual', value: 2 },
    { label: 'Coding-Test', value: 3 }
  ];

  // Current sort option for display
  currentSortOption: any = { label: 'Descending by date', value: false };

  constructor(
    private toastService: MessageService,
    private candidateService: CandidateService,
    private route: ActivatedRoute,
    private spinnerService: LoadingSpinnerService,
    private sanitizer: DomSanitizer,
    private commonService: CommonService,
    private postJobService: PostJobService,
    private availabilityService: AvailabilityService,
    private timezoneService: TimezoneService,
    private companyService: CompanyService,
    private store: Store<IAppState>,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.initializeFilterForm();
    
    // Subscribe to master data for skill/qualification mapping
    this.store.select(selectMasterData).subscribe(data => {
      this.masterData = data;
    });
  }

  private initializeFilterForm(): void {
    this.filterForm = new FormGroup({
      searchParameter: new FormControl(''),
      pageOffSet: new FormControl(1),
      pageSize: new FormControl(10),
      jobPostID: new FormControl(null),
      sortBy: new FormControl(false), // Default to descending (false) - latest first
      bulkAction: new FormControl('Reschedule'),
      interviewType: new FormControl([]),
      interviewStatus: new FormControl([]),
      interviewRound: new FormControl([]),
      minDate: new FormControl(null),
      maxDate: new FormControl(null),
      companyID: new FormControl(null),
      userID: new FormControl(null),
      isNoAccess: new FormControl(false),
      IsSpecialRound: new FormControl(false),
      isJobSeekerProfileTab: new FormControl(true),
      candidateId: new FormControl(''),
      interviewSearch: new FormControl('')
    });

    // Initialize the current sort option to match the default form value
    this.currentSortOption = this.sortOptions[1]; // Descending by date (latest first)
  }

  checkExpiringSoon(idExpirationDate: any) {
    const expirationDate: any = new Date(idExpirationDate);
    const today: any = new Date();

    // Calculate the difference in days
    const timeDifference = expirationDate - today;
    const daysUntilExpiration = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));

    // Check if it's expiring within a week
    const isExpiringSoon = daysUntilExpiration <= 7;

    return {
      isExpiringSoon,
      daysUntilExpiration: daysUntilExpiration > 0 ? `Expires in ${daysUntilExpiration} days` : "Expired"
    };
  }



  // Tab management
  setActiveTab(index: number) {
    this.activeTabIndex = index;
    if (index === 0) { // Resume tab
      this.loadResume();
    } else if (index === 2) { // All Interviews tab
      // Ensure interviewSearch is initialized before loading interviews
      if (!this.filterForm.get('interviewSearch')?.value) {
        this.filterForm.patchValue({ 
          interviewSearch: this.filterForm.get('searchParameter')?.value || '' 
        });
      }
      this.loadInterviews();
    }
  }

  checkAllInterviewsPermissions(): boolean {
    const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
    
    // Company Admin always has access
    if (loginData?.userType && loginData?.userType[0] == 'COMPANY_ADMIN') {
      return true;
    }
  
    // Check if user has Job Close or Job Update privileges (job post create/edit roles)
    if (loginData?.userType && loginData?.userType[0] == 'COMPANY_USER') {
      const jobClosePrivilege = this.companyService.getRoleManagementPrivilege(2, 'Job Close');
      const jobUpdatePrivilege = this.companyService.getRoleManagementPrivilege(2, 'Job Update');
      
      return jobClosePrivilege || jobUpdatePrivilege;
    }
  
    return false;
  }

  showUnauthorizedMessage(): void {
    this.toastService.add({
      severity: 'warn',
      summary: 'Access Denied',
      detail: 'You do not have permission to view All Interviews tab. Contact your administrator for access.',
      life: 5000
    });
  }

  // Interview related methods
  loadInterviews() {
    this.spinnerService.showLoading();

    // Ensure form is in valid state before proceeding
    this.ensureFormValidity();

    // Get login data for company and user IDs
    const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');

    // Get the current sort value from the form
    const sortByValue = this.filterForm.get('sortBy')?.value;

    // Handle special round logic
    let isSpecialRound = this.filterForm.get('IsSpecialRound')?.value || false;

    // Ensure sortBy is a primitive value
    let finalSortBy = sortByValue;
    if (typeof sortByValue === 'object' && sortByValue !== null) {
      finalSortBy = sortByValue.value !== undefined ? sortByValue.value : false;
    }

    // Ensure interviewSearch is always set - use current value or fallback to searchParameter
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    const searchParameter = this.filterForm.value.searchParameter || '';
    const interviewSearch = (currentInterviewSearch !== null && currentInterviewSearch !== undefined) ? currentInterviewSearch : (searchParameter || '');

    // Set the required fields for the API
    this.filterForm.patchValue({
      isJobSeekerProfileTab: true,
      candidateId: this.receivedUserId || this.candidateID,
      companyID: loginData.companyID || null,
      userID: loginData.user?.userID || null,
      interviewSearch: interviewSearch || '', // Ensure it's never undefined
      sortBy: finalSortBy, // Use the extracted primitive value
      IsSpecialRound: isSpecialRound
    });

    // Store filter in localStorage if in browser
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-interviews-filter", JSON.stringify(this.filterForm.value));
    }

    // Clean the form data before sending to API
    const cleanedPayload = this.cleanFormDataForAPI(this.filterForm.value);
    

    this.postJobService.getinterviewsforcompany(cleanedPayload).subscribe({
      next: (data: any) => {
        let allInterviews = data.data.interviewSearchData || [];
                
        // Use backend pagination data instead of frontend filtering
        this.interviewList = allInterviews;

        // Process the interview data to add local date/time
        this.interviewList = this.interviewList.map((interviewData: any) => {
          let formData = { ...interviewData };
          if (formData?.inteviewDate && formData?.startTime) {
            let utcTime = this.availabilityService.convertToUtc({
              date: formData?.inteviewDate,
              time: formData?.startTime
            });
            formData.localDate = utcTime.date;
            formData.localTime = utcTime.time;
          }
          return formData;
        });

        // Use backend pagination data
        this.totalRecords = data.data.totalRecords || 0;
        this.currentPage = this.filterForm.value.pageOffSet || 1;
        this.pageSize = this.filterForm.value.pageSize || 10;
        this.totalPages = data.data.totalPages || 1;
        
        // Ensure current page doesn't exceed total pages
        if (this.currentPage > this.totalPages) {
          this.currentPage = this.totalPages;
          this.filterForm.patchValue({ pageOffSet: this.currentPage });
        }
        
        this.spinnerService.hideLoading();
      },
      error: (err: any) => {
        let errorMessage: any = sessionStorage.getItem('errorMassage') || 'Error loading interviews';
        this.toastService.add({
          severity: 'error',
          detail: errorMessage,
          summary: 'Interviews',
          life: 3000
        });
        this.spinnerService.hideLoading();
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status?.toLowerCase()) {
      case 'shortlisted':
        return 'status-shortlisted';
      case 'interviewcompleted':
        return 'status-completed';
      case 'interviewscheduled':
        return 'status-scheduled';
      case 'rejected':
        return 'status-rejected';
      case 'rescheduled':
        return 'status-rescheduled';
      case 'decisionpending':
        return 'status-pending';
      case 'inprogress':
        return 'status-pending';
      case 'cancelled':
        return 'status-cancelled';
      default:
        return 'status-default';
    }
  }

  getStatusDisplayName(status: string): string {
    return status || 'N/A';
  }

  goToPage(page: number) {
    this.currentPage = page;
    this.filterForm.patchValue({ pageOffSet: page });
    this.loadInterviews(); // Reload data for the new page
  }

  ngOnInit(): void {
    this.spinnerService.showLoading();
    const storedData = JSON.parse(localStorage.getItem('loginData') || '{}')
    this.userType = storedData.userType[0] || [];

    // Setup debounced search
    this.searchParameterControl.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged()
    ).subscribe((term: string) => {
      this.setFilterAndReload({
        searchParameter: term?.trim() || '',
        interviewSearch: term?.trim() || ''
      });
    });

    // Ensure interviewSearch is initialized with searchParameter
    this.filterForm.patchValue({ 
      interviewSearch: this.filterForm.get('searchParameter')?.value || '' 
    });

    this.route.paramMap.subscribe((e: any) => {
      if (e.params) {
        this.receivedUserId = e.params.id
      }
    })

    if (this.fromInnerTab) {
      this.receivedUserId = this.candidateID
    }

    this.loadCandidateData();

    this.setupBasicDetailsForm();
  }

  loadCandidateData() {
    this.candidateService.getCandidateDataById(this.receivedUserId).subscribe({
      next: (candidatePayload: any) => {
        this.candidatePayload = candidatePayload
        this.user = this.candidatePayload.data.user;

        // Set default verification status if not provided
        if (this.user && this.user.isIDVerified === undefined) {
          this.user.isIDVerified = false;
        }

        this.isExpiring = this.checkExpiringSoon(candidatePayload?.data?.interviewerIDVerification?.idExpirationDate)
        if (candidatePayload.data.user.profilePhoto) {
          this.commonService.getFiles(candidatePayload.data.user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.userImageUrl = url;
              };
              this.validImage = true;
              img.onerror = () => {
                this.validImage = false;
                URL.revokeObjectURL(url);
              };
            },
            error: (err) => {
              this.validImage = false;
            }
          });
        } else {
          this.validImage = false;
        }

        this.userDetails = this.candidatePayload.data.userDetails;
        this.pdfUrl = candidatePayload.data?.user?.resume;
        this.userSkills = this.candidatePayload.data.userSkills;
        this.updateExperience();
        this.userEmployments = this.candidatePayload.data.userEmployments;
        this.currentCompanies = this.userEmployments.filter(employment => employment.isWorkingCurrently);
        this.userJobPreferences = this.candidatePayload.data.userJobPreferences;
        this.userEducations = this.candidatePayload.data.userEducations;
        this.userWorkPermits = this.candidatePayload.data.userWorkPermits;
        this.userLocationPreferences = this.candidatePayload.data.userLocationPreferences;
        this.userQualifications = this.candidatePayload.data.userQualifications;
        
        // Set regDate from createdDate
        this.user.regDate = this.user.createdDate;
        // Set timezone based on country in format "+5:30 GMT"
        this.user.timezone = this.timezoneService.getTimezoneOffsetByCountryId(this.user.countryID);
        
        this.spinnerService.hideLoading();
        
        // Load resume if we're on the resume tab
        if (this.activeTabIndex === 0) {
          this.loadResume();
        }
        // Load interviews if we're on the interviews tab
        else if (this.activeTabIndex === 2) {
          this.loadInterviews();
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Could not load profile',
          detail: this.candidatePayload?.message,
          life: 2500
        });
      }
    });
  }
  // Helper method to format timezone display using centralized TimezoneService
  getFormattedTimezone(timezoneOffset: string | undefined | null): string {
    return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.isScreenSizeGreaterThan500 = event.target.innerWidth > 500;
  }
  private setupBasicDetailsForm(): void {
    this.basicDetailsForm = new FormGroup({
      userID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      phone: new FormControl('', [Validators.required, Validators.minLength(4)]),
      userProfileID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      detailID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      gender: new FormControl('', [Validators.required, Validators.minLength(4)]),
      maritalStatus: new FormControl('', [Validators.required, Validators.minLength(4)]),
      dateOfBirth: new FormControl('', [Validators.required, Validators.minLength(4)]),
      language: new FormControl('', [Validators.required, Validators.minLength(4)]),
      address: new FormControl('', [Validators.required, Validators.minLength(4)]),
      stateID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      cityID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      postalCode: new FormControl('', [Validators.required, Validators.minLength(4)]),
      professionalSummary: new FormControl('', [Validators.required, Validators.minLength(4)]),
      executiveSummary: new FormControl('', [Validators.required, Validators.minLength(4)]),
    }, { validators: this.customValidator('stateID', 'cityID') });
  }

  customValidator(x: string, y: string): ValidatorFn {
    return (controls: AbstractControl) => {
      if (controls) {
        const controlValue1 = controls.get('phone')!.value;
        const controlValue2 = controls.get('dateOfBirth')!.value;
      }
      return null;
    }
  }
  editBasicDetailsModal() {
    this.showBasicDetailsModal = true;
  }

  shouldBasicDetailsDisable(): boolean {
    return false
  }

  onSaveBasicDetails(): void {

  }

  pdfUrl!: any
  pdf: any
  resumeBlob: Blob | null = null;
  resumeFileType: string = '';

  loadResume() {
    if (!this.pdfUrl) {
      return;
    }
    
    this.spinnerService.showLoading();
    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        this.resumeBlob = res;
        this.resumeFileType = this.getFileTypeFromBlob(res);
        const url = URL.createObjectURL(res);
        this.pdf = url;
        this.spinnerService.hideLoading();
      }, 
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to load resume.',
        });
      }
    });
  }


  getSafePdfUrl(): SafeResourceUrl {
    if (this.pdf) {
      return this.sanitizer.bypassSecurityTrustResourceUrl(this.pdf);
    }
    return '';
  }

  getFileTypeFromBlob(blob: Blob): string {
    const mimeType = blob.type;
    if (mimeType.includes('pdf')) return 'pdf';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'doc';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'xls';
    return 'unknown';
  }

  hasResume(): boolean {
    return !!this.pdfUrl;
  }

  isResumeLoaded(): boolean {
    return !!this.pdf;
  }


  downloadDocument() {
    if (typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = this.pdf;
      link.download = this.getFileNameFromUrl(this.pdf);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  getFileNameFromUrl(url: string): string {
    return url.split('/').pop() || 'downloaded-document';
  }

  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset()
  }

  back() {
    window.history.back()
  }

  contentLoaded() {
  }

  updateExperience() {
    this.userSkills.forEach(skill => {
      const months = skill.yearsOfExperience;
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;

      let result = '';
      if (years > 0) {
        result += `${years} yr${years !== 1 ? 's' : ''}`;
      }
      if (remainingMonths > 0) {
        result += (result ? ' ' : '') + `${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
      }
      skill.formatedYearsOfExperience = result || '0 yrs 0 months'; // Return a default if both are zero
    });
  }

  isDummyPhoto(photoUrl: string): boolean {
    return photoUrl === this.images.dummy || !photoUrl || photoUrl === 'null' || photoUrl === 'undefined';
  }

  getInitials(name: string): string {
    if (!name) return '';
    const names = name.split(' ');
    if (names.length >= 2) {
      return (names[0].charAt(0) + names[1].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }

  getAvatarColor(data: any): string {
    const colors = ['#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[index];
  }

  applyMonthsToYearAndMonths(months: number): string {
    if (months === null || months === undefined) {
      return '';
    }
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }

  formatYearsOfExperience(years: number): string {
    if (years === null || years === undefined) {
      return '';
    }
    // If years is less than 1, show in months
    if (years < 1) {
      const months = Math.round(years * 12);
      return `${months} months`;
    }
    // If years is a whole number, show as "X yrs"
    if (Number.isInteger(years)) {
      return `${years} yrs`;
    }
    // If years has decimal, show as "X.X yrs"
    return `${years.toFixed(1)} yrs`;
  }



  // Filter functionality for interviews
  onStatusChange(sel: any): void {
    const v = this.extractValue(sel);
    const interviewStatus = v === 'all' ? [] : [v];    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      this.setFilterAndReload({ 
        interviewStatus,
        pageOffSet: 1 // Reset to first page when filter changes
      });
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid status value selected',
        life: 3000
      });
    }
  }

  onRoundChange(sel: any): void {
    const v = this.extractValue(sel);
    let interviewRound: any[] = [];
    let IsSpecialRound = false;
    
    if (v === 'all') {
      interviewRound = [];
      IsSpecialRound = false;
    } else if (v === 99) {
      // Special Round selected - don't filter by round number, use special round flag
      interviewRound = [];
      IsSpecialRound = true;
    } else {
      // Regular round selected
      interviewRound = [v];
      IsSpecialRound = false;
    }
    
    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      this.setFilterAndReload({ 
        interviewRound, 
        IsSpecialRound,
        pageOffSet: 1 // Reset to first page when filter changes
      });
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid round value selected',
        life: 3000
      });
    }
  }

  onInterviewTypeChange(sel: any): void {
    const v = this.extractValue(sel);
    const interviewType = v === 'all' ? [] : [v];
    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      this.setFilterAndReload({ 
        interviewType,
        pageOffSet: 1 // Reset to first page when filter changes
      });
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid interview type value selected',
        life: 3000
      });
    }
  }

  // Get current filter values for display
  get currentStatusOption(): any {
    const currentValue = this.filterForm.get('interviewStatus')?.value;
    if (!currentValue || currentValue.length === 0) {
      return this.statusOptions[0]; // Return "All"
    }
    return this.statusOptions.find(option => option.value === currentValue[0]) || this.statusOptions[0];
  }

  get currentRoundOption(): any {
    const currentValue = this.filterForm.get('interviewRound')?.value;
    if (!currentValue || currentValue.length === 0) {
      return this.roundOptions[0]; // Return "All"
    }
    return this.roundOptions.find(option => option.value === currentValue[0]) || this.roundOptions[0];
  }

  get currentInterviewTypeOption(): any {
    const currentValue = this.filterForm.get('interviewType')?.value;
    if (!currentValue || currentValue.length === 0) {
      return this.interviewTypeOptions[0]; // Return "All"
    }
    return this.interviewTypeOptions.find(option => option.value === currentValue[0]) || this.interviewTypeOptions[0];
  }

  // Sort functionality for interviews
  onSortByChange(sel: any): void {
    const v = this.extractValue(sel); // true | false or whatever your API expects
    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      // Update the chip label shown on the dropdown
      this.currentSortOption = this.sortOptions.find(o => o.value === v) ?? this.sortOptions[0];
      this.setFilterAndReload({ 
        sortBy: v,
        pageOffSet: 1 // Reset to first page when sort changes
      });
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid sort value selected',
        life: 3000
      });
    }
  }

  // Get current sort option for display
  get currentSortOptionValue(): any {
    const currentValue = this.filterForm.get('sortBy')?.value;
    return this.sortOptions.find(option => option.value === currentValue) || this.sortOptions[0];
  }

  // Getter for search parameter form control
  get searchParameterControl(): FormControl {
    return this.filterForm.get('searchParameter') as FormControl;
  }

  // Helper method to format status display names with proper spacing
  formatStatusDisplayName(status: string | null | undefined): string {
    if (!status) return 'N/A';
    
    // Handle special cases first
    const statusMap: { [key: string]: string } = {
      'NoShow': 'No Show',
      'CancelledByCompany': 'Cancelled By Company',
      'CancelledByCandidate': 'Cancelled By Candidate',
      'CancelledByInterviewer': 'Cancelled By Interviewer',
      'FeedbackPending': 'Feedback Pending',
      'DecisionPending': 'Final Review',
      'FinalReview': 'Final Review',
      'InterviewCompleted': 'Interview Completed',
      'InterviewScheduled': 'Interview Scheduled',
      'Inprogress': 'In Progress',
      'AppShortlisted': 'Shortlisted',
      'Shortlisted': 'Shortlisted',
      'AppNotShortlisted': 'Not Shortlisted',
      'OnHold': 'On Hold',
      'Rejected': 'Rejected',
      'Selected': 'Selected',
      'EmailSent': 'Email Sent',
      'Pending': 'Pending',
      'Rescheduled': 'Rescheduled'
    };
    
    // Check if we have a direct mapping
    if (statusMap[status]) {
      return statusMap[status];
    }
    
    // Generic camelCase to spaced format conversion
    return status.replace(/([A-Z])/g, ' $1').trim();
  }

  // Helper method to get round display name
  getRoundDisplayName(currentRound: number | null | undefined, isSpecialRound?: boolean): string {
    if (currentRound === null || currentRound === undefined) return 'N/A';
    
    
    // If it's a special round, show "Special Round"
    if (isSpecialRound) {
      
      return 'Special Round';
    }
    
    // If currentRound is 0, it means it's the initial round (Applied/Shortlisted)
    if (currentRound === 0) {
      
      return 'Applied';
    }
    
    
    return currentRound.toString();
  }



  // Helper methods for resilient filtering and sorting
  private extractValue(sel: any) {
    
    // Handle PrimeNG dropdown event format
    if (sel && typeof sel === 'object') {
      // PrimeNG dropdown sends the selected option object directly
      if (sel.value !== undefined) {
        // If sel.value is an object with a value property, extract the actual value
        if (sel.value && typeof sel.value === 'object' && sel.value.value !== undefined) {
          return sel.value.value;
        }
        // Otherwise return the value as is
        return sel.value;
      }
      // If it's the event object with value property
      if (sel.target && sel.target.value !== undefined) {
        return sel.target.value;
      }
      // If it's the selected option object itself
      if (sel.label && sel.value !== undefined) {
        return sel.value;
      }
    }
    // Fallback for other formats
    return sel;
  }

  private setFilterAndReload(patch: Partial<any>) {
    // Always jump back to page 1 when filters change
    this.currentPage = 1;
    
    // Preserve the current interviewSearch value before applying new filters
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    
    this.filterForm.patchValue({ pageOffSet: 1, ...patch });
    
    // Ensure interviewSearch is preserved after filter changes
    if (currentInterviewSearch) {
      this.filterForm.patchValue({ interviewSearch: currentInterviewSearch });
    }

    // Ensure form is in valid state before proceeding
    this.ensureFormValidity();

    // (Optional) persist current filters
    try {
      localStorage.setItem('job-interviews-filter', JSON.stringify(this.filterForm.value));
    } catch { }

    this.loadInterviews();
  }

  private ensureFormValidity(): void {
    // Ensure interviewSearch is never undefined or null
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    if (currentInterviewSearch === null || currentInterviewSearch === undefined) {
      const fallbackValue = this.filterForm.get('searchParameter')?.value || '';
      this.filterForm.patchValue({ 
        interviewSearch: fallbackValue
      });
    }
  }

  private cleanFormDataForAPI(formData: any): any {
    // Create a clean copy of the form data
    const cleaned = { ...formData };
    
    // Log the original form data for debugging
    
    // Ensure arrays are properly formatted and don't contain malformed data
    if (cleaned.interviewStatus && Array.isArray(cleaned.interviewStatus)) {
      cleaned.interviewStatus = cleaned.interviewStatus.filter((item: any) => 
        item !== null && item !== undefined && item !== ''
      ).map((item: any) => this.extractPrimitiveValue(item));
      // If array is empty after filtering, set to empty array
      if (cleaned.interviewStatus.length === 0) {
        cleaned.interviewStatus = [];
      }
    }
    
    if (cleaned.interviewRound && Array.isArray(cleaned.interviewRound)) {
      cleaned.interviewRound = cleaned.interviewRound.filter((item: any) => 
        item !== null && item !== undefined && item !== ''
      ).map((item: any) => this.extractPrimitiveValue(item));
      if (cleaned.interviewRound.length === 0) {
        cleaned.interviewRound = [];
      }
    }
    
    if (cleaned.interviewType && Array.isArray(cleaned.interviewType)) {
      cleaned.interviewType = cleaned.interviewType.filter((item: any) => 
        item !== null && item !== undefined && item !== ''
      ).map((item: any) => this.extractPrimitiveValue(item));
      if (cleaned.interviewType.length === 0) {
        cleaned.interviewType = [];
      }
    }
    
    // Ensure interviewSearch is always a string
    if (cleaned.interviewSearch === null || cleaned.interviewSearch === undefined) {
      cleaned.interviewSearch = '';
    }
    
    // Ensure sortBy is a boolean
    if (typeof cleaned.sortBy === 'object' && cleaned.sortBy !== null) {
      cleaned.sortBy = cleaned.sortBy.value !== undefined ? cleaned.sortBy.value : false;
    }
    
    // Additional validation - check for any remaining malformed data
    this.validateCleanedData(cleaned);
    
    return cleaned;
  }

  private isValidFilterValue(value: any): boolean {
    // Check if the value is valid for filter operations
    if (value === null || value === undefined) {
      return false;
    }
    
    // For 'all' values, they should be strings
    if (value === 'all') {
      return true;
    }
    
    // For numeric values (like round numbers), they should be numbers
    if (typeof value === 'number') {
      return true;
    }
    
    // For string values (like status), they should be non-empty strings
    if (typeof value === 'string') {
      return value.trim() !== '';
    }
    
    // For boolean values (like sortBy for ascending/descending), they should be boolean
    if (typeof value === 'boolean') {
      return true;
    }
    
    // For special values like special round (99), they should be numbers
    if (value === 99) {
      return true;
    }
    
    return false;
  }

  private validateCleanedData(cleanedData: any): void {
    
    // Check for any remaining malformed data
    const issues: string[] = [];
    
    // Check interviewStatus array
    if (cleanedData.interviewStatus && Array.isArray(cleanedData.interviewStatus)) {
      cleanedData.interviewStatus.forEach((item: any, index: number) => {
        if (typeof item === 'object' && item !== null) {
          issues.push(`interviewStatus[${index}] is an object: ${JSON.stringify(item)}`);
        }
      });
    }
    
    // Check interviewRound array
    if (cleanedData.interviewRound && Array.isArray(cleanedData.interviewRound)) {
      cleanedData.interviewRound.forEach((item: any, index: number) => {
        if (typeof item === 'object' && item !== null) {
          issues.push(`interviewRound[${index}] is an object: ${JSON.stringify(item)}`);
        }
      });
    }
    
    // Check interviewType array
    if (cleanedData.interviewType && Array.isArray(cleanedData.interviewType)) {
      cleanedData.interviewType.forEach((item: any, index: number) => {
        if (typeof item === 'object' && item !== null) {
          issues.push(`interviewType[${index}] is an object: ${JSON.stringify(item)}`);
        }
      });
    }
    
    if (issues.length > 0) {
    }
  }

  private extractPrimitiveValue(item: any): any {
    // If the item is an object with a value property, extract the value
    if (item && typeof item === 'object' && item.value !== undefined) {
      return item.value;
    }
    
    // If the item is already a primitive value, return it as is
    if (item === null || item === undefined || typeof item !== 'object') {
      return item;
    }
    
    // If it's an object but doesn't have a value property, log it and return null
    return null;
  }

  onBack() {
    window.history.back();
  }

  // Helper method to get skill name, handling cases where skillName is missing
  getSkillName(skill: any): string {
    // If skillName is already present and not empty, use it
    if (skill.skillName && skill.skillName.trim() !== '') {
      return skill.skillName;
    }
    
    // If skillName is missing but skillID is present, map it from master data
    if (skill.skillID && this.masterData?.skills) {
      const masterSkill = this.masterData.skills.find((s: any) => s.skillID === skill.skillID);
      if (masterSkill && masterSkill.skillName) {
        return masterSkill.skillName;
      }
    }
    
    // Fallback to showing skillID if nothing else works
    return skill.skillID ? `Skill ${skill.skillID}` : 'N/A';
  }
}
