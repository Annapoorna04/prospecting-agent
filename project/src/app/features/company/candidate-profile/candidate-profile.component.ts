import { Component, HostListener, Input, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserData, UserDetails, UserSkill, UserEmployment, UserJobPreferences, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification, CandidatePayload } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { ActivatedRoute, Router } from '@angular/router';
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
  Math = Math; 
  masterData: any; 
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
  interviewList: any[] = [];
  currentPage = 1;
  totalPages = 1;
  totalRecords = 0;
  pageSize = 10;
  filterForm: FormGroup = new FormGroup({});
  sortOptions = [
    { label: 'Ascending by date', value: true },
    { label: 'Descending by date', value: false }
  ];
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
  currentSortOption: any = { label: 'Descending by date', value: false };
  constructor(
    private toastService: MessageService,
    private candidateService: CandidateService,
    private route: ActivatedRoute,
    private router: Router,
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
      sortBy: new FormControl(false), 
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
    this.currentSortOption = this.sortOptions[1]; 
  }
  checkExpiringSoon(idExpirationDate: any) {
    const expirationDate: any = new Date(idExpirationDate);
    const today: any = new Date();
    const timeDifference = expirationDate - today;
    const daysUntilExpiration = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));
    const isExpiringSoon = daysUntilExpiration <= 7;
    return {
      isExpiringSoon,
      daysUntilExpiration: daysUntilExpiration > 0 ? `Expires in ${daysUntilExpiration} days` : "Expired"
    };
  }
  setActiveTab(index: number) {
    this.activeTabIndex = index;
    if (index === 0) { 
      this.loadResume();
    } else if (index === 2) { 
      if (!this.filterForm.get('interviewSearch')?.value) {
        this.filterForm.patchValue({ 
          interviewSearch: this.filterForm.get('searchParameter')?.value || '' 
        });
      }
      this.loadInterviews();
    }
  }
  checkAllInterviewsPermissions(): boolean {
    // Allow super admin access
    if (this.router.url.includes('/superAdmin/job-seeker-profile')) {
      return true;
    }
    
    const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
    if (loginData?.userType && loginData?.userType[0] == 'COMPANY_ADMIN') {
      return true;
    }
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
  loadInterviews() {
    this.spinnerService.showLoading();
    this.ensureFormValidity();
    const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
    const sortByValue = this.filterForm.get('sortBy')?.value;
    let isSpecialRound = this.filterForm.get('IsSpecialRound')?.value || false;
    let finalSortBy = sortByValue;
    if (typeof sortByValue === 'object' && sortByValue !== null) {
      finalSortBy = sortByValue.value !== undefined ? sortByValue.value : false;
    }
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    const searchParameter = this.filterForm.value.searchParameter || '';
    const interviewSearch = (currentInterviewSearch !== null && currentInterviewSearch !== undefined) ? currentInterviewSearch : (searchParameter || '');
    this.filterForm.patchValue({
      isJobSeekerProfileTab: true,
      candidateId: this.receivedUserId || this.candidateID,
      companyID: loginData.companyID || null,
      userID: loginData.user?.userID || null,
      interviewSearch: interviewSearch || '', 
      sortBy: finalSortBy, 
      IsSpecialRound: isSpecialRound
    });
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-interviews-filter", JSON.stringify(this.filterForm.value));
    }
    const cleanedPayload = this.cleanFormDataForAPI(this.filterForm.value);
    this.postJobService.getinterviewsforcompany(cleanedPayload).subscribe({
      next: (data: any) => {
        let allInterviews = data.data.interviewSearchData || [];
        this.interviewList = allInterviews;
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
    this.loadInterviews(); 
  }
  ngOnInit(): void {
    this.spinnerService.showLoading();
    const storedData = JSON.parse(localStorage.getItem('loginData') || '{}')
    this.userType = storedData.userType[0] || [];
    this.searchParameterControl.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged()
    ).subscribe((term: string) => {
      this.setFilterAndReload({
        searchParameter: term?.trim() || '',
        interviewSearch: term?.trim() || ''
      });
    });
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
        this.user.regDate = this.user.createdDate;
        this.user.timezone = this.timezoneService.getTimezoneOffsetByCountryId(this.user.countryID);
        this.spinnerService.hideLoading();
        if (this.activeTabIndex === 0) {
          this.loadResume();
        }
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
      skill.formatedYearsOfExperience = result || '0 yrs 0 months'; 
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
    if (years < 1) {
      const months = Math.round(years * 12);
      return `${months} months`;
    }
    if (Number.isInteger(years)) {
      return `${years} yrs`;
    }
    return `${years.toFixed(1)} yrs`;
  }
  onStatusChange(sel: any): void {
    const v = this.extractValue(sel);
    const interviewStatus = v === 'all' ? [] : [v];    
    if (this.isValidFilterValue(v)) {
      this.setFilterAndReload({ 
        interviewStatus,
        pageOffSet: 1 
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
      interviewRound = [];
      IsSpecialRound = true;
    } else {
      interviewRound = [v];
      IsSpecialRound = false;
    }
    if (this.isValidFilterValue(v)) {
      this.setFilterAndReload({ 
        interviewRound, 
        IsSpecialRound,
        pageOffSet: 1 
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
    if (this.isValidFilterValue(v)) {
      this.setFilterAndReload({ 
        interviewType,
        pageOffSet: 1 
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
  get currentStatusOption(): any {
    const currentValue = this.filterForm.get('interviewStatus')?.value;
    if (!currentValue || currentValue.length === 0) {
      return this.statusOptions[0]; 
    }
    return this.statusOptions.find(option => option.value === currentValue[0]) || this.statusOptions[0];
  }
  get currentRoundOption(): any {
    const currentValue = this.filterForm.get('interviewRound')?.value;
    if (!currentValue || currentValue.length === 0) {
      return this.roundOptions[0]; 
    }
    return this.roundOptions.find(option => option.value === currentValue[0]) || this.roundOptions[0];
  }
  get currentInterviewTypeOption(): any {
    const currentValue = this.filterForm.get('interviewType')?.value;
    if (!currentValue || currentValue.length === 0) {
      return this.interviewTypeOptions[0]; 
    }
    return this.interviewTypeOptions.find(option => option.value === currentValue[0]) || this.interviewTypeOptions[0];
  }
  onSortByChange(sel: any): void {
    const v = this.extractValue(sel); 
    if (this.isValidFilterValue(v)) {
      this.currentSortOption = this.sortOptions.find(o => o.value === v) ?? this.sortOptions[0];
      this.setFilterAndReload({ 
        sortBy: v,
        pageOffSet: 1 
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
  get currentSortOptionValue(): any {
    const currentValue = this.filterForm.get('sortBy')?.value;
    return this.sortOptions.find(option => option.value === currentValue) || this.sortOptions[0];
  }
  get searchParameterControl(): FormControl {
    return this.filterForm.get('searchParameter') as FormControl;
  }
  formatStatusDisplayName(status: string | null | undefined): string {
    if (!status) return 'N/A';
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
    if (statusMap[status]) {
      return statusMap[status];
    }
    return status.replace(/([A-Z])/g, ' $1').trim();
  }
  getRoundDisplayName(currentRound: number | null | undefined, isSpecialRound?: boolean): string {
    if (currentRound === null || currentRound === undefined) return 'N/A';
    if (isSpecialRound) {
      return 'Special Round';
    }
    if (currentRound === 0) {
      return 'Applied';
    }
    return currentRound.toString();
  }
  private extractValue(sel: any) {
    if (sel && typeof sel === 'object') {
      if (sel.value !== undefined) {
        if (sel.value && typeof sel.value === 'object' && sel.value.value !== undefined) {
          return sel.value.value;
        }
        return sel.value;
      }
      if (sel.target && sel.target.value !== undefined) {
        return sel.target.value;
      }
      if (sel.label && sel.value !== undefined) {
        return sel.value;
      }
    }
    return sel;
  }
  private setFilterAndReload(patch: Partial<any>) {
    this.currentPage = 1;
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    this.filterForm.patchValue({ pageOffSet: 1, ...patch });
    if (currentInterviewSearch) {
      this.filterForm.patchValue({ interviewSearch: currentInterviewSearch });
    }
    this.ensureFormValidity();
    try {
      localStorage.setItem('job-interviews-filter', JSON.stringify(this.filterForm.value));
    } catch { }
    this.loadInterviews();
  }
  private ensureFormValidity(): void {
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    if (currentInterviewSearch === null || currentInterviewSearch === undefined) {
      const fallbackValue = this.filterForm.get('searchParameter')?.value || '';
      this.filterForm.patchValue({ 
        interviewSearch: fallbackValue
      });
    }
  }
  private cleanFormDataForAPI(formData: any): any {
    const cleaned = { ...formData };
    if (cleaned.interviewStatus && Array.isArray(cleaned.interviewStatus)) {
      cleaned.interviewStatus = cleaned.interviewStatus.filter((item: any) => 
        item !== null && item !== undefined && item !== ''
      ).map((item: any) => this.extractPrimitiveValue(item));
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
    if (cleaned.interviewSearch === null || cleaned.interviewSearch === undefined) {
      cleaned.interviewSearch = '';
    }
    if (typeof cleaned.sortBy === 'object' && cleaned.sortBy !== null) {
      cleaned.sortBy = cleaned.sortBy.value !== undefined ? cleaned.sortBy.value : false;
    }
    this.validateCleanedData(cleaned);
    return cleaned;
  }
  private isValidFilterValue(value: any): boolean {
    if (value === null || value === undefined) {
      return false;
    }
    if (value === 'all') {
      return true;
    }
    if (typeof value === 'number') {
      return true;
    }
    if (typeof value === 'string') {
      return value.trim() !== '';
    }
    if (typeof value === 'boolean') {
      return true;
    }
    if (value === 99) {
      return true;
    }
    return false;
  }
  private validateCleanedData(cleanedData: any): void {
    const issues: string[] = [];
    if (cleanedData.interviewStatus && Array.isArray(cleanedData.interviewStatus)) {
      cleanedData.interviewStatus.forEach((item: any, index: number) => {
        if (typeof item === 'object' && item !== null) {
          issues.push(`interviewStatus[${index}] is an object: ${JSON.stringify(item)}`);
        }
      });
    }
    if (cleanedData.interviewRound && Array.isArray(cleanedData.interviewRound)) {
      cleanedData.interviewRound.forEach((item: any, index: number) => {
        if (typeof item === 'object' && item !== null) {
          issues.push(`interviewRound[${index}] is an object: ${JSON.stringify(item)}`);
        }
      });
    }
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
    if (item && typeof item === 'object' && item.value !== undefined) {
      return item.value;
    }
    if (item === null || item === undefined || typeof item !== 'object') {
      return item;
    }
    return null;
  }
  onBack() {
    window.history.back();
  }
  getSkillName(skill: any): string {
    if (skill.skillName && skill.skillName.trim() !== '') {
      return skill.skillName;
    }
    return 'N/A';
  }
}
