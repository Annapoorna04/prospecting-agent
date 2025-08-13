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

  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = ['html', 'css', 'java', 'angular'];
  user!: UserData;
  userDetails!: UserDetails;
  userSkills!: UserSkill[];
  userEmployments!: UserEmployment[];
  currentCompanies!: Array<UserEmployment>;
  userJobPreferences!: UserJobPreferences;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  userQualifications!: UserQualification[];
  candidatePayload!: CandidatePayload;
  basicDetailsForm: any;
  showBasicDetailsModal = false;
  receivedUserId: any;
  safePdfUrl!: SafeResourceUrl;
  showPdfDialog: boolean = false;
  userImageUrl: any;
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
    { label: 'Shortlisted', value: 'AppShortlisted' },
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
    { label: 'Decision Pending', value: 'DecisionPending' },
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
    { label: 'Special Round', value: 'special' }
  ];

  interviewTypeOptions = [
    { label: 'All', value: 'all' },
    { label: 'Bot', value: 1 },
    { label: 'Virtual', value: 2 },
    { label: 'Coding-Test', value: 3 }
  ];

  // Current sort option for display
  currentSortOption: any = { label: 'Ascending by date', value: true };

  constructor(
    private toastService: MessageService, 
    private candidateService: CandidateService,
    private route: ActivatedRoute, 
    private spinnerService: LoadingSpinnerService, 
    private sanitizer: DomSanitizer, 
    private commonService: CommonService,
    private postJobService: PostJobService,
    private availabilityService: AvailabilityService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.initializeFilterForm();
  }

  private initializeFilterForm(): void {
    this.filterForm = new FormGroup({
      searchParameter: new FormControl(''),
      pageOffSet: new FormControl(1),
      pageSize: new FormControl(10),
      jobPostID: new FormControl(null),
      sortBy: new FormControl(true), // Default to ascending (true)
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
    this.currentSortOption = this.sortOptions[0]; // Ascending by date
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
    if (index === 1) { // All Interviews tab
      this.loadInterviews();
    }
  }

  // Interview related methods
  loadInterviews() {
    this.spinnerService.showLoading();
    
    // Get login data for company and user IDs
    const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
    
    // Get the current sort value from the form
    const sortByValue = this.filterForm.get('sortBy')?.value;
    
    // Handle special round logic
    let isSpecialRound = false;
    const roundValue = this.filterForm.get('interviewRound')?.value;
    if (roundValue && roundValue.includes('special')) {
      isSpecialRound = true;
    }
    
    // Set the required fields for the API
    this.filterForm.patchValue({
      isJobSeekerProfileTab: true,
      candidateId: this.receivedUserId || this.candidateID,
      companyID: loginData.companyID || null,
      userID: loginData.user?.userID || null,
      interviewSearch: this.filterForm.value.searchParameter || '', // Add the required interviewSearch field
      sortBy: sortByValue, // Use the actual sort value
      IsSpecialRound: isSpecialRound
    });
    
    // Store filter in localStorage if in browser
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-interviews-filter", JSON.stringify(this.filterForm.value));
    }
    
    this.postJobService.getinterviewsforcompany(this.filterForm.value).subscribe({
      next: (data: any) => {
        this.interviewList = data.data.interviewSearchData || [];
        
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
        
        this.totalRecords = data.data.totalRecords || 0;
        this.currentPage = this.filterForm.value.pageOffSet || 1;
        this.pageSize = this.filterForm.value.pageSize || 10;
        this.totalPages = data.data.totalPages || 1;
        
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
    const storedData = JSON.parse(localStorage.getItem('loginData')|| '{}')
    this.userType = storedData.userType[0]|| [];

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

    this.route.paramMap.subscribe((e: any) => {
      if (e.params) {
        this.receivedUserId = e.params.id
      }
    })
    
    if(this.fromInnerTab){
      this.receivedUserId = this.candidateID 
    }

    this.candidateService.getCandidateDataById(this.receivedUserId).subscribe({
      next: (candidatePayload: any) => {
        this.candidatePayload = candidatePayload
        this.user = this.candidatePayload.data.user;
        this.isExpiring = this.checkExpiringSoon(candidatePayload?.data?.interviewerIDVerification?.idExpirationDate)
        if(candidatePayload.data.user.profilePhoto){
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
              console.error('Error loading image', err);
            }
          });
        } else {
          this.validImage = false;
        } 

        this.userDetails = this.candidatePayload.data.userDetails;
        this.pdfUrl = candidatePayload.data?.user?.resume
        this.userSkills = this.candidatePayload.data.userSkills;
        this.updateExperience();
        this.userEmployments = this.candidatePayload.data.userEmployments;
        this.currentCompanies = this.userEmployments.filter(employment => employment.isWorkingCurrently);
        this.userJobPreferences = this.candidatePayload.data.userJobPreferences;
        this.userEducations = this.candidatePayload.data.userEducations;
        this.userWorkPermits = this.candidatePayload.data.userWorkPermits;
        this.userLocationPreferences = this.candidatePayload.data.userLocationPreferences;
        this.userQualifications = this.candidatePayload.data.userQualifications;
        this.spinnerService.hideLoading();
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

    this.setupBasicDetailsForm();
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
  viewResume() {
    if (!this.pdfUrl) return;
    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        this.pdf = url;
      }, error: (err: Error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to view resume.',
        });
      }
    })
    this.showPdfDialog = true;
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

  back(){
    window.history.back()
  }

  contentLoaded() {
    console.log('File loaded');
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
    const colors = ['#1BA80F', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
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



  // Filter functionality for interviews
  onStatusChange(sel: any): void {
    const v = this.extractValue(sel);
    const interviewStatus = v === 'all' ? [] : [v];
    this.setFilterAndReload({ interviewStatus });
  }

  onRoundChange(sel: any): void {
    const v = this.extractValue(sel);
    const interviewRound = v === 'all' ? [] : [v];
    // Keep your special round flag logic centralized here
    const IsSpecialRound = v === 'special';
    this.setFilterAndReload({ interviewRound, IsSpecialRound });
  }

  onInterviewTypeChange(sel: any): void {
    const v = this.extractValue(sel);
    const interviewType = v === 'all' ? [] : [v];
    this.setFilterAndReload({ interviewType });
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
    // Update the chip label shown on the dropdown
    this.currentSortOption = this.sortOptions.find(o => o.value === v) ?? this.sortOptions[0];
    this.setFilterAndReload({ sortBy: v });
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

  // Helper methods for resilient filtering and sorting
  private extractValue(sel: any) {
    return sel?.value !== undefined ? sel.value : sel;
  }

  private setFilterAndReload(patch: Partial<any>) {
    // Always jump back to page 1 when filters change
    this.currentPage = 1;
    this.filterForm.patchValue({ pageOffSet: 1, ...patch });

    // (Optional) persist current filters
    try { 
      localStorage.setItem('job-interviews-filter', JSON.stringify(this.filterForm.value)); 
    } catch {}

    this.loadInterviews();
  }
}
