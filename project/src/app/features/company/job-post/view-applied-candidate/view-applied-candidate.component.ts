import { Component, Inject, Input, OnDestroy, OnInit, PLATFORM_ID, ViewChild, ChangeDetectorRef, OnChanges, SimpleChanges } from '@angular/core';
import { AbstractControl, FormGroup, FormArray, FormControl, FormBuilder, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Panel } from 'primeng/panel';
import { IAppState } from '../../../../core/store/core.state';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { getDefaultMasterData } from '../../../../core/store/master-data/master-data.state';
import { loadMasterDataAction } from '../../../../core/store/master-data/master-data.actions';
import { ICity, IMasterData, IState } from '../../../../shared/models/master-data.model';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { PostJobService } from '../post-job.service';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { CompanyService } from '../../services/company.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CommonService } from '../../../../shared/services/common.service';
import { Subscription, debounceTime, distinctUntilChanged, lastValueFrom, firstValueFrom, takeUntil } from 'rxjs';
import { UserService } from '../../../../shared/services/user.service';
import { JobPostService } from '../job-post.service';
import { saveAs } from 'file-saver';
import { CandidateSharedService } from '../../../../shared/services/candidate.service';
import { ICompany, getDefaultCompany } from '../../../../core/interfaces/company';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { CandidateService } from '../../../candidate/candidate.service';
import { NewSkillUtilService } from '../../../../shared/new-skill-util.service';
import { SkillMappingService } from '../../../../shared/constants/skill-mapping.constants';
import { ALLOWED_COUNTRIES, COUNTRY_NAME_TO_ID_MAP } from '../../../../shared/constants/shared.constants';
@Component({
  selector: 'hb-view-applied-candidate',
  templateUrl: './view-applied-candidate.component.html',
  styleUrl: './view-applied-candidate.component.scss',
  styles: [
    `
    :host ::ng-deep .languageAutoComplete.p-autocomplete.p-inputtext,textarea{
      padding : 0px 10px !important
  }
      `
  ]
})
export class ViewAppliedCandidateComponent implements OnInit, OnDestroy, OnChanges {
  @Input() isJobExpired: boolean = false;
  @Input() jobId!: any;
  @Input() jobData!: any;
  @Input() jobPostCode!: any;
  @Input() candidateName!: any;
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePane2') toggleablePane2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  @ViewChild('globalMenu') globalMenu: any;
  @ViewChild('locationDropdown') locationDropdown: any;
  @ViewChild('userResume') userResume: any;
  candidateList: any = []
  paginationArray: any[] = []
  totalPages: number = 1
  totalRecords: number = 0
  allCandidates: any[] = []
  filteredCandidates: any[] = []
  isSubmitting = false;
  isLoadingCandidates = false;
  minSelectableTime: Date | null = new Date();
  hourFormat: string = '12'
  showConfirmationDialog: boolean = false;
  selectedApplicantData: any;
  scheduledDateTime: Date | null = null;
  dateTimeError: boolean = false;
  minDate: Date = new Date();
  interviewForm!: FormGroup;
  inputFileName: string = '';
  currentSelectedLocation: any
  isFromResumeParse: boolean = false;
  lastUploadedCandidateEmail: string = '';
  currentUploadedUserID: number | null = null;
  uploadedFileName: string = '';
  file: any
  private resumeUploadInProgress: boolean = false;
  parserDetails: any;
  initialEmail: string = '';
  resumeParserPopup: boolean = false;
  autoFill: boolean = false;
  filledFormPopup: boolean = false;
  states?: IState[] = [];
  cities?: ICity[] = [];
  isCanada = false;
  filter = true;
  countryID: any
  countryName: string = '';
  todayDate = new Date()
  candidateFormGroup: any
  professionalDetailsFormGroup: any
  keySkillsFormGroup: any
  workPermitFormArray!: FormArray;
  showWorkPermitAddError = false;
  workPermitTypes: any[] = [
    { name: 'Work Permit', value: 'Work Permit' },
    { name: 'Permanent Residency', value: 'Permanent Residency' },
  ];
  isFresher: boolean = false;
  selectedCountry: any
  isVerified: string = ''
  changedCountryCode: string = '';
  isMobileValid = false
  showSuggestionDropdown = false
  locationSuggestionList: any = []
  parsingSteps = [
    { text: 'Please wait', done: false },
    { text: 'Loading your resume', done: false },
    { text: 'Parsing your resume', done: false },
    { text: 'Identifying core sections', done: false },
    { text: 'Processing bullet points', done: false },
    { text: 'Extracting personal information', done: false },
    { text: 'Identifying education details', done: false },
    { text: 'Analyzing your skills', done: false },
    { text: 'Analyzing your work experience', done: false },
    { text: 'Finalizing your profile', done: false }
  ];
  visibleParsingSteps: any[] = [];
  currentParsingStep = 0;
  isParsing = false;
  parsingResume: boolean = false;
  parsingStep: number = 0;
  checkmarkStep: number = 0;
  resumeParsingCompleted = false;
  isFadingOut = false;
  isSlidingUp = false;
  slideDirection = 'up';
  private animationTimer: any;
  private duplicateEmailFound: boolean = false;
  private phoneCountryCodeSet: boolean = false;
  private stablePhoneCountryCode: string = '+91';
  private animationCompleted: boolean = false;
  private formDataPopulationComplete: boolean = false;
  showLoadingScreen = false;
  loadingScreenMessage = 'Preparing your resume review, just a second...';
  loadingScreenProgress = 0;
  private loadingScreenTimer: any;
  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ]
  languages: any[] = []
  Languageitemss: any = [ "Nepali", "English", "Spanish" ];
  updatedCandidateMap: { [ email: string ]: { FirstName: string; LastName: string } } = {};
  formattedCity: any[] = []
  quillConfig = {
    toolbar: {
      container: [
        [ 'bold', 'italic', 'underline', 'strike' ],
        [ 'code-block' ],
        [ { 'header': 1 }, { 'header': 2 } ],
        [ { 'list': 'ordered' }, { 'list': 'bullet' } ],
        [ 'clean' ],
        [ { 'color': [ '#000000', '#e60000', '#ff9900', '#ffff00', '#008a00', '#006699', '#9933ff', '#ffffff', '#facccc', '#ffebcc', '#ffffcc', '#cce8cc', '#cce0f5', '#ebd6ff', '#bbbbbb', '#f06666', '#ffc266', '#ffff66', '#66b966', '#66a3e0', '#c285ff', '#888888', '#a10000', '#b26b00', '#b2b200', '#006100', '#0047b2', '#6b24b2', '#444444', '#5c0000', '#663d00', '#666600', '#003700', '#002966', '#3d1466' ] } ],
      ],
    }
  };
  selectedJobPostID: number | undefined;
  currentCompany: ICompany | null = getDefaultCompany();
  pageSize: any = 1000
  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]
  dummyDropdown = [
    { name: "some Filter name", value: 1, count: 1 },
    { name: "Some filter name 2", value: 1, count: 2 },
  ]
  sortBy: any = 10
  sortByList = [
    { name: 'Applied date asc', value: 'AppliedDate_Asc' },
    { name: 'Applied date desc', value: 'AppliedDate_Dsc' },
    { name: 'Total experience asc', value: 'Experience_Asc' },
    { name: 'Total experience desc', value: 'Experience_Dsc' },
  ]
  jobStatus = [
    { name: 'Applied', value: 'Applied' },
    { name: 'Interview Scheduled', value: 'InterviewScheduled' },
    { name: 'Special Interview Scheduled', value: 'SpecialInterviewScheduled' },
    { name: 'On Hold', value: 'OnHold' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'Shortlisted', value: 'Shortlisted' },
    { name: 'Email Sent', value: 'EmailSent' },
    { name: 'Feedback Pending', value: 'FeedbackPending' },
    { name: 'Not Shortlisted', value: 'NotShortlisted' },
    { name: 'Interview Round Is Complete', value: 'Selected' },
    { name: 'Interview Completed', value: 'InterviewCompleted' },
    { name: 'Rescheduled', value: 'Rescheduled' },
    { name: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
  ]
  interviewStatus = [
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'Not Shortlisted', value: 'NotShortlisted' },
    { name: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
    { name: 'Cancelled By Interviewer', value: 'CancelledByInterviewer' },
    { name: 'Cancelled By Company', value: 'CancelledByCompany' },
    { name: 'Interview Scheduled', value: 'InterviewScheduled' },
    { name: 'Special Interview Scheduled', value: 'SpecialInterviewScheduled' },
    { name: 'Interview Completed', value: 'InterviewCompleted' },
    { name: 'Feedback Pending', value: 'FeedbackPending' },
    { name: 'Pending', value: 'Pending' },
    { name: 'Email Sent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'On Hold', value: 'OnHold' },
    { name: 'No Show', value: 'NoShow' },
    { name: 'Final Review', value: 'FinalReview' },
    { name: 'In Progress', value: 'Inprogress' },
    { name: 'Applied', value: 'Applied' },
  ]
  selectedStatus: any
  checkboxValue: any
  descModal = false
  reason: string = ''
  manualScheduleData: any = {};
  items = [
    {
      label: 'Send a job',
      command: (data: any) => { },
    },
    {
      label: 'Send email',
      command: (data: any) => { },
    },
  ];
  parsedEmail: string = '';
  showEmailExistsDialog: boolean = false;
  showResumeSuccess: boolean = false;
  showUserExistsDialog: boolean = false;
  userExistsData: any = null;
  updateUserFlag: boolean = false;
  selectedCountryDetail: any = null;
  phoneCountryName: string = '';
  phoneFromResume: boolean = false;
  isPhoneVerified: boolean = false;
  verifiedPhoneNumber: string = '';
  verifiedCountryDetail: any = null;
  rescheduleBotPopup: boolean = false;
  rescheduleCodingTestPopup: boolean = false;
  showReasonForCancelPopup: boolean = false;
  reasonForCancel: string = '';
  isInvalidCancelReason: boolean = true;
  interviewDataToCancel: any;
  departmentFilterListMaster: any = []
  departmentFilterList: any = []
  locationFilterList: any = []
  locationFilterListMaster: any = []
  IndustryFilterList: any = []
  IndustryFilterListMaster: any = []
  skillsFilterList: any = []
  skillsFilterListMaster: any = []
  visible: boolean = false;
  minDateTime: Date;
  filteredInterviewers: { label: string; value: string }[] = [];
  date3: Date | null = null
  appliedCandidates = [
    { status: 'EmailSent' },
    { status: 'Shortlisted' },
    { status: 'Rejected' }
  ];
  filterForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  interviewStatusList: any = []
  interviewStatusListMaster: any = []
  showExtraStatus = false
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  loginData: any
  interviewerTypes = [
    { label: 'Internal', value: 'internal' },
    { label: 'External', value: 'external' }
  ];
  interviewers: { label: string; value: string }[] = [];
  isinternal?: boolean = true;
  public routerSubscription: Subscription | undefined;
  private searchSubscription: Subscription | undefined;
  private filterSubscriptions: Subscription[] = [];
  private fetchAllCandidateSubscription: Subscription | undefined;
  private isComponentDestroyed: boolean = false;
  showReasonForSpecialRoundPopup: boolean = false;
  appliedListData: any;
  reasonForSpecialRound: string = '';
  isInvalid: boolean = true;
  isComanyHasCreditBalance: boolean = true;
  availableRoundOptions = [
    {
      id: 1,
      name: 'E-bot Interview',
      icon: 'assets/images-v2/e-bot.svg',
      interviewType: 1
    },
    {
      id: 2,
      name: 'Coding Test',
      icon: 'assets/images-v2/coding.svg',
      interviewType: 4
    },
    {
      id: 3,
      name: 'Virtual Technical',
      icon: 'assets/images-v2/virtual.svg',
      interviewType: 2
    },
    {
      id: 4,
      name: 'Virtual Non-technical',
      icon: 'assets/images-v2/non-technical.svg',
      interviewType: 2
    },
    {
      id: 5,
      name: 'Telephonic Interview',
      icon: 'assets/images-v2/phone.svg',
      interviewType: 5
    }
  ];
  pushToNextRoundTooltip: string = "Will be enabled for 'Reject' or 'Not Shortlisted' Candidates!";
  manuallyShortlistedUserIds: Set<string> = new Set();
  expandedSkillsCandidates: Set<any> = new Set();
  currentMenuModel: any[] = [];
  isMenuOpen: boolean = false;
  currentMenuData: any = null;
  menuPosition: { x: number; y: number } = { x: 0, y: 0 };
  showRejectPopup: boolean = false;
  selectedCandidateForReject: any = null;
  selectedTime: string = '13:00';
  availableTimes: any[] = [];
  calendarDates: any[] = [];
  currentMonth: Date = new Date();
  showMonthDropdown: boolean = false;
  showYearDropdown: boolean = false;
  showMonthGrid: boolean = false;
  showYearGrid: boolean = false;
  calendarView: 'date' | 'month' | 'year' = 'date';
  months: any[] = [];
  years: number[] = [];
  yearRange: string = '';
  currentYearPage: number = 0;
  constructor(private loader: LoadingSpinnerService,
    private service: PostJobService,
    private router: Router,
    private fb: FormBuilder,
    private candidateService: CandidateSharedService,
    private cs: CandidateService,
    public companySerice: CompanyService,
    private toastService: MessageService,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService,
    private companyService: CompanyService,
    private userService: UserService,
    private confirmationService: ConfirmationService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private store: Store<IAppState>,
    private route: ActivatedRoute,
    private jobPostService: JobPostService,
    private cd: ChangeDetectorRef,
    private newSkillUtilService: NewSkillUtilService) {
    this.minDateTime = new Date();
  }
  focusStreet() {
    this.obs = this.candidateFormGroup?.controls[ 'address' ]?.valueChanges
      .pipe(
        debounceTime(200))
      .subscribe((data: any) => {
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });
  }
  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loginData = this.userService.getLoginData();
      this.workPermitFormArray = this.fb.array([]);
      this.interviewForm = this.fb.group({
        date3: [ '' ],
        jobPostCode: [ this.jobData?.jobPostCode, Validators.required ],
        startTime: [ '', Validators.required ],
        round: [ 1, [ Validators.required, Validators.min(1) ] ],
        candidateEmail: [ '', [ Validators.required, Validators.email ] ],
        interviewerEmail: [ { value: null, disabled: true }, [ Validators.required, ] ],
        duration: [ 0, [ Validators.required, Validators.min(1) ] ],
        interviewerType: [ '', Validators.required ],
      });
    }
    this.currentMenuModel = [];
    this.route.paramMap.subscribe(params => {
      if (this.isComponentDestroyed) {
        return;
      }
      this.selectedJobPostID = Number(params.get('jobpost_id'));
      if (this.selectedJobPostID && this.masterData?.skills?.length > 0 && !this.isLoadingCandidates) {
        this.fetchAllCandidate();
      }
    });
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
      this.languages = this.masterData.languages
      this.departmentFilterList = JSON.parse(JSON.stringify(this.masterData.departments))
      this.departmentFilterList = this.departmentFilterList.map((department: any) => {
        let temp = { ...department }
        temp.count = 0
        temp.display = false
        return temp
      })
      this.departmentFilterListMaster = JSON.parse(JSON.stringify(this.departmentFilterList))
      this.IndustryFilterList = JSON.parse(JSON.stringify(this.masterData.industries))
      this.IndustryFilterList = this.IndustryFilterList.map((industry: any) => {
        let temp = { ...industry }
        temp.count = 0
        temp.display = false
        return temp
      })
      this.IndustryFilterListMaster = JSON.parse(JSON.stringify(this.IndustryFilterList))
      this.initializeLocationFilter();
      if (this.jobData && this.jobData.jobPostSkills && Array.isArray(this.jobData.jobPostSkills)) {
        const jobSkillIDs = this.jobData.jobPostSkills.map((s: any) => s.skillID);
        this.skillsFilterList = (this.masterData.skills || []).filter((skill: any) => jobSkillIDs.includes(skill.skillID));
        this.skillsFilterListMaster = [ ...this.skillsFilterList ];
      } else {
        this.skillsFilterList = [];
        this.skillsFilterListMaster = [];
      }
      this.skillsFilterList = this.skillsFilterList.map((city: any) => {
        let temp = { ...city }
        temp.count = 0
        temp.display = true
        return temp
      })
      this.skillsFilterListMaster = JSON.parse(JSON.stringify(this.skillsFilterList))
      this.interviewStatusList = JSON.parse(JSON.stringify(this.interviewStatus))
      this.interviewStatusList = this.interviewStatusList.map((interviewstatus: any) => {
        let temp = { ...interviewstatus }
        temp.count = 0
        temp.display = false
        return temp
      })
      this.interviewStatusListMaster = JSON.parse(JSON.stringify(this.interviewStatusList))
      this.masterData.cities?.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) => {
          return stateData.stateID == cityData.stateID
        })
        let counterTemp: any = this.masterData.countries.filter((countryData: any) => {
          return countryData.countryID == stateTemp[ 0 ].countryID
        })
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[ 0 ].stateName}-${counterTemp[ 0 ].countryName}`, id: cityData.cityID, city: cityData.cityName })
      })
      if (this.masterData?.skills?.length > 0 && (this.jobId || this.selectedJobPostID) && !this.isLoadingCandidates) {
        this.fetchAllCandidate();
      }
    })
    this.buildForm()
    if (isPlatformBrowser(this.platformId)) {
      const savedForm = localStorage.getItem('job-seekers-applied-filter');
      if (savedForm) {
        this.filterForm.setValue(JSON.parse(savedForm));
        this.setFilterLocation();
      }
    }
    this.addressDropdown();
    if (this.masterData?.skills?.length > 0 && (this.jobId || this.selectedJobPostID) && !this.isLoadingCandidates) {
      this.fetchAllCandidate();
    }
    this.sortCheckedSkillsToTop();
    this.searchSubscription = this.filterForm.get('searchParameter')?.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((searchValue: string) => {
        this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
        this.applyClientSideSearch();
      });
    const serverFilterFields = [ 'minExp', 'maxExp', 'minSal', 'maxSal', 'currentCompany', 'currentDesignation', 'location', 'skills', 'departmentAndRole', 'industry' ];
    const clientFilterFields = [ 'education', 'designation', 'interviewStatus' ];
    serverFilterFields.forEach(fieldName => {
      const subscription = this.filterForm.get(fieldName)?.valueChanges
        .pipe(
          debounceTime(500),
          distinctUntilChanged()
        )
        .subscribe(() => {
          if (!this.isComponentDestroyed && !this.isLoadingCandidates) {
            this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
            this.fetchAllCandidate();
          }
        });
      if (subscription) {
        this.filterSubscriptions.push(subscription);
      }
    });
    clientFilterFields.forEach(fieldName => {
      const subscription = this.filterForm.get(fieldName)?.valueChanges
        .pipe(
          debounceTime(500),
          distinctUntilChanged()
        )
        .subscribe(() => {
          this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
          this.applyClientSideSearch();
        });
      if (subscription) {
        this.filterSubscriptions.push(subscription);
      }
    });
    if (isPlatformBrowser(this.platformId)) {
      document.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        if (!target.closest('.menu-trigger-btn') && !target.closest('.custom-dropdown-menu')) {
          this.closeMenu();
        }
      });
    }
    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
    this.checkCreditBalance()
    this.confirmSchedule();
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes[ 'jobData' ] && changes[ 'jobData' ].currentValue && this.masterData?.cities?.length > 0) {
      this.initializeLocationFilter();
    }
  }
  buildForm() {
    const jobPostID = this.jobId || this.selectedJobPostID || this.jobData?.jobPostID;
    this.filterForm = this.fb.group({
      searchParameter: [ this.candidateName ],
      location: [ [] ],
      skills: [ [] ],
      minExp: [ null ],
      maxExp: [ null ],
      minSal: [ null ],
      maxSal: [ null ],
      currentCompany: [ null ],
      currentDesignation: [ null ],
      departmentAndRole: [ [] ],
      industry: [ [] ],
      education: [ null ],
      designation: [ null ],
      interviewStatus: [],
      pageOffSet: [ 1 ],
      pageSize: [ 1000 ],
      jobPostID: [ jobPostID ],
      sortBy: [ '' ]
    })
    this.initializeInterviewStatusList();
  }
  private initializeInterviewStatusList() {
    this.interviewStatusList = JSON.parse(JSON.stringify(this.interviewStatus));
    this.interviewStatusList = this.interviewStatusList.map((interviewstatus: any) => {
      return {
        ...interviewstatus,
        display: false,
        count: 0
      };
    });
    this.interviewStatusListMaster = JSON.parse(JSON.stringify(this.interviewStatusList));
  }
  private checkAppliedStatusFilter() {
    if (isPlatformBrowser(this.platformId)) {
      const appliedFilter = localStorage.getItem('pendingApprovalFilter');
      if (appliedFilter) {
        try {
          const filter = JSON.parse(appliedFilter);
          if (filter.filterType === 'applied' && filter.jobPostID === this.jobId) {
            this.applyAppliedStatusFilter(filter.interviewStatus);
            localStorage.removeItem('pendingApprovalFilter');
          }
        } catch (error) {
          console.error('Error parsing applied status filter:', error);
          localStorage.removeItem('pendingApprovalFilter');
        }
      }
      this.route.queryParams.subscribe((params: any) => {
        if (params[ 'filter' ] === 'Applied' && params[ 'status' ] === 'Applied') {
          this.applyAppliedStatusFilter([ 'Applied' ]);
        }
      });
    }
  }
  private applyAppliedStatusFilter(interviewStatuses: string[]) {
    if (this.candidateList && this.candidateList.length > 0) {
      const originalCount = this.candidateList.length;
      this.candidateList = this.candidateList.filter((candidate: any) => {
        return candidate.status === 'Applied';
      });
      const filteredCount = this.candidateList.length;
      if (filteredCount < originalCount) {
        this.toastService.add({
          severity: 'info',
          summary: 'Filter Applied',
          detail: `Showing ${filteredCount} candidates with Applied status`,
          life: 5000
        });
      }
    }
  }
  onFileSelected(event: any) {
    const fileInput = event.dataTransfer ? event.dataTransfer.files[ 0 ] : event.target.files[ 0 ];
    if (!fileInput) {
      return;
    }
    this.inputFileName = fileInput.name;
    this.file = fileInput;
    if (!this.validateFileUpload()) {
      this.clearFileInput();
      return;
    }
    this.checkForDuplicateEmailBeforeParsing();
  }
  onUploadResumeClick() {
    this.clearFileInput();
    this.isParsing = false;
    this.visibleParsingSteps = [];
    this.currentParsingStep = 0;
    this.resumeParsingCompleted = false;
    this.duplicateEmailFound = false;
    this.formDataPopulationComplete = false;
    this.toastService.clear();
    this.hideLoadingScreen();
    if (this.userResume && this.userResume.nativeElement) {
      this.userResume.nativeElement.click();
    }
  }
  private clearFileInput() {
    this.file = null;
    this.inputFileName = '';
    if (this.userResume && this.userResume.nativeElement) {
      this.userResume.nativeElement.value = '';
    }
    const fileInputElement = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInputElement) {
      fileInputElement.value = '';
    }
  }
  private validateFileUpload(): boolean {
    const fileSize = this.file?.size;
    const mime = this.file?.type;
    if (fileSize > 5 * 1024 * 1024) {
      this.showError('Resume file size should be less than 5MB.');
      return false;
    }
    if (![ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ].includes(mime)) {
      this.showError('Only PDF, DOC, and DOCX files are allowed.');
      return false;
    }
    return true;
  }
  private checkForDuplicateEmailBeforeParsing() {
    this.startParsingAnimation();
    this.isFromResumeParse = true;
    
    // Extract job data for parseResume endpoint
    const jobDescription = this.jobData?.description || '';
    
    // Extract required skills as comma-separated string
    let requiredSkills = '';
    if (this.jobData?.jobPostSkills && Array.isArray(this.jobData.jobPostSkills) && this.masterData?.skills) {
      const skillNames = this.jobData.jobPostSkills.map((jobSkill: any) => {
        const masterSkill = this.masterData.skills.find((s: any) => s.skillID === jobSkill.skillID);
        return masterSkill?.skillName || jobSkill.skillName || '';
      }).filter((name: string) => name.trim() !== '');
      requiredSkills = skillNames.join(', ');
    }
    
    // Extract job locations as comma-separated string
    let jobLocation = '';
    if (this.jobData?.jobPostLocations && Array.isArray(this.jobData.jobPostLocations) && this.masterData?.cities) {
      const locationNames = this.jobData.jobPostLocations.map((jobLoc: any) => {
        const masterCity = this.masterData.cities.find((c: any) => c.cityID === jobLoc.cityID);
        return masterCity?.cityName || '';
      }).filter((name: string) => name.trim() !== '');
      jobLocation = locationNames.join(', ');
    }
    // If no locations found, send "remote"
    if (!jobLocation || jobLocation.trim() === '') {
      jobLocation = 'remote';
    }
    
    this.candidateService.parseResume(this.file, jobDescription, requiredSkills, jobLocation).subscribe({
      next: (res: any) => {
        this.parserDetails = res;
        this.reconcileMatchAnalysisWithExtractedSkills(this.parserDetails);
        this.loginData.userDetail ||= {};
        this.loginData.userDetail.userProfileID = 0;
        const parsedEmail = res?.basicDetails?.email;
        if (parsedEmail) {
          this.performParallelChecks(parsedEmail, res);
        } else {
          this.proceedWithFormPopulation(res);
        }
      },
      error: (error: any) => {
        this.showError(this.userService.getErrorMassage());
        this.endParsingAnimation();
        this.hideLoadingScreen();
        this.clearFileInput();
      }
    });
  }
  private performParallelChecks(parsedEmail: string, res: any) {
    const filterValue = { ...this.filterForm.value };
    if (!filterValue.jobPostID && (this.jobId || this.selectedJobPostID)) {
      filterValue.jobPostID = this.jobId || this.selectedJobPostID;
    }
    const appliedJobCheck$ = this.service.getAppliedJobSeeker(filterValue);
    appliedJobCheck$.subscribe({
      next: (results) => {
        const appliedCandidates = results?.data?.appliedCandidates || [];
        const emailExists = appliedCandidates.some((c: any) =>
          c?.email?.toLowerCase().trim() === parsedEmail.toLowerCase().trim()
        );
        if (emailExists) {
          this.duplicateEmailFound = true;
          this.endParsingAnimation();
          this.hideLoadingScreen();
          this.showError(`User with email ${parsedEmail} has already applied for this job.`);
          this.clearFileInput();
          return;
        }
        this.proceedWithFormPopulation(res);
      },
      error: (error) => {
        console.warn('Failed to perform parallel checks:', error);
        this.showError('Unable to perform validation checks. Please try again.');
        this.endParsingAnimation();
        this.hideLoadingScreen();
        this.clearFileInput();
      }
    });
  }
  private proceedWithFormPopulation(res: any) {
    this.duplicateEmailFound = false;
    this.phoneCountryCodeSet = false;
    this.stablePhoneCountryCode = '+91';
    this.phoneCountryName = '';
    this.phoneFromResume = false;
    this.createInitialForms();
    this.setPageOneValuesFromParser();
    this.waitForFormDataAndOpenModal();
  }
  private reconcileMatchAnalysisWithExtractedSkills(parserResult: any): void {
    if (!parserResult?.matchAnalysis || !Array.isArray(parserResult.skills)) return;
    const extractedNames: string[] = parserResult.skills
      .map((s: any) => (s.skill || s.skillName || '').toLowerCase().trim())
      .filter(Boolean);
    if (!Array.isArray(parserResult.matchAnalysis.missingSkills)) return;
    const stillMissing: string[] = [];
    const nowMatching: string[] = [];
    for (const skill of parserResult.matchAnalysis.missingSkills) {
      const normalized = (skill ?? '').toLowerCase().trim();
      const isPresent = extractedNames.some(extracted =>
        extracted === normalized ||
        (normalized.length > 2 && extracted.includes(normalized))
      );
      if (isPresent) {
        nowMatching.push(skill);
      } else {
        stillMissing.push(skill);
      }
    }
    parserResult.matchAnalysis.missingSkills = stillMissing;
    if (nowMatching.length > 0 && Array.isArray(parserResult.matchAnalysis.matchingSkills)) {
      const existingNorm = new Set<string>(
        parserResult.matchAnalysis.matchingSkills.map((s: string) => (s ?? '').toLowerCase().trim())
      );
      for (const skill of nowMatching) {
        if (!existingNorm.has((skill ?? '').toLowerCase().trim())) {
          parserResult.matchAnalysis.matchingSkills.push(skill);
        }
      }
    }
    if (nowMatching.length > 0 && Array.isArray(parserResult.matchAnalysis.matchingSkills)) {
      const totalSkills = parserResult.matchAnalysis.matchingSkills.length + parserResult.matchAnalysis.missingSkills.length;
      if (totalSkills > 0) {
        parserResult.matchAnalysis.skillMatchPercentage = Math.round(
          (parserResult.matchAnalysis.matchingSkills.length / totalSkills) * 100
        );
      }
    }
  }
  private showError(detail: string) {
    this.toastService.add({
      summary: 'Error',
      severity: 'error',
      detail,
      life: 5000,
      key: 'duplicate-email-error'
    });
  }
  onEmailExistsOk() {
    this.showEmailExistsDialog = false;
    this.toastService.add({ severity: 'info', summary: 'Cancelled', detail: 'Upload cancelled.' });
    this.clearFileInput();
  }
  onUserExistsUpdate() {
    this.showUserExistsDialog = false;
    this.userExistsData = null;
    this.loadingScreenMessage = 'Preparing form data, please wait...';
    this.showLoadingScreen = true;
    this.loadingScreenProgress = 0;
    this.cd.detectChanges();
    this.loadingScreenTimer = setInterval(() => {
      this.loadingScreenProgress += Math.random() * 15;
      if (this.loadingScreenProgress >= 100) {
        this.loadingScreenProgress = 100;
      }
      this.cd.detectChanges();
    }, 200);
    this.createInitialForms();
    this.setPageOneValuesFromParser();
    this.updateUserFlag = true;
    this.waitForFormDataAndOpenModal();
  }
  onUserExistsContinue() {
    this.showUserExistsDialog = false;
    this.userExistsData = null;
    this.hideLoadingScreen();
    this.sendCandidateInvitationWithoutForm();
  }
  private sendCandidateInvitationWithoutForm() {
    const email = this.parserDetails?.basicDetails?.email;
    if (!email) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Email not available.'
      });
      return;
    }
    const payload = {
      email: email,
      updateUser: false,
      jobPostID: this.selectedJobPostID || 0,
      companyID: this.loginData?.companyID || 0
    };
    this.loader.showLoading();
    this.cs.postCandidateInvitation2(payload).subscribe({
      next: (response: any) => {
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Candidate invitation sent successfully!'
        });
        this.clearFileInput();
        this.fetchAllCandidate();
        this.loader.hideLoading();
      },
      error: (error: any) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to send candidate invitation.'
        });
        this.loader.hideLoading();
      }
    });
  }
  closeResumeSuccess() {
    this.showResumeSuccess = false;
    this.clearFileInput();
  }
  createInitialForms() {
    if (!this.candidateFormGroup) {
      this.initialEmail = this.parserDetails?.basicDetails?.email || '';
      this.candidateFormGroup = new FormGroup({
        firstName: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        lastName: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        email: new FormControl(this.initialEmail, { nonNullable: true, validators: [ Validators.required, Validators.email ] }),
        mobile: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        mobileISDCode: new FormControl(''),
        locationID: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        overallExperience: new FormControl(0, { nonNullable: true, validators: [ Validators.required ] }),
        countryID: new FormControl(null),
        summary: new FormControl(''),
        isFresher: new FormControl(false),
        address: new FormControl(''),
        postalCode: new FormControl(''),
        stateID: new FormControl(''),
        cityID: new FormControl(''),
      });
      if (this.initialEmail && this.initialEmail.trim() !== '') {
        setTimeout(() => {
          this.candidateFormGroup.get('email')?.markAsTouched();
          this.cd.detectChanges();
        }, 100);
      }
    }
    if (!this.professionalDetailsFormGroup) {
      this.professionalDetailsFormGroup = new FormGroup({
        gender: new FormControl(''),
        language: new FormControl([]),
        dateOfBirth: new FormControl(null)
      });
    }
    if (!this.keySkillsFormGroup) {
      this.keySkillsFormGroup = new FormGroup({
        keySkillData: new FormArray([])
      });
    }
    if (!this.candidateFormGroup || !this.professionalDetailsFormGroup || !this.keySkillsFormGroup) {
      this.cd.detectChanges();
    }
  }
  updateMobileValue(e: any) {
    if (!e || !e.number) {
      this.isVerified = '';
      this.isMobileValid = false;
      if (e?.countryCode && e.countryCode !== this.stablePhoneCountryCode) {
        this.stablePhoneCountryCode = e.countryCode;
      }
      this.candidateFormGroup?.get('mobile')?.setValue('');
      this.candidateFormGroup?.get('mobileISDCode')?.setValue('');
      return;
    }
    if (!e.validNumber) {
      this.isVerified = '';
    }
    if (e.countryCode && e.countryCode !== this.stablePhoneCountryCode) {
      this.stablePhoneCountryCode = e.countryCode;
    }
    this.changedCountryCode = e.countryCode;
    const emittedName = e.countryName;
    this.phoneCountryName = typeof emittedName === 'string'
      ? emittedName
      : (emittedName?.common ?? '');
    let cleanedNumber = e.number.replace(/\D/g, '');
    if (cleanedNumber.length > 10) {
      cleanedNumber = cleanedNumber.slice(-10);
    }
    this.candidateFormGroup?.get('mobile')?.setValue(cleanedNumber);
    this.candidateFormGroup?.get('mobileISDCode')?.setValue(e.countryCode);
    const digits = cleanedNumber;
    this.isMobileValid = e.countryCode === '+971'
      ? (digits.length === 9 || (digits.length === 10 && digits.startsWith('0')))
      : digits.length === 10;
    const countryObj = this.masterData?.countries?.find(c => c.isdCode === e.countryCode);
    if (countryObj) {
      this.selectedCountry = countryObj?.isdCode;
    }
    this.cd.detectChanges();
  }
  addressDropdown() {
    this.obs = this.candidateFormGroup?.controls[ 'address' ]?.valueChanges
      .pipe(debounceTime(200))
      .subscribe((data: any) => {
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });
  }
  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data
    this.candidateFormGroup.get('countryID')?.setValue(this.parserDetails.basicDetails.countryID)
    this.candidateFormGroup.get('stateID')?.setValue(this.parserDetails.basicDetails.stateID)
    this.candidateFormGroup.get('cityID')?.setValue(this.parserDetails.basicDetails.cityID)
    this.candidateFormGroup.get('postalCode')?.setValue(this.parserDetails.basicDetails.postalCode)
    this.loadingService.showLoading()
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(
          this.currentSelectedLocation.place_id
        )
      );
      this.showSuggestionDropdown = false
      this.currentSelectedLocation = result?.result
      this.candidateFormGroup.get('address')?.setValue(result?.result?.name)
      let temp = result?.result
      let countryListTemp: any = this.masterData?.countries
      let selectedCountryTemp: any
      temp.address_components.forEach((e: any) => {
        if (e?.types?.includes("country")) {
          selectedCountryTemp = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedCountryTemp.length > 0) {
            this.candidateFormGroup.get('countryID')?.setValue(selectedCountryTemp[ 0 ]?.countryID)
            this.setStates(selectedCountryTemp[ 0 ]?.countryID)
          }
        }
      })
      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountryTemp[ 0 ]?.countryID
      })
      let selectedState: any
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("administrative_area_level_1")) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedState.length > 0) {
            this.candidateFormGroup.get('stateID')?.setValue(selectedState[ 0 ].stateID)
            this.setCities(selectedState[ 0 ].stateID)
          }
        }
      })
      let cityList: any = this.masterData?.cities?.filter((dat: any) => {
        return dat?.stateID == selectedState[ 0 ]?.stateID
      })
      let selectedCity: any
      for (const e of temp.address_components) {
        if (e?.types && (e?.types?.includes("administrative_area_level_2") || e?.types?.includes("administrative_area_level_3") || e?.types?.includes("locality"))) {
          selectedCity = cityList.filter((data: any) => {
            return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCity.length > 0) {
            this.candidateFormGroup.get('cityID')?.setValue(selectedCity[ 0 ].cityID);
            break;
          }
        }
      }
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("postal_code")) {
          this.candidateFormGroup.get('postalCode')?.setValue(e?.long_name)
        }
      })
    } catch {
    } finally {
      this.loadingService.hideLoading()
    }
  }
  async serachLocations(data: any) {
    if (!data) return
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }
  obs: Subscription = new Subscription
  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false;
      this.obs?.unsubscribe();
    }, 200);
  }
  clearPostalCode() {
    this.candidateFormGroup?.get('postalCode')?.setValue('')
  }
  setPageOneValuesFromParser() {
    if (!this.candidateFormGroup || !this.keySkillsFormGroup) {
      this.createInitialForms();
    }
    if (!this.candidateFormGroup) {
      return;
    }
    const p = this.parserDetails;
    const b = p?.basicDetails || {};
    const countryNameLower = (b.countryName ?? '').toLowerCase().trim();
    const stateNameLower = (b.stateName ?? '').toLowerCase().trim();
    const cityNameLower = (b.cityName ?? '').toLowerCase().trim();
    const countryID = countryNameLower
      ? this.masterData?.countries
          ?.find(c => (c.countryName ?? '').toLowerCase().includes(countryNameLower))
          ?.countryID
      : undefined;
    if (countryID) {
      const countryObj = this.masterData?.countries?.find(c => c.countryID === countryID);
      this.selectedCountry = countryObj?.isdCode || '';
    }
    let stateID: number | null = null;
    if (countryID && stateNameLower) {
      const stateObj = this.masterData?.states
        ?.filter(s => s.countryID === countryID)
        ?.find(s => (s.stateName ?? '').toLowerCase().includes(stateNameLower));
      stateID = stateObj?.stateID ?? null;
    }
    let cityID: number | null = null;
    if (stateID) {
      this.setCities(stateID);
      cityID = this.masterData?.cities
        ?.filter(x => x.stateID === stateID)
        ?.find(x => (x.cityName ?? '').toLowerCase().includes(cityNameLower))
        ?.cityID ?? null;
    }
    if (!cityID && cityNameLower) {
      const exactMatch = this.masterData?.cities?.find(x =>
        (x.cityName ?? '').toLowerCase() === cityNameLower
      );
      if (exactMatch) {
        cityID = exactMatch.cityID;
        if (!stateID && exactMatch.stateID) {
          stateID = exactMatch.stateID;
        }
      } else {
        const partialMatch = this.masterData?.cities?.find(x =>
          (x.cityName ?? '').toLowerCase().includes(cityNameLower) ||
          cityNameLower.includes((x.cityName ?? '').toLowerCase())
        );
        if (partialMatch) {
          cityID = partialMatch.cityID;
          if (!stateID && partialMatch.stateID) {
            stateID = partialMatch.stateID;
          }
        } else {
        }
      }
    }
    const overallExp = typeof b.overallExperience === 'string'
      ? parseInt(b.overallExperience.match(/\d+/)?.[ 0 ] ?? '0', 10)
      : b.overallExperience ?? 0;
    let mobileNumber = b.Mobile || '';
    let mobileISDCode = '+91';

    const effectiveCountryID: number | null | undefined = (() => {
      if (countryNameLower && countryID) return countryID;
      if (stateID && this.masterData?.states) {
        const resolvedState = this.masterData.states.find((s: any) => s.stateID === stateID);
        if (resolvedState?.countryID) return resolvedState.countryID;
      }
      return countryID ?? null;
    })();

    const resumeCountryObj = (effectiveCountryID && this.masterData?.countries)
      ? (this.masterData.countries.find((c: any) => c.countryID === effectiveCountryID) ?? null)
      : null;
    const resumeCountryName: string = resumeCountryObj?.countryName ?? '';
    const resumeCountryIsdCode: string | null = (() => {
      if (!resumeCountryObj?.isdCode) return null;
      const raw = String(resumeCountryObj.isdCode).trim();
      return raw.startsWith('+') ? raw : `+${raw}`;
    })();

    if (mobileNumber) {
      let localNumber: string;
      if (mobileNumber.trim().startsWith('+')) {
        const parsed = this.parsePhoneNumber(mobileNumber);
        localNumber = parsed ? parsed.number : mobileNumber.replace(/[^0-9]/g, '');
      } else {
        localNumber = mobileNumber.replace(/[^0-9]/g, '');
      }
      if (resumeCountryIsdCode) {
        mobileNumber          = localNumber;
        mobileISDCode         = resumeCountryIsdCode;
        this.phoneCountryName = resumeCountryName;
      } else {
        const phoneData = this.parsePhoneNumber(localNumber);
        if (phoneData) {
          mobileNumber  = phoneData.number;
          mobileISDCode = phoneData.countryCode;
        } else {
          mobileNumber  = localNumber;
        }
        this.phoneCountryName = '';
      }

      this.stablePhoneCountryCode = mobileISDCode;
      this.changedCountryCode     = mobileISDCode;
      this.selectedCountry        = mobileISDCode.replace('+', '');
      this.candidateFormGroup.patchValue({ mobileISDCode });
      this.phoneFromResume = true;
    }
    if (!this.candidateFormGroup) {
      this.createInitialForms();
    }
    try {
      const formValues = {
        firstName: b.FirstName || '',
        lastName: b.LastName || '',
        email: b.email || '',
        mobile: mobileNumber,
        mobileISDCode: mobileISDCode,
        countryID: countryID || null,
        summary: b.professionalSummary || '',
        overallExperience: overallExp || 0,
        isFresher: b.isFresher || false,
        address: b.streetAddress || '',
        postalCode: b.postalCode || '',
        stateID,
        cityID,
        locationID: cityID?.toString(),
      };
      this.candidateFormGroup.patchValue(formValues);
      if (cityID && this.formattedCity?.length > 0) {
        const selectedCity = this.formattedCity?.find(c => c.id === cityID);
        if (selectedCity && this.locationDropdown) {
          this.locationDropdown.selectedOption = selectedCity;
          this.locationDropdown.searchText = selectedCity.name;
          this.locationDropdown.writeValue(cityID?.toString());
          this.onLocationChange({ value: cityID });
        }
      }
      if (mobileISDCode) {
        this.stablePhoneCountryCode = mobileISDCode;
        this.changedCountryCode = mobileISDCode;
      }
      this.cd.detectChanges();
      if (mobileNumber) {
        setTimeout(() => {
          this.updateMobileValue({
            number: mobileNumber,
            countryCode: mobileISDCode,
            validNumber: true
          });
        }, 50);
      }
    } catch (error) {
    }
    const pd = p?.personalDetails || {};
    if (typeof pd.language === 'string') {
      pd.language = pd.language
        .split(',')
        .map((l: string) => l.trim());
    }
    this.professionalDetailsFormGroup.patchValue({
      gender: (pd.gender ?? '').toLowerCase(),
      language: pd.language || [],
      dateOfBirth: pd.dateOfBirth ? new Date(pd.dateOfBirth) : null
    });
    if (!this.keySkillsFormGroup) {
      this.createInitialForms();
    }
    const skillsFA = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    if (!skillsFA) {
      this.createInitialForms();
      return;
    }
    skillsFA.clear();
    const parsedSkills = p.skills || [];
    for (let i = 0; i < parsedSkills.length; i++) {
      const skillObj = parsedSkills[ i ];
      const skillName = (skillObj.skill || skillObj.skillName || '').trim();
      if (!skillName) continue;
      const fg = this.createKeySkillFormArray();
      const expStr = skillObj.yearsOfExperience?.toString() ?? '0';
      const [ yPart, mPart ] = expStr.split('.');
      const years = parseInt(yPart, 10) || 0;
      const months = mPart ? parseInt(mPart.charAt(0), 10) : 0;
      fg.patchValue({
        skillID: `custom_${i}`,
        skillName,
        yearsOfExperience: years,
        monthsOfExperience: months,
      });
      skillsFA.push(fg);
    }
    if (skillsFA.length === 0) {
      skillsFA.push(this.createKeySkillFormArray());
    }
    skillsFA.controls.forEach((control, index) => {
    });
    this.cleanupEmptySkills();
    this.autoFill = true;
    this.cd.detectChanges();
    this.formDataPopulationComplete = true;
    if (this.initialEmail && this.initialEmail.trim() !== '') {
      setTimeout(() => {
        this.candidateFormGroup.get('email')?.markAsTouched();
        this.cd.detectChanges();
      }, 200);
    }
  }
  get countries() {
    return (this.masterData?.countries ?? [])
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.countryName))
      .sort((a: any, b: any) => a.countryName.localeCompare(b.countryName));
  }
  get keySkillsFormArray(): FormArray | null {
    if (!this.keySkillsFormGroup) {
      this.createInitialForms();
    }
    const formArray = this.keySkillsFormGroup?.get('keySkillData') as FormArray;
    if (formArray && formArray.length === 0 && !this.parserDetails) {
      formArray.push(this.createKeySkillFormArray());
    }
    return formArray || null;
  }
  isSkillsFormReady(): boolean {
    const candidateForm = this.candidateFormGroup;
    const skillsFormGroup = this.keySkillsFormGroup;
    const formArray = this.keySkillsFormArray;
    const controls = formArray?.controls;
    const isReady = !!(candidateForm && skillsFormGroup && formArray && controls && controls.length > 0);
    return isReady;
  }
  getSkillsFormArray(): AbstractControl[] {
    const formArray = this.keySkillsFormArray;
    const controls = formArray?.controls;
    return controls || [];
  }
  getFormControl(formGroup: AbstractControl, controlName: string): FormControl {
    const control = formGroup.get(controlName);
    return control as FormControl;
  }
  getSkillFormControl(data: AbstractControl, controlName: string): FormControl {
    const control = data.get(controlName);
    return control as FormControl;
  }
  minimumExperienceValidator(control: AbstractControl): { [ key: string ]: any } | null {
    const value = control.value;
    if (value === null || value === undefined || value === 0) {
      return { 'minimumExperience': { value: value, message: 'Experience must be greater than 0' } };
    }
    return null;
  }
  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl<string>('', {
        nonNullable: true,
        validators: [ Validators.required ]
      }),
      skillName: new FormControl<string>('', {
        nonNullable: true,
        validators: [ Validators.required ]
      }),
      userSkillID: new FormControl<number | null>(0),
      userProfileID: new FormControl<number | null>(
        this.parserDetails?.basicDetails?.userProfileID ?? null
      ),
      yearsOfExperience: new FormControl<number>(0, {
        nonNullable: true,
        validators: [ Validators.required, this.minimumExperienceValidator ]
      }),
      monthsOfExperience: new FormControl<number>(0, {
        nonNullable: true
      }),
      isPrimary: new FormControl<boolean>(true, {
        nonNullable: true
      }),
    });
  }
  addKeySkill() {
    const formArray = this.keySkillsFormArray;
    if (formArray) {
      const lastControl = formArray.at(formArray.length - 1);
      if (lastControl && !lastControl.get('skillID')?.value) {
        return;
      }
      formArray.push(this.createKeySkillFormArray());
    }
  }
  removekeySkillData(index: any) {
    const formArray = this.keySkillsFormArray;
    if (formArray) {
      formArray.removeAt(index);
      if (formArray.length === 0) {
        formArray.push(this.createKeySkillFormArray());
      }
    }
  }
  private cleanupEmptySkills(): void {
    const formArray = this.keySkillsFormArray;
    if (!formArray) return;
    for (let i = formArray.length - 1; i >= 0; i--) {
      const skillControl = formArray.at(i);
      if (skillControl && !skillControl.get('skillID')?.value && !skillControl.get('skillName')?.value) {
        formArray.removeAt(i);
      }
    }
    if (formArray.length === 0) {
      formArray.push(this.createKeySkillFormArray());
    }
  }
  getSkillDisplayName(skill: any): string {
    if (skill?.skillName) {
      return skill.skillName;
    } else if (skill?.skillID) {
      const found = this.masterData.skills.find(
        s => String(s.skillID) === String(skill.skillID)
      );
      return found ? found.skillName : `Unknown (${skill.skillID})`;
    }
    return 'Unknown Skill';
  }
  onFileChange(pFileList: any) {
    this.inputFileName = pFileList[ 0 ].name;
    this.file = pFileList[ 0 ];
  }
  onDOBChange() {
    if (!this.commonService.isEighteenOrOlder(this.professionalDetailsFormGroup.get('dateOfBirth').value)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Age should be atleast 18 years.',
        life: 3000
      });
      this.professionalDetailsFormGroup.get('dateOfBirth')?.setValue(null);
    }
  }
  setValue(e: any, formControl: AbstractControl | null, index?: any) {
    if (!formControl) {
      return;
    }
    setTimeout(() => {
      formControl.setValue(e.target.valueAsNumber)
      formControl.updateValueAndValidity();
    }, 100)
  }
  setCities(stateId: any): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }
  onCountryChange(): void {
    const controls = this.candidateFormGroup.controls;
    controls.postalCode.setValue('');
    controls.postalCode.markAsPristine();
    controls.postalCode.markAsUntouched();
    controls.postalCode.updateValueAndValidity();
    controls.cityID.setValue(null);
    controls.stateID.setValue(null);
    this.cities = [];
    this.states = [];
    const countryId = controls[ 'countryID' ].value;
    if (countryId != null) {
      this.setStates(countryId);
      this.updatePostalCodeValidators(countryId);
      this.syncMobileCountryCode(countryId);
    }
  }
  syncMobileCountryCode(countryId: number): void {
    const selectedCountry = this.masterData?.countries?.find(c => c.countryID === countryId);
    if (selectedCountry && selectedCountry.isdCode) {
      const isdCode = String(selectedCountry.isdCode).trim();
      const normalizedIsdCode = isdCode.startsWith('+')
        ? isdCode
        : `+${isdCode}`;
      this.selectedCountry = normalizedIsdCode;
      this.candidateFormGroup?.get('mobileISDCode')?.setValue(normalizedIsdCode);
    }
  }
  onStateChange(): void {
    const stateId = this.candidateFormGroup.controls[ 'stateID' ].value;
    this.candidateFormGroup.controls[ 'cityID' ].setValue(null);
    if (stateId != null) {
      this.setCities(stateId);
    } else {
      this.cities = [];
    }
  }
  updatePostalCodeValidators(countryId: number): void {
    const postalControl = this.candidateFormGroup.controls.postalCode;
    postalControl.clearValidators();
    if (countryId === 39) {
      postalControl.setValidators([
        Validators.pattern(/^[A-Za-z0-9\s\-]{5,10}$/)
      ]);
    } else {
      postalControl.setValidators([
        Validators.minLength(5),
        Validators.maxLength(10),
        Validators.pattern(/^\d+$/)
      ]);
    }
    postalControl.updateValueAndValidity();
  }
  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const selectedCountryId = this.candidateFormGroup.controls[ 'countryID' ].value;
    if (selectedCountryId !== 39) {
      const isDigit = /^[0-9]$/.test(event.key);
      if (!isDigit) {
        event.preventDefault();
      }
    }
  }
  setStates(countryId: any): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[ 0 ]?.stateID);
  }
  getFormattedCityNames(selectedItems: any[]) {
    if (selectedItems) {
      return selectedItems.map(item => item.name.split('-')[ 0 ]).join(', ')
    }
    else {
      return ''
    }
  }
  getFormattedCityName(city: any): string {
    return city.name.split('-')[ 0 ];
  }
  onClose() {
    this.filledFormPopup = false;
    this.autoFill = false;
    this.resumeUploadInProgress = false;
    this.hideLoadingScreen();
    this.addressDropdown();
    if (!this.isFromResumeParse) {
      this.clearFileInput();
    }
    if (this.candidateFormGroup) {
      this.candidateFormGroup.reset();
    }
    if (this.professionalDetailsFormGroup) {
      this.professionalDetailsFormGroup.reset();
    }
    if (this.keySkillsFormGroup) {
      this.keySkillsFormGroup.reset();
      const skillsFA = this.keySkillsFormGroup.get('keySkillData') as FormArray;
      if (skillsFA) {
        skillsFA.clear();
        skillsFA.push(this.createKeySkillFormArray());
      }
    }
    if (this.workPermitFormArray) {
      this.workPermitFormArray.clear();
    }
    this.showWorkPermitAddError = false;
    this.parserDetails = null;
    this.isParsing = false;
    this.visibleParsingSteps = [];
    this.currentParsingStep = 0;
    this.resumeParsingCompleted = false;
    this.duplicateEmailFound = false;
    this.formDataPopulationComplete = false;
    this.updateUserFlag = false;
  }
  filterLanguage(event: AutoCompleteCompleteEvent) {
    let temp: any = this.languages
    this.Languageitemss = []
    let matchFound = 0
    temp.forEach((data: any) => {
      if (data.toLowerCase().startsWith(event.query.toLowerCase())) {
        matchFound++
        this.Languageitemss.push(data)
      }
    })
    if (matchFound == 0) {
      this.Languageitemss = []
      this.toastService.add({
        severity: 'warn',
        summary: 'Input error',
        detail: `Language not available`
      });
    }
  }
  validateAndSubmitForm() {
    this.markFormGroupTouched(this.candidateFormGroup);
    if (this.keySkillsFormGroup) {
      this.markFormGroupTouched(this.keySkillsFormGroup);
      const skillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
      if (skillsArray) {
        skillsArray.controls.forEach(skillControl => {
          if (skillControl instanceof FormGroup) {
            this.markFormGroupTouched(skillControl as FormGroup);
          } else {
            skillControl.markAsTouched();
          }
        });
      }
    }
    if (this.isFormValid()) {
      this.postCandidateInvitation();
    } else {
      const missingFields = this.getMissingFieldNames();
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: `Please fill in the following required fields: ${missingFields.join(', ')}`
      });
    }
  }
  private markFormGroupTouched(formGroup: FormGroup | FormArray) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      if (control) {
        control.markAsTouched();
        if (control instanceof FormGroup) {
          this.markFormGroupTouched(control);
        } else if (control instanceof FormArray) {
          this.markFormGroupTouched(control);
        }
      }
    });
  }
  private getMissingFieldNames(): string[] {
    const missingFields: string[] = [];
    if (this.candidateFormGroup.get('firstName')?.invalid && this.candidateFormGroup.get('firstName')?.touched) {
      missingFields.push('First Name');
    }
    if (this.candidateFormGroup.get('lastName')?.invalid && this.candidateFormGroup.get('lastName')?.touched) {
      missingFields.push('Last Name');
    }
    if (this.candidateFormGroup.get('email')?.invalid && this.candidateFormGroup.get('email')?.touched) {
      missingFields.push('Email Address');
    }
    if (this.candidateFormGroup.get('mobile')?.value && !this.isMobileValid) {
      missingFields.push('Mobile Number (UAE: 9 digits or 10 starting with 0; other countries: 10 digits)');
    } else if (this.candidateFormGroup.get('mobile')?.invalid && this.candidateFormGroup.get('mobile')?.touched) {
      missingFields.push('Mobile Number');
    }
    if (this.candidateFormGroup.get('locationID')?.invalid && this.candidateFormGroup.get('locationID')?.touched) {
      missingFields.push('Location');
    }
    if (this.keySkillsFormGroup) {
      const skillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
      if (skillsArray) {
        skillsArray.controls.forEach((skillControl, index) => {
          if (skillControl instanceof FormGroup) {
            const skillName = skillControl.get('skillID')?.invalid && skillControl.get('skillID')?.touched;
            const yearsExp = skillControl.get('yearsOfExperience')?.invalid && skillControl.get('yearsOfExperience')?.touched;
            if (skillName) {
              missingFields.push(`Skill ${index + 1} Name`);
            }
            if (yearsExp) {
              missingFields.push(`Skill ${index + 1} Experience (Years)`);
            }
          }
        });
      }
    }
    return missingFields;
  }
  postCandidateInvitation() {
    if (this.isSubmitting) {
      return;
    }
    this.validateAndFixFormData();
    if (this.candidateFormGroup.valid) {
      this.isSubmitting = true;
      this.loadingService.showLoading();
      const parsed = this.parserDetails?.basicDetails;
      const skills = this.keySkillsFormGroup?.value?.keySkillData || [];
      if (!parsed) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Parsed data not available.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      const email = this.candidateFormGroup?.value?.email;
      const cleanedSkills = skills.map((skill: any) => {
        let skillID = parseInt(skill.skillID) || 0;
        const skillName = skill.skillName || '';
        const years = parseInt(skill.yearsOfExperience) || 0;
        const months = parseInt(skill.monthsOfExperience) || 0;
        const yearsOfExperience = years * 12 + months;
        return {
          userSkillID: 0,
          skillName: skillName,
          userProfileID: 0,
          yearsOfExperience: yearsOfExperience,
          isPrimary: skill.isPrimary ?? true,
          createdBy: this.loginData?.user?.userName || this.loginData?.user?.email || 'SYSTEM',
          createdDate: new Date().toISOString(),
          modifiedBy: this.loginData?.user?.userName || this.loginData?.user?.email || 'SYSTEM',
          modifiedDate: new Date().toISOString(),
          isActive: true,
          isDeleted: false
        };
      }).filter((skill: any) => skill.skillName && skill.skillName.trim() !== '');
      if (!this.candidateFormGroup?.value?.firstName || !this.candidateFormGroup?.value?.lastName || !this.candidateFormGroup?.value?.email) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Please fill in all required fields (First Name, Last Name, Email).'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      let finalStateID = this.candidateFormGroup?.value?.stateID || 0;
      const finalCityID = this.candidateFormGroup?.value?.cityID || 0;
      if (finalStateID === 0 && finalCityID > 0) {
        const cityData = this.masterData?.cities?.find(c => c.cityID === finalCityID);
        if (cityData && cityData.stateID) {
          finalStateID = cityData.stateID;
        }
      }
      const countryID = this.candidateFormGroup?.value?.countryID;
      const mobileRaw = this.candidateFormGroup?.value?.mobile || '';
      const mobileISDCode = (this.candidateFormGroup?.value?.mobileISDCode || '').toString().trim();
      const mobile = mobileISDCode
        ? `${mobileISDCode} ${mobileRaw}`.trim()
        : mobileRaw;
      const firstName = this.candidateFormGroup?.value?.firstName || '';
      const lastName = this.candidateFormGroup?.value?.lastName || '';
      let finalCountryID = countryID;
      if (!finalCountryID || finalCountryID === 0 || finalCountryID === '') {
        const locationID = this.candidateFormGroup?.value?.locationID;
        if (locationID) {
          const selectedCity = this.formattedCity.find(city => city.id == locationID || city.id === locationID.toString());
          if (selectedCity) {
            const parts = selectedCity.name.split('-');
            if (parts.length >= 3) {
              const countryName = parts[ 2 ];
              const country = this.masterData.countries?.find(c => c.countryName === countryName);
              if (country) {
                finalCountryID = country.countryID;
                this.candidateFormGroup.get('countryID')?.setValue(country.countryID);
              }
            }
          }
        }
      }
      if (!finalCountryID || finalCountryID === 0 || finalCountryID === '') {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Please select a valid country.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      if (finalStateID === 0) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Please select a valid state.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      if (finalCityID === 0) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Please select a valid city.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      if (!firstName || firstName.trim() === '') {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'First name cannot be empty.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      if (!lastName || lastName.trim() === '') {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Last name cannot be empty.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      if (!email || email.trim() === '') {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Email cannot be empty.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      if (!mobileRaw || mobileRaw.trim() === '') {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Mobile number cannot be empty.'
        });
        this.isSubmitting = false;
        this.loadingService.hideLoading();
        return;
      }
      // Prepare work permits
      const workPermits = this.workPermitFormArray.controls.map((control: any) => {
        const formValue = control.value;
        if (formValue.workPermitType && formValue.countryID && formValue.expiryDate) {
          return {
            userWorkPermitID: formValue.userWorkPermitID || 0,
            workPermitType: formValue.workPermitType,
            countryID: formValue.countryID,
            expiryDate: formValue.expiryDate,
            description: formValue.description || ''
          };
        }
        return null;
      }).filter((wp: any) => wp !== null);

      const payload = {
        countryID: finalCountryID,
        mobile: mobile,
        companyID: this.loginData?.companyID || this.parserDetails?.basicDetails?.companyID || 0,
        firstName: firstName,
        lastName: lastName,
        email: email,
        overallExperience: parseInt(parsed?.overallExperience) || 0,
        gender: this.professionalDetailsFormGroup?.value?.gender || '',
        language: (this.professionalDetailsFormGroup?.value?.language || []).join(','),
        address: this.candidateFormGroup?.value?.address || '',
        stateID: finalStateID,
        cityID: finalCityID,
        postalCode: this.candidateFormGroup?.value?.postalCode || '',
        professionalSummary: parsed?.professionalSummary || '',
        invitationFrom: this.loginData?.userID || 1,
        jobPostID: this.selectedJobPostID || 0,
        maritalStatus: parsed?.maritalStatus || '',
        dateOfBirth: this.professionalDetailsFormGroup?.value?.dateOfBirth || null,
        userSkills: cleanedSkills,
        userWorkPermits: workPermits,
        matchAnalysis: this.parserDetails?.matchAnalysis ? JSON.stringify(this.parserDetails.matchAnalysis) : '',
        updateUser: this.updateUserFlag
      };
      this.cs.postCandidateInvitation2(payload).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Candidate info submitted successfully!'
          });
          this.updatedCandidateMap[ email ] = {
            FirstName: payload.firstName,
            LastName: payload.lastName
          };
          this.onClose();
          if (this.isFromResumeParse) {
            this.lastUploadedCandidateEmail = payload.email;
            this.fetchAllCandidate(true);
          } else {
            this.fetchAllCandidate();
          }
          this.isSubmitting = false;
          this.loadingService.hideLoading();
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to submit candidate information.'
          });
          this.isSubmitting = false;
          this.loadingService.hideLoading();
        }
      });
    } else {
      this.isSubmitting = false;
      this.loadingService.hideLoading();
    }
  }
  validateAndFixFormData(): void {
    const currentStateID = this.candidateFormGroup?.get('stateID')?.value;
    const currentCityID = this.candidateFormGroup?.get('cityID')?.value;
    if ((!currentStateID || currentStateID === 0 || currentStateID === '') && currentCityID && currentCityID > 0) {
      const cityData = this.masterData?.cities?.find(c => c.cityID === currentCityID);
      if (cityData && cityData.stateID) {
        this.candidateFormGroup?.get('stateID')?.setValue(cityData.stateID);
      }
    }
    const locationID = this.candidateFormGroup?.get('locationID')?.value;
    if ((!currentCityID || currentCityID === 0 || currentCityID === '') && locationID) {
      const cityData = this.masterData?.cities?.find(c => c.cityID === parseInt(locationID));
      if (cityData) {
        this.candidateFormGroup?.get('cityID')?.setValue(cityData.cityID);
        if (!currentStateID || currentStateID === 0 || currentStateID === '') {
          this.candidateFormGroup?.get('stateID')?.setValue(cityData.stateID);
        }
      }
    }
  }
  markAllAsTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markAllAsTouched(control);
      }
    });
  }
  rescheduleInterview(indd: number) {
    this.interviewForm.patchValue({
      candidateEmail: this.candidateList[ indd ].email,
      round: this.candidateList[ indd ].currentRound,
      jobPostCode: this.jobData.jobPostCode
    })
    if (this.candidateList[ indd ].interviewType != 1 && !this.candidateList[ indd ].currentRound) {
      this.interviewForm.patchValue({
        round: 1
      })
    }
    if (this.interviewForm.get('interviewerType')?.value && this.filteredInterviewers?.length > 0) {
      this.interviewForm.get('interviewerEmail')?.enable();
    } else {
      this.interviewForm.get('interviewerEmail')?.disable();
    }
    this.visible = true;
    this.interviewForm.controls[ 'startTime' ].valueChanges.subscribe(val => {
      this.updateMinSelectableTime(val);
    })
  }
  ngAfterViewInit(): void {
    if (this.toggleablePanel) {
      this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel1) {
      this.toggleablePanel1.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel1.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePane2) {
      this.toggleablePane2.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePane2.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel3) {
      this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel4) {
      this.toggleablePanel4.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel4.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel5) {
      this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel6) {
      this.toggleablePanel6.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel6.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel7) {
      this.toggleablePanel7.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel7.expandIcon = 'pi pi-chevron-up';
    }
  }
  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.filterForm.get('searchParameter')?.setValue(this.filterForm.get('searchParameter')?.value?.trim() || '');
    this.applyClientSideSearch();
  }
  applyClientSideSearch() {
    const searchTerm = this.filterForm.get('searchParameter')?.value || '';
    if (this.allCandidates.length === 0) {
      if (!this.isLoadingCandidates) {
        this.fetchAllCandidate();
      }
      return;
    }
    if (searchTerm && searchTerm.trim() !== '') {
      const searchLower = searchTerm.toLowerCase().trim();
      this.filteredCandidates = this.allCandidates.filter((candidate: any) => {
        const candidateName = (candidate.name || '').toLowerCase();
        const candidateEmail = (candidate.email || '').toLowerCase();
        const skills = candidate.skills || [];
        const skillNames = skills.map((skill: any) => (skill.skillName || '').toLowerCase()).join(' ');
        const currentLocation = this.getLocationName(candidate.currentLocationCityID).toLowerCase();
        const preferredLocation = this.getLocationName(candidate.preferedLocationCityID).toLowerCase();
        const educations = candidate.educations || [];
        const educationInfo = educations.map((edu: any) => {
          const degreeName = this.getDegreeName(edu.degreeID).toLowerCase();
          const schoolName = (edu.school || '').toLowerCase();
          return `${degreeName} ${schoolName}`;
        }).join(' ');
        const employments = candidate.employments || [];
        const employmentInfo = employments.map((emp: any) => {
          const companyName = (emp.companyName || '').toLowerCase();
          const jobTitle = (emp.jobTitle || '').toLowerCase();
          return `${companyName} ${jobTitle}`;
        }).join(' ');
        const professionalSummary = (candidate.professionalSummary || '').toLowerCase();
        const experience = (candidate.experience || 0).toString().toLowerCase();
        const experienceText = `${experience} year${parseInt(experience) > 1 ? 's' : ''}`;
        const fresherTerms = [ 'fresher', 'fresh', 'entry level', '0 year', '0 years', 'no experience' ];
        return candidateName.includes(searchLower) ||
          candidateEmail.includes(searchLower) ||
          skillNames.includes(searchLower) ||
          currentLocation.includes(searchLower) ||
          preferredLocation.includes(searchLower) ||
          educationInfo.includes(searchLower) ||
          employmentInfo.includes(searchLower) ||
          professionalSummary.includes(searchLower) ||
          experience.includes(searchLower) ||
          experienceText.includes(searchLower) ||
          (fresherTerms.some(term => term.includes(searchLower)) && experience === '0');
      });
    } else {
      this.filteredCandidates = [ ...this.allCandidates ];
    }
    const educationFilter = this.filterForm.get('education')?.value;
    if (educationFilter && educationFilter.trim() !== '') {
      const educationLower = educationFilter.toLowerCase().trim();
      this.filteredCandidates = this.filteredCandidates.filter((candidate: any) => {
        const educations = candidate.educations || [];
        const matches = educations.some((edu: any) => {
          const degreeName = this.getDegreeName(edu.degreeID).toLowerCase();
          const schoolName = (edu.school || '').toLowerCase();
          const matchesEducation = degreeName.includes(educationLower) || schoolName.includes(educationLower);
          return matchesEducation;
        });
        return matches;
      });
    }
    const designationFilter = this.filterForm.get('designation')?.value;
    if (designationFilter && designationFilter.trim() !== '') {
      const designationLower = designationFilter.toLowerCase().trim();
      this.filteredCandidates = this.filteredCandidates.filter((candidate: any) => {
        const employments = candidate.employments || [];
        const matches = employments.some((emp: any) => {
          const jobTitle = (emp.jobTitle || '').toLowerCase();
          const matchesDesignation = jobTitle.includes(designationLower);
          return matchesDesignation;
        });
        return matches;
      });
    }
    const interviewStatusFilter = this.filterForm.get('interviewStatus')?.value;
    if (interviewStatusFilter && interviewStatusFilter.length > 0) {
      this.filteredCandidates = this.filteredCandidates.filter((candidate: any) => {
        const candidateStatus = (candidate.status || '').toLowerCase();
        const matchesStatus = interviewStatusFilter.some((status: string) => {
          const statusLower = status.toLowerCase();
          if (candidateStatus === statusLower) {
            return true;
          }
          const statusVariations: { [ key: string ]: string[] } = {
            'final review': [ 'decisionpending', 'final review', 'finalreview' ],
            'decisionpending': [ 'final review', 'decisionpending', 'finalreview' ],
            'finalreview': [ 'final review', 'decisionpending', 'finalreview' ],
            'feedback pending': [ 'feedbackpending', 'feedback pending' ],
            'feedbackpending': [ 'feedback pending', 'feedbackpending' ],
            'interview completed': [ 'interviewcompleted', 'interview completed' ],
            'interviewcompleted': [ 'interview completed', 'interviewcompleted' ],
            'cancelled by company': [ 'cancelledbycompany', 'cancelled by company' ],
            'cancelledbycompany': [ 'cancelled by company', 'cancelledbycompany' ],
            'cancelled by candidate': [ 'cancelledbycandidate', 'cancelled by candidate' ],
            'cancelledbycandidate': [ 'cancelled by candidate', 'cancelledbycandidate' ],
            'cancelled by interviewer': [ 'cancelledbyinterviewer', 'cancelled by interviewer' ],
            'cancelledbyinterviewer': [ 'cancelled by interviewer', 'cancelledbyinterviewer' ],
            'email sent': [ 'emailsent', 'email sent' ],
            'emailsent': [ 'email sent', 'emailsent' ],
            'not shortlisted': [ 'notshortlisted', 'not shortlisted' ],
            'notshortlisted': [ 'not shortlisted', 'notshortlisted' ],
            'shortlisted': [ 'appshortlisted', 'shortlisted' ],
            'appshortlisted': [ 'shortlisted', 'appshortlisted' ],
            'on hold': [ 'onhold', 'on hold' ],
            'onhold': [ 'on hold', 'onhold' ],
            'no show': [ 'noshow', 'no show' ],
            'noshow': [ 'no show', 'noshow' ],
            'interview scheduled': [ 'interviewscheduled', 'interview scheduled' ],
            'interviewscheduled': [ 'interview scheduled', 'interviewscheduled' ],
            'special interview scheduled': [ 'specialinterviewscheduled', 'special interview scheduled' ],
            'specialinterviewscheduled': [ 'special interview scheduled', 'specialinterviewscheduled' ],
            'in progress': [ 'inprogress', 'in progress' ],
            'inprogress': [ 'in progress', 'inprogress' ],
            'rescheduled': [ 'rescheduletriggered', 'rescheduled' ],
            'rescheduletriggered': [ 'rescheduled', 'rescheduletriggered' ],
            'reschedule triggered': [ 'rescheduletriggered', 'reschedule triggered' ],
            'linkresent': [ 'link resent', 'linkresent' ],
            'link resent': [ 'linkresent', 'link resent' ],
            'positioncancelled': [ 'position cancelled', 'positioncancelled' ],
            'position cancelled': [ 'positioncancelled', 'position cancelled' ]
          };
          const candidateVariations = statusVariations[ candidateStatus ] || [ candidateStatus ];
          const filterVariations = statusVariations[ statusLower ] || [ statusLower ];
          return candidateVariations.some(candidateVar =>
            filterVariations.some(filterVar => candidateVar === filterVar)
          );
        });
        return matchesStatus;
      });
    }
    this.applyClientSidePagination();
  }
  applyClientSidePagination() {
    const pageSize = 10;
    const currentPage = this.filterForm.value.pageOffSet || 1;
    this.totalRecords = this.filteredCandidates.length;
    this.totalPages = Math.ceil(this.totalRecords / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    this.candidateList = this.filteredCandidates.slice(startIndex, endIndex);
    this.paginationArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }
  paginateList(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.filterForm.get('pageOffSet')?.setValue(page);
      this.applyClientSidePagination();
    }
  }
  onClearFilterClick() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("job-seekers-applied-filter");
    }
    this.candidateName = '';
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.filteredCandidates = [ ...this.allCandidates ];
    this.applyClientSidePagination();
  }
  fetchAllCandidate(triggerResumeUpload: boolean = false) {
    if (this.isComponentDestroyed) {
      return;
    }
    if (!this.filterForm.get('jobPostID')?.value && this.jobId) {
      this.filterForm.patchValue({ jobPostID: this.jobId });
    }
    const jobPostID = this.filterForm.get('jobPostID')?.value;
    if (!jobPostID) {
      this.loader.hideLoading();
      return;
    }
    const currentSortBy = this.filterForm.get('sortBy')?.value;
    if (!currentSortBy || currentSortBy === '') {
      this.filterForm.patchValue({ sortBy: 'AppliedDate_Asc' });
    }
    if (this.isLoadingCandidates) {
      return;
    }
    if (this.fetchAllCandidateSubscription) {
      this.fetchAllCandidateSubscription.unsubscribe();
      this.fetchAllCandidateSubscription = undefined;
    }
    if (this.allCandidates.length === 0) {
      this.isLoadingCandidates = true;
      setTimeout(() => {
        if (this.isLoadingCandidates && !this.isComponentDestroyed) {
          this.isLoadingCandidates = false;
        }
      }, 10000);
    }
    this.isLoadingCandidates = true;
    this.loader.showLoading()
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-seekers-applied-filter", JSON.stringify(this.filterForm.value));
    }
    const backendPayload = { ...this.filterForm.value };
    if (!backendPayload.location || !Array.isArray(backendPayload.location)) {
      backendPayload.location = [];
    }
    if (!backendPayload.skills || !Array.isArray(backendPayload.skills)) {
      backendPayload.skills = [];
    }
    if (!backendPayload.departmentAndRole || !Array.isArray(backendPayload.departmentAndRole)) {
      backendPayload.departmentAndRole = [];
    }
    if (!backendPayload.industry || !Array.isArray(backendPayload.industry)) {
      backendPayload.industry = [];
    }
    if (!backendPayload.interviewStatus || !Array.isArray(backendPayload.interviewStatus) || backendPayload.interviewStatus.length === 0) {
      delete backendPayload.interviewStatus;
    }
    const searchTerm = backendPayload.searchParameter || '';
    backendPayload.searchParameter = '';
    if (!backendPayload.currentCompany || backendPayload.currentCompany.trim() === '') {
      delete backendPayload.currentCompany;
    }
    if (!backendPayload.currentDesignation || backendPayload.currentDesignation.trim() === '') {
      delete backendPayload.currentDesignation;
    }
    if (!backendPayload.education || backendPayload.education.trim() === '') {
      delete backendPayload.education;
    }
    if (!backendPayload.designation || backendPayload.designation.trim() === '') {
      delete backendPayload.designation;
    }
    if (!backendPayload.minExp || backendPayload.minExp === 0) {
      backendPayload.minExp = null;
    }
    if (!backendPayload.maxExp || backendPayload.maxExp === 0) {
      backendPayload.maxExp = null;
    }
    if (!backendPayload.minSal || backendPayload.minSal === 0) {
      backendPayload.minSal = null;
    }
    if (!backendPayload.maxSal || backendPayload.maxSal === 0) {
      backendPayload.maxSal = null;
    }
    if (backendPayload.sortBy && typeof backendPayload.sortBy === 'object' && backendPayload.sortBy.value) {
      backendPayload.sortBy = backendPayload.sortBy.value;
    } else if (!backendPayload.sortBy) {
      backendPayload.sortBy = 'AppliedDate_Asc';
    }
    backendPayload.pageSize = 1000;
    backendPayload.pageOffSet = 1;
    this.fetchAllCandidateSubscription = this.service.getAppliedJobSeeker(backendPayload).subscribe({
      next: (data: any) => {
        if (this.isComponentDestroyed) {
          return;
        }
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[ key ])) {
            this.setValueCount(data.data[ key ])
          }
        })
        this.paginationArray = []
        this.candidateList = []
        let allCandidates = data.data.appliedCandidates
        this.totalRecords = data.data.totalRecords || allCandidates.length;
        this.totalPages = data.data.totalPages || Math.ceil(this.totalRecords / (this.filterForm.value.pageSize || 10));
        if (searchTerm && searchTerm.trim() !== '') {
          const searchLower = searchTerm.toLowerCase().trim();
          allCandidates = allCandidates.filter((candidate: any) => {
            const candidateName = (candidate.name || '').toLowerCase();
            const candidateEmail = (candidate.email || '').toLowerCase();
            return candidateName.includes(searchLower) || candidateEmail.includes(searchLower);
          });
        }
        this.allCandidates = allCandidates;
        this.filteredCandidates = [ ...allCandidates ];
        this.applyClientSideSearch();
        this.populateInterviewStatusFromCandidates();
        this.candidateList = this.candidateList.map((e: any) => {
          if (e.skills && Array.isArray(e.skills) && this.masterData?.skills) {
            e.skills = e.skills.map((skill: any) => {
              if (skill.skillName && skill.skillName.trim() !== '') {
                return skill;
              }
              const masterSkill = this.masterData.skills.find((ms: any) => ms.skillID === skill.skillID);
              return {
                ...skill,
                skillName: masterSkill?.skillName || `Skill ${skill.skillID}` || 'Unknown Skill'
              };
            });
          }
          const selectedInterviewType = this.masterData.interviewTypes.find(
            type => type.interviewTypeID === e.currentRound
          );
          if (
            selectedInterviewType &&
            [ "Virtual", "Coding Test" ].includes(selectedInterviewType.interviewTypeName) &&
            !e.interviewType
          ) {
            e.interviewType = selectedInterviewType.interviewTypeID;
          }
          if (!e.interviewTypeName && selectedInterviewType) {
            e.interviewTypeName = selectedInterviewType.interviewTypeName;
          }
          let formObject = { ...e }
          if (this.updatedCandidateMap[ formObject.email ]) {
            formObject.firstName = this.updatedCandidateMap[ formObject.email ].FirstName;
            formObject.lastName = this.updatedCandidateMap[ formObject.email ].LastName;
          }
          if (formObject?.profilePhoto) {
            this.commonService.getFiles(formObject.profilePhoto).subscribe({
              next: (res: Blob) => {
                const url = URL.createObjectURL(res);
                const img = new Image();
                img.src = url;
                img.onload = () => {
                  formObject[ 'profilePhoto' ] = url
                }
                img.onerror = () => {
                  URL.revokeObjectURL(url);
                  formObject[ 'profilePhoto' ] = this.images.dummy;
                }
              },
              error: (err) => {
                formObject[ 'profilePhoto' ] = this.images.dummy;
              }
            })
          } else {
            formObject[ 'profilePhoto' ] = this.images.dummy;
          }
          formObject[ 'status' ] = formObject[ 'status' ] == '' ? 'Applied' : formObject[ 'status' ]
          return formObject
        })
        this.populateInterviewStatusFromCandidates();
        if (triggerResumeUpload && this.isFromResumeParse && this.lastUploadedCandidateEmail) {
          const parsedEmail = this.lastUploadedCandidateEmail.toLowerCase();
          const matched = this.candidateList.find((c: any) => c.email?.toLowerCase() === parsedEmail);
          if (matched?.userID && typeof matched.userID === 'number' && matched.userID > 0) {
            this.currentUploadedUserID = matched.userID;
            if (this.file && this.file instanceof File) {
              this.resumeUploadInProgress = true;
              setTimeout(async () => {
                await this.uploadParsedResumeFile(this.currentUploadedUserID);
              }, 1000);
            } else {
              setTimeout(() => {
                this.ensureResumeUpload();
              }, 2000);
            }
          } else {
            if (this.currentUploadedUserID && this.file && this.file instanceof File) {
              this.resumeUploadInProgress = true;
              setTimeout(async () => {
                await this.uploadParsedResumeFile(this.currentUploadedUserID);
              }, 1000);
            } else {
              setTimeout(() => {
                this.ensureResumeUpload();
              }, 3000);
            }
          }
        }
        setTimeout(() => {
          if (!this.isComponentDestroyed) {
            this.ensureResumeUpload();
          }
        }, 2000);
        this.isLoadingCandidates = false;
        this.loader.hideLoading();
        this.fetchAllCandidateSubscription = undefined;
      },
      error: (err: any) => {
        if (this.isComponentDestroyed) {
          return;
        }
        if (err?.status !== 401) {
          let errorMessage: any = sessionStorage.getItem('errorMassage')
          this.toastService.add({
            severity: 'error',
            detail: errorMessage,
            summary: 'User list',
            life: 3000
          });
        }
        this.isLoadingCandidates = false;
        this.loader.hideLoading();
        this.fetchAllCandidateSubscription = undefined;
      }
    })
  }
  async uploadParsedResumeFile(userID: number | null, retryCount: number = 0): Promise<void> {
    if (!this.file) {
      if (retryCount < 5) {
        await this.delay(2000);
        return this.uploadParsedResumeFile(userID, retryCount + 1);
      }
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
      return;
    }
    if (!userID || typeof userID !== 'number' || userID <= 0) {
      if (retryCount < 5) {
        await this.delay(2000);
        return this.uploadParsedResumeFile(userID, retryCount + 1);
      }
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
      return;
    }
    if (!(this.file instanceof File)) {
      if (retryCount < 5) {
        await this.delay(2000);
        return this.uploadParsedResumeFile(userID, retryCount + 1);
      }
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
      return;
    }
    if (this.file.size === 0) {
      if (retryCount < 5) {
        await this.delay(2000);
        return this.uploadParsedResumeFile(userID, retryCount + 1);
      }
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
      return;
    }
    const maxSize = 5 * 1024 * 1024;
    if (this.file.size > maxSize) {
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Failed',
        detail: 'File size should be less than 5MB.'
      });
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
      return;
    }
    const allowedTypes = [ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ];
    if (!allowedTypes.includes(this.file.type)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Failed',
        detail: 'Only PDF and DOCX files are allowed.'
      });
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
      return;
    }
    const fileName = this.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    if (fileName !== this.file.name) {
      this.file = new File([ this.file ], fileName, { type: this.file.type });
    }
    try {
      const uploadRes = await firstValueFrom(this.cs.uploadCanddiateResume(userID, this.file));
      this.uploadedFileName = this.file.name;
      this.toastService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Resume uploaded successfully!'
      });
      this.clearFileInput();
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
    } catch (error: any) {
      let errorMessage = 'Unknown error';
      if (error.error && typeof error.error === 'object') {
        errorMessage = error.error.message || error.error.error || JSON.stringify(error.error);
      } else if (error.error && typeof error.error === 'string') {
        errorMessage = error.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      if (error.status === 405) {
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Candidate information has been saved successfully.'
        });
        this.clearFileInput();
        this.isFromResumeParse = false;
        this.resumeUploadInProgress = false;
        return;
      }
      if (error.status === 400) {
        const isFolderError = errorMessage.toLowerCase().includes('folder not exist') ||
          errorMessage.toLowerCase().includes('folder not exits') ||
          errorMessage.toLowerCase().includes('folder does not exist') ||
          errorMessage.toLowerCase().includes('directory not found');
        if (isFolderError) {
          if (retryCount < 3) {
            await this.delay(3000);
            return this.uploadParsedResumeFile(userID, retryCount + 1);
          } else {
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Candidate information has been saved successfully. Resume upload will be handled by the server administrator.'
            });
            this.clearFileInput();
            this.isFromResumeParse = false;
            this.resumeUploadInProgress = false;
          }
        } else {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Candidate information has been saved successfully.'
          });
          this.clearFileInput();
          this.isFromResumeParse = false;
          this.resumeUploadInProgress = false;
        }
      } else if (error.status === 0 || !error.status) {
        if (retryCount < 5) {
          const delay = Math.min(2000 * Math.pow(2, retryCount), 30000);
          await this.delay(delay);
          return this.uploadParsedResumeFile(userID, retryCount + 1);
        }
        this.isFromResumeParse = false;
        this.resumeUploadInProgress = false;
      } else if (error.status >= 500) {
        if (retryCount < 5) {
          const delay = Math.min(2000 * Math.pow(2, retryCount), 30000);
          await this.delay(delay);
          return this.uploadParsedResumeFile(userID, retryCount + 1);
        }
        this.isFromResumeParse = false;
        this.resumeUploadInProgress = false;
      } else {
        if (retryCount < 3) {
          await this.delay(3000);
          return this.uploadParsedResumeFile(userID, retryCount + 1);
        }
        this.isFromResumeParse = false;
        this.resumeUploadInProgress = false;
      }
    } finally {
      this.isFromResumeParse = false;
      this.resumeUploadInProgress = false;
      this.loader.hideLoading();
    }
  }
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  private ensureResumeUpload(retryCount: number = 0) {
    if (this.isFromResumeParse &&
      this.lastUploadedCandidateEmail &&
      this.validateFileState() &&
      !this.resumeUploadInProgress) {
      const parsedEmail = this.lastUploadedCandidateEmail.toLowerCase();
      const matched = this.candidateList.find((c: any) => c.email?.toLowerCase() === parsedEmail);
      if (matched?.userID && typeof matched.userID === 'number' && matched.userID > 0) {
        this.currentUploadedUserID = matched.userID;
        this.resumeUploadInProgress = true;
        setTimeout(async () => {
          await this.uploadParsedResumeFile(this.currentUploadedUserID);
        }, 1000);
      } else if (this.currentUploadedUserID && typeof this.currentUploadedUserID === 'number' && this.currentUploadedUserID > 0) {
        this.resumeUploadInProgress = true;
        setTimeout(async () => {
          await this.uploadParsedResumeFile(this.currentUploadedUserID);
        }, 1000);
      } else {
        if (retryCount < 10) {
          setTimeout(() => {
            this.ensureResumeUpload(retryCount + 1);
          }, 5000);
        } else {
          this.isFromResumeParse = false;
          this.resumeUploadInProgress = false;
        }
      }
    }
  }
  public retryResumeUpload() {
    this.resumeUploadInProgress = false;
    this.ensureResumeUpload();
  }
  private validateFileState(): boolean {
    if (!this.file) {
      return false;
    }
    if (!(this.file instanceof File)) {
      return false;
    }
    if (this.file.size === 0) {
      return false;
    }
    if (this.file.size > 5 * 1024 * 1024) {
      return false;
    }
    const allowedTypes = [ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ];
    if (!allowedTypes.includes(this.file.type)) {
      return false;
    }
    return true;
  }
  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[ 0 ])[ 0 ]
    if (temp.startsWith('department')) {
      data.forEach((element: any) => {
        let indexTemp = this.departmentFilterList.findIndex((department: any) => element.departmentID === department.departmentID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.departmentFilterList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.departmentFilterList = formObject
          this.departmentFilterListMaster = JSON.parse(JSON.stringify(this.departmentFilterList))
        }
      });
    }
    if (temp.startsWith('industry')) {
      data.forEach((element: any) => {
        let indexTemp = this.IndustryFilterList.findIndex((industry: any) => element.industryID === industry.industryID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.IndustryFilterList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.IndustryFilterList = formObject
          this.IndustryFilterListMaster = JSON.parse(JSON.stringify(this.IndustryFilterList))
        }
      });
    }
    if (temp.startsWith('location')) {
      data.forEach((element: any) => {
        let indexTemp = this.locationFilterList.findIndex((cities: any) => element.locationID === cities.cityID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.locationFilterList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.locationFilterList = formObject
          this.locationFilterListMaster = JSON.parse(JSON.stringify(this.locationFilterList))
        }
      });
    }
    if (temp.startsWith('interviewStatus')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewStatusList.findIndex((statusData: any) => element.interviewStatus.toLowerCase() === statusData.name.toLowerCase())
        if (indexTemp === -1) {
          indexTemp = this.interviewStatusList.findIndex((statusData: any) => element.interviewStatus.toLowerCase() === statusData.value.toLowerCase())
        }
        if (indexTemp === -1) {
          const statusVariations: { [ key: string ]: string } = {
            'onhold': 'On Hold',
            'rescheduletriggered': 'Rescheduled',
            'linkresent': 'Email Sent',
            'positioncancelled': 'Cancelled By Company',
            'nowshow': 'No Show'
          };
          const normalizedApiStatus = element.interviewStatus.toLowerCase();
          const mappedStatus = statusVariations[ normalizedApiStatus ];
          if (mappedStatus) {
            indexTemp = this.interviewStatusList.findIndex((statusData: any) => statusData.name.toLowerCase() === mappedStatus.toLowerCase())
          }
        }
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewStatusList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.interviewStatusList = formObject
          this.interviewStatusListMaster = JSON.parse(JSON.stringify(this.interviewStatusList))
        }
      });
      this.populateInterviewStatusFromCandidates();
    }
  }
  getLocationCount() {
    let count = 0
    if (this.locationFilterList.length > 0) {
      this.locationFilterList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }
  getCheckedLocation(id: any) {
    let temp = this.filterForm.value.location
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }
  locationClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.location
    if (e.target.checked) {
      temp.push(data.cityID)
      this.filterForm.get('location')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.cityID)
      temp.splice(ind, 1)
      this.filterForm.get('location')?.setValue(temp)
    }
  }
  getDepartmentCount() {
    let count = 0
    if (this.departmentFilterList.length > 0) {
      this.departmentFilterList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }
  getCheckedDepartment(id: any) {
    let temp = this.filterForm.value.departmentAndRole
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }
  DepartmentClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.departmentAndRole
    if (e.target.checked) {
      temp.push(data.departmentID)
      this.filterForm.get('departmentAndRole')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.departmentID)
      temp.splice(ind, 1)
      this.filterForm.get('departmentAndRole')?.setValue(temp)
    }
  }
  searchDepartment(e: any) {
    let temp = JSON.parse(JSON.stringify(this.departmentFilterListMaster))
    if (temp.length == 0) {
      temp = JSON.parse(JSON.stringify(this.departmentFilterList))
    }
    if (e.target.value.length >= 1) {
      temp = temp.filter((item: any) => item.departmentName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.departmentFilterList = temp
    }
    else {
      this.departmentFilterList = this.departmentFilterListMaster
    }
  }
  getIndustryCount() {
    let count = 0
    if (this.IndustryFilterList.length > 0) {
      this.IndustryFilterList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }
  getCheckedIndustry(id: any) {
    let temp = this.filterForm.value.industry
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }
  IndustryClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.industry
    if (e.target.checked) {
      temp.push(data.industryID)
      this.filterForm.get('industry')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.industryID)
      temp.splice(ind, 1)
      this.filterForm.get('industry')?.setValue(temp)
    }
  }
  searchIndustry(e: any) {
    let temp = JSON.parse(JSON.stringify(this.IndustryFilterListMaster))
    if (temp.length == 0) {
      temp = JSON.parse(JSON.stringify(this.IndustryFilterList))
    }
    if (e.target.value.length >= 1) {
      temp = temp.filter((item: any) => item.industryName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.IndustryFilterList = temp
    }
    else {
      this.IndustryFilterList = this.IndustryFilterListMaster
    }
  }
  SkillsClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.skills;
    if (e.target.checked) {
      temp.push(data.skillID);
    } else {
      let ind = temp.findIndex((element: any) => element === data.skillID);
      temp.splice(ind, 1);
    }
    this.filterForm.get('skills')?.setValue(temp);
    this.sortCheckedSkillsToTop();
  }
  sortCheckedSkillsToTop() {
    this.skillsFilterList.sort((a: any, b: any) => {
      const aChecked = this.getCheckedSkills(a.skillID);
      const bChecked = this.getCheckedSkills(b.skillID);
      return Number(bChecked) - Number(aChecked);
    });
  }
  getCheckedSkills(id: any) {
    let temp = this.filterForm.value.skills;
    return temp.includes(id);
  }
  searchSkills(e: any) {
    let temp = JSON.parse(JSON.stringify(this.skillsFilterListMaster))
    if (temp.length == 0) {
      temp = JSON.parse(JSON.stringify(this.skillsFilterList))
    }
    if (e.target.value.length >= 1) {
      temp = temp.filter((item: any) => item.skillName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.skillsFilterList = temp
    }
    else {
      this.skillsFilterList = this.skillsFilterListMaster
    }
    this.sortCheckedSkillsToTop();
  }
  getStatusCount() {
    let count = 0
    if (this.interviewStatusList.length > 0) {
      this.interviewStatusList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }
  getCheckedStatus(id: any) {
    let temp = this.filterForm.value.interviewStatus;
    if (!temp || !Array.isArray(temp)) {
      return false;
    }
    let ind = 0;
    ind = temp.findIndex((element: any) => element.toLowerCase() === id.toLowerCase());
    if (ind != -1) {
      return true;
    }
    return false;
  }
  statusChecked(e: any, data: any) {
    let temp: any = this.filterForm.value.interviewStatus || [];
    if (e.target.checked) {
      temp.push(data.name.toLowerCase());
      this.filterForm.get('interviewStatus')?.setValue(temp);
    } else {
      let ind = 0;
      ind = temp.findIndex((element: any) => element === data.name.toLowerCase());
      temp.splice(ind, 1);
      this.filterForm.get('interviewStatus')?.setValue(temp);
    }
  }
  searchStatus(e: any) {
    let temp = JSON.parse(JSON.stringify(this.interviewStatusListMaster))
    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.name.toLowerCase().includes(e?.target?.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.interviewStatusList = temp
    }
    else {
      this.interviewStatusList = this.interviewStatusListMaster
    }
  }
  toggleStatus(data: any): void {
    let temp: any = this.filterForm.value.interviewStatus || [];
    const index = temp.findIndex((element: any) => element.toLowerCase() === data.name.toLowerCase());
    if (index === -1) {
      temp.push(data.name.toLowerCase());
    } else {
      temp.splice(index, 1);
    }
    this.filterForm.get('interviewStatus')?.setValue([ ...temp ]);
  }
  getStatusDisplayName(statusName: any): string {
    switch (statusName) {
      case 'Shortlisted':
        return 'Shortlisted';
      case 'NotShortlisted':
        return 'Not Shortlisted';
      case 'CancelledByCandidate':
        return 'Cancelled By Candidate';
      case 'CancelledByInterviewer':
        return 'Cancelled By Interviewer';
      case 'CancelledByCompany':
        return 'Cancelled By Company';
      case 'InterviewScheduled':
        return 'Interview Scheduled';
      case 'SpecialInterviewScheduled':
        return 'Special Interview Scheduled';
      case 'InterviewCompleted':
        return 'Interview Completed';
      case 'FeedbackPending':
        return 'Feedback Pending';
      case 'Pending':
        return 'Pending';
      case 'EmailSent':
        return 'Email Sent';
      case 'Selected':
        return 'Selected';
      case 'Rejected':
        return 'Rejected';
      case 'OnHold':
        return 'On Hold';
      case 'DecisionPending':
        return 'Final Review';
      case 'FinalReview':
        return 'Final Review';
      case 'NoShow':
        return 'No Show';
      case 'Inprogress':
        return 'In Progress';
      case 'Applied':
        return 'Applied';
      case 'ActionNeeded':
        return 'Action Needed';
      case 'LinkResent':
        return 'Link Resent';
      case 'RescheduleTriggered':
        return 'Reschedule Triggered';
      case 'PositionCancelled':
        return 'Position Cancelled';
      case 'AppShortlisted':
        return 'Shortlisted';
      default:
        return statusName;
    }
  }
  populateInterviewStatusFromCandidates() {
    this.interviewStatusList.forEach((status: any) => {
      status.display = false;
      status.count = 0;
    });
    const allCandidateStatuses = this.candidateList.map((candidate: any) => candidate.status || 'Applied');
    const uniqueStatuses: string[] = [ ...new Set(allCandidateStatuses) ] as string[];
    uniqueStatuses.forEach((candidateStatus: string) => {
      let matchingStatus = this.interviewStatusList.find((status: any) =>
        status.name.toLowerCase() === candidateStatus.toLowerCase()
      );
      if (!matchingStatus) {
        const statusVariations: { [ key: string ]: string } = {
          'Inprogress': 'In Progress',
          'In Progress': 'In Progress',
          'In-Progress': 'In Progress',
          'InterviewScheduled': 'Interview Scheduled',
          'Interview Scheduled': 'Interview Scheduled',
          'SpecialInterviewScheduled': 'Special Interview Scheduled',
          'Special Interview Scheduled': 'Special Interview Scheduled',
          'NoShow': 'No Show',
          'No Show': 'No Show',
          'DecisionPending': 'Final Review',
          'FinalReview': 'Final Review',
          'Final Review': 'Final Review',
          'FeedbackPending': 'Feedback Pending',
          'Feedback Pending': 'Feedback Pending',
          'InterviewCompleted': 'Interview Completed',
          'Interview Completed': 'Interview Completed',
          'CancelledByCompany': 'Cancelled By Company',
          'Cancelled By Company': 'Cancelled By Company',
          'CancelledByCandidate': 'Cancelled By Candidate',
          'Cancelled By Candidate': 'Cancelled By Candidate',
          'CancelledByInterviewer': 'Cancelled By Interviewer',
          'Cancelled By Interviewer': 'Cancelled By Interviewer',
          'EmailSent': 'Email Sent',
          'Email Sent': 'Email Sent',
          'NotShortlisted': 'Not Shortlisted',
          'Not Shortlisted': 'Not Shortlisted',
          'AppShortlisted': 'Shortlisted',
          'Shortlisted': 'Shortlisted',
          'OnHold': 'On Hold',
          'On Hold': 'On Hold',
          'Rescheduled': 'Rescheduled',
          'RescheduleTriggered': 'Reschedule Triggered',
          'LinkResent': 'Link Resent',
          'PositionCancelled': 'Position Cancelled'
        };
        const mappedStatus = statusVariations[ candidateStatus ] || candidateStatus;
        matchingStatus = this.interviewStatusList.find((status: any) =>
          status.name.toLowerCase() === mappedStatus.toLowerCase()
        );
      }
      if (matchingStatus) {
        matchingStatus.display = true;
        matchingStatus.count = allCandidateStatuses.filter((s: string) => s.toLowerCase() === candidateStatus.toLowerCase()).length;
      }
    });
    this.interviewStatusListMaster = JSON.parse(JSON.stringify(this.interviewStatusList));
    this.interviewStatusList = this.interviewStatusList.filter((status: any) => status.display);
  }
  isImageValid(imageUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = imageUrl;
    });
  }
  candiateAppliedStatusChanged(event: any, data: any) {
    let formObject = <any>{}
    formObject.jobPostID = this.jobId
    formObject.userID = data.userID
    formObject.currentRound = data.currentRound
    formObject.status = event.value
    formObject.modifiedBy = this.loginData.email
    formObject.modifiedDate = new Date()
  }
  redirectTo(data: any) {
    localStorage.setItem('filterData', JSON.stringify(this.filterForm.value));
    const queryParams: any[] = [ 'source=jobseekers-applied' ];
    if (data.userID) {
      queryParams.push(`candidateID=${data.userID}`);
    }
    if (this.jobPostCode) {
      queryParams.push(`jobCode=${this.jobPostCode}`);
    }
    // Pass jobPostID from the API response (available as jobId or jobData.jobPostID)
    const jobPostID = this.jobId || this.jobData?.jobPostID;
    if (jobPostID) {
      queryParams.push(`jobPostID=${jobPostID}`);
    }
    const queryString = queryParams.join('&');
    this.router.navigateByUrl(`company/view-interview/${data.interviewScheduleID}?${queryString}`);
  }
  canRescheduleInterview(data: any): boolean {
    if (!data?.interviewScheduleID) return false;
    if (!data?.isSpecialRound && (data.interviewType === 1 || data.interviewType === 4 || data.interviewType === 5)) return false;
    const status = (data?.status || '').toString();
    const statusLower = status.toLowerCase();
    const rescheduleCount = data?.resheduleCount ?? data?.rescheduleCount ?? 0;
    if (rescheduleCount >= 2) return false;
    if (status === 'Rejected' || status === 'Failed' || status === 'InterviewCompleted' || status === 'Rescheduled') return false;
    if (status === 'DecisionPending' || status === 'Shortlisted') return false;
    if (statusLower.startsWith('cancel')) return false;
    if (status === 'FinalReview' || status === 'OnHold') return false;
    return true;
  }
  canCancelInterview(data: any): boolean {
    if (!data?.interviewScheduleID) return false;
    if (!data?.isSpecialRound && (data.interviewType === 1 || data.interviewType === 4 || data.interviewType === 5)) return false;
    const status = (data?.status || '').toString();
    const statusLower = status.toLowerCase();
    if (status === 'Rejected' || status === 'Failed' || status === 'InterviewCompleted' || status === 'Rescheduled') return false;
    if (status === 'DecisionPending' || status === 'Shortlisted') return false;
    if (statusLower.startsWith('cancel')) return false;
    if (status === 'FeedbackPending' || status === 'FinalReview' || status === 'OnHold') return false;
    return true;
  }
  onCancelInterview(data: any) {
    if (!this.canCancelInterview(data)) return;
    this.interviewDataToCancel = data;
    this.showReasonForCancelPopup = true;
  }
  validateReasonForCancelInput() {
    this.isInvalidCancelReason = !this.reasonForCancel.trim();
  }
  closesReasonForCancelPopup() {
    this.showReasonForCancelPopup = false;
  }
  addReasonForCancelAndSubmit() {
    if (!this.interviewDataToCancel) return;
    this.loader.showLoading();
    const jobPostID = this.jobId || this.jobData?.jobPostID;
    const payload = {
      interviewScheduleID: this.interviewDataToCancel.interviewScheduleID,
      userID: this.loginData.userID,
      candidateUserID: this.interviewDataToCancel.userID,
      interviewerUserID: this.interviewDataToCancel.interviewerID ?? 0,
      jobPostID: jobPostID,
      CancellationReason: this.reasonForCancel
    } as any;
    this.cs.cancelinterviewbycandidate(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loader.hideLoading();
          this.showReasonForCancelPopup = false;
          this.reasonForCancel = '';
          this.isInvalidCancelReason = true;
          const cancelledStatus = res.data?.status || 'CancelledByCompany';
          const idx = this.candidateList.findIndex(
            (c: any) => c.interviewScheduleID === this.interviewDataToCancel.interviewScheduleID
          );
          if (idx !== -1) {
            this.candidateList[idx].status = cancelledStatus;
            this.candidateList = [ ...this.candidateList ];
            this.cd.detectChanges();
          }
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Cancel Interview',
            detail: 'Interview cancelled successfully!'
          });
          this.filterForm.patchValue({ pageOffSet: 1 }, { emitEvent: false });
          setTimeout(() => this.fetchAllCandidate(), 100);
        }
      },
      error: (err: any) => {
        this.loader.hideLoading();
        this.showReasonForCancelPopup = false;
        this.reasonForCancel = '';
        this.isInvalidCancelReason = true;
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Cancel Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }
  rescheduleInterviewSlotSelection(data: any) {
    if (!this.canRescheduleInterview(data)) return;
    const jobPostID = this.jobId || this.jobData?.jobPostID;
    const jobPostCode = this.jobData?.jobPostCode;
    const scheduleRound = data?.isSpecialRound ? 'special' : 'manual';
    this.router.navigate([ '/company/jobs/schedule-interview-tzv02' ], {
      queryParams: {
        userID: data.userID,
        jobId: jobPostID,
        jobPostCode: jobPostCode,
        interviewScheduleID: data.interviewScheduleID,
        scheduleRound,
        currentRound: data.currentRound,
        totalRounds: data.currentRound ?? data.totalRounds
      }
    });
  }
  redirectToScheduler() {
    localStorage.setItem('reasonForSpecialRound', JSON.stringify(this.reasonForSpecialRound));
    const titleToSend = this.jobData?.jobPostTitle || this.jobData?.jobTitle || this.jobData?.title || null;
    if (titleToSend) {
      sessionStorage.setItem('scheduleJobTitle', titleToSend);
    }
    const designationToSend = this.manualScheduleData?.currentDesignation || null;
    if (designationToSend) {
      sessionStorage.setItem('scheduleCurrentDesignation', designationToSend);
    }
    this.router.navigate([ `/company/jobs/schedule-interview-tzv02` ], {
      queryParams: {
        userID: this.manualScheduleData.userID,
        jobId: this.jobId,
        jobPostCode: this.jobData.jobPostCode,
        scheduleRound: 'special',
        currentRound: this.manualScheduleData.currentRound,
        totalRounds: this.manualScheduleData.totalRounds
      },
      state: {
        jobTitle: titleToSend,
        currentDesignation: designationToSend,
        backUrl: this.router.url
      }
    })
  }
  redirectToManualScheduler(data: any) {
    if (this.jobData?.status?.toUpperCase() === 'CLOSED') {
      this.toastService.add({
        severity: 'error',
        summary: 'Cannot Schedule Interview',
        detail: 'Interviews cannot be scheduled for closed jobs.',
        life: 3000
      });
      return;
    }

    localStorage.setItem('reasonForSpecialRound', JSON.stringify(this.reasonForSpecialRound));
    const titleToSend = this.jobData?.jobPostTitle || this.jobData?.jobTitle || this.jobData?.title || null;
    if (titleToSend) {
      sessionStorage.setItem('scheduleJobTitle', titleToSend);
    }
    const designationToSend = data?.currentDesignation || data?.employments?.[ 0 ]?.jobTitle || null;
    if (designationToSend) {
      sessionStorage.setItem('scheduleCurrentDesignation', designationToSend);
    }
    const navigationParams = {
      queryParams: {
        userID: data.userID,
        jobId: this.jobData.jobPostID,
        jobPostCode: this.jobData.jobPostCode,
        scheduleRound: 'manual',
        currentRound: data.currentRound,
        totalRounds: data.totalRounds
      },
      state: {
        jobTitle: titleToSend,
        currentDesignation: designationToSend,
        backUrl: this.router.url
      }
    };
    this.router.navigate([ `/company/jobs/schedule-interview-tzv02` ], navigationParams)
      .then(() => {
      })
      .catch((error) => {
      });
  }
  getStatus(statusName: string) {
    const jobStatusItem = this.jobStatus.find((status: any) => status?.value == statusName);
    return jobStatusItem?.name || this.getStatusDisplayName(statusName);
  }
  getStatusColors(status: any): { background: string; text: string } {
    switch ((status || '').toLowerCase()) {
      case 'rejected':
      case 'reject':
      case 'cancel':
      case 'cancelledbycandidate':
      case 'cancelledbyinterviewer':
      case 'cancelledbycompany':
        return { background: '#FFE9EA', text: '#9C080A' };
      case 'inprogress':
      case 'pending':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'selected':
      case 'success':
      case 'interviewcompleted':
        return { background: '#EBF9FF', text: '#1273A2' };
      case 'noshow':
        return { background: '#FFF8CF', text: '#AC9203' };
      case 'shortlisted':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'notshortlisted':
        return { background: '#F3F6FB', text: '#7B7EB4' };
      case 'onhold':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'rescheduled':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'decisonpending':
      case 'decisionpending':
      case 'finalreview':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'interviewscheduled':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'applied':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'emailsent':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'feedbackpending':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'specialinterviewscheduled':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'actionneeded':
        return { background: '#FFF8E1', text: '#FFB300' };
      default:
        return { background: '#F3F6FB', text: '#004D73' };
    }
  }
  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/job-seeker-profile',
      '/company/jobs/view-jobs',
    ];
    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );
    if (!isAllowed) {
      localStorage.removeItem('filterData');
    }
  }
  ngOnDestroy(): void {
    this.isComponentDestroyed = true;
    if (this.fetchAllCandidateSubscription) {
      this.fetchAllCandidateSubscription.unsubscribe();
      this.fetchAllCandidateSubscription = undefined;
    }
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
    this.filterSubscriptions.forEach(subscription => {
      subscription.unsubscribe();
    });
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
    if (this.loadingScreenTimer) {
      clearInterval(this.loadingScreenTimer);
    }
    this.resumeUploadInProgress = false;
  }
  private getLocationName(cityID: number): string {
    if (!cityID) return 'N/A';
    const city = this.masterData.cities?.find((c: any) => c.cityID === cityID);
    return city?.cityName || 'N/A';
  }
  private getDegreeName(degreeID: number): string {
    if (!degreeID) return 'N/A';
    const degree = this.masterData.qualifications?.find((q: any) => q.qualificationID === degreeID);
    return degree?.qualificationName || 'N/A';
  }
  startParsingAnimation(): void {
    if (this.animationTimer) clearInterval(this.animationTimer);
    this.visibleParsingSteps = [];
    this.isParsing = true;
    this.resumeParsingCompleted = false;
    this.currentParsingStep = 0;
    this.animationCompleted = false;
    this.visibleParsingSteps = [];
    this.cd.detectChanges();
    this.animateNextStep();
  }
  private animateNextStep(): void {
    const nextStepIndex = this.currentParsingStep;
    if (nextStepIndex >= this.parsingSteps.length) {
      this.completeAllSteps();
      return;
    }
    const newStep = {
      ...this.parsingSteps[ nextStepIndex ],
      status: 'spawning',
      position: 'pos4',
      checkmarkFilled: false,
      settled: false
    };
    this.visibleParsingSteps.push(newStep);
    this.cd.detectChanges();
    setTimeout(() => {
      if (newStep) {
        newStep.status = 'sliding-to-pos3';
        newStep.position = 'pos3';
        this.visibleParsingSteps.forEach((step, index) => {
          if (index < this.visibleParsingSteps.length - 1) {
            if (step.position === 'pos3') {
              step.position = 'pos2';
            } else if (step.position === 'pos2') {
              step.position = 'pos1';
            }
          }
        });
        this.cd.detectChanges();
      }
    }, 50);
    setTimeout(() => {
      if (newStep) {
        newStep.status = 'settled';
        newStep.position = 'pos3';
        newStep.settled = true;
        newStep.checkmarkFilled = true;
        this.cd.detectChanges();
      }
    }, 1200);
    setTimeout(() => {
      if (this.visibleParsingSteps.length > 3) {
        const pos1Row = this.visibleParsingSteps[ 0 ];
        if (pos1Row && pos1Row.position === 'pos1') {
          pos1Row.status = 'fading-out';
        }
        setTimeout(() => {
          if (this.visibleParsingSteps.length > 3) {
            this.visibleParsingSteps.shift();
            this.cd.detectChanges();
          }
        }, 600);
      }
    }, 1250);
    setTimeout(() => {
      this.currentParsingStep++;
      this.animateNextStep();
    }, 2000);
  }
  private completeAllSteps(): void {
    this.visibleParsingSteps.forEach(step => {
      step.status = 'settled';
      step.settled = true;
      step.checkmarkFilled = true;
    });
    this.cd.detectChanges();
    setTimeout(() => {
      this.resumeParsingCompleted = true;
      this.endParsingAnimation();
    }, 1000);
  }
  endParsingAnimation(): void {
    if (this.animationCompleted) {
      return;
    }
    this.animationCompleted = true;
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
    if (!this.duplicateEmailFound) {
      this.startLoadingScreen();
    }
    setTimeout(() => {
      this.isParsing = false;
      this.visibleParsingSteps = [];
      this.currentParsingStep = 0;
      this.cd.detectChanges();
    }, 100);
    this.duplicateEmailFound = false;
  }
  startLoadingScreen(): void {
    this.showLoadingScreen = true;
    this.loadingScreenProgress = 0;
    this.loadingScreenMessage = 'Preparing your resume review, just a second...';
    this.cd.detectChanges();
    this.preInitializeForms();
    this.loadingScreenTimer = setInterval(() => {
      this.loadingScreenProgress += Math.random() * 15;
      if (this.loadingScreenProgress >= 100) {
        this.loadingScreenProgress = 100;
      }
      this.cd.detectChanges();
    }, 200);
  }
  private preInitializeForms(): void {
    if (!this.candidateFormGroup) {
      this.candidateFormGroup = new FormGroup({
        firstName: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        lastName: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        email: new FormControl('', { nonNullable: true, validators: [ Validators.required, Validators.email ] }),
        mobile: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        mobileISDCode: new FormControl(''),
        locationID: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
        overallExperience: new FormControl(0, { nonNullable: true, validators: [ Validators.required ] }),
        countryID: new FormControl(null),
        summary: new FormControl(''),
        isFresher: new FormControl(false),
        address: new FormControl(''),
        postalCode: new FormControl(''),
        stateID: new FormControl(''),
        cityID: new FormControl(''),
      });
    }
    if (!this.professionalDetailsFormGroup) {
      this.professionalDetailsFormGroup = new FormGroup({
        gender: new FormControl(''),
        language: new FormControl([]),
        dateOfBirth: new FormControl(null)
      });
    }
    if (!this.keySkillsFormGroup) {
      this.keySkillsFormGroup = new FormGroup({
        keySkillData: new FormArray([ this.createKeySkillFormArray() ])
      });
    }
  }
  private openModalOptimized(): void {
    this.hideLoadingScreen();
    this.filledFormPopup = true;
    requestAnimationFrame(() => {
      this.cd.detectChanges();
    });
  }
  private waitForFormDataAndOpenModal(retryCount: number = 0): void {
    if (this.userExistsData && this.userExistsData.email) {
      this.hideLoadingScreen();
      this.showUserExistsDialog = true;
      return;
    }
    if (retryCount > 50) {
      console.warn('Form data preparation timeout - opening form anyway');
      this.hideLoadingScreen();
      this.openModalOptimized();
      return;
    }
    const isFormReady = this.isFormDataReady();
    if (isFormReady) {
      this.openModalOptimized();
    } else {
      this.loadingScreenMessage = 'Preparing form data, please wait...';
      this.cd.detectChanges();
      setTimeout(() => {
        this.waitForFormDataAndOpenModal(retryCount + 1);
      }, 100);
    }
  }
  private isFormDataReady(): boolean {
    if (!this.formDataPopulationComplete) {
      return false;
    }
    if (!this.candidateFormGroup || !this.professionalDetailsFormGroup || !this.keySkillsFormGroup) {
      return false;
    }
    const skillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    const hasSkills = skillsArray && skillsArray.length > 0;
    const hasParserDetails = this.parserDetails && this.parserDetails.basicDetails;
    return hasParserDetails;
  }
  hideLoadingScreen(): void {
    this.showLoadingScreen = false;
    if (this.loadingScreenTimer) {
      clearInterval(this.loadingScreenTimer);
      this.loadingScreenTimer = null;
    }
    this.loadingScreenProgress = 0;
    this.cd.detectChanges();
  }
  onInterviewerTypeChange(event: any): void {
    const selectedType = event.value;
    if (selectedType === 'internal') {
    } else {
      this.isinternal = false
    }
  }
  showExtraLocation = false
  showExtraSkills = false
  showExtraDepartment = false
  showExtraInductry = false
  onReinitiateInterview() {
    const formData = this.interviewForm.value;
    let startTime: string | null = this.interviewForm.value.date3;
    let startDate = this.interviewForm.value.startTime;
    if (startDate && startTime) {
      const timeOnly: any = new Date(startTime).toTimeString();
      const timeWithOffset = timeOnly.split(' ')[ 0 ] + ' ' + timeOnly.match(/GMT([+-]\d{4})/)[ 1 ];
      const dateObj = new Date(startDate);
      const dateOnly = `${dateObj.getFullYear()}-${(dateObj.getMonth() + 1).toString().padStart(2, '0')}-${dateObj.getDate().toString().padStart(2, '0')}`;
      const combinedDateTime = dateOnly + 'T' + timeWithOffset
      formData.startTime = combinedDateTime;
    }
    formData.startDate
    formData.isforceSchedule = false;
    const payload = {
      ...formData,
    };
    if (!payload.jobPostCode) {
      payload.jobPostCode = this.jobData.jobPostCode
    }
    delete payload.interviewerType;
    delete payload.date3;
    this.loadingService.showLoading();
    this.companyService.updateInterviewDetails(payload).subscribe({
      next: (response) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Update Interview Details',
          detail: 'Interview scheduled successfully.',
          life: 3000
        });
        this.interviewForm.reset();
        this.fetchAllCandidate();
        this.visible = false
      },
      error: (error) => {
        let errorMessage = error?.error?.message?.trim();
        if (errorMessage.startsWith("Force")) {
          this.forceSchedule(payload, errorMessage);
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Update Interview Details',
            detail: this.userService.getErrorMassage(),
            life: 3000
          });
          this.visible = false;
          this.interviewForm.reset();
        }
        this.loadingService.hideLoading();
      },
    });
  }
  forceSchedule(payload: any, message: string) {
    this.confirmationService.confirm({
      message: message.slice(7),
      header: 'Confirmation',
      icon: 'pi pi-info-circle',
      accept: () => {
        this.loadingService.showLoading();
        payload.isforceSchedule = true;
        this.companyService.updateInterviewDetails(payload).subscribe({
          next: (res) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Update Interview Details',
              detail: 'Interview scheduled successfully.',
              life: 3000
            });
            this.interviewForm.reset();
            this.fetchAllCandidate();
            this.visible = false
          }, error: (err) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Update Interview Details',
              detail: this.userService.getErrorMassage(),
              life: 3000
            });
            this.visible = false;
            this.interviewForm.reset();
          }
        })
      }, reject: () => {
      }
    })
  }
  disableInterviewerEmail(): void {
    this.interviewForm.get('interviewerEmail')?.disable();
    this.interviewForm.get('interviewerEmail')?.reset();
  }
  reinitiateBot(interviewID: number) {
    this.loader.showLoading()
    this.companySerice.reschedulebot(interviewID).subscribe({
      next: (res: any) => {
        this.loader.hideLoading();
        this.rescheduleBotPopup = true;
      }, error: (err: Error) => {
        this.loader.hideLoading();
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          detail: error,
          summary: 'Reinitiate Bot Interview',
        });
      }
    })
  }
  reinitiateCodingTest(interviewID: number) {
    this.loader.showLoading()
    this.companySerice.reschedulecodinginterview(interviewID).subscribe({
      next: (res: any) => {
        this.loader.hideLoading();
        this.rescheduleCodingTestPopup = true;
      }, error: (err: Error) => {
        this.loader.hideLoading();
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          detail: error,
          summary: 'Reinitiate Coding Test',
        });
      }
    })
  }
  onDateSelected(event: Date) {
    this.scheduledDateTime = event;
  }
  openConfirmationDialog(appliedListData: any) {
    if (this.jobData?.status?.toUpperCase() === 'CLOSED') {
      this.toastService.add({
        severity: 'error',
        summary: 'Cannot Schedule Interview',
        detail: 'Interviews cannot be scheduled for closed jobs.',
        life: 3000
      });
      return;
    }

    this.selectedApplicantData = appliedListData;
    this.currentMonth = new Date();
    this.dateTimeError = false;
    this.showConfirmationDialog = true;
    this.calendarView = 'date';
    this.generateAvailableTimes();
    this.initializeMonthYearData();
    // Set default time based on current time (rounded down to current 30-minute interval)
    this.selectedTime = this.getDefaultTime();
    // Set default scheduledDateTime with today's date and default time
    const now = new Date();
    const [hours, minutes] = this.selectedTime.split(':');
    this.scheduledDateTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parseInt(hours), parseInt(minutes), 0, 0);
    this.generateCalendar(); // Generate calendar to show selected date
  }
  getDefaultTime(): string {
    const now = new Date();
    let currentHour = now.getHours();
    let currentMinute = now.getMinutes();
    
    // Round down to current 30-minute interval (00 or 30)
    if (currentMinute >= 30) {
      currentMinute = 30;
    } else {
      currentMinute = 0;
    }
    
    // Handle overflow past midnight
    if (currentHour >= 24) {
      currentHour = 0;
    }
    
    return `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;
  }
  closeBotInterviewPopup() {
    this.showConfirmationDialog = false;
    this.selectedApplicantData = null;
    this.scheduledDateTime = null;
  }
  generateAvailableTimes() {
    this.availableTimes = [];
    for (let hour = 0; hour <= 23; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        this.availableTimes.push({
          value: timeString,
          label: timeString
        });
      }
    }
  }
  initializeMonthYearData() {
    this.months = [
      { label: 'Jan', value: 0 },
      { label: 'Feb', value: 1 },
      { label: 'Mar', value: 2 },
      { label: 'Apr', value: 3 },
      { label: 'May', value: 4 },
      { label: 'Jun', value: 5 },
      { label: 'Jul', value: 6 },
      { label: 'Aug', value: 7 },
      { label: 'Sep', value: 8 },
      { label: 'Oct', value: 9 },
      { label: 'Nov', value: 10 },
      { label: 'Dec', value: 11 }
    ];
    const currentYear = new Date().getFullYear();
    this.years = [];
    for (let year = currentYear; year <= currentYear + 5; year++) {
      this.years.push(year);
    }
    this.yearRange = `${this.years[ 0 ]} - ${this.years[ this.years.length - 1 ]}`;
  }
  switchToDateView() {
    this.calendarView = 'date';
  }
  switchToMonthView() {
    this.calendarView = 'month';
  }
  switchToYearView() {
    this.calendarView = 'year';
  }
  goToPrevious() {
    if (this.calendarView === 'date') {
      this.goToPreviousMonth();
    } else if (this.calendarView === 'month') {
      this.goToPreviousYear();
    } else if (this.calendarView === 'year') {
      this.goToPreviousYear();
    }
  }
  goToNext() {
    if (this.calendarView === 'date') {
      this.goToNextMonth();
    } else if (this.calendarView === 'month') {
      this.goToNextYear();
    } else if (this.calendarView === 'year') {
      this.goToNextYear();
    }
  }
  selectMonth(monthValue: number) {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), monthValue, 1);
    this.calendarView = 'date';
    this.generateCalendar();
  }
  selectYear(year: number) {
    this.currentMonth = new Date(year, this.currentMonth.getMonth(), 1);
    this.calendarView = 'date';
    this.generateCalendar();
  }
  goToPreviousYear() {
    const firstYear = this.years[ 0 ];
    const lastYear = this.years[ this.years.length - 1 ];
    this.years = [];
    for (let year = firstYear - 5; year <= lastYear - 5; year++) {
      this.years.push(year);
    }
    this.yearRange = `${this.years[ 0 ]} - ${this.years[ this.years.length - 1 ]}`;
  }
  goToNextYear() {
    const firstYear = this.years[ 0 ];
    const lastYear = this.years[ this.years.length - 1 ];
    this.years = [];
    for (let year = firstYear + 5; year <= lastYear + 5; year++) {
      this.years.push(year);
    }
    this.yearRange = `${this.years[ 0 ]} - ${this.years[ this.years.length - 1 ]}`;
  }
  onTimeChange(event: any) {
    if (this.scheduledDateTime && this.selectedTime) {
      const [ hours, minutes ] = this.selectedTime.split(':');
      this.scheduledDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    } else if (this.selectedTime && !this.scheduledDateTime) {
      this.scheduledDateTime = new Date();
      const [ hours, minutes ] = this.selectedTime.split(':');
      this.scheduledDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    }
  }
  isTimeDisabled(timeValue: string): boolean {
    if (!this.scheduledDateTime) return false;
    const today = new Date();
    const selectedDate = new Date(this.scheduledDateTime);
    if (selectedDate.toDateString() === today.toDateString()) {
      const [ hours, minutes ] = timeValue.split(':');
      const timeDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), parseInt(hours), parseInt(minutes));
      return timeDate <= today;
    }
    return false;
  }
  generateCalendar() {
    this.calendarDates = [];
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const firstDayOfWeek = firstDay.getDay();
    const lastDayOfPrevMonth = new Date(year, month, 0);
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const day = lastDayOfPrevMonth.getDate() - i;
      this.calendarDates.push({
        day: day,
        date: new Date(year, month - 1, day),
        otherMonth: true,
        selected: false,
        today: false
      });
    }
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day);
      const today = new Date();
      const isToday = date.toDateString() === today.toDateString();
      const isSelected = this.scheduledDateTime &&
        date.getFullYear() === this.scheduledDateTime.getFullYear() &&
        date.getMonth() === this.scheduledDateTime.getMonth() &&
        date.getDate() === this.scheduledDateTime.getDate();
      const isPastDate = date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
      this.calendarDates.push({
        day: day,
        date: date,
        otherMonth: false,
        selected: isSelected,
        today: isToday,
        disabled: isPastDate
      });
    }
    const totalDaysNeeded = 35;
    const remainingDays = totalDaysNeeded - this.calendarDates.length;
    if (remainingDays > 0) {
      for (let day = 1; day <= remainingDays; day++) {
        this.calendarDates.push({
          day: day,
          date: new Date(year, month + 1, day),
          otherMonth: true,
          selected: false,
          today: false
        });
      }
    }
  }
  selectDate(dateInfo: any) {
    if (dateInfo.otherMonth || dateInfo.disabled) return;
    this.calendarDates.forEach(date => {
      date.selected = false;
    });
    dateInfo.selected = true;
    if (this.scheduledDateTime) {
      this.scheduledDateTime.setFullYear(dateInfo.date.getFullYear());
      this.scheduledDateTime.setMonth(dateInfo.date.getMonth());
      this.scheduledDateTime.setDate(dateInfo.date.getDate());
    } else {
      this.scheduledDateTime = new Date(dateInfo.date);
    }
    if (this.selectedTime) {
      this.onTimeChange(null);
    }
  }
  goToPreviousMonth() {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() - 1, 1);
    this.generateCalendar();
  }
  goToNextMonth() {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + 1, 1);
    this.generateCalendar();
  }
  confirmSchedule() {
    if (!this.scheduledDateTime) {
      this.dateTimeError = true;
      return;
    }
    this.dateTimeError = false;
    const utcDate = new Date(this.scheduledDateTime.toISOString());
    const interviewData = {
      userID: this.selectedApplicantData.userID,
      jobPostID: this.jobId,
      round: this.selectedApplicantData.currentRound,
      createdBY: this.loginData.email,
      startTime: utcDate.toISOString()
    };
    if (this.isCodingTest(this.selectedApplicantData)) {
      this.scheduleCodingInterviewManually(interviewData);
    } else if (this.isTelephonicInterview(this.selectedApplicantData)) {
      this.scheduleTelephonicInterviewManually(interviewData);
    } else {
      this.scheduleBotInterviewManually(interviewData);
    }
    this.showConfirmationDialog = false;
  }
  scheduleTelephonicInterviewManually(interviewData: any) {
    this.loader.showLoading();
    this.companySerice.scheduleTelephonicInterview(interviewData).subscribe({
      next: (response) => {
        this.loader.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Telephonic Interview Scheduled Successfully'
        });
        this.fetchAllCandidate();
      },
      error: (err) => {
        this.loader.hideLoading();
        const errorMessage = err?.error?.message || err?.message || '';
        const isInsufficientCredit = errorMessage.toLowerCase().includes('sufficient credit') ||
          errorMessage.toLowerCase().includes('insufficient') ||
          errorMessage.toLowerCase().includes('credit points');
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: isInsufficientCredit ? 'The company does not have sufficient credit points to perform this action.' : 'Failed to Schedule Telephonic Interview'
        });
      }
    });
  }
  scheduleBotInterviewManually(interviewData: any) {
    this.loader.showLoading();
    this.companySerice.botManualSchedule(interviewData).subscribe({
      next: (response) => {
        this.loader.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Bot Interview Scheduled Manually'
        });
        this.fetchAllCandidate();
      },
      error: (err) => {
        this.loader.hideLoading();
        const errorMessage = err?.error?.message || err?.message || '';
        const isInsufficientCredit = errorMessage.toLowerCase().includes('sufficient credit') ||
          errorMessage.toLowerCase().includes('insufficient') ||
          errorMessage.toLowerCase().includes('credit points');
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: isInsufficientCredit ? 'The company does not have sufficient credit points to perform this action.' : 'Failed to Schedule Bot Interview'
        });
      }
    });
  }
  scheduleCodingInterviewManually(interviewData: any) {
    this.loader.showLoading();
    this.companySerice.scheduleCodingInterview(interviewData).subscribe({
      next: (response) => {
        this.loader.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Coding Test Scheduled Successfully'
        });
        this.fetchAllCandidate();
      },
      error: (err) => {
        this.loader.hideLoading();
        const errorMessage = err?.error?.message || err?.message || '';
        const isInsufficientCredit = errorMessage.toLowerCase().includes('sufficient credit') ||
          errorMessage.toLowerCase().includes('insufficient') ||
          errorMessage.toLowerCase().includes('credit points');
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: isInsufficientCredit ? 'The company does not have sufficient credit points to perform this action.' : 'Failed to Schedule Coding Test'
        });
      }
    });
  }
  onRescheduleBotInterview() {
    this.rescheduleBotPopup = false;
    this.fetchAllCandidate();
  }
  onRescheduleCodingTestInterview() {
    this.rescheduleCodingTestPopup = false;
    this.fetchAllCandidate();
  }
  fetchAllInterviewers(event: any) {
    const isInternal = event.value === 'internal';
    const email = this.interviewForm.get('interviewerEmail')?.value;
    this.loadingService.showLoading();
    this.companySerice.getInterviewers(isInternal, email, this.loginData.companyID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.filteredInterviewers = res.data.map((email: string) => ({
          label: email,
          value: email,
        }));
        this.interviewForm.get('interviewerEmail')?.enable();
        this.interviewForm.get('interviewerEmail')?.reset();
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.filteredInterviewers = [];
        this.interviewForm.get('interviewerEmail')?.disable();
      }
    });
  }
  cancelManualSchedule() {
    this.visible = false;
    this.resetManualInterviewForm();
  }
  resetManualInterviewForm() {
    this.filteredInterviewers = [];
    this.interviewForm.get('interviewerType')?.reset();
    this.interviewForm.get('interviewerEmail')?.reset();
    this.interviewForm.get('duration')?.reset();
    this.interviewForm.get('startTime')?.reset();
    this.interviewForm.get('date3')?.reset();
  }
  updateMinSelectableTime(selectedDate?: Date): void {
    const now = new Date();
    if (selectedDate) {
      const isToday = this.isSameDay(now, selectedDate);
      if (isToday) {
        this.minSelectableTime = now;
        this.interviewForm.controls[ 'date3' ].setValue(null);
      } else if (selectedDate > now) {
        this.minSelectableTime = null;
      } else {
        this.minSelectableTime = now;
      }
    } else {
      this.minSelectableTime = now;
    }
  }
  isSameDay(date1: Date, date2: Date): boolean {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  }
  onChangeTime(event: any) {
    if (this.interviewForm.controls[ 'date3' ].value) {
      let selectedDate = this.interviewForm.get('startTime')?.value;
      const isToday = this.isSameDay(new Date(), selectedDate);
      if (isToday) {
        if (event < new Date()) {
          this.interviewForm.controls[ 'date3' ].setValue(null);
        }
      }
    }
  }
  initializeLocationFilter() {
    if (this.jobData && this.jobData.jobPostLocations && Array.isArray(this.jobData.jobPostLocations) && this.jobData.jobPostLocations.length > 0) {
      const jobLocationIDs = this.jobData.jobPostLocations.map((l: any) => l.cityID);
      this.locationFilterList = (this.masterData.cities || []).filter((city: any) => jobLocationIDs.includes(city.cityID));
      this.locationFilterListMaster = [ ...this.locationFilterList ];
    } else {
      this.locationFilterList = [];
      this.locationFilterListMaster = [];
    }
  }
  setFilterLocation() {
    let locations = this.filterForm.value.location;
    if (locations && Array.isArray(locations)) {
      this.locationFilterList.forEach((item: any) => {
        if (locations.includes(item.cityID)) {
          item.display = true;
        }
      });
      this.locationFilterList = this.locationFilterList.filter((item: any) => item.display === true);
    } else {
      this.locationFilterList = this.locationFilterListMaster;
    }
  }
  setFilterIndustry() {
    let industries = this.filterForm.value.industry;
    if (industries && Array.isArray(industries)) {
      this.IndustryFilterList.forEach((item: any) => {
        if (industries.includes(item.industryID)) {
          item.display = true;
        }
      });
      this.IndustryFilterList = this.IndustryFilterList.filter((item: any) => item.display === true);
    } else {
      this.IndustryFilterList = this.IndustryFilterListMaster;
    }
  }
  setFilterDepartment() {
    let departments = this.filterForm.value.departmentAndRole;
    if (departments && Array.isArray(departments)) {
      this.departmentFilterList.forEach((item: any) => {
        if (departments.includes(item.departmentID)) {
          item.display = true;
        }
      });
      this.departmentFilterList = this.departmentFilterList.filter((item: any) => item.display === true);
    } else {
      this.departmentFilterList = this.departmentFilterListMaster;
    }
  }
  onManualShortlistForApplied(appliedData: any) {
    const payload = {
      userID: appliedData.userID,
      round: appliedData.currentRound || 1,
      reason: '',
      jobPostID: (this.jobId || this.jobData?.jobPostID)?.toString(),
      shortlistedBy: this.loginData.email,
    };
    this.loadingService.showLoading();
    this.companyService.manualShortlist(payload).subscribe({
      next: (response) => {
        this.manuallyShortlistedUserIds.add(appliedData.userID);
        appliedData.currentRound = 1;
        appliedData.status = 'Shortlisted';
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Shortlisted',
          detail: 'Candidate has been shortlisted manually.',
          life: 3000
        });
        this.closeMenu();
      },
      error: () => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
        this.closeMenu();
      }
    });
  }
  showRejectConfirmation(appliedData: any) {
    this.selectedCandidateForReject = appliedData;
    this.showRejectPopup = true;
  }
  closeRejectPopup() {
    this.showRejectPopup = false;
    this.selectedCandidateForReject = null;
  }
  confirmReject() {
    if (!this.selectedCandidateForReject) {
      return;
    }
    const payload = {
      userID: this.selectedCandidateForReject.userID,
      jobPostID: this.jobId || this.jobData?.jobPostID,
      currentRound: this.selectedCandidateForReject.currentRound || 1,
      status: 'Rejected',
      modifiedBy: this.loginData.email,
      modifiedDate: new Date()
    };
    this.loadingService.showLoading();
    this.service.appliedJobseekerChangeStatus(payload).subscribe({
      next: (response) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Rejected',
          detail: 'Candidate has been rejected.',
          life: 3000
        });
        this.closeRejectPopup();
        this.fetchAllCandidate();
      },
      error: () => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
      }
    });
  }
  onRejectCandidate(appliedData: any) {
    const payload = {
      userID: appliedData.userID,
      jobPostID: this.jobId || this.jobData?.jobPostID,
      currentRound: appliedData.currentRound || 1,
      status: 'Rejected',
      modifiedBy: this.loginData.email,
      modifiedDate: new Date()
    };
    this.loadingService.showLoading();
    this.service.appliedJobseekerChangeStatus(payload).subscribe({
      next: (response) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Rejected',
          detail: 'Candidate has been rejected.',
          life: 3000
        });
        this.fetchAllCandidate();
      },
      error: () => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
      }
    });
  }
  onManualShortlist(input: any) {
    let request: any = { ...input }
    request.reason = this.reason
    request.round = input.currentRound
    request.shortlistedBy = this.loginData.email
    if (this.reason.length == 0) {
      this.toastService.add({
        severity: 'error',
        summary: 'Empty reason',
        detail: `Please enter reason to push candidate to next round`,
        life: 2500
      });
      return
    }
    this.loader.showLoading()
    this.companyService.manualShortlist(request).subscribe({
      next: (response) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Update Interview Details',
          detail: 'Interview details updated successfully.',
          life: 3000
        });
        this.interviewForm.reset();
        this.fetchAllCandidate();
        this.visible = false
      },
      error: (error) => {
        let errorMessage = error?.error?.message?.trim();
        this.toastService.add({
          severity: 'error',
          summary: 'Update Interview Details',
          detail: this.userService.getErrorMassage(),
          life: 3000
        });
      },
    });
  }
  handleMenuItemClick(item: any, data: any, event?: MouseEvent) {
    event?.stopPropagation();
    if (item?.disabled) { return; }
    if (typeof item?.command === 'function') {
      item.command();
    } else {
      this.onActionClick(item?.label, data);
    }
    this.closeMenu();
  }
  onActionClick(mode: string, data: any) {
    if (this.jobData?.status?.toUpperCase() === 'CLOSED') {
      this.toastService.add({
        severity: 'error',
        summary: 'Action Not Allowed',
        detail: 'This action cannot be performed for closed jobs.',
        life: 3000
      });
      return;
    }

    this.manualScheduleData.userID = data.userID
    this.manualScheduleData.name = data.name
    this.manualScheduleData.email = data.email
    this.manualScheduleData.currentDesignation = data?.currentDesignation || data?.employments?.[ 0 ]?.jobTitle || null;
    this.manualScheduleData.currentRound = data.currentRound;
    if (mode === 'Push to next round') {
      const allowedStatuses = [ 'rejected', 'notshortlisted' ];
      const telephonicActionOrRejected = this.isTelephonicInterview(data) && [ 'actionneeded', 'rejected' ].includes((data?.status || '').toLowerCase());
      const canPush = allowedStatuses.includes((data?.status || '').toLowerCase()) || telephonicActionOrRejected;
      if (canPush) {
        if (data.currentRound === data.totalRounds) {
          this.toastService.add({
            severity: 'error',
            summary: 'Maximum round reached',
            detail: `Current round is equal to total round`,
            life: 2500
          });
          return
        }
        this.descModal = true
        this.manualScheduleData.currentRound = data.currentRound + 1;
      } else {
        return
      }
    }
    this.manualScheduleData.totalRounds = data.totalRounds
    this.manualScheduleData.reason = data.reason
    this.manualScheduleData.jobPostID = this.jobData.jobPostID
    if (mode === 'Special Round') {
      if (data?.status === 'SpecialInterviewScheduled') {
        this.toastService.add({
          severity: 'error',
          detail: "Currently scheduled for Special Round!",
          summary: 'Special Round',
          life: 3000
        });
      } else {
        if (!this.isComanyHasCreditBalance) {
          this.toastService.add({
            severity: 'error',
            summary: 'Credit Balance',
            detail: `Please have sufficient credit points to schedule an interview!`,
            life: 3000
          });
        } else {
          this.showReasonForSpecialRoundPopup = true
          this.manualScheduleData.totalRounds = data.totalRounds;
        }
      }
    }
    if (mode === 'Schedule Manual Interview') {
      this.redirectToManualScheduler(data);
    }
    this.closeMenu();
  }
  validateInput() {
    this.isInvalid = !this.reasonForSpecialRound.trim();
  }
  addReasonForSpecialRound() {
    if (!this.isInvalid) {
      this.redirectToScheduler()
      this.isInvalid = true;
    }
  }
  showReasonForSpecialRoundPopupPage(appliedListData: any) {
    this.appliedListData = appliedListData;
    this.showReasonForSpecialRoundPopup = true
  }
  closesReasonForSpecialRoundPopup() {
    this.showReasonForSpecialRoundPopup = false
  }
  checkCreditBalance() {
    this.jobPostService?.checkCreditSufficient(this.loginData.companyCode, 'CREATEJOB').subscribe({
      next: (res: any) => {
        if (res.message) {
          if (res.message === 'Insufficient Credit points') {
            this.isComanyHasCreditBalance = false
          }
        }
      }, error: (err: Error) => {
      }
    })
  }
  exportExcel() {
    this.loadingService.showLoading();
    this.companyService.exportExcelForJobSeekersApplied(this.jobData.jobPostID).subscribe(
      (data: any) => {
        if (data) {
          saveAs(data, 'job_seekers_applied.xlsx');
        }
        this.loadingService.hideLoading();
      },
      (error) => {
        console.error('Error exporting Excel:', error);
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          detail: "Error processing exporting excel for Job Seekers Applied!",
          summary: 'Export Excel',
          life: 3000
        });
      }
    );
  }
  toggleLocation(cityID: any) {
    const locations = this.filterForm.get('location')?.value || [];
    const idx = locations.indexOf(cityID);
    if (idx > -1) {
      locations.splice(idx, 1);
    } else {
      locations.push(cityID);
    }
    this.filterForm.get('location')?.setValue([ ...locations ]);
  }
  toggleSkill(skillID: any) {
    const skills = this.filterForm.get('skills')?.value || [];
    const idx = skills.indexOf(skillID);
    if (idx > -1) {
      skills.splice(idx, 1);
    } else {
      skills.push(skillID);
    }
    this.filterForm.get('skills')?.setValue([ ...skills ]);
  }
  getSkillsDisplay(appliedListData: any): string {
    if (!appliedListData?.skills || !Array.isArray(appliedListData.skills)) {
      return '';
    }
    const isExpanded = this.expandedSkillsCandidates.has(appliedListData.userID);
    const skillsToShow = isExpanded ? appliedListData.skills : appliedListData.skills.slice(0, 7);
    const skillNames = skillsToShow.map((s: any) => {
      if (typeof s === 'string') return s;
      if (s && typeof s === 'object') {
        return s.skillName || s.skill || s.name || 'Unknown Skill';
      }
      return 'Unknown Skill';
    });
    const result = skillNames.join(', ');
    return result;
  }
  isSkillsExpanded(appliedListData: any): boolean {
    return this.expandedSkillsCandidates.has(appliedListData.userID);
  }
  onLocationChange(event: any) {
    const selectedCityId = event?.value || event?.id;
    if (event && selectedCityId) {
      const selectedCity = this.formattedCity.find(city => city.id == selectedCityId || city.id === selectedCityId.toString());
      if (selectedCity) {
        const parts = selectedCity.name.split('-');
        if (parts.length >= 3) {
          const cityName = parts[ 0 ];
          const stateName = parts[ 1 ];
          const countryName = parts[ 2 ];
          const country = this.masterData.countries?.find(c => c.countryName === countryName);
          const state = this.masterData.states?.find(s => s.stateName === stateName && s.countryID === country?.countryID);
          const city = this.masterData.cities?.find(c => c.cityName === cityName && c.stateID === state?.stateID);
          if (country && state && city) {
            this.candidateFormGroup.get('countryID')?.setValue(country.countryID);
            this.candidateFormGroup.get('stateID')?.setValue(state.stateID);
            this.candidateFormGroup.get('cityID')?.setValue(city.cityID);
            this.candidateFormGroup.get('locationID')?.setValue(city.cityID.toString());
            this.candidateFormGroup.get('address')?.setValue(cityName);
            this.setCities(state.stateID);
            this.syncMobileCountryCode(country.countryID);
            this.candidateFormGroup.get('locationID')?.markAsTouched();
            this.candidateFormGroup.get('countryID')?.markAsTouched();
            this.candidateFormGroup.get('stateID')?.markAsTouched();
            this.candidateFormGroup.get('cityID')?.markAsTouched();
            this.candidateFormGroup.get('address')?.markAsTouched();
          }
        }
      }
    }
  }
  toggleSkillsExpand(appliedListData: any): void {
    if (this.expandedSkillsCandidates.has(appliedListData.userID)) {
      this.expandedSkillsCandidates.delete(appliedListData.userID);
    } else {
      this.expandedSkillsCandidates.add(appliedListData.userID);
    }
  }
  getInterviewTypeName(interviewTypeId: number): string {
    if (this.masterData?.interviewTypes) {
      const interviewType = this.masterData.interviewTypes.find(
        (type: any) => type.interviewTypeID === interviewTypeId
      );
      return interviewType?.interviewTypeName || 'N/A';
    }
    return 'N/A';
  }
  isBotInterview(appliedListData: any): boolean {
    if (!appliedListData?.interviewType) return false;
    const interviewTypeName = this.getInterviewTypeName(appliedListData.interviewType);
    return interviewTypeName?.toLowerCase().includes('bot');
  }
  isCodingTest(appliedListData: any): boolean {
    if (!appliedListData?.interviewType) return false;
    const interviewTypeName = this.getInterviewTypeName(appliedListData.interviewType);
    return interviewTypeName?.toLowerCase().includes('coding test') || appliedListData.interviewType === 4;
  }
  isTelephonicInterview(appliedListData: any): boolean {
    if (!appliedListData?.interviewType) return false;
    return appliedListData.interviewType === 5;
  }
  isBotOrCodingTest(appliedListData: any): boolean {
    return this.isBotInterview(appliedListData) || this.isCodingTest(appliedListData);
  }
  isBotOrCodingTestOrTelephonic(appliedListData: any): boolean {
    return this.isBotInterview(appliedListData) || this.isCodingTest(appliedListData) || this.isTelephonicInterview(appliedListData);
  }
  getScheduleButtonText(appliedListData: any): string {
    if (this.isBotInterview(appliedListData)) {
      return 'Schedule e-bot Interview';
    }
    if (this.isCodingTest(appliedListData)) {
      return 'Schedule Coding Test';
    }
    if (this.isTelephonicInterview(appliedListData)) {
      return 'Schedule Telephonic Interview';
    }
    return 'Schedule Interview';
  }
  candiateItems(data: any) {
    const interviewTypeName = this.getInterviewTypeName(data?.interviewType);
    const isBot = interviewTypeName?.toLowerCase().includes('bot');
    const isCodingTest = interviewTypeName?.toLowerCase().includes('coding test');
    const isJobClosed = this.jobData?.status?.toUpperCase() === 'CLOSED';
    const isTelephonic = this.isTelephonicInterview(data);
    const statusLower = data?.status?.toLowerCase() || '';
    const pushAllowedForRejectedOrNotShortlisted = [ 'rejected', 'notshortlisted' ].includes(statusLower);
    const pushAllowedForTelephonicActionOrRejected = isTelephonic && [ 'actionneeded', 'rejected' ].includes(statusLower);
    const pushToNextRoundEnabled = (pushAllowedForRejectedOrNotShortlisted || pushAllowedForTelephonicActionOrRejected) && !isJobClosed;
    const menuItems = [
      {
        label: 'Push to next round',
        command: () => {
          this.onActionClick('Push to next round', data);
        },
        disabled: !pushToNextRoundEnabled,
      },
      {
        label: 'Special Round',
        command: () => {
          this.onActionClick('Special Round', data);
        },
        disabled: data?.status === 'SpecialInterviewScheduled' || isJobClosed,
      },
    ];
    return menuItems;
  }
  getFirstSkills(appliedListData: any): string {
    if (!appliedListData?.skills || !Array.isArray(appliedListData.skills)) {
      return '';
    }
    const skills = appliedListData.skills.slice(0, 7);
    const skillNames = skills.map((s: any) => {
      if (typeof s === 'string') return s;
      if (s && typeof s === 'object') {
        return s.skillName || s.skill || s.name || 'Unknown Skill';
      }
      return 'Unknown Skill';
    });
    const result = skillNames.join(', ');
    return result;
  }
  getExtraSkills(appliedListData: any): string {
    if (!appliedListData?.skills || !Array.isArray(appliedListData.skills)) {
      return '';
    }
    const skills = appliedListData.skills.slice(7);
    const skillNames = skills.map((s: any) => {
      if (typeof s === 'string') return s;
      if (s && typeof s === 'object') {
        return s.skillName || s.skill || s.name || 'Unknown Skill';
      }
      return 'Unknown Skill';
    });
    const result = skillNames.join(', ');
    return result;
  }
  openMenu(event: MouseEvent, appliedListData: any) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop;
    this.currentMenuModel = this.candiateItems(appliedListData);
    if (this.isMenuOpen && this.currentMenuData !== appliedListData) {
      this.isMenuOpen = false;
      this.currentMenuData = null;
    }
    if (this.isMenuOpen && this.currentMenuData === appliedListData) {
      this.isMenuOpen = false;
      this.currentMenuData = null;
    } else {
      this.isMenuOpen = true;
      this.currentMenuData = appliedListData;
      const cardElement = (event.currentTarget as HTMLElement).closest('.applied-candidate-box') as HTMLElement;
      if (cardElement) {
        cardElement.style.overflow = 'visible';
      }
      const button = event.currentTarget as HTMLElement;
      const candidateCard = button.closest('.applied-candidate-box') as HTMLElement;
      if (candidateCard) {
        const buttonOffsetLeft = button.offsetLeft;
        const buttonOffsetTop = button.offsetTop;
        const buttonHeight = button.offsetHeight;
        this.menuPosition = {
          x: -146,
          y: buttonOffsetTop + buttonHeight + 5
        };
      } else {
        const rect = button.getBoundingClientRect();
        this.menuPosition = {
          x: -146,
          y: rect.bottom + 5
        };
      }
    }
    if (this.globalMenu && this.globalMenu.toggle) {
      this.globalMenu.toggle(event);
    }
    setTimeout(() => {
      window.scrollTo(0, currentScrollTop);
    }, 0);
  }
  onMenuClick(event: MouseEvent, menu: any) {
    event.preventDefault();
    event.stopPropagation();
    menu.toggle(event);
  }
  isMenuVisible(): boolean {
    return this.globalMenu && this.globalMenu.visible;
  }
  closeMenu() {
    this.isMenuOpen = false;
    this.currentMenuData = null;
  }
  getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[ 0 ].charAt(0).toUpperCase();
    return (parts[ 0 ].charAt(0) + parts[ 1 ].charAt(0)).toUpperCase();
  }
  getAvatarColor(data: any): string {
    const colors = [ '#F59E42', '#4F8A8B', '#A28089', '#6A89CC', '#F6C90E', '#FF6F61', '#6B4226', '#22BD52' ];
    let str = data?.name || data?.userID || '';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[ Math.abs(hash) % colors.length ];
  }
  isDummyPhoto(photoUrl: string): boolean {
    return photoUrl?.includes('/assets/app-images/dummy-user.png');
  }
  getRoundsArray(appliedListData: any): any[] {
    const rounds: any[] = [ { name: 'Applied', icon: '', interviewType: null, isSpecial: false } ];
    const totalRounds = appliedListData?.totalRounds || 0;
    const jobInterviewRounds = this.jobData?.jobPostInterviewDetails || [];
    for (let i = 1; i <= totalRounds; i++) {
      const roundIndex = i - 1;
      const jobRound = jobInterviewRounds[ roundIndex ];
      let roundInfo: any = { name: `Round ${i}`, icon: '', interviewType: null, isSpecial: false };
      if (jobRound && jobRound.interviewType) {
        let roundOption;
        if (jobRound.interviewType === 2) {
          if (jobRound.interviewingType === 'Technical') {
            roundOption = this.availableRoundOptions.find(opt => opt.name === 'Virtual Technical');
          } else if (jobRound.interviewingType === 'Non-Technical') {
            roundOption = this.availableRoundOptions.find(opt => opt.name === 'Virtual Non-technical');
          }
        } else {
          roundOption = this.availableRoundOptions.find(
            opt => opt.interviewType === jobRound.interviewType
          );
        }
        if (roundOption) {
          roundInfo = {
            name: roundOption.name,
            icon: roundOption.icon,
            interviewType: roundOption.interviewType,
            isSpecial: false
          };
        } else {
          const interviewType = this.masterData?.interviewTypes?.find(
            (type: any) => type.interviewTypeID === jobRound.interviewType
          );
          if (interviewType) {
            const roundOption = this.availableRoundOptions.find(
              opt => opt.name.toLowerCase().includes(interviewType.interviewTypeName.toLowerCase()) ||
                (interviewType.interviewTypeName === 'Virtual' && jobRound.interviewingType === 'Technical' && opt.name === 'Virtual Technical') ||
                (interviewType.interviewTypeName === 'Virtual' && jobRound.interviewingType === 'Non-Technical' && opt.name === 'Virtual Non-technical')
            );
            if (roundOption) {
              roundInfo = {
                name: roundOption.name,
                icon: roundOption.icon,
                interviewType: roundOption.interviewType,
                isSpecial: false
              };
            }
          }
        }
      }
      rounds.push(roundInfo);
    }
    if (appliedListData?.status === 'SpecialInterviewScheduled' || appliedListData?.hasSpecialRound) {
      rounds.push({ name: 'Special Round', icon: '', interviewType: null, isSpecial: true });
    }
    return rounds;
  }
  getDotClass(round: any, i: number, appliedListData: any): string {
    const current = appliedListData?.currentRound || 0;
    const totalRounds = appliedListData?.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = i === rounds.length - 1;
    if (i === 0) {
      return current > 0 ? 'dot-completed' : 'dot-applied';
    }
    if (status === 'applied') {
      return 'dot-upcoming';
    }
    if (round?.isSpecial || round?.name === 'Special Round') {
      return appliedListData?.status === 'SpecialInterviewScheduled' ? 'dot-current' : 'dot-upcoming';
    }
    if (isLastRound) {
      if (i < current) {
        return 'dot-completed';
      } else if (i === current) {
        if (status === 'decisionpending' || status === 'finalreview') {
          return 'dot-completed';
        }
        return 'dot-current';
      } else {
        return 'dot-upcoming';
      }
    }
    if (i === current) {
      if (status === 'applied') {
        return 'dot-upcoming';
      }
      return 'dot-current';
    }
    if (i < current) {
      return 'dot-completed';
    }
    return 'dot-upcoming';
  }
  getDotPosition(i: number, total: number): number {
    if (total <= 1) return 0;
    return (i / (total - 1)) * 100;
  }
  getLabelPosition(i: number, total: number): number {
    if (total <= 1) return 0;
    const basePosition = (i / (total - 1)) * 100;
    if (i === 0) {
      return Math.max(1, basePosition);
    }
    return basePosition;
  }
  getFinalLineColor(appliedListData: any): string {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    const totalRounds = appliedListData?.totalRounds || 0;
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = currentRound === rounds.length - 1;
    if (isLastRound && (status === 'decisionpending' || status === 'finalreview')) {
      return '#52ABD7';
    }
    return '#E9E9E9';
  }
  getLineColorForSegment(segmentIndex: number, appliedListData: any): string {
    const currentRound = appliedListData?.currentRound || 0;
    const totalRounds = appliedListData?.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(appliedListData);
    if (status === 'applied') {
      if (segmentIndex === 0) {
        return '#52ABD7';
      }
      return '#E9E9E9';
    }
    if (segmentIndex < currentRound) {
      return '#52ABD7';
    }
    if (segmentIndex === currentRound) {
      return '#E9E9E9';
    }
    if (segmentIndex === rounds.length - 2) {
      return '#E9E9E9';
    }
    return '#E9E9E9';
  }
  getPartialLinePosition(segmentIndex: number, appliedListData: any): number {
    const status = (appliedListData?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(appliedListData);
    if (status === 'applied' && segmentIndex === 0) {
      const startPos = this.getDotPosition(0, rounds.length);
      const endPos = this.getDotPosition(1, rounds.length);
      const segmentLength = endPos - startPos;
      return startPos + (segmentLength * 0.05);
    }
    return this.getDotPosition(segmentIndex + 1, rounds.length);
  }
  shouldShowBlueSegment(segmentIndex: number, appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    return status === 'applied' && segmentIndex === 0;
  }
  shouldShowGreySegment(segmentIndex: number, appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    return status === 'applied' && segmentIndex === 0;
  }
  private isInterviewScheduled(appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    const interviewScheduledStatuses = [
      'interviewscheduled', 'specialinterviewscheduled', 'botinterviewscheduled',
      'round1scheduled', 'round2scheduled', 'round3scheduled', 'round4scheduled', 'round5scheduled'
    ];
    const hasMovedFromApplied = currentRound > 0;
    const hasInterviewScheduled = interviewScheduledStatuses.includes(status) ||
      appliedListData?.interviewScheduled ||
      appliedListData?.scheduledDateTime ||
      appliedListData?.roundScheduled;
    return hasMovedFromApplied && hasInterviewScheduled;
  }
  private hasMovedToNextRound(appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    const nextRoundStatuses = [
      'pushedtonextround', 'shortlistedfornextround', 'movedtonextround'
    ];
    return nextRoundStatuses.includes(status) ||
      appliedListData?.movedToNextRound ||
      appliedListData?.nextRoundScheduled;
  }
  private isLastRoundFinalReview(appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = currentRound === rounds.length - 1;
    return isLastRound && (status === 'decisionpending' || status === 'finalreview');
  }
  isFormValid(): boolean {
    if (!this.candidateFormGroup || !this.keySkillsFormGroup) {
      return false;
    }
    const candidateValid = this.candidateFormGroup.valid;
    const skillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    const hasValidSkills = skillsArray && skillsArray.length > 0;
    let allSkillsValid = true;
    let hasAtLeastOneValidSkill = false;
    if (skillsArray) {
      for (let i = 0; i < skillsArray.length; i++) {
        const skillControl = skillsArray.at(i);
        if (skillControl) {
          const skillID = skillControl.get('skillID')?.value;
          const skillName = skillControl.get('skillName')?.value;
          const yearsOfExperience = skillControl.get('yearsOfExperience')?.value;
          if (skillID && skillName && yearsOfExperience && yearsOfExperience > 0) {
            hasAtLeastOneValidSkill = true;
          } else if (skillID || skillName || yearsOfExperience) {
            allSkillsValid = false;
            break;
          }
        }
      }
    }
    return candidateValid && hasValidSkills && allSkillsValid && hasAtLeastOneValidSkill && this.isMobileValid;
  }
  get defaultPhoneCountryCode(): string {
    return this.stablePhoneCountryCode;
  }
  set defaultPhoneCountryCode(value: string) {
    if (value && value !== this.stablePhoneCountryCode) {
      this.stablePhoneCountryCode = value;
      this.changedCountryCode = value;
    }
  }
  onMobileVerified(status: boolean): void {
    this.isPhoneVerified = status;
  }
  getSelectedCountryName(): string {
    if (this.selectedCountryDetail && this.selectedCountryDetail.name) {
      return this.selectedCountryDetail.name;
    }
    return this.phoneCountryName;
  }
  isCurrentCountryCanada(): boolean {
    if (this.selectedCountryDetail?.name === 'Canada') return true;
    const name = this.phoneCountryName.toLowerCase();
    return name === 'canada' || name.includes('canada');
  }
  getStableCountryCode(): string {
    return this.stablePhoneCountryCode;
  }
  async onSkillChange(event: any, index: number) {
    const formArray = this.keySkillsFormArray;
    if (!formArray || !formArray.controls[ index ]) {
      return;
    }
    const skillName = event?.skillName || '';
    const skillID = event?.skillID || event || '';
    if (skillID && skillName) {
      const skillObject = {
        skillID: skillID.toString(),
        skillName: skillName
      };
      formArray.controls[ index ].patchValue({
        skillID: skillObject,
        skillName: skillName
      });
      this.updateSkillsListWithNewSkill({ skillID: typeof skillID === 'number' ? skillID : parseInt(skillID), skillName });
    } else if (skillID) {
      formArray.controls[ index ].patchValue({
        skillID: skillID,
        skillName: event?.skillName || ''
      });
    }
  }
  private updateSkillsListWithNewSkill(newSkill: { skillID: number; skillName: string }) {
    if (this.masterData?.skills && Array.isArray(this.masterData.skills)) {
      const existingSkill = this.masterData.skills.find((skill: any) =>
        skill.skillID === newSkill.skillID ||
        skill.skillName.toLowerCase() === newSkill.skillName.toLowerCase()
      );
      if (!existingSkill) {
        const skillObject = {
          skillID: newSkill.skillID,
          skillName: newSkill.skillName,
          createdBy: this.loginData?.email || 'system',
          createdDate: new Date().toISOString(),
          modifiedBy: this.loginData?.email || 'system',
          modifiedDate: new Date().toISOString(),
          isActive: true,
          isDeleted: false
        };
        this.masterData.skills.unshift(skillObject);
        this.store.dispatch(loadMasterDataAction({ masterData: this.masterData }));
        this.cd.detectChanges();
      }
    }
  }
  onYearsChange(event: any, index: number) {
    const formArray = this.keySkillsFormArray;
    if (formArray && formArray.controls[ index ]) {
      formArray.controls[ index ].get('yearsOfExperience')?.setValue(event);
    }
  }
  onMonthsChange(event: any, index: number) {
    const formArray = this.keySkillsFormArray;
    if (formArray && formArray.controls[ index ]) {
      formArray.controls[ index ].get('monthsOfExperience')?.setValue(event);
    }
  }
  experienceOptions = Array.from({ length: 99 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  monthOptions = Array.from({ length: 12 }, (_, i) => ({ label: i.toString(), value: i }));
  private parsePhoneNumber(mobileNumber: string): { countryCode: string; number: string } | null {
    if (!mobileNumber) return null;

    if (mobileNumber.startsWith('+')) {
      const dashMatch = mobileNumber.match(/^\+(\d+)-(.+)$/);
      if (dashMatch) {
        return { countryCode: `+${dashMatch[1]}`, number: dashMatch[2].replace(/[^0-9]/g, '') };
      }

      const spaceMatch = mobileNumber.match(/^\+(\d+)\s+(.+)$/);
      if (spaceMatch) {
        return { countryCode: `+${spaceMatch[1]}`, number: spaceMatch[2].replace(/[^0-9]/g, '') };
      }

      const digitsAfterPlus = mobileNumber.slice(1).replace(/[^0-9]/g, '');
      if (this.masterData?.countries) {
        const knownCodes: string[] = [];
        for (const c of this.masterData.countries) {
          if (c.isdCode) {
            const code = String(c.isdCode).trim().replace(/^\+/, '');
            if (code && !knownCodes.includes(code)) knownCodes.push(code);
          }
        }
        knownCodes.sort((a, b) => b.length - a.length);
        for (const code of knownCodes) {
          if (digitsAfterPlus.startsWith(code)) {
            const remaining = digitsAfterPlus.substring(code.length);
            if (remaining.length >= 4) {
              return { countryCode: `+${code}`, number: remaining };
            }
          }
        }
      }

      const noSepFallback = mobileNumber.match(/^\+(\d{1,3})(.+)$/);
      if (noSepFallback) {
        return { countryCode: `+${noSepFallback[1]}`, number: noSepFallback[2].replace(/[^0-9]/g, '') };
      }
    }
    const numberOnly = mobileNumber.replace(/[^0-9]/g, '');
    if (numberOnly.length === 12 && numberOnly.startsWith('91')) {
      const countryCode = '+91';
      const number = numberOnly.substring(2);
      return { countryCode, number };
    }
    if (numberOnly.length === 11 && numberOnly.startsWith('0')) {
      const countryCode = '+91';
      const number = numberOnly.substring(1);
      return { countryCode, number };
    }
    if (numberOnly.length === 11 && numberOnly.startsWith('1')) {
      const countryCode = '+1';
      const number = numberOnly.substring(1);
      return { countryCode, number };
    }
    if (numberOnly.length === 9) {
      return { countryCode: '+971', number: numberOnly };
    }
    if (numberOnly.length === 10) {
      if (numberOnly.startsWith('0')) {
        return { countryCode: '+971', number: numberOnly.substring(1) };
      }
      if (/^[6-9]/.test(numberOnly)) {
        const countryCode = '+91';
        return { countryCode, number: numberOnly };
      }
      if (/^[2-9]/.test(numberOnly)) {
        const countryCode = '+1';
        return { countryCode, number: numberOnly };
      }
    }
    if (numberOnly.length > 10) {
      const firstTenDigits = numberOnly.substring(0, 10);
      if (firstTenDigits.startsWith('91')) {
        const indianNumber = numberOnly.substring(2, 12);
        if (indianNumber.length === 10 && /^[6-9]/.test(indianNumber)) {
          return { countryCode: '+91', number: indianNumber };
        }
      } else if (/^[2-9]/.test(firstTenDigits)) {
        return { countryCode: '+1', number: firstTenDigits };
      }
      const validatedResult = this.validateNumberAgainstCountries(firstTenDigits);
      if (validatedResult) {
        return {
          countryCode: validatedResult.countryCode,
          number: validatedResult.number
        };
      }
    }
    if (numberOnly.length >= 10) {
      const validatedResult = this.validateNumberAgainstCountries(numberOnly);
      if (validatedResult) {
        return {
          countryCode: validatedResult.countryCode,
          number: validatedResult.number
        };
      }
    }
    return null;
  }
  private validateNumberAgainstCountries(phoneNumber: string): { countryCode: string; number: string; preferredCountry?: string } | null {
    if (!this.masterData?.countries || !phoneNumber) return null;
    const selectedCountryID = this.candidateFormGroup?.get('countryID')?.value;
    const selectedStateID = this.candidateFormGroup?.get('stateID')?.value;
    const validationRules = [
      { countryCode: '+91', pattern: /^[6-9]\d{9}$/, countries: [ 'India' ] },
      { countryCode: '+1', pattern: /^[2-9]\d{9}$/, countries: [ 'United States', 'Canada' ] },
      { countryCode: '+971', pattern: /^[2-9]\d{8}$/, countries: [ 'United Arab Emirates' ] },
    ];
    for (const rule of validationRules) {
      if (rule.pattern.test(phoneNumber)) {
        if (rule.countryCode === '+1') {
          const canadianAreaCodes = [
            '204', '226', '236', '249', '250', '289', '306', '343', '354', '365',
            '403', '416', '418', '431', '437', '438', '450', '506', '514', '519',
            '548', '579', '581', '587', '604', '613', '639', '647', '705', '709',
            '778', '780', '782', '807', '819', '825', '867', '873', '902', '905'
          ];
          const usAreaCodes = [
            '201', '202', '203', '205', '206', '207', '208', '209', '210', '212',
            '213', '214', '215', '216', '217', '218', '219', '220', '223', '224',
            '225', '228', '229', '231', '234', '239', '240', '248', '251', '252',
            '253', '254', '256', '260', '262', '267', '269', '270', '272', '301',
            '302', '303', '304', '305', '307', '308', '309', '310', '312', '313',
            '314', '315', '316', '317', '318', '319', '320', '321', '323', '330',
            '331', '334', '336', '337', '339', '340', '341', '347', '351', '352',
            '360', '361', '364', '380', '385', '386', '401', '402', '404', '405',
            '406', '407', '408', '409', '410', '412', '413', '414', '415', '417',
            '419', '423', '424', '425', '430', '432', '434', '435', '440', '443',
            '445', '447', '458', '463', '469', '470', '475', '478', '479', '480',
            '484', '501', '502', '503', '504', '505', '507', '508', '509', '510',
            '512', '513', '515', '516', '517', '518', '520', '530', '531', '534',
            '539', '540', '541', '551', '559', '561', '562', '563', '564', '567',
            '570', '571', '573', '574', '575', '580', '585', '586', '601', '602',
            '603', '605', '606', '607', '608', '609', '610', '612', '614', '615',
            '616', '617', '618', '619', '620', '623', '626', '628', '629', '630',
            '631', '636', '641', '646', '650', '651', '657', '660', '661', '662',
            '667', '669', '678', '681', '682', '701', '702', '703', '704', '706',
            '707', '708', '712', '713', '714', '715', '716', '717', '718', '719',
            '720', '724', '725', '727', '731', '732', '734', '737', '740', '743',
            '747', '754', '757', '760', '762', '763', '765', '769', '770', '772',
            '773', '774', '775', '781', '785', '786', '801', '802', '803', '804',
            '805', '806', '808', '810', '812', '813', '814', '815', '816', '817',
            '818', '828', '830', '831', '832', '843', '845', '847', '848', '850',
            '856', '857', '858', '859', '860', '862', '863', '864', '865', '870',
            '872', '878', '901', '903', '904', '906', '907', '908', '909', '910',
            '912', '913', '914', '915', '916', '917', '918', '919', '920', '925',
            '928', '929', '930', '931', '934', '936', '937', '938', '940', '941',
            '947', '949', '951', '952', '954', '956', '959', '970', '971', '972',
            '973', '975', '978', '979', '980', '984', '985', '989'
          ];
          const areaCode = phoneNumber.substring(0, 3);
          if (selectedCountryID) {
            const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
            if (selectedCountry) {
              if (selectedCountry.countryName === 'Canada') {
                return {
                  countryCode: '+1',
                  number: phoneNumber,
                  preferredCountry: 'Canada'
                };
              } else if (selectedCountry.countryName === 'United States') {
                return {
                  countryCode: '+1',
                  number: phoneNumber,
                  preferredCountry: 'United States'
                };
              } else if (selectedCountry.countryName === 'United Arab Emirates') {
                return {
                  countryCode: '+971',
                  number: phoneNumber,
                  preferredCountry: 'United Arab Emirates'
                };
              }
            }
          }
          if (canadianAreaCodes.includes(areaCode)) {
            return {
              countryCode: '+1',
              number: phoneNumber,
              preferredCountry: 'Canada'
            };
          } else if (usAreaCodes.includes(areaCode)) {
            return {
              countryCode: '+1',
              number: phoneNumber,
              preferredCountry: 'United States'
            };
          }
          return {
            countryCode: '+1',
            number: phoneNumber,
            preferredCountry: 'United States'
          };
        }
        return {
          countryCode: rule.countryCode,
          number: phoneNumber,
          preferredCountry: rule.countries[ 0 ]
        };
      }
    }
    return null;
  }

  getMatchPercentageClass(percentage: number): string {
    if (percentage > 60) {
      return 'match-percentage-high';
    } else if (percentage < 40) {
      return 'match-percentage-low';
    } else {
      return 'match-percentage-medium';
    }
  }

  // Work Permit Methods
  createWorkPermitFormGroup(data?: any): FormGroup {
    return this.fb.group({
      workPermitType: [data?.workPermitType || '', []],
      countryID: [data?.countryID || '', []],
      expiryDate: [data?.expiryDate ? new Date(data.expiryDate) : null, []],
      description: [data?.description || '', []],
      userWorkPermitID: [data?.userWorkPermitID || 0]
    });
  }

  addWorkPermit(): void {
    if (!this.canAddWorkPermit()) {
      this.showWorkPermitAddError = true;
      return;
    }
    this.showWorkPermitAddError = false;
    this.workPermitFormArray.push(this.createWorkPermitFormGroup());
  }

  removeWorkPermit(index: number): void {
    if (this.workPermitFormArray && this.workPermitFormArray.length > 0 && index >= 0 && index < this.workPermitFormArray.length) {
      this.workPermitFormArray.removeAt(index);
    }
  }

  getWorkPermitFormGroup(index: number): FormGroup {
    return this.workPermitFormArray.at(index) as FormGroup;
  }

  getWorkPermitControl(index: number, controlName: string): FormControl {
    return this.getWorkPermitFormGroup(index).get(controlName) as FormControl;
  }

  canAddWorkPermit(): boolean {
    if (!this.workPermitFormArray || this.workPermitFormArray.length === 0) {
      return true;
    }
    const controls = this.workPermitFormArray.controls;
    for (let i = 0; i < controls.length; i++) {
      const formValue = (controls[i] as FormGroup).value;
      if (!formValue.workPermitType || !formValue.countryID || !formValue.expiryDate) {
        return false;
      }
    }
    return true;
  }
}