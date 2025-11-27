import { Component, HostListener, OnInit, ChangeDetectorRef } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserData, UserEmployment, UserJobPreferences, UserEducation, UserWorkPermit, UserLocationPreference, CandidatePayload } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { ActivatedRoute, Router } from '@angular/router';
import { PostJobService } from '../job-post/post-job.service';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectMasterData } from "../../../core/store/master-data/master-data.selectors";
import { CommonService } from '../../../shared/services/common.service';
import { UserService } from '../../../shared/services/user.service';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TimezoneService } from '../../../shared/services/timezone.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { InterviewerService } from '../../interviewer/interviewer.service';
import { FreelancerInterviewService } from '../../../shared/services/freelancer-interview.service';
import { CompanyService } from '../services/company.service';
@Component({
  selector: 'hb-interviewer-profile',
  templateUrl: './interviewer-profile.component.html',
  styleUrl: './interviewer-profile.component.scss'
})
export class InterviewerProfileComponent implements OnInit {
  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = [ 'html', 'css', 'java', 'angular' ];
  user!: UserData;
  userDetails: any;
  userSkills!: any
  userEmployments!: UserEmployment[];
  currentCompanies!: Array<UserEmployment>;
  userJobPreferences!: any[] | null;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  candidatePayload!: CandidatePayload;
  basicDetailsForm: any;
  showBasicDetailsModal = false;
  receivedUserId: any
  loginData: any;
  filterForm: FormGroup = new FormGroup({})
  checkboxValue: any
  interviewRounds: any[] = []
  Math = Math;
  activeTab: string = 'details';
  overallRating: number = 0;
  totalReviews: number = 0;
  feedbackMessage: string = '';
  CodingTestPopup: boolean = false;
  parsedCodingFeedback: any[] = [];
  currentTestIndex: number = 0;
  codingTestViolationData: any = {};
  get roundedOverallRating(): number {
    if (!this.overallRating || this.overallRating === 0) {
      return 0;
    }
    return Math.round(this.overallRating);
  }
  get hintChipTitle(): string {
    if (this.overallRating >= 4.5) return 'Brilliant Performance !';
    if (this.overallRating >= 4.0) return 'Excellent Performance !';
    if (this.overallRating >= 3.5) return 'Good Performance !';
    if (this.overallRating >= 3.0) return 'Average Performance';
    if (this.overallRating > 0) return 'Keep Improving';
    return 'No Ratings Yet';
  }
  get selectedFeedbackSortByOption(): any {
    return this.feedbackSortByOption.find(o => o.value === this.selectedFeedbackSortBy) || this.feedbackSortByOption[ 0 ];
  }
  ratingsBreakdown = [
    { stars: 5, count: 0 },
    { stars: 4, count: 0 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ];
  feedbacks: any[] = [];
  currentFeedbackPage: number = 1;
  totalFeedbackPages: number = 1;
  pageSize: number = 10;
  feedbackSortByOption = [
    { name: 'Ascending by date', value: 'asc' },
    { name: 'Descending by date', value: 'desc' },
  ];
  selectedFeedbackSortBy: string = 'desc';
  userCertifications: any[] = [];
  serviceCharge: number = 0;
  userImageUrl: any;
  validImage = false;
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };
  pdfUrl!: any;
  pdf: any;
  resumeFileName: string = '';
  resumeFileSize: string | null = null;
  lastUpdatedDate: Date | null = null;
  interviewTypeList: any = []
  interviewStatusList = [
    { label: 'All', value: 'all' },
    { label: 'Shortlisted', value: 'AppShortlisted' },
    { label: 'Not Shortlisted', value: 'AppNotShortlisted' },
    { label: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
    { label: 'Cancelled By Interviewer', value: 'CancelledByInterviewer' },
    { label: 'Cancelled By Company', value: 'CancelledByCompany' },
    { label: 'Interview Scheduled', value: 'InterviewScheduled' },
    { label: 'Interview Completed', value: 'InterviewCompleted' },
    { label: 'Feedback Pending', value: 'FeedbackPending' },
    { label: 'Pending', value: 'Pending' },
    { label: 'Email Sent', value: 'EmailSent' },
    { label: 'Selected', value: 'Selected' },
    { label: 'Rejected', value: 'Rejected' },
    { label: 'On Hold', value: 'OnHold' },
    { label: 'Final Review', value: 'FinalReview' },
    { label: 'No Show', value: 'NoShow' },
  ]
  private validateDropdownArrays(): void {
    if (!this.interviewStatusList || this.interviewStatusList.length === 0) {
      this.interviewStatusList = [
        { label: 'All', value: 'all' },
        { label: 'Shortlisted', value: 'AppShortlisted' },
        { label: 'Not Shortlisted', value: 'AppNotShortlisted' },
        { label: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
        { label: 'Cancelled By Interviewer', value: 'CancelledByInterviewer' },
        { label: 'Cancelled By Company', value: 'CancelledByCompany' },
        { label: 'Interview Scheduled', value: 'InterviewScheduled' },
        { label: 'Interview Completed', value: 'InterviewCompleted' },
        { label: 'Feedback Pending', value: 'FeedbackPending' },
        { label: 'Pending', value: 'Pending' },
        { label: 'Email Sent', value: 'EmailSent' },
        { label: 'Selected', value: 'Selected' },
        { label: 'Rejected', value: 'Rejected' },
        { label: 'On Hold', value: 'OnHold' },
        { label: 'Final Review', value: 'FinalReview' },
        { label: 'No Show', value: 'NoShow' },
      ];
    }
    if (!this.interviewRounds || this.interviewRounds.length === 0) {
      this.interviewRounds = this.generateArray();
    }
    if (!this.interviewTypeList || this.interviewTypeList.length === 0) {
      this.interviewTypeList = [
        { label: 'All', value: 'all' },
        { label: 'Bot', value: 1 },
        { label: 'Virtual', value: 2 },
        { label: 'Phone', value: 3 },
        { label: 'Coding Test', value: 4 }
      ];
    }
    if (!this.sortByList || this.sortByList.length === 0) {
      this.sortByList = [
        { label: 'Ascending by date', value: true },
        { label: 'Descending by date', value: false }
      ];
    }
    this.interviewStatusList = this.interviewStatusList.filter((item: any) => item && item.label && item.value !== undefined);
    this.interviewRounds = this.interviewRounds.filter((item: any) => item && item.label && item.value !== undefined);
    this.interviewTypeList = this.interviewTypeList.filter((item: any) => item && item.label && item.value !== undefined);
    this.sortByList = this.sortByList.filter((item: any) => item && item.label && item.value !== undefined);
  }
  isExpiring: {
    isExpiringSoon: boolean,
    daysUntilExpiration: string
  } = {
      isExpiringSoon: false,
      daysUntilExpiration: ''
    };
  masterData: IMasterData = getDefaultMasterData();
  botResultPopup: boolean = false;
  botResultData: any = {};
  isFreelancerContext: boolean = false; // Track if viewing freelancer in superadmin
  
  constructor(private toastService: MessageService, private candidateService: CandidateService,
    private route: ActivatedRoute,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private spinnerService: LoadingSpinnerService,
    private userService: UserService,
    private timezoneService: TimezoneService,
    private availabilityService: AvailabilityService,
    private interviewerService: InterviewerService,
    private freelancerInterviewService: FreelancerInterviewService,
    private companyService: CompanyService,
    private cdr: ChangeDetectorRef) {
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
  ngOnInit(): void {
    this.spinnerService.showLoading();
    this.interviewTypeList = [
      { label: 'All', value: 'all' },
      { label: 'Bot', value: 1 },
      { label: 'Virtual', value: 2 },
      { label: 'Phone', value: 3 },
      { label: 'Coding Test', value: 4 }
    ]
    this.loginData = this.userService.getLoginData();
    // Check if we're in superadmin context viewing a freelancer
    this.isFreelancerContext = this.router.url.includes('/superAdmin/freelancer-profile') || 
                                this.router.url.includes('/superadmin/freelancer-profile');
    this.route.paramMap.subscribe((e: any) => {
      if (e.params) {
        this.receivedUserId = e.params.id
      }
    })
    this.candidateService.getInterviewerDatabyId(this.receivedUserId).subscribe({
      next: (candidatePayload: any) => {
        this.candidatePayload = candidatePayload
        this.user = this.candidatePayload.data.user;
        if (this.user && this.user.isIDVerified === undefined) {
          this.user.isIDVerified = false;
        }
        this.userDetails = this.candidatePayload.data.userDetails;
        this.pdfUrl = candidatePayload.data?.user?.resume;
        this.isExpiring = this.checkExpiringSoon(candidatePayload?.data?.interviewerIDVerification?.idExpirationDate)
        if (candidatePayload.data.user.profilePhoto) {
          this.commonService.getFiles(candidatePayload.data.user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.userImageUrl = url;
                this.validImage = true;
              };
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
        this.userEmployments = this.candidatePayload.data.userEmployments || [];
        const candidateData = this.candidatePayload.data as any;
        const interviewPrefs = candidateData?.interviewPreferences || candidateData?.userJobPreferences;
        this.userJobPreferences = interviewPrefs ? (Array.isArray(interviewPrefs) ? interviewPrefs : [ interviewPrefs ]) : [];
        this.userEducations = this.candidatePayload.data.userEducations || [];
        this.userSkills = this.candidatePayload.data.userSkills;
        this.user.regDate = this.user.createdDate;
        this.user.timezone = this.timezoneService.getTimezoneOffsetByCountryId(this.user.countryID);
        this.fetchAllInterviews();
        this.loadInterviewerRating();
        this.loadUserCertificates();
        this.loadAllFeedbacks();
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
    this.buildForm();
    this.loadServiceCharge();
    this.filterForm.patchValue({
      interviewSearch: this.filterForm.get('searchParameter')?.value || ''
    });
    this.searchParameterControl.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged()
    ).subscribe((term: string) => {
      this.filterForm.patchValue({
        searchParameter: term?.trim() || '',
        interviewSearch: term?.trim() || '',
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    });
    this.interviewRounds = this.generateArray()
    this.validateDropdownArrays();
    this.store.select(selectMasterData).subscribe(masterData => {
      this.interviewTypeList = [
        { label: 'All', value: 'all' },
        { label: 'Bot', value: 1 },
        { label: 'Virtual', value: 2 },
        { label: 'Phone', value: 3 },
        { label: 'Coding Test', value: 4 }
      ];
      if (masterData && masterData.interviewTypes && masterData.interviewTypes.length > 0) {
        this.interviewTypeList = [
          { label: 'All', value: 'all' },
          ...masterData.interviewTypes.map((type: any) => ({
            label: type.interviewTypeName || type.name || 'Unknown',
            value: type.interviewTypeID || type.id || type.value || 'unknown'
          }))
        ];
      } else {
        this.interviewTypeList = [
          { label: 'All', value: 'all' },
          { label: 'Bot', value: 1 },
          { label: 'Virtual', value: 2 },
          { label: 'Phone', value: 3 },
          { label: 'Coding Test', value: 4 }
        ];
      }
      this.validateDropdownArrays();
    });
  }
  generateArray() {
    let array = [
      { label: 'All', value: 'all' },
      { label: 'Round 0', value: 0 },
      { label: 'Round 1', value: 1 },
      { label: 'Round 2', value: 2 },
      { label: 'Round 3', value: 3 },
      { label: 'Round 4', value: 4 },
      { label: 'Round 5', value: 5 },
      { label: 'Special Round', value: 99 }
    ];
    return array;
  }
  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [ 1 ],
      pageSize: [ 10 ],
      interviewStatus: [ null ],
      interviewType: [ null ],
      interviewRound: [ null ],
      IsSpecialRound: [ false ],
      sortBy: [ false ],
      searchParameter: [ null ],
      interviewSearch: [ '' ],
      jobPostID: [ null ],
      companyID: [ this.loginData?.companyID || null ]
    })
  }
  @HostListener('window:resize', [ '$event' ])
  onResize(event: any) {
    this.isScreenSizeGreaterThan500 = event.target.innerWidth > 500;
  }
  private setupBasicDetailsForm(): void {
    this.basicDetailsForm = new FormGroup({
      userID: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      phone: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      userProfileID: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      detailID: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      gender: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      maritalStatus: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      dateOfBirth: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      language: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      address: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      stateID: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      cityID: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      postalCode: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      professionalSummary: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
      executiveSummary: new FormControl('', [ Validators.required, Validators.minLength(4) ]),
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
  paginationArray: any[] = []
  interviewsList: any = []
  totalRecords: number = 0;
  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]
  sortBy: boolean = false
  sortByList = [
    { label: 'Ascending by date', value: true },
    { label: 'Descending by date', value: false }
  ]
  get currentSortOption(): any {
    return this.sortByList.find(o => o.value === this.sortBy) || this.sortByList[ 0 ];
  }
  getInterviewTypeDisplayName(interviewTypeId: number | null | undefined): string {
    if (!interviewTypeId) return 'N/A';
    switch (interviewTypeId) {
      case 1:
        return 'Bot';
      case 2:
        return 'Virtual';
      case 3:
        return 'Phone';
      case 4:
        return 'Coding Test';
      default:
        return 'N/A';
    }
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
  formatStatusDisplayName(status: string | null | undefined): string {
    if (!status) return 'N/A';
    const statusMap: { [ key: string ]: string } = {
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
      'AppNotShortlisted': 'Not Shortlisted',
      'OnHold': 'On Hold',
      'Rejected': 'Rejected',
      'Selected': 'Selected',
      'EmailSent': 'Email Sent',
      'Pending': 'Pending',
      'Rescheduled': 'Rescheduled'
    };
    if (statusMap[ status ]) {
      return statusMap[ status ];
    }
    return status.replace(/([A-Z])/g, ' $1').trim();
  }
  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }
  fetchAllInterviews() {
    this.spinnerService.showLoading()
    this.ensureFormValidity();
    let formObject = { ...this.filterForm.value }
    formObject.interviewType = this.cleanFilterArray(formObject.interviewType);
    formObject.interviewRound = this.cleanFilterArray(formObject.interviewRound);
    formObject.interviewStatus = this.cleanFilterArray(formObject.interviewStatus);
    formObject.userID = this.receivedUserId
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    const searchParameter = this.filterForm.value.searchParameter || '';
    const interviewSearch = (currentInterviewSearch !== null && currentInterviewSearch !== undefined) ? currentInterviewSearch : (searchParameter || '');
    formObject.interviewSearch = interviewSearch;
    if (this.loginData && this.loginData.companyID) {
      formObject.companyID = this.loginData.companyID
    }
    if (typeof formObject.sortBy === 'object' && formObject.sortBy !== null) {
      formObject.sortBy = formObject.sortBy.value !== undefined ? formObject.sortBy.value : false;
    }
    this.service.getInterviews(formObject).subscribe({
      next: (data: any) => {
        this.paginationArray = []
        let allInterviews = data.data.interviewSearchData;
        this.interviewsList = allInterviews.map((interviewData: any) => {
          let formData = { ...interviewData }
          let utcTime = this.availabilityService.convertToUtc({ date: formData?.inteviewDate, time: formData?.startTime })
          formData.localDate = utcTime.date
          formData.localTime = utcTime.time
          return formData
        });
        this.totalRecords = data.data.totalRecords || 0;
        this.paginationArray = [];
        const totalPages = data.data.totalPages || 1;
        for (let i = 1; i <= totalPages; i++) {
          this.paginationArray.push(i);
        }
        this.interviewsList.forEach((interview: any, index: number) => {
        });
        this.spinnerService.hideLoading()
      },
      error: (err: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Interviews',
          detail: 'Error loading interviews. Please try again.',
          life: 3000
        });
      }
    })
  }
  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset()
  }
  redirectTo(data: any) {
    this.router.navigateByUrl(`company/interviewer-profile/${data.userID}`)
  }
  redirectToCandidate(data: any) {
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${data.candidateID}?activeTab=0`)
  }
  redirectToJob(data: any) {
    this.router.navigateByUrl(`company/jobs/view-jobs/${data.jobPostID}?activeTab=0`)
  }
  getColor(text: string): string {
    switch (text) {
      case 'Scheduled':
        return '#22BD52';
      case 'Cancel':
        return '#E0656B';
      case 'Reject':
        return '#E0656B';
      case 'Not Shortlisted':
        return '#0465CB';
      case 'Re-Scheduled':
        return '#0465CB';
      default:
        return '#22BD52';
    }
  }
  back() {
    window.history.back()
  }
  isDummyPhoto(photoUrl: string): boolean {
    return photoUrl === this.images.dummy || !photoUrl || photoUrl === 'null' || photoUrl === 'undefined';
  }
  getAvatarColor(data: any): string {
    const colors = [ '#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8' ];
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[ index ];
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
      case 'oh hold':
        return 'status-hold';
      default:
        return 'status-default';
    }
  }
  getStatusDisplayName(status: string): string {
    return status || 'N/A';
  }
  onStatusChange(selected: any): void {
    const v = this.extractValue(selected);
    const interviewStatus = v === 'all' ? [] : [ v ];
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        interviewStatus: interviewStatus,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid status value selected',
        life: 3000
      });
    }
  }
  onRoundChange(selected: any): void {
    const v = this.extractValue(selected);
    let interviewRound: any[] = [];
    let IsSpecialRound = false;
    if (v === 'all') {
      interviewRound = [];
      IsSpecialRound = false;
    } else if (v === 99) {
      interviewRound = [];
      IsSpecialRound = true;
    } else {
      interviewRound = [ v ];
      IsSpecialRound = false;
    }
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        interviewRound: interviewRound,
        IsSpecialRound: IsSpecialRound,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid round value selected',
        life: 3000
      });
    }
  }
  onInterviewTypeChange(selected: any): void {
    const v = this.extractValue(selected);
    const interviewType = v === 'all' ? [] : [ v ];
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        interviewType: interviewType,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid interview type value selected',
        life: 3000
      });
    }
  }
  onSortByChange(selected: any): void {
    const v = this.extractValue(selected);
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        sortBy: v,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid sort value selected',
        life: 3000
      });
    }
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
  private ensureFormValidity(): void {
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    if (currentInterviewSearch === null || currentInterviewSearch === undefined) {
      const fallbackValue = this.filterForm.get('searchParameter')?.value || '';
      this.filterForm.patchValue({
        interviewSearch: fallbackValue
      });
    }
  }
  private cleanFilterArray(value: any): any[] {
    if (!value || value === '' || value === null) {
      return [];
    }
    if (Array.isArray(value)) {
      return value
        .filter((item: any) => item !== null && item !== undefined && item !== '')
        .map((item: any) => this.extractPrimitiveValue(item))
        .filter((item: any) => item !== null);
    }
    const cleanedValue = this.extractPrimitiveValue(value);
    return cleanedValue !== null ? [ cleanedValue ] : [];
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
  getFormattedTimezone(timezoneOffset: string | undefined | null): string {
    return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
  }
  get searchParameterControl(): FormControl {
    return this.filterForm.get('searchParameter') as FormControl;
  }
  onBack() {
    window.history.back();
  }
  setActiveTab(tab: string) {
    this.activeTab = tab;
    if (tab === 'feedbacks') {
      this.loadAllFeedbacks();
    } else if (tab === 'interviews') {
      this.fetchAllInterviews();
    }
  }
  loadInterviewerRating(): void {
    if (!this.receivedUserId) {
      return;
    }
    const payload = {
      userID: this.receivedUserId,
      pageOffSet: 1,
      pageSize: 1,
      sortBy: 'desc'
    };
    this.interviewerService.getinterviewerrating(payload).subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          const data = response.data;
          this.overallRating = data.averageRating || 0;
          this.totalReviews = data.totalCount || 0;
          this.updateFeedbackMessage();
          if (data.ratingsBreakdown && Array.isArray(data.ratingsBreakdown)) {
            this.ratingsBreakdown = data.ratingsBreakdown.map((item: any) => ({
              stars: item.stars || item.rating,
              count: item.count || item.total || 0
            }));
          } else {
            this.ratingsBreakdown = [
              { stars: 5, count: 0 },
              { stars: 4, count: 0 },
              { stars: 3, count: 0 },
              { stars: 2, count: 0 },
              { stars: 1, count: 0 },
            ];
          }
        }
      },
      error: (error: any) => {
        console.error('Error loading interviewer rating:', error);
      }
    });
  }
  updateFeedbackMessage(): void {
    if (this.totalReviews === 0) {
      this.feedbackMessage = 'No ratings yet. Start conducting interviews to receive feedback.';
    } else if (this.overallRating >= 4.5) {
      this.feedbackMessage = 'Brilliant Performance! Recruiters are liking your interview skills. Keep it up.';
    } else if (this.overallRating >= 4.0) {
      this.feedbackMessage = 'Excellent Performance! You are doing great. Continue the good work.';
    } else if (this.overallRating >= 3.5) {
      this.feedbackMessage = 'Good Performance! Keep improving your interview skills.';
    } else if (this.overallRating >= 3.0) {
      this.feedbackMessage = 'Average Performance. There is room for improvement.';
    } else {
      this.feedbackMessage = 'Keep working on your interview skills. Practice makes perfect.';
    }
  }
  loadAllFeedbacks(): void {
    if (!this.receivedUserId) {
      return;
    }
    const payload = {
      userID: this.receivedUserId,
      pageOffSet: this.currentFeedbackPage,
      pageSize: this.pageSize,
      sortBy: this.selectedFeedbackSortBy === 'asc' ? 'asc' : 'desc'
    };
    this.spinnerService.showLoading();
    this.interviewerService.getinterviewerrating(payload).subscribe({
      next: (response: any) => {
        this.spinnerService.hideLoading();
        if (response.success && response.data) {
          this.processFeedbackData(response.data);
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        console.error('Error loading feedbacks:', error);
      }
    });
  }
  processFeedbackData(data: any): void {
    let feedbacksArray: any[] = [];
    if (data.ratings && Array.isArray(data.ratings)) {
      feedbacksArray = data.ratings;
    }
    else if (Array.isArray(data)) {
      feedbacksArray = data;
    }
    else if (Array.isArray(data.feedbacks)) {
      feedbacksArray = data.feedbacks;
    }
    else if (data.feedbackList && Array.isArray(data.feedbackList)) {
      feedbacksArray = data.feedbackList;
    }
    else if (data.interviewRatings && Array.isArray(data.interviewRatings)) {
      feedbacksArray = data.interviewRatings;
    }
    this.feedbacks = feedbacksArray.map((feedback: any) => {
      const rawDate = feedback.createdDate || feedback.date || feedback.modifiedDate;
      return {
        id: feedback.interviewerRatingID || feedback.id || feedback.feedbackID,
        name: feedback.companyUserName || feedback.name || feedback.candidateName || feedback.companyUserID?.toString() || 'Anonymous',
        company: feedback.companyName || feedback.company || 'Unknown',
        rating: feedback.rating || feedback.overallRating || 0,
        date: this.formatFeedbackDate(rawDate),
        content: feedback.feedbackDescription || feedback.content || feedback.personalityFeedback || feedback.feedback || 'No feedback provided.'
      };
    });
    this.totalFeedbackPages = data.totalPages || Math.ceil((data.totalCount || data.totalRecords || this.feedbacks.length) / this.pageSize) || 1;
    if (data.averageRating !== undefined && data.averageRating !== null) {
      this.overallRating = data.averageRating;
    }
    this.totalReviews = data.totalCount || data.totalRecords || this.feedbacks.length;
    if (data.ratingsBreakdown && Array.isArray(data.ratingsBreakdown)) {
      this.ratingsBreakdown = data.ratingsBreakdown.map((item: any) => ({
        stars: item.stars || item.rating,
        count: item.count || item.total || 0
      }));
    } else if (feedbacksArray.length > 0) {
      this.calculateRatingsBreakdown();
    }
  }
  formatFeedbackDate(dateString: string | Date): string {
    if (!dateString) return 'N/A';
    try {
      const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
      const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
      return new Intl.DateTimeFormat('en-US', options).format(date);
    } catch {
      return 'N/A';
    }
  }
  calculateRatingsBreakdown(): void {
    this.ratingsBreakdown = [
      { stars: 5, count: 0 },
      { stars: 4, count: 0 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ];
    this.feedbacks.forEach(feedback => {
      const rating = Math.round(feedback.rating || 0);
      if (rating >= 1 && rating <= 5) {
        const breakdown = this.ratingsBreakdown.find(r => r.stars === rating);
        if (breakdown) {
          breakdown.count++;
        }
      }
    });
  }
  onFeedbackPageChange(page: number): void {
    this.currentFeedbackPage = page;
    this.loadAllFeedbacks();
  }
  onChangeFeedbackSortBy(value: any): void {
    const sortValue = value?.value || value || 'desc';
    this.selectedFeedbackSortBy = sortValue;
    this.currentFeedbackPage = 1;
    this.loadAllFeedbacks();
  }
  onViewAllFeedbacks(): void {
    this.setActiveTab('feedbacks');
  }
  showFeedbackModal = false;
  feedbackRating = 0;
  hoverRating = 0;
  feedbackDescription = '';
  openFeedbackModal(): void {
    this.feedbackRating = 0;
    this.hoverRating = 0;
    this.feedbackDescription = '';
    this.showFeedbackModal = true;
  }
  closeFeedbackModal(): void {
    this.showFeedbackModal = false;
    this.feedbackRating = 0;
    this.hoverRating = 0;
    this.feedbackDescription = '';
  }
  setRating(rating: number): void {
    this.feedbackRating = rating;
  }
  submitFeedback(): void {
    if (this.feedbackRating === 0) {
      this.spinnerService.showLoading();
      setTimeout(() => {
        this.spinnerService.hideLoading();
      }, 100);
      return;
    }
    const payload = {
      interviewerRatingID: 0,
      interviewerID: this.receivedUserId,
      companyUserID: this.loginData.userID,
      feedbackDescription: this.feedbackDescription || '',
      rating: this.feedbackRating,
      createdDate: new Date().toISOString(),
      modifiedDate: new Date().toISOString()
    };
    this.spinnerService.showLoading();
    this.commonService.setInterviewerRating(payload).subscribe({
      next: (response: any) => {
        this.spinnerService.hideLoading();
        this.closeFeedbackModal();
        this.loadInterviewerRating();
        this.loadAllFeedbacks();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Feedback submitted successfully',
          life: 2500
        });
      },
      error: (err: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to submit feedback. Please try again.',
          life: 2500
        });
      }
    });
  }
  calculateProfileCompletion(): number {
    let completion = 0;
    const totalFields = 8;
    if (this.user?.firstName) completion++;
    if (this.user?.lastname) completion++;
    if (this.user?.email) completion++;
    if (this.user?.mobile) completion++;
    if (this.userDetails?.address) completion++;
    if (this.userDetails?.overallExperience) completion++;
    if (this.userSkills?.length > 0) completion++;
    if (this.userEmployments?.length > 0) completion++;
    return Math.round((completion / totalFields) * 100);
  }
  activeSection: string = 'interview-preference';
  onScroll(event: any) {
    const scrollTop = event.target.scrollTop;
    const sections = [ 'interview-preference', 'resume-update', 'education', 'work-experience', 'skills', 'certifications' ];
    for (let section of sections) {
      const element = document.getElementById(section);
      if (element) {
        const rect = element.getBoundingClientRect();
        if (rect.top <= 100 && rect.bottom >= 100) {
          this.activeSection = section;
          break;
        }
      }
    }
  }
  getResumeFileName(): string {
    if (this.resumeFileName) {
      return this.resumeFileName;
    }
    if (this.pdfUrl) {
      const parts = this.pdfUrl.split('/');
      const fileName = parts[ parts.length - 1 ]?.split('?')[ 0 ] || 'Resume.pdf';
      return decodeURIComponent(fileName);
    }
    return 'Resume.pdf';
  }
  getResumeFileSize(): string {
    if (this.resumeFileSize) {
      return this.resumeFileSize;
    }
    return '1.2 MB';
  }
  getResumeLastUpdatedDate(): string | Date | null {
    if (this.lastUpdatedDate) {
      return this.lastUpdatedDate;
    }
    if (this.userDetails?.modifiedDate) {
      return this.userDetails.modifiedDate;
    }
    if (this.user?.modifiedDate) {
      return this.user.modifiedDate;
    }
    return null;
  }
  getDaysAgo(dateString: string | Date | null): number {
    if (!dateString) return 0;
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }
  viewResume() {
    if (!this.pdfUrl) return;
    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        this.pdf = url;
        window.open(this.pdf, '_blank');
      }, error: (err: Error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to view resume.',
        });
      }
    })
  }
  loadUserCertificates(): void {
    if (this.receivedUserId) {
      this.commonService.getUserCertificates(this.receivedUserId).subscribe({
        next: (response: any) => {
          if (response.success && response.data) {
            this.userCertifications = response.data;
          }
        },
        error: () => { }
      });
    }
  }
  getFaviconUrl(credentialUrl: string): string {
    if (!credentialUrl) return '';
    try {
      const url = new URL(credentialUrl);
      const hostname = url.hostname.toLowerCase();
      return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
    } catch {
      return '';
    }
  }
  onFaviconLoad(event: Event, credentialUrl: string, logoCircleEl: HTMLElement): void {
    if (logoCircleEl) {
      logoCircleEl.style.backgroundColor = this.getBrandColor(credentialUrl);
    }
  }
  onFaviconError(event: Event, credentialUrl: string): void {
  }
  getLogoText(credentialUrl: string): string {
    if (!credentialUrl) return 'C';
    try {
      const host = new URL(credentialUrl).hostname.replace('www.', '');
      return (host[ 0 ] || 'C').toUpperCase();
    } catch {
      return 'C';
    }
  }
  getBrandColor(credentialUrl: string): string {
    if (!credentialUrl) return '#3B82F6';
    try {
      const host = new URL(credentialUrl).hostname.toLowerCase();
      if (host.includes('google')) return '#34A853';
      if (host.includes('microsoft')) return '#2F2F2F';
      if (host.includes('aws') || host.includes('amazon')) return '#FF9900';
      if (host.includes('udemy')) return '#A435F0';
      if (host.includes('coursera')) return '#0056D2';
      if (host.includes('linkedin')) return '#0A66C2';
      return '#3B82F6';
    } catch {
      return '#3B82F6';
    }
  }
  formatIssueDate(date: string | Date): string {
    if (!date) return '';
    try {
      const d = typeof date === 'string' ? new Date(date) : date;
      const options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };
      return `Issued ${new Intl.DateTimeFormat('en-US', options).format(d)}`;
    } catch {
      return '';
    }
  }
  downloadCertificate(mediaURL: string): void {
    if (!mediaURL) return;
    this.commonService.getFiles(mediaURL).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'certificate';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to download certificate.' });
      }
    });
  }
  getCurrencyDisplayName(currencyValue: any): string {
    if (!currencyValue) return '';
    const currencyList: any[] = [
      { name: '$ Dollar', symbol: '$', value: "1" },
    ];
    let curr: any = currencyList?.find((e: any) => e.value == currencyValue || e.value == String(currencyValue));
    return curr?.name || '';
  }
  formatSkillExperienceDecimal(skill: any): string {
    if (!skill) {
      return '0.0 yrs';
    }
    let years = 0;
    let months = 0;
    if (skill?.monthsOfExperience !== undefined && skill?.monthsOfExperience !== null) {
      years = Number(skill?.yearsOfExperience || 0);
      months = Number(skill?.monthsOfExperience || 0);
    } else if (typeof skill?.totalMonths === 'number') {
      years = Math.floor(skill.totalMonths / 12);
      months = skill.totalMonths % 12;
    } else if (typeof skill?.yearsOfExperience === 'number') {
      const totalMonths = Number(skill.yearsOfExperience || 0);
      years = Math.floor(totalMonths / 12);
      months = totalMonths % 12;
    }
    const decimal = years + months / 12;
    const rounded = (Math.round(decimal * 10) / 10).toFixed(1);
    return `${rounded} yrs`;
  }
  getInitials(name: string): string {
    if (!name) return '';
    const names = name.split(' ');
    if (names.length >= 2) {
      return (names[ 0 ].charAt(0) + names[ 1 ].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }
  loadServiceCharge(): void {
    this.commonService.getservicechargeforinterview().subscribe({
      next: (res: any) => {
        this.serviceCharge = Math.floor(res.data);
      },
      error: (err: Error) => {
      }
    });
  }

  isBotInterviewType(interviewType: any): boolean {
    return interviewType === 1 || interviewType?.toString() === '1';
  }

  isCodingInterviewType(interviewType: any): boolean {
    return interviewType === 4 || interviewType?.toString() === '4';
  }

  isInterviewCompleted(status: string): boolean {
    const completedStatuses = [
      'InterviewCompleted',
      'FeedbackPending',
      'Selected',
      'Rejected',
      'OnHold',
      'DecisionPending',
      'FinalReview',
      'ActionNeeded',
      'Shortlisted'
    ];
    return completedStatuses.includes(status);
  }

  hasBotInterviewResults(status: string): boolean {
    // Check if interview status indicates it might have results
    // For bot interviews, if status is not just "InterviewScheduled" or similar pending status,
    // it likely has results. Also show if status is "InterviewCompleted" or contains "Passed/Failed"
    if (!status) return false;
    
    const statusLower = status.toLowerCase();
    const hasResultsStatuses = [
      'interviewcompleted',
      'passed',
      'failed',
      'ebotinterviewpassed',
      'ebotinterviewfailed'
    ];
    
    // Check if status contains any of these keywords
    return hasResultsStatuses.some(s => statusLower.includes(s));
  }

  viewBotInterviewDetails(interviewScheduleID: number): void {
    if (!interviewScheduleID) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Interview schedule ID is not available.'
      });
      return;
    }
    this.spinnerService.showLoading();
    this.freelancerInterviewService.getBotInterviewDetails(interviewScheduleID).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading();
        if (res.success && res.data) {
          this.botResultPopup = true;
          this.botResultData = res.data;
        } else {
          this.toastService.add({
            summary: 'Error',
            severity: 'error',
            detail: 'Failed to load bot interview details.'
          });
        }
      },
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: this.userService.getErrorMassage() || 'Failed to load bot interview details.'
        });
      }
    });
  }

  viewCodingTestResults(interviewScheduleID: number): void {
    if (!interviewScheduleID) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Interview schedule ID is not available.'
      });
      return;
    }
    this.spinnerService.showLoading();
    this.companyService.getCodingTestResults(interviewScheduleID).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading();
        if (res.success && res.data && res.data.codingFeedback && res.data.codingFeedback.length > 0) {
          // Parse and display coding feedback
          this.parsedCodingFeedback = res.data.codingFeedback
            .map((entry: any) => {
              if (typeof entry === 'string') {
                try {
                  return JSON.parse(entry);
                } catch {
                  return null;
                }
              }
              return entry;
            })
            .filter((entry: any) => entry);
          
          if (!this.parsedCodingFeedback.length) {
            this.toastService.add({
              summary: 'Error',
              severity: 'error',
              detail: 'Failed to parse coding test results.'
            });
            return;
          }
          
          this.currentTestIndex = 0;
          this.CodingTestPopup = true;
          this.loadCodingTestViolationData(interviewScheduleID);
        } else {
          this.toastService.add({
            summary: 'Information',
            severity: 'info',
            detail: 'No coding test results available yet.'
          });
        }
      },
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: this.userService.getErrorMassage() || 'Failed to load coding test results.'
        });
      }
    });
  }

  loadCodingTestViolationData(interviewScheduleID: number): void {
    if (!interviewScheduleID) {
      this.codingTestViolationData = {};
      return;
    }
    // Use freelancerInterviewService for freelancer interviews, companyService for others
    const service = this.isFreelancerContext 
      ? this.freelancerInterviewService.getBotInterviewDetails(interviewScheduleID)
      : this.companyService.getbotinterviewdetails(interviewScheduleID);
    
    service.subscribe({
      next: (res: any) => {
        this.codingTestViolationData = res.data || {};
      },
      error: (err: Error) => {
        this.codingTestViolationData = {};
      }
    });
  }

  // Coding Test Analysis Methods
  getCodingTestOverallStatus(): string {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 'N/A';
    const totalScore = this.getCodingTestTotalScore();
    const maxScore = this.getCodingTestMaxScore();
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    return percentage >= 50 ? 'Passed' : 'Failed';
  }
  getCodingTestTotalScore(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => sum + (item.score || 0), 0);
  }
  getCodingTestMaxScore(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => sum + (item.totalScore || 0), 0);
  }
  getCodingTestPercentage(): number {
    const totalScore = this.getCodingTestTotalScore();
    const maxScore = this.getCodingTestMaxScore();
    return maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  }
  getCodingTestTotalQuestions(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.length;
  }
  getCodingTestQuestionsAttempted(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.filter((item: any) => item.score !== undefined && item.score !== null).length;
  }
  getCodingTestQuestionsPassed(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.filter((item: any) => {
      const score = item.score || 0;
      const totalScore = item.totalScore || 0;
      return totalScore > 0 && score === totalScore;
    }).length;
  }
  getCodingTestTotalTestCases(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => {
      return sum + (item.testCases?.length || 0);
    }, 0);
  }
  getCodingTestPassedTestCases(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => {
      const passed = (item.testCases || []).filter((tc: any) => tc.passed).length;
      return sum + passed;
    }, 0);
  }
  getCodingTestQuestionBreakdown(): any[] {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return [];
    return this.parsedCodingFeedback.map((item: any, index: number) => {
      const testCases = item.testCases || [];
      const passedTestCases = testCases.filter((tc: any) => tc.passed).length;
      const totalTestCases = testCases.length;
      return {
        questionNumber: index + 1,
        title: item.title || `Question ${index + 1}`,
        score: item.score || 0,
        totalScore: item.totalScore || 0,
        passedTestCases: passedTestCases,
        totalTestCases: totalTestCases
      };
    });
  }
  getCodingTestQuestionScoreClass(score: number, totalScore: number): string {
    if (totalScore === 0) return '';
    const percentage = (score / totalScore) * 100;
    if (percentage < 50) return 'low-score';
    return '';
  }
  // Coding Test Violation Methods
  getAllCodingTestViolations(): any[] {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return [];
    const allViolations: any[] = [];
    this.parsedCodingFeedback.forEach((feedback: any) => {
      if (feedback.violations && Array.isArray(feedback.violations)) {
        allViolations.push(...feedback.violations);
      }
    });
    return allViolations;
  }
  aggregateCodingTestViolations(): any[] {
    const allViolations = this.getAllCodingTestViolations();
    if (allViolations.length === 0) return [];
    const violationMap = new Map<string, { count: number; violationType: string; trackingSystem: string }>();
    allViolations.forEach((violation: any) => {
      const violationType = violation.violationType || violation.type;
      const key = violationType;
      if (violationMap.has(key)) {
        violationMap.get(key)!.count++;
      } else {
        violationMap.set(key, {
          count: 1,
          violationType: violationType,
          trackingSystem: violation.trackingSystem || 'eye'
        });
      }
    });
    const thresholds: { [key: string]: number } = {
      'NO_FACE': 5,
      'MultipleFaces': 3,
      'LookingUp': 10,
      'LookingDown': 10,
      'LookingLeft': 10,
      'LookingRight': 10,
      'VOICE_DETECTED': 3,
      'MultipleVoiceDetected': 2,
      'CopyingAttempt': 2,
      'ScreenshotAttempt': 2,
      'TabSwitching': 5,
      'ForbiddenKey': 3
    };
    const violationTypeMap: { [key: string]: string } = {
      'NO_FACE': 'NoFace',
      'MultipleFaces': 'MultipleFaces',
      'LookingUp': 'LookingUp',
      'LookingDown': 'LookingDown',
      'LookingLeft': 'LookingLeft',
      'LookingRight': 'LookingRight',
      'VOICE_DETECTED': 'VoiceDetected',
      'MultipleVoiceDetected': 'MultipleVoiceDetected',
      'CopyingAttempt': 'CopyingAttempt',
      'ScreenshotAttempt': 'ScreenshotAttempt',
      'TabSwitching': 'TabSwitching',
      'ForbiddenKey': 'ForbiddenKey'
    };
    return Array.from(violationMap.entries()).map(([key, data]) => ({
      violation: violationTypeMap[key] || key,
      value: data.count,
      threshold: thresholds[key] || 5,
      trackingSystem: data.trackingSystem
    }));
  }
  hasCodingTestViolations(): boolean {
    const violations = this.getAllCodingTestViolations();
    return violations.length > 0;
  }
  getCodingTestFacialViolations(): any[] {
    const aggregated = this.aggregateCodingTestViolations();
    return aggregated.filter((v: any) =>
      ['NoFace', 'MultipleFaces', 'LookingUp', 'LookingDown', 'LookingLeft', 'LookingRight'].includes(v.violation)
    );
  }
  getCodingTestKeyboardViolations(): any[] {
    const aggregated = this.aggregateCodingTestViolations();
    return aggregated.filter((v: any) =>
      ['CopyingAttempt', 'ScreenshotAttempt', 'TabSwitching', 'ForbiddenKey'].includes(v.violation)
    );
  }
  getCodingTestVoiceViolations(): any[] {
    const aggregated = this.aggregateCodingTestViolations();
    return aggregated.filter((v: any) =>
      ['VoiceDetected', 'MultipleVoiceDetected'].includes(v.violation)
    );
  }
  getCodingTestViolationResult(): string {
    const violations = this.getAllCodingTestViolations();
    if (violations.length === 0) return 'Passed';
    const aggregated = this.aggregateCodingTestViolations();
    const hasFailed = aggregated.some((v: any) => v.value >= v.threshold);
    return hasFailed ? 'Failed' : 'Passed';
  }

  // Helper methods for bot interview results popup
  hasViolations(): boolean {
    return !!(this.botResultData?.botViolationTracking &&
      this.botResultData.botViolationTracking.length > 0);
  }

  getSkillScoreClass(score: number, totalScore: number): string {
    if (totalScore === 0) return '';
    const percentage = (score / totalScore) * 100;
    if (percentage < 50) return 'low-score';
    return '';
  }

  getFacialViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['NoFace', 'MultipleFaces', 'LookingUp', 'LookingDown', 'LookingLeft', 'LookingRight'].includes(violation.violation)
    );
  }

  getKeyboardViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['CopyingAttempt', 'ScreenshotAttempt', 'TabSwitching', 'ForbiddenKey'].includes(violation.violation)
    );
  }

  getVoiceViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['VoiceDetected', 'MultipleVoiceDetected'].includes(violation.violation)
    );
  }

  getViolationLabel(violation: string): string {
    const labels: { [key: string]: string } = {
      'NoFace': 'No face detected',
      'MultipleFaces': 'Multi-face violations',
      'LookingUp': 'Looked up',
      'LookingDown': 'Looked down',
      'LookingLeft': 'Looked left',
      'LookingRight': 'Looked right',
      'VoiceDetected': 'Voice detected',
      'MultipleVoiceDetected': 'Multiple voice detected',
      'CopyingAttempt': 'Copying attempt',
      'ScreenshotAttempt': 'Screenshot attempt',
      'TabSwitching': 'Tab switch detected',
      'ForbiddenKey': 'Forbidden key detected'
    };
    return labels[violation] || violation;
  }

  getProgressBarClass(value: number, threshold: number): string {
    if (threshold === 0) return 'progress-green';
    const percentage = (value / threshold) * 100;
    if (percentage === 0) return 'progress-green';
    if (percentage <= 30) return 'progress-yellow';
    if (percentage <= 70) return 'progress-orange';
    return 'progress-red';
  }

  getViolationProgressPercentage(value: number, threshold: number): number {
    if (threshold === 0) return 0;
    const percentage = (value / threshold) * 100;
    return Math.min(percentage, 100);
  }

  getScoreClass(value: number, threshold: number): string {
    if (threshold === 0) return 'score-green';
    if (value === 0) return 'score-green';
    if (value <= threshold * 0.5) return 'score-yellow';
    if (value <= threshold * 0.8) return 'score-orange';
    return 'score-red';
  }

  // The backend differentiates freelancer interviews by JobPostID == 1 (or configured FreelancerSystemJobPostId)
  // Only freelancer interviews (jobPostID === 1) will use the new endpoint /ScheduleInterview/getcodingtestresults
  // Candidate interviews (jobPostID !== 1) will continue using the old endpoint /CodingTest/getcodingtestresults
  viewCodingInterviewDetails(interviewScheduleID: number, jobPostID?: number): void {
    if (!interviewScheduleID) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Interview schedule ID is not available.'
      });
      return;
    }
    this.spinnerService.showLoading();
    // First get the coding feedback from interview details
    this.service.getInterviews({
      userID: this.receivedUserId,
      interviewScheduleID: interviewScheduleID,
      pageOffSet: 1,
      pageSize: 1
    }).subscribe({
      next: (data: any) => {
        const interview = data.data?.interviewSearchData?.[0];
        // Use jobPostID from parameter if provided, otherwise extract from interview object
        const interviewJobPostID = jobPostID || interview?.jobPostID || interview?.jobId || interview?.jobPostId;
        
        if (interview?.codingFeedback && interview.codingFeedback.length > 0) {
          this.parsedCodingFeedback = interview.codingFeedback
            .map((entry: any) => {
              if (typeof entry === 'string') {
                try {
                  return JSON.parse(entry);
                } catch {
                  return null;
                }
              }
              return entry;
            })
            .filter((entry: any) => entry);
          
          if (this.parsedCodingFeedback.length > 0) {
            this.currentTestIndex = 0;
            this.loadCodingTestViolationData(interviewScheduleID);
            this.CodingTestPopup = true;
            this.spinnerService.hideLoading();
          } else {
            this.spinnerService.hideLoading();
            this.toastService.add({
              summary: 'Information',
              severity: 'info',
              detail: 'No coding test results available.'
            });
          }
        } else {
          // For freelancer coding interviews (jobPostID === 1), use getCodingTestResults API with new endpoint
          // For candidate interviews (jobPostID !== 1), use getCodingTestResults API with old endpoint
          // The service method will automatically select the correct endpoint based on jobPostID
          this.companyService.getCodingTestResults(interviewScheduleID, interviewJobPostID).subscribe({
            next: (res: any) => {
              this.spinnerService.hideLoading();
              console.log('Coding test results response:', JSON.stringify(res, null, 2));
              
              // Handle both nested and flat data structures for backward compatibility
              // The aggregator wraps the main API response, so we need to check res.data.data.codingFeedback
              // or if the main API response is directly in res.data
              let codingFeedback = null;
              
              // Check nested structure first (aggregator -> main API): res.data.data.codingFeedback
              if (res?.data?.data?.codingFeedback) {
                codingFeedback = res.data.data.codingFeedback;
              } 
              // Check if data is directly the codingFeedback object: res.data.codingFeedback
              else if (res?.data?.codingFeedback) {
                codingFeedback = res.data.codingFeedback;
              }
              // Check if the entire response is the data object: res.codingFeedback
              else if (res?.codingFeedback) {
                codingFeedback = res.codingFeedback;
              }
              
              console.log('Extracted codingFeedback:', codingFeedback, 'Type:', typeof codingFeedback, 'IsArray:', Array.isArray(codingFeedback), 'Length:', codingFeedback?.length);
              
              // Check if we have valid data - be more lenient with the success check
              const hasSuccess = res?.success === true || res?.statusCode === 200;
              
              if (hasSuccess && codingFeedback && Array.isArray(codingFeedback) && codingFeedback.length > 0) {
                // Parse coding feedback (same format as candidates)
                this.parsedCodingFeedback = codingFeedback
                  .map((entry: any) => {
                    if (typeof entry === 'string') {
                      try {
                        return JSON.parse(entry);
                      } catch {
                        return null;
                      }
                    }
                    return entry;
                  })
                  .filter((entry: any) => entry);
                
                console.log('Parsed coding feedback:', this.parsedCodingFeedback);
                
                if (this.parsedCodingFeedback.length > 0) {
                  this.currentTestIndex = 0;
                  // Load violation data separately
                  this.loadCodingTestViolationData(interviewScheduleID);
                  this.CodingTestPopup = true;
                  console.log('CodingTestPopup set to true, parsedCodingFeedback length:', this.parsedCodingFeedback.length);
                  // Force change detection to ensure popup shows
                  this.cdr.detectChanges();
                  console.log('Change detection triggered');
                } else {
                  console.log('Parsed coding feedback is empty');
                  this.toastService.add({
                    summary: 'Information',
                    severity: 'info',
                    detail: 'No coding test results available.'
                  });
                }
              } else {
                console.log('Condition failed:', { 
                  success: res.success, 
                  codingFeedback: codingFeedback, 
                  isArray: Array.isArray(codingFeedback),
                  length: codingFeedback?.length 
                });
                this.toastService.add({
                  summary: 'Information',
                  severity: 'info',
                  detail: 'No coding test results available yet.'
                });
              }
            },
            error: (err: Error) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                summary: 'Error',
                severity: 'error',
                detail: this.userService.getErrorMassage() || 'Failed to load coding test results.'
              });
            }
          });
        }
      },
      error: (err: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to load interview details.'
        });
      }
    });
  }
}
