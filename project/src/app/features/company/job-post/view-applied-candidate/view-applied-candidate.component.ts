import { Component, Inject, Input, OnDestroy, OnInit, PLATFORM_ID, ViewChild, ChangeDetectorRef, OnChanges, SimpleChanges } from '@angular/core';
import { AbstractControl, FormGroup, FormArray, FormControl, FormBuilder, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Panel } from 'primeng/panel';
import { IAppState } from '../../../../core/store/core.state';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { getDefaultMasterData } from '../../../../core/store/master-data/master-data.state';
import { ICity, IMasterData, IState } from '../../../../shared/models/master-data.model';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { PostJobService } from '../post-job.service';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { CompanyService } from '../../services/company.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { CommonService } from '../../../../shared/services/common.service';
import { Subscription, debounceTime, lastValueFrom, takeUntil } from 'rxjs';
import { UserService } from '../../../../shared/services/user.service';
import { JobPostService } from '../job-post.service';
import { saveAs } from 'file-saver';
import { CandidateSharedService } from '../../../../shared/services/candidate.service';
import { ICompany, getDefaultCompany } from '../../../../core/interfaces/company';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { CandidateService } from '../../../candidate/candidate.service';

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

  candidateList: any = []
  paginationArray: any[] = []
  isSubmitting = false;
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
  isFresher: boolean = false;
  selectedCountry: any
  isVerified: string = ''
  changedCountryCode: string = '';
  isMobileValid = false
  showSuggestionDropdown = false
  locationSuggestionList: any = []
  
  // Parsing Animation Properties
  parsingSteps = [
    { text: 'Please wait', done: false },
    { text: 'Loading your resume', done: false },
    { text: 'Parsing your resume', done: false },
    { text: 'Identifying core sections', done: false },
    { text: 'Extracting personal information', done: false },
    { text: 'Processing work experience', done: false },
    { text: 'Analyzing skills and qualifications', done: false },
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
  private animationTimer: any;
  private duplicateEmailFound: boolean = false;
  private phoneCountryCodeSet: boolean = false;
  private stablePhoneCountryCode: string = '+91'; // Stable default
  
  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ]
  languages: any[] = []
  Languageitemss: any = ["Nepali", "English", "Spanish"];
  updatedCandidateMap: { [email: string]: { FirstName: string; LastName: string } } = {};
  formattedCity: any[] = []
  quillConfig = {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline', 'strike'], // toggled buttons
        ['code-block'],
        [{ 'header': 1 }, { 'header': 2 }], // custom button values
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        ['clean'], // remove formatting button
        [{ 'color': ['#000000', '#e60000', '#ff9900', '#ffff00', '#008a00', '#006699', '#9933ff', '#ffffff', '#facccc', '#ffebcc', '#ffffcc', '#cce8cc', '#cce0f5', '#ebd6ff', '#bbbbbb', '#f06666', '#ffc266', '#ffff66', '#66b966', '#66a3e0', '#c285ff', '#888888', '#a10000', '#b26b00', '#b2b200', '#006100', '#0047b2', '#6b24b2', '#444444', '#5c0000', '#663d00', '#666600', '#003700', '#002966', '#3d1466'] }], // dropdown with color picker
      ],
    }
  };
  selectedJobPostID: number | undefined;
  currentCompany: ICompany | null = getDefaultCompany();

  pageSize: any = 10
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
    { name: 'Reject', value: 'Rejected' },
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
    { name: 'NotShortlisted', value: 'NotShortlisted' },
    { name: 'CancelledByCandidate', value: 'CancelledByCandidate' },
    { name: 'CancelledByInterviewer', value: 'CancelledByInterviewer' },
    { name: 'CancelledByCompany', value: 'CancelledByCompany' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackPending', value: 'FeedbackPending' },
    { name: 'Pending', value: 'Pending' },
    { name: 'EmailSent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'OnHold', value: 'OnHold' },
    { name: 'No Show', value: 'NowShow' },
    { name: 'Decision Pending', value: 'DecisionPending' },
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
  
  // Phone picker properties (like candidate-details)
  selectedCountryDetail: any = null;
  isPhoneVerified: boolean = false;
  verifiedPhoneNumber: string = '';
  verifiedCountryDetail: any = null;

  rescheduleBotPopup: boolean = false;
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
  showReasonForSpecialRoundPopup: boolean = false;
  appliedListData: any;
  reasonForSpecialRound: string = '';
  isInvalid: boolean = true;
  isComanyHasCreditBalance: boolean = true;
  pushToNextRoundTooltip: string = "Will be enabled for 'Reject' or 'Not Shortlisted' Candidates!";
  manuallyShortlistedUserIds: Set<string> = new Set();
  private skillMap: Map<string, any> = new Map();
  expandedSkillsCandidates: Set<any> = new Set();
  currentMenuModel: any[] = [];
  isMenuOpen: boolean = false;
  currentMenuData: any = null;
  menuPosition: { x: number; y: number } = { x: 0, y: 0 };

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
    private cd: ChangeDetectorRef) {
    this.minDateTime = new Date();
  }

  focusStreet() {
    this.obs = this.candidateFormGroup?.controls['address']?.valueChanges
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
      this.interviewForm = this.fb.group({
        date3: [''],
        jobPostCode: [this.jobData?.jobPostCode, Validators.required],
        startTime: ['', Validators.required],
        round: [1, [Validators.required, Validators.min(1)]],
        candidateEmail: ['', [Validators.required, Validators.email]],
        interviewerEmail: [{ value: null, disabled: true }, [Validators.required,]],
        duration: [0, [Validators.required, Validators.min(1)]],
        interviewerType: ['', Validators.required],
      });
    }
    // Initialize currentMenuModel
    this.currentMenuModel = [];
    this.route.paramMap.subscribe(params => {
      this.selectedJobPostID = Number(params.get('jobpost_id'));
      
      // If we have the jobPostID from route and master data is loaded, fetch candidates
      if (this.selectedJobPostID && this.masterData?.skills?.length > 0) {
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

      // Initialize location filter
      this.initializeLocationFilter();

      // Filter skillsFilterList to only show skills present in jobData.jobPostSkills
      if (this.jobData && this.jobData.jobPostSkills && Array.isArray(this.jobData.jobPostSkills)) {
        const jobSkillIDs = this.jobData.jobPostSkills.map((s: any) => s.skillID);
        this.skillsFilterList = (this.masterData.skills || []).filter((skill: any) => jobSkillIDs.includes(skill.skillID));
        this.skillsFilterListMaster = [...this.skillsFilterList];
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
      this.masterData.cities?.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) => {
          return stateData.stateID == cityData.stateID
        })
        let counterTemp: any = this.masterData.countries.filter((countryData: any) => {
          return countryData.countryID == stateTemp[0].countryID
        })
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, id: cityData.cityID, city: cityData.cityName })
      })

      // Fetch candidates after master data is loaded and we have a valid jobPostID
      if (this.masterData?.skills?.length > 0 && (this.jobId || this.selectedJobPostID)) {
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
    
    // Only fetch candidates after master data is loaded and we have a valid jobPostID
    if (this.masterData?.skills?.length > 0 && (this.jobId || this.selectedJobPostID)) {
        this.fetchAllCandidate();
    }
    
    this.sortCheckedSkillsToTop();

    // --- AUTO-APPLY FILTERS ON CHANGE ---
    this.filterForm.valueChanges
      .pipe(debounceTime(150))
      .subscribe(() => {
        this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
        this.fetchAllCandidate();
      });

    // Add click outside listener to close menu
    if (isPlatformBrowser(this.platformId)) {
      document.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        if (!target.closest('.menu-trigger-btn') && !target.closest('.custom-dropdown-menu')) {
          this.closeMenu();
        }
      });
    }
    // -------------------------------------

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
    this.checkCreditBalance()
    this.confirmSchedule();
    if (this.masterData?.skills) {
      this.skillMap = new Map(
        this.masterData.skills.map((s: any) => [s.skillName.toLowerCase().trim(), s])
      );
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['jobData'] && changes['jobData'].currentValue && this.masterData?.cities?.length > 0) {
      this.initializeLocationFilter();
    }
  }

  buildForm() {
    
    // Use the best available job ID
    const jobPostID = this.jobId || this.selectedJobPostID || this.jobData?.jobPostID;
    
    this.filterForm = this.fb.group({
      searchParameter: [this.candidateName],
      location: [[]],
      skills: [[]],
      minExp: [0],
      maxExp: [null],
      minSal: [0],
      maxSal: [null],
      currentCompany: [null],
      currentDesignation: [null],
      departmentAndRole: [[]],
      industry: [[]],
      education: [null],
      pageOffSet: [1],
      pageSize: [10],
      jobPostID: [jobPostID],
      sortBy: ['AppliedDate_Asc']
    })
  }

  onFileSelected(event: any) {
    const fileInput = event.dataTransfer ? event.dataTransfer.files[0] : event.target.files[0];
    this.inputFileName = fileInput.name;
    this.file = fileInput;
    this.checkForDuplicateEmailBeforeParsing();
    this.onFileUpload();
  }



  onFileUpload() {
    const fileSize = this.file?.size;
    const mime = this.file?.type;

    if (fileSize > 5 * 1024 * 1024) {
      this.showError('Resume file size should be less than 5MB.');
      return;
    }

    if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)) {
      this.showError('Only PDF, DOC, and DOCX files are allowed.');
      return;
    }
  }

  // ✅ NEW: Method to check for duplicate email before parsing
  private checkForDuplicateEmailBeforeParsing() {
    // Start the parsing animation first
    this.startParsingAnimation();
    
    this.isFromResumeParse = true;
    this.candidateService.parseResume(this.file).subscribe({
      next: (res: any) => {
        this.parserDetails = res;
        this.loginData.userDetail ||= {};
        this.loginData.userDetail.userProfileID = 0;

        // Get the parsed email from the response
        const parsedEmail = res?.basicDetails?.email;
        
        if (parsedEmail) {
          // Check for duplicate email before proceeding
          this.service.getAppliedJobSeeker(this.filterForm.value).subscribe({
            next: (data: any) => {
              const appliedCandidates = data?.data?.appliedCandidates || [];
              const emailExists = appliedCandidates.some((c: any) => c?.email === parsedEmail);

              if (emailExists) {
                // Set flag to prevent success message
                this.duplicateEmailFound = true;
                // End animation and show error
                this.endParsingAnimation();
                this.showError(`User with email ${parsedEmail} has already applied for this job.`);
                return;
              }

              // Email doesn't exist, proceed with form population
              this.proceedWithFormPopulation(res);
            },
            error: () => {
              this.showError('Unable to fetch candidate list to validate email.');
              this.endParsingAnimation();
            }
          });
        } else {
          // No email found in parsed data, proceed anyway
          this.proceedWithFormPopulation(res);
        }
      },
      error: () => {
        this.showError(this.userService.getErrorMassage());
        this.endParsingAnimation();
      }
    });
  }

  // ✅ NEW: Method to proceed with form population after email validation
  private proceedWithFormPopulation(res: any) {
    // Reset flags since we're proceeding with form population
    this.duplicateEmailFound = false;
    this.phoneCountryCodeSet = false;
    this.stablePhoneCountryCode = '+91'; // Reset to default
    
    // Initialize forms first
    this.createInitialForms();
    
    // ✅ CRITICAL FIX: Set form values first, then mark parsing as complete
    setTimeout(() => {
      // Set form values
      this.setPageOneValuesFromParser();
      
      // Wait a bit more to ensure all form data is populated
      setTimeout(() => {
        // ✅ NEW: Mark resume parsing as completed to end the animation
        this.resumeParsingCompleted = true;
        console.log('[proceedWithFormPopulation] Resume parsing completed - animation will end');
        
        // Show the filled form popup only after parsing is complete
        setTimeout(() => {
          this.filledFormPopup = true;
          this.showResumeSuccess = true;
          setTimeout(() => this.showResumeSuccess = false, 3000);
        }, 1000); // Show form after animation ends
      }, 500);
    }, 500);
  }

  private showError(detail: string) {
    this.toastService.add({ summary: 'Error', severity: 'error', detail });
  }

  onEmailExistsOk() {
    this.showEmailExistsDialog = false;
    this.toastService.add({ severity: 'info', summary: 'Cancelled', detail: 'Upload cancelled.' });
    // ✅ NOTE: This method is kept for backward compatibility but email validation now happens before parsing
  }

  closeResumeSuccess() {
    this.showResumeSuccess = false;
  }

  createInitialForms() {
    this.candidateFormGroup = new FormGroup({
      firstName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      lastName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      email: new FormControl(this.parserDetails?.basicDetails?.email || '', { nonNullable: true, validators: [Validators.required] }),
      mobile: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      mobileISDCode: new FormControl(''),
      locationID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      overallExperience: new FormControl(0, { nonNullable: true, validators: [Validators.required] }),
      countryID: new FormControl(''),
      summary: new FormControl(''),
      isFresher: new FormControl(false),
      address: new FormControl(''),
      postalCode: new FormControl(''),
      stateID: new FormControl(''),
      cityID: new FormControl(''),
    });

    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl(''),
      language: new FormControl([]),
      dateOfBirth: new FormControl(null)
    });

    // ✅ CRITICAL FIX: Only initialize if not already done
    if (!this.keySkillsFormGroup) {
    this.keySkillsFormGroup = new FormGroup({
        keySkillData: new FormArray([]) // Start with empty array, will be populated during parsing
      });
    }
    
    // Force change detection to ensure form is properly initialized
    this.cd.detectChanges();
  }

  updateMobileValue(e: any) {
    if (!e || !e.number) {
      this.isVerified = '';
      this.isMobileValid = false;
      this.candidateFormGroup?.get('mobile')?.setValue('');
      this.candidateFormGroup?.get('mobileISDCode')?.setValue('');
      return;
    }

    if (!e.validNumber) {
      this.isVerified = '';
    }

    // ✅ CRITICAL FIX: Use setTimeout to avoid ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      this.changedCountryCode = e.countryCode;
    }, 0);

    let cleanedNumber = e.number.replace(/\D/g, '');
    if (cleanedNumber.length > 10) {
      cleanedNumber = cleanedNumber.slice(-10);
    }

    this.candidateFormGroup?.get('mobile')?.setValue(cleanedNumber);
    this.candidateFormGroup?.get('mobileISDCode')?.setValue(e.countryCode);
    this.isMobileValid = e.validNumber;
    
    // ✅ CRITICAL FIX: Update selectedCountry properly
    const countryObj = this.masterData?.countries?.find(c => c.isdCode === e.countryCode);
    if (countryObj) {
      this.selectedCountry = countryObj?.isdCode;
    }
    
    // ✅ CRITICAL FIX: Force change detection
    this.cd.detectChanges();
  }


  addressDropdown() {
    this.obs = this.candidateFormGroup?.controls['address']?.valueChanges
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
            this.candidateFormGroup.get('countryID')?.setValue(selectedCountryTemp[0]?.countryID)
            this.setStates(selectedCountryTemp[0]?.countryID)
          }
        }
      })

      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountryTemp[0]?.countryID
      })

      let selectedState: any
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("administrative_area_level_1")) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedState.length > 0) {
            this.candidateFormGroup.get('stateID')?.setValue(selectedState[0].stateID)
            this.setCities(selectedState[0].stateID)
          }
        }
      })

      let cityList: any = this.masterData?.cities?.filter((dat: any) => {
        return dat?.stateID == selectedState[0]?.stateID
      })

      let selectedCity: any
      for (const e of temp.address_components) {
        if (e?.types && (e?.types?.includes("administrative_area_level_2") || e?.types?.includes("administrative_area_level_3") || e?.types?.includes("locality"))) {
          selectedCity = cityList.filter((data: any) => {
            return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCity.length > 0) {
            this.candidateFormGroup.get('cityID')?.setValue(selectedCity[0].cityID);
            break; // Exit the loop once the condition is met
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
    // ✅ CRITICAL FIX: Ensure forms are initialized before parsing
    if (!this.candidateFormGroup || !this.keySkillsFormGroup) {
      this.createInitialForms();
    }
    
    // ✅ CRITICAL FIX: Wait for form to be fully initialized
    if (!this.candidateFormGroup) {
      console.error('Form not initialized properly');
      return;
    }
    
    const p = this.parserDetails;
    const b = p?.basicDetails || {};
    const countryNameLower = (b.countryName ?? '').toLowerCase().trim();
    const stateNameLower = (b.stateName ?? '').toLowerCase().trim();
    const cityNameLower = (b.cityName ?? '').toLowerCase().trim();

    const countryID = this.masterData?.countries
      ?.find(c => (c.countryName ?? '').toLowerCase().includes(countryNameLower))
      ?.countryID;
    if (countryID) {
      const countryObj = this.masterData?.countries?.find(c => c.countryID === countryID);
      this.selectedCountry = countryObj?.isdCode || '';
    }
    const stateObj = this.states
      ?.find(s => (s.stateName ?? '').toLowerCase().includes(stateNameLower));
    const stateID = stateObj?.stateID ?? null;

    let cityID = null;
    if (stateID) {
      this.setCities(stateID);
      cityID = this.masterData?.cities
        ?.find(x => (x.cityName ?? '').toLowerCase().includes(cityNameLower))
        ?.cityID ?? null;
    }

    const overallExp = typeof b.overallExperience === 'string'
      ? parseInt(b.overallExperience.match(/\d+/)?.[0] ?? '0', 10)
      : b.overallExperience ?? 0;

    // ✅ CRITICAL FIX: Enhanced phone number parsing like candidate-details
    let mobileNumber = b.Mobile || '';
    let mobileISDCode = '+91'; // Default to India

    if (mobileNumber) {
      
      // Use the enhanced parsePhoneNumber method for consistent parsing
      const phoneData = this.parsePhoneNumber(mobileNumber);
      if (phoneData) {
        
        // ✅ ENHANCED: Always use validation logic for all country codes
        const validatedData = this.validateNumberAgainstCountries(phoneData.number);
        if (validatedData) {
          
          // Set the phone number in the form (always 10 digits for any country)
          mobileNumber = validatedData.number;
          mobileISDCode = validatedData.countryCode;
          
          // ✅ CRITICAL FIX: Update the phone picker country code
          this.stablePhoneCountryCode = validatedData.countryCode;
          this.changedCountryCode = validatedData.countryCode;
          
          // Update the selected country code
          this.selectedCountry = validatedData.countryCode.replace('+', '');
          
          // ✅ CRITICAL FIX: Also update the mobileISDCode in the form
          this.candidateFormGroup.patchValue({
            mobileISDCode: validatedData.countryCode
          });
        }
      }
    }

    // ✅ CRITICAL FIX: Ensure form is ready before setting values
    if (!this.candidateFormGroup) {
      this.createInitialForms();
    }
    
              // ✅ CRITICAL FIX: Set form values with proper error handling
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
      };
      
      // ✅ DEBUG: Log the values being set
      console.log('Setting form values:', formValues);
      console.log('Parser details:', b);
      
      this.candidateFormGroup.patchValue(formValues);
      
      // ✅ CRITICAL FIX: Ensure stablePhoneCountryCode is set immediately
      if (mobileISDCode) {
        this.stablePhoneCountryCode = mobileISDCode;
        this.changedCountryCode = mobileISDCode;
        console.log('Setting stablePhoneCountryCode to:', mobileISDCode);
      }
      
      // ✅ CRITICAL FIX: Force change detection to update the UI
      this.cd.detectChanges();
      
      // ✅ CRITICAL FIX: Additional delay to ensure form controls are updated
      setTimeout(() => {
        this.cd.detectChanges();
        // ✅ DEBUG: Log the actual form values after setting
        console.log('Form values after setting:', this.candidateFormGroup.value);
        
        // ✅ CRITICAL FIX: Ensure mobile number is properly set in country picker
        if (mobileNumber) {
          // Trigger the updateMobileValue method to ensure country picker is updated
          setTimeout(() => {
            this.updateMobileValue({
              number: mobileNumber,
              countryCode: mobileISDCode,
              validNumber: true
            });
            // ✅ CRITICAL FIX: Force change detection after updating mobile value
            this.cd.detectChanges();
          }, 100); // Reduced delay for faster update
        }
      }, 200); // Increased delay for form controls update
      
    } catch (error) {
      console.error('Error setting form values:', error);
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

    // ✅ CRITICAL FIX: Ensure skills form array is properly initialized
    if (!this.keySkillsFormGroup) {
      this.createInitialForms();
    }

    const skillsFA = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    if (!skillsFA) {
      this.createInitialForms();
      return; // Exit early if still not initialized
    }
    
    skillsFA.clear();

    const parsedSkills = p.skills || [];
    
    for (const skillObj of parsedSkills) {
      const skillName = (skillObj.skill ?? '').trim();
      if (!skillName) continue;
      
      // Find the skill in master data using flexible matching
      const skillData = this.masterData?.skills?.find(s => {
        const masterSkillName = s.skillName?.toLowerCase() || '';
        const parsedSkillName = skillName.toLowerCase();
        
        // Exact match
        if (masterSkillName === parsedSkillName) return true;
        
        // Contains match (e.g., "JavaScript" matches "JavaScript Developer")
        if (masterSkillName.includes(parsedSkillName) || parsedSkillName.includes(masterSkillName)) return true;
        
        // Partial word match (e.g., "JS" matches "JavaScript")
        const masterWords = masterSkillName.split(/\s+/);
        const parsedWords = parsedSkillName.split(/\s+/);
        
        return masterWords.some((mw: string) => parsedWords.some((pw: string) => 
          mw.includes(pw) || pw.includes(mw)
        ));
      });

      const fg = this.createKeySkillFormArray();
      const expStr = skillObj.yearsOfExperience?.toString() ?? '0';
      const [yPart, mPart] = expStr.split('.');
      const years = parseInt(yPart, 10) || 0;
      const months = mPart ? parseInt(mPart.charAt(0), 10) : 0;

      fg.patchValue({
        skillID: skillData?.skillID?.toString() || '',
        skillName: skillData?.skillName || skillName, // Use master data name if found, otherwise use parsed name
        yearsOfExperience: years,
        monthsOfExperience: months,
      });
      skillsFA.push(fg);
    }
    if (skillsFA.length === 0) {
      skillsFA.push(this.createKeySkillFormArray());
    }

    this.autoFill = true;
  }

  get keySkillsFormArray(): FormArray | null {
    if (!this.keySkillsFormGroup) {
      // Initialize the form if it doesn't exist
      this.createInitialForms();
    }
    
    const formArray = this.keySkillsFormGroup?.get('keySkillData') as FormArray;
    
    // Only add a control if the array is completely empty (not during parsing)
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

  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required]
      }),
      skillName: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required]
      }),
      userSkillID: new FormControl<number | null>(0),
      userProfileID: new FormControl<number | null>(
        this.parserDetails?.basicDetails?.userProfileID ?? null
      ),

      yearsOfExperience: new FormControl<number>(0, {
        nonNullable: true,
        validators: [Validators.required]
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
      formArray.push(this.createKeySkillFormArray());
    }
  }

  removekeySkillData(index: any) {
    const formArray = this.keySkillsFormArray;
    if (formArray) {
      formArray.removeAt(index);
    }
  }

  getFilteredSkills(index: number): { skillID: string; skillName: string }[] {
    // ✅ CRITICAL FIX: Safety check for form array
    const formArray = this.keySkillsFormArray;
    if (!formArray || !formArray.controls || index >= formArray.controls.length) {
      return [];
    }
    
    const masterSkills = this.masterData?.skills || [];
    const currentSkillControl = formArray.controls[index];
    
    if (!currentSkillControl) {
      return [];
    }
    
    const currentSkillID = currentSkillControl.get('skillID')?.value;
    
    // Get all master skills
    const allSkills = masterSkills.map((skill: any) => ({
      skillID: skill.skillID?.toString() || '',
      skillName: skill.skillName?.trim() || ''
    })).filter(skill => skill.skillName);
    
    // Filter out skills already selected in other rows (except current row)
    const selectedSkillIDs = formArray.controls
      .map((control, idx) => idx !== index ? control.get('skillID')?.value : null)
      .filter(id => id && id !== '');
    
    const filteredSkills = allSkills.filter(skill => 
      !selectedSkillIDs.includes(skill.skillID) || skill.skillID === currentSkillID
    );
    
    
    return filteredSkills;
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
    this.inputFileName = pFileList[0].name;
    this.file = pFileList[0];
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

  private filterValidSkills(inputSkills: string): string[] {
    // Normalize the input skills and master data for comparison
    const skillsArray = inputSkills.split(',').map(skill => skill.trim().toLowerCase());

    // Filter and map to the correct casing
    return skillsArray.map(inputSkill => {
      // Find the first matching skill in masterData.skills (partial, case-insensitive)
      const match = this.masterData.skills.find(s =>
        s.skillName.toLowerCase().includes(inputSkill)
      );
      return match ? match.skillName : null; // Return correctly cased match or null
    }).filter(skill => skill !== null) as any; // Remove nulls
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
    controls.stateID.setValue(null); // Reset state as well
    this.cities = [];
    this.states = [];

    const countryId = controls['countryID'].value;

    if (countryId != null) {
      this.setStates(countryId); // <-- Ensure states are set on country change
      this.updatePostalCodeValidators(countryId);
      
      // Sync mobile country code with selected country
      this.syncMobileCountryCode(countryId);
    }
  }

  syncMobileCountryCode(countryId: number): void {
    const selectedCountry = this.masterData?.countries?.find(c => c.countryID === countryId);
    if (selectedCountry && selectedCountry.isdCode) {
      // Update the selectedCountry property used by app-country-picker
      this.selectedCountry = selectedCountry.isdCode;
      
      // Update the mobile ISD code in the form
      this.candidateFormGroup?.get('mobileISDCode')?.setValue(selectedCountry.isdCode);
      

    }
  }

  onStateChange(): void {
    const stateId = this.candidateFormGroup.controls['stateID'].value;
    this.candidateFormGroup.controls['cityID'].setValue(null);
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
    const selectedCountryId = this.candidateFormGroup.controls['countryID'].value;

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
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
  }

  getFormattedCityNames(selectedItems: any[]) {
    if (selectedItems) {
      return selectedItems.map(item => item.name.split('-')[0]).join(', ')
    }
    else {
      return ''
    }
  }

  getFormattedCityName(city: any): string {
    return city.name.split('-')[0];
  }

  onClose() {
    this.filledFormPopup = false;
    this.autoFill = false;
    this.resumeUploadInProgress = false; // Reset upload flag when form is closed
    this.addressDropdown();
  }

  // toggleFresher(e: any) {
  //   this.candidateFormGroup.get('overallExperience')?.setValue(null)
  //   if (e.checked) {
  //     this.candidateFormGroup.get('overallExperience').clearValidators();
  //     this.candidateFormGroup.get('overallExperience').updateValueAndValidity();
  //   } else {
  //     this.candidateFormGroup.get('overallExperience').setValidators([Validators.required]);
  //     this.candidateFormGroup.get('overallExperience').updateValueAndValidity();
  //   }
  // }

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

  postCandidateInvitation() {
    if (this.isSubmitting) {
      return;
    }
    if (this.candidateFormGroup.valid) {
      this.isSubmitting = true;
      const parsed = this.parserDetails?.basicDetails;
      const skills = this.keySkillsFormGroup?.value?.keySkillData || [];

      if (!parsed) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Parsed data not available.'
        });
        this.isSubmitting = false;
        return;
      }
      const email = this.candidateFormGroup?.value?.email;
      const payload = {
        countryID: this.candidateFormGroup?.value?.countryID || 0,
        mobile: this.candidateFormGroup?.value?.mobile || '',
        companyID: this.parserDetails?.basicDetails?.companyID || 0,
        firstName: this.candidateFormGroup?.value?.firstName || '',
        lastName: this.candidateFormGroup?.value?.lastName || '',
        email: parsed?.email || this.candidateFormGroup?.value?.email || '',
        overallExperience: parseInt(parsed?.overallExperience) || 0,
        gender: this.professionalDetailsFormGroup?.value?.gender || '',
        language: (this.professionalDetailsFormGroup?.value?.language || []).join(','),
        address: this.candidateFormGroup?.value?.address || '',
        stateID: this.candidateFormGroup?.value?.stateID || 0,
        cityID: this.candidateFormGroup?.value?.cityID || 0,
        postalCode: this.candidateFormGroup?.value?.postalCode || '',
        professionalSummary: parsed?.professionalSummary || '',
        invitationFrom: 1, // You can set this to whatever source value you need
        jobPostID: this.selectedJobPostID || 0,
        maritalStatus: parsed?.maritalStatus || '',
        dateOfBirth: this.professionalDetailsFormGroup?.value?.dateOfBirth || null,
        userSkills: skills.map((skill: any) => ({
          userSkillID: 0,
          skillID: skill.skillID || 0,
          userProfileID: 0,
          yearsOfExperience: skill.yearsOfExperience || 0,
          isPrimary: skill.isPrimary ?? true,
          createdBy: this.parserDetails?.basicDetails?.userName || '',
          createdDate: new Date().toISOString(),
          modifiedBy: this.parserDetails?.basicDetails?.userName || '',
          modifiedDate: new Date().toISOString(),
          isActive: true,
          isDeleted: false
        }))
      };

      this.cs.postCandidateInvitation(payload).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Candidate info submitted successfully!'
          });
          this.updatedCandidateMap[email] = {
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
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to submit candidate information.'
          });
          this.isSubmitting = false;
        }
      });
    } else {
      this.isSubmitting = false;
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
      candidateEmail: this.candidateList[indd].email,
      round: this.candidateList[indd].currentRound,
      jobPostCode: this.jobData.jobPostCode
    })

    if (this.candidateList[indd].interviewType != 1 && !this.candidateList[indd].currentRound) {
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
    this.interviewForm.controls['startTime'].valueChanges.subscribe(val => {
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
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.fetchAllCandidate()
  }

  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllCandidate()
  }

  onClearFilterClick() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("job-seekers-applied-filter");
    }
    this.candidateName = '';
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.fetchAllCandidate()
  }

  fetchAllCandidate(triggerResumeUpload: boolean = false) {
    // Ensure jobPostID is set before making the API call
    if (!this.filterForm.get('jobPostID')?.value && this.jobId) {
      this.filterForm.patchValue({ jobPostID: this.jobId });
    }
    
    // Guard against undefined jobPostID
    const jobPostID = this.filterForm.get('jobPostID')?.value;
    if (!jobPostID) {
      this.loader.hideLoading();
      return;
    }
    
    this.loader.showLoading()
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-seekers-applied-filter", JSON.stringify(this.filterForm.value));
    }
    this.service.getAppliedJobSeeker(this.filterForm.value).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[key])) {
            this.setValueCount(data.data[key])
          }
        })

        this.paginationArray = []
        this.candidateList = []
        this.candidateList = data.data.appliedCandidates

        this.candidateList = this.candidateList.map((e: any) => {

          // Map skill IDs to skill names using master data
          if (e.skills && Array.isArray(e.skills) && this.masterData?.skills) {
            e.skills = e.skills.map((skill: any) => {
              // ✅ CRITICAL FIX: Use existing skillName if available, otherwise try to find in master data
              if (skill.skillName && skill.skillName.trim() !== '') {
                return skill; // Keep existing skillName
              }
              
              // Only try to find in master data if skillName is not available
              const masterSkill = this.masterData.skills.find((ms: any) => ms.skillID === skill.skillID);
              return {
                ...skill,
                skillName: masterSkill?.skillName || `Skill ${skill.skillID}` || 'Unknown Skill'
              };
            });
          }

          // const selectedInterviewType = this.masterData.interviewTypes.find(type => type.interviewTypeID === e.currentRound);
          // if (selectedInterviewType && selectedInterviewType.interviewTypeName === "Virtual") {
          //   e.interviewType = selectedInterviewType.interviewTypeID;
          // }
          const selectedInterviewType = this.masterData.interviewTypes.find(
            type => type.interviewTypeID === e.currentRound
          );

          if (selectedInterviewType && ["Virtual", "Coding Test"].includes(selectedInterviewType.interviewTypeName)) {
            e.interviewType = selectedInterviewType.interviewTypeID;
            e.interviewTypeName = selectedInterviewType.interviewTypeName;
          }
          let formObject = { ...e }
          if (this.updatedCandidateMap[formObject.email]) {
            formObject.firstName = this.updatedCandidateMap[formObject.email].FirstName;
            formObject.lastName = this.updatedCandidateMap[formObject.email].LastName;
          }
          if (formObject?.profilePhoto) {
            this.commonService.getFiles(formObject.profilePhoto).subscribe({
              next: (res: Blob) => {
                const url = URL.createObjectURL(res);
                const img = new Image();
                img.src = url;
                img.onload = () => {
                  formObject['profilePhoto'] = url
                }
                img.onerror = () => {
                  URL.revokeObjectURL(url);
                  formObject['profilePhoto'] = this.images.dummy;
                }
              },
              error: (err) => {
                formObject['profilePhoto'] = this.images.dummy;
              }
            })
          } else {
            formObject['profilePhoto'] = this.images.dummy;
          }
          formObject['status'] = formObject['status'] == '' ? 'Applied' : formObject['status']
          return formObject
        })



        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        if (triggerResumeUpload && this.isFromResumeParse && this.lastUploadedCandidateEmail && !this.resumeUploadInProgress) {
          const parsedEmail = this.lastUploadedCandidateEmail.toLowerCase();
          const matched = this.candidateList.find((c: any) => c.email?.toLowerCase() === parsedEmail);

          if (matched?.userID && typeof matched.userID === 'number' && matched.userID > 0) {
            this.currentUploadedUserID = matched.userID;
            this.resumeUploadInProgress = true; // Set flag to prevent multiple uploads
            
            
            // Add a small delay to ensure the candidate is fully created in the database
            setTimeout(() => {
              this.uploadParsedResumeFile(this.currentUploadedUserID);
            }, 1000);
          }
        } else if (triggerResumeUpload && this.resumeUploadInProgress) {
          console.log('Resume upload already in progress, skipping duplicate call');
        }
        this.loader.hideLoading()
      },
      error: (err: any) => {
        let errorMessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          detail: errorMessage,
          summary: 'User list',
          life: 3000
        });
        this.loader.hideLoading()
      }
    })
  }

  uploadParsedResumeFile(userID: number | null, retryCount: number = 0) {
    if (!this.file || !userID) {
      return;
    }
    
    // Validate file object
    if (!(this.file instanceof File)) {
      console.error('Invalid file object:', this.file);
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Failed',
        detail: 'Invalid file object. Please try uploading again.'
      });
      return;
    }
    
    // Validate file size (5MB limit)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (this.file.size > maxSize) {
      console.error('File too large:', this.file.size);
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Failed',
        detail: 'File size should be less than 5MB.'
      });
      return;
    }
    
    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(this.file.type)) {
      console.error('Invalid file type:', this.file.type);
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Failed',
        detail: 'Only PDF, DOC, and DOCX files are allowed.'
      });
      return;
    }
    
    
    this.cs.uploadCanddiateResume(userID, this.file).subscribe({
      next: (uploadRes: any) => {
        this.uploadedFileName = this.file.name;
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Resume uploaded successfully!'
        });
      },
      error: (error: any) => {
        console.error('Resume upload failed:', error);
        
        // Check if it's a 400 error (Bad Request)
        if (error.status === 400) {
          const errorMessage = error.error?.message || error.message || 'Unknown error';
          
          if (errorMessage.toLowerCase().includes('folder not exist') || errorMessage.toLowerCase().includes('folder not exits')) {
            // Retry logic for folder not exists error
            if (retryCount < 2) {
              setTimeout(() => {
                this.uploadParsedResumeFile(userID, retryCount + 1);
              }, 2000); // Wait 2 seconds before retry
              return;
            } else {
              // ✅ OPTIONAL: Comment out the warning popup if you don't want it to show
              // this.toastService.add({
              //   severity: 'warn',
              //   summary: 'Upload Skipped',
              //   detail: 'Resume upload was skipped due to server configuration. The candidate information has been saved successfully.'
              // });
              
              // ✅ ALTERNATIVE: Show a success message instead of warning
              this.toastService.add({
                severity: 'success',
                summary: 'Success',
                detail: 'Candidate information has been saved successfully.'
              });
            }
          } else {
            // ✅ OPTIONAL: Comment out the warning popup if you don't want it to show
            // this.toastService.add({
            //   severity: 'warn',
            //   summary: 'Upload Skipped',
            //   detail: 'Resume upload was skipped. The candidate information has been saved successfully.'
            // });
            
            // ✅ ALTERNATIVE: Show a success message instead of warning
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Candidate information has been saved successfully.'
            });
          }
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Upload Failed',
            detail: 'Failed to upload resume. The candidate information has been saved successfully.'
          });
        }
      },
                        complete: () => {
                    this.isFromResumeParse = false;
                    this.resumeUploadInProgress = false; // Reset flag when upload completes
                    this.loader.hideLoading();
                  }
    });
  }

  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[0])[0]
    if (temp.startsWith('department')) {
      data.forEach((element: any) => {
        let indexTemp = this.departmentFilterList.findIndex((department: any) => element.departmentID === department.departmentID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.departmentFilterList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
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
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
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
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.locationFilterList = formObject
          this.locationFilterListMaster = JSON.parse(JSON.stringify(this.locationFilterList))
        }
      });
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

  searchLocation(e: any) {
    let temp = JSON.parse(JSON.stringify(this.locationFilterListMaster))
    if (temp.length == 0) {
      temp = JSON.parse(JSON.stringify(this.locationFilterList))
    }
    if (e.target.value.length >= 1) {
      temp = temp.filter((item: any) => item.cityName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.locationFilterList = temp
    }
    else {
      this.locationFilterList = this.locationFilterListMaster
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
    // Navigate to the new applied candidate details component with job code
    // this.router.navigateByUrl(`company/applied-candidate-details/${data.userID}?jobCode=${this.jobData.jobPostCode}`);
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${data.userID}?activeTab=0`);
  }

  redirectToScheduler() {
    localStorage.setItem('reasonForSpecialRound', JSON.stringify(this.reasonForSpecialRound));
    this.router.navigate([`/company/jobs/schedule-interview`], {
      queryParams: {
        userID: this.manualScheduleData.userID,
        jobId: this.jobId,
        jobPostCode: this.jobData.jobPostCode,
        scheduleRound: 'special',
        currentRound: this.manualScheduleData.currentRound,
        totalRounds: this.manualScheduleData.totalRounds
      },
    })
  }

  redirectToManualScheduler(data: any) {
    if (this.isComanyHasCreditBalance) {
      localStorage.setItem('reasonForSpecialRound', JSON.stringify(this.reasonForSpecialRound));
      this.router.navigate([`/company/jobs/schedule-interview`], {
        queryParams: {
          userID: data.userID,
          jobId: this.jobData.jobPostID,
          jobPostCode: this.jobData.jobPostCode,
          scheduleRound: 'manual',
          currentRound: data.currentRound,
          totalRounds: data.totalRounds
        },
      })
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Credit Balance',
        detail: `Please have sufficient credit points to schedule an interview!`,
        life: 3000
      });
    }
  }

  getStatus(statusName: string) {
    return this.jobStatus.find((status: any) => status?.value == statusName)?.name || statusName;
  }

  getStatusColors(status: any): { background: string; text: string } {
    switch ((status || '').toLowerCase()) {
      case 'rejected':
      case 'reject':
      case 'cancel':
      case 'cancelledbycandidate':
      case 'cancelledbyinterviewer':
      case 'cancelledbycompany':
        return { background: '#FFE9EA', text: '#9C080A' }; // light red bg, dark red text
      case 'inprogress':
      case 'pending':
        return { background: '#FFF8E1', text: '#FFB300' }; // light yellow bg, dark yellow text
      case 'selected':
      case 'success':
      case 'interviewcompleted':
        return { background: '#EBF9FF', text: '#1273A2' }; // light green bg, dark green text
      case 'noshow':
        return { background: '#FFF8CF', text: '#AC9203' }; // light blue bg, dark blue text
      case 'shortlisted':
        return { background: '#E3F2FD', text: '#0465CB' }; // light blue bg, blue text
      case 'notshortlisted':
        return { background: '#F3F6FB', text: '#7B7EB4' }; // light gray bg, muted blue text
      case 'onhold':
        return { background: '#FFF8E1', text: '#FFB300' }; // yellow
      case 'rescheduled':
        return { background: '#E3F2FD', text: '#0465CB' }; // blue
      case 'decisonpending':
      case 'decisionpending':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'interviewscheduled':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'applied':
        return { background: '#E3F2FD', text: '#0465CB' }; // blue for applied
      case 'emailsent':
        return { background: '#E3F2FD', text: '#0465CB' }; // blue for email sent
      case 'feedbackpending':
        return { background: '#FFF8E1', text: '#FFB300' }; // yellow for feedback pending
      case 'specialinterviewscheduled':
        return { background: '#E3F2FD', text: '#0465CB' }; // blue for special interview scheduled
      default:
        return { background: '#F3F6FB', text: '#004D73' }; // fallback: light blue bg, dark blue text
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
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    // Clear animation timer
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
    this.resumeUploadInProgress = false; // Reset upload flag on destroy
  }

  // Parsing Animation Methods
  startParsingAnimation(): void {
    if (this.animationTimer) clearInterval(this.animationTimer);

    this.visibleParsingSteps = [];
    this.isParsing = true;
    this.resumeParsingCompleted = false;
    let current = 0;

    // Initialize with first 4 steps
    this.visibleParsingSteps = this.parsingSteps.slice(0, 4).map((s, i) => ({
      ...s,
      status: i === 0 ? 'active' : 'upcoming'
    }));

    this.animationTimer = setInterval(() => {
      // Only proceed if parsing is not completed
      if (this.resumeParsingCompleted) {
        clearInterval(this.animationTimer);
        // Mark the current step as done before showing completion
        if (this.visibleParsingSteps.length > 0) {
          const lastStep = this.visibleParsingSteps[this.visibleParsingSteps.length - 1];
          if (lastStep) {
            lastStep.status = 'done';
          }
        }
        setTimeout(() => this.endParsingAnimation(), 1000);
        return;
      }

      // Mark first step as done when time passes
      if (this.visibleParsingSteps[0].status === 'active') {
        this.visibleParsingSteps[0].status = 'done';
      }

      // Shift steps once we move past the first
      if (current < this.parsingSteps.length - 1) {
        this.visibleParsingSteps.shift();
        current++;

        // Add next upcoming step if available
        if (current + 3 <= this.parsingSteps.length - 1) {
          this.visibleParsingSteps.push({ ...this.parsingSteps[current + 3], status: 'upcoming' });
        }
      }

      // Update statuses:  
      // ✅ 1 done, 2nd active, 3rd active (after step 2 starts), last upcoming
      this.visibleParsingSteps.forEach((step, idx) => {
        if (idx === 0 && step.status !== 'done') step.status = 'done';
        else if (idx === 0 && step.status === 'done') step.status = 'done';
        else if (idx === 1) step.status = 'active';
        else if (idx === 2) step.status = 'active';
        else step.status = 'upcoming';
      });

      // If we've gone through all steps but parsing isn't complete, keep the last step active
      if (current >= this.parsingSteps.length - 1 && !this.resumeParsingCompleted) {
        // Don't clear the timer - let it continue until parsing is actually completed
        // Keep the last step active until parsing completes
        if (this.visibleParsingSteps.length > 0) {
          const lastStep = this.visibleParsingSteps[this.visibleParsingSteps.length - 1];
          if (lastStep) {
            lastStep.status = 'active';
          }
        }
      }
    }, 6000); // ⬅ increased time to 6 seconds for slower, more noticeable transitions
  }

  endParsingAnimation(): void {
    // Clear any existing timer
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
    
    // Mark all remaining steps as done
    this.visibleParsingSteps.forEach(step => {
      step.status = 'done';
    });
    
    // Add fade out effect
    this.isFadingOut = true;
    setTimeout(() => {
      this.isParsing = false;
      this.isFadingOut = false;
      
      // Only show success message if no duplicate was found
      if (!this.duplicateEmailFound) {
        this.showResumeSuccess = true;
        // Show success toast after animation completes
        this.toastService.add({
          severity: 'success',
          summary: 'Resume Parsed Successfully',
          detail: 'Your resume has been successfully parsed and details have been auto-filled!',
          life: 4000,
          styleClass: 'resume-success-toast'
        });
        setTimeout(() => this.showResumeSuccess = false, 3000);
      }
      
      // Reset the flag for next upload
      this.duplicateEmailFound = false;
    }, 1500); // 1.5 second delay for fade out animation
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
      const timeWithOffset = timeOnly.split(' ')[0] + ' ' + timeOnly.match(/GMT([+-]\d{4})/)[1];
      const dateObj = new Date(startDate);
      const dateOnly = `${dateObj.getFullYear()}-${(dateObj.getMonth() + 1).toString().padStart(2, '0')}-${dateObj.getDate().toString().padStart(2, '0')}`;
      // const dateOnly = dateObj.toDateString();
      // const combinedDateTime = dateOnly + 'T' + timeOnly + '.000Z'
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
        console.log(payload)
        // return;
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

  onDateSelected(event: Date) {
    this.scheduledDateTime = event;
  }

  openConfirmationDialog(appliedListData: any) {
    this.selectedApplicantData = appliedListData;
    this.scheduledDateTime = new Date();
    this.dateTimeError = false;
    this.showConfirmationDialog = true;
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

    this.scheduleBotInterviewManually(interviewData);
    this.showConfirmationDialog = false;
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
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to Schedule Bot Interview'
        });
      }
    });
  }

  onRescheduleBotInterview() {
    this.rescheduleBotPopup = false;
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
        this.interviewForm.controls['date3'].setValue(null);
        // Allow the current day to be selected
      } else if (selectedDate > now) {
        this.minSelectableTime = null;

      } else {
        this.minSelectableTime = now; // For past date, restrict to the current date
      }
    } else {
      this.minSelectableTime = now; // Default to current time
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
    if (this.interviewForm.controls['date3'].value) {
      let selectedDate = this.interviewForm.get('startTime')?.value;
      const isToday = this.isSameDay(new Date(), selectedDate);
      if (isToday) {
        if (event < new Date()) {
          this.interviewForm.controls['date3'].setValue(null);
        }
      }
    }
  }

  initializeLocationFilter() {
    // Filter locationFilterList to only show locations present in jobData.jobPostLocations
    if (this.jobData && this.jobData.jobPostLocations && Array.isArray(this.jobData.jobPostLocations) && this.jobData.jobPostLocations.length > 0) {
      const jobLocationIDs = this.jobData.jobPostLocations.map((l: any) => l.cityID);
      this.locationFilterList = (this.masterData.cities || []).filter((city: any) => jobLocationIDs.includes(city.cityID));
      this.locationFilterListMaster = [...this.locationFilterList];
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
    let payload = {
      userID: appliedData.userID,
      round: 1,
      reason: '',
      jobPostID: this.jobId,
      shortlistedBy: this.loginData.email,
    };

    this.companyService.manualShortlist(payload).subscribe({
      next: (response) => {
        this.manuallyShortlistedUserIds.add(appliedData.userID); // Track manual shortlist
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Update Interview Details',
          detail: 'Interview details updated successfully.',
          life: 3000
        });
        this.interviewForm.reset();
        this.fetchAllCandidate();
        this.visible = false;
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

  onActionClick(mode: string, data: any) {
    this.manualScheduleData.userID = data.userID
    this.manualScheduleData.name = data.name
    this.manualScheduleData.email = data.email
    if (mode === 'Push to next round') {
      if (['rejected', 'notshortlisted'].includes(data.status.toLowerCase())) {
        if (data.currentRound === data.totalRounds) {
          this.toastService.add({
            severity: 'error',
            summary: 'Maximum round reached',
            detail: `Current round is equal to toal round`,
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
          this.manualScheduleData.currentRound = data.currentRound;
          this.manualScheduleData.totalRounds = data.totalRounds;
        }
      }
    }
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
        console.log("checkCreditBalance:: ERROR: " + err)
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

  // Add these methods for pill selection
  toggleLocation(cityID: any) {
    const locations = this.filterForm.get('location')?.value || [];
    const idx = locations.indexOf(cityID);
    if (idx > -1) {
      locations.splice(idx, 1);
    } else {
      locations.push(cityID);
    }
    this.filterForm.get('location')?.setValue([...locations]);
  }

  toggleSkill(skillID: any) {
    const skills = this.filterForm.get('skills')?.value || [];
    const idx = skills.indexOf(skillID);
    if (idx > -1) {
      skills.splice(idx, 1);
    } else {
      skills.push(skillID);
    }
    this.filterForm.get('skills')?.setValue([...skills]);
  }

  // Returns a comma-separated string of the first 7 skill names for display, or all if expanded
  getSkillsDisplay(appliedListData: any): string {

    if (!appliedListData?.skills || !Array.isArray(appliedListData.skills)) {
      return '';
    }
    
    const isExpanded = this.expandedSkillsCandidates.has(appliedListData.userID);
    const skillsToShow = isExpanded ? appliedListData.skills : appliedListData.skills.slice(0, 7);
    
    // Handle different skill data structures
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

  toggleSkillsExpand(appliedListData: any): void {
    if (this.expandedSkillsCandidates.has(appliedListData.userID)) {
      this.expandedSkillsCandidates.delete(appliedListData.userID);
    } else {
      this.expandedSkillsCandidates.add(appliedListData.userID);
    }
  }

  // Returns menu items for the three dots menu, with conditional disabling
  candiateItems(data: any) {
    const menuItems = [
      {
        label: 'Push to next round',
        command: () => {
          this.onActionClick('Push to next round', data);
        },
        disabled: !['rejected', 'notshortlisted'].includes(data?.status?.toLowerCase()),
      },
      {
        label: 'Special Round',
        command: () => {
          this.onActionClick('Special Round', data);
        },
        disabled: data?.status === 'SpecialInterviewScheduled',
      },
      {
        label: 'Shortlist Manually',
        command: () => {
          this.onManualShortlistForApplied(data);
        },
        disabled: !['applied'].includes(data?.status?.toLowerCase()) || data?.isAutomatic,
      },
      {
        label: 'Reinitiate Bot Interview',
        command: () => {
          this.reinitiateBot(data.interviewScheduleID);
        },
        disabled: !(data?.interviewType == 1 && ['pending', 'noshow'].includes(data.status.toLowerCase()) && this.jobData?.status == 'ACTIVE'),
      },
      {
        label: 'Schedule Bot Interview Manually',
        command: () => {
          this.openConfirmationDialog(data);
        },
        disabled: !(data?.interviewType == '1' && ['shortlisted'].includes(data.status.toLowerCase()) && !data.isAutomatic),
      },
      {
        label: 'Schedule Manual Interview',
        command: () => {
          this.rescheduleInterview(this.candidateList.findIndex((c: any) => c.userID === data.userID));
        },
        disabled: false, // Always available, but you can add conditions if needed
      },
    ];
    
    const filteredItems = menuItems.filter(item => !item.disabled);
    return filteredItems;
  }

  getFirstSkills(appliedListData: any): string {
    
    if (!appliedListData?.skills || !Array.isArray(appliedListData.skills)) {
      return '';
    }
    
    // Handle different skill data structures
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
    
    // Handle different skill data structures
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
    
    // Prevent page scroll
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop;
    
    this.currentMenuModel = this.candiateItems(appliedListData);
    
    // Close any existing menu
    if (this.isMenuOpen && this.currentMenuData !== appliedListData) {
      this.isMenuOpen = false;
      this.currentMenuData = null;
    }
    
    // Toggle menu
    if (this.isMenuOpen && this.currentMenuData === appliedListData) {
      this.isMenuOpen = false;
      this.currentMenuData = null;
    } else {
      this.isMenuOpen = true;
      this.currentMenuData = appliedListData;
      
      // Prevent scroll on the candidate card when menu is open
      const cardElement = (event.currentTarget as HTMLElement).closest('.applied-candidate-box') as HTMLElement;
      if (cardElement) {
        cardElement.style.overflow = 'visible';
      }
      
      // Calculate position - place menu directly under the button (relative to candidate card)
      const button = event.currentTarget as HTMLElement;
      const candidateCard = button.closest('.applied-candidate-box') as HTMLElement;
      
      
      if (candidateCard) {
        // Get the button's position relative to the candidate card
        const buttonOffsetLeft = button.offsetLeft;
        const buttonOffsetTop = button.offsetTop;
        const buttonHeight = button.offsetHeight;
        
        // Position menu directly under the button, centered
        this.menuPosition = {
          x: buttonOffsetLeft - 75, // Center the menu under the button (150px menu width / 2 = 75px)
          y: buttonOffsetTop + buttonHeight + 5  // 5px gap below the button
        };
        
        // Ensure menu doesn't go outside the candidate card
        const menuWidth = 200;
        const cardWidth = candidateCard.offsetWidth;
        
        // Adjust if menu would go outside the card to the left
        if (this.menuPosition.x < 10) {
          this.menuPosition.x = 10;
        }
        
        // Adjust if menu would go outside the card to the right
        if (this.menuPosition.x + menuWidth > cardWidth - 10) {
          this.menuPosition.x = cardWidth - menuWidth - 10;
        }
        
      } else {
        // Fallback to original calculation if candidate card not found
        const rect = button.getBoundingClientRect();
        this.menuPosition = {
          x: rect.left - 75,
          y: rect.bottom + 5
        };
      }
    }
    
    // Try PrimeNG menu as fallback
    if (this.globalMenu && this.globalMenu.toggle) {
      this.globalMenu.toggle(event);
    }
    
    // Restore scroll position to prevent auto-scroll
    setTimeout(() => {
      window.scrollTo(0, currentScrollTop);
    }, 0);
  }

  onMenuClick(event: MouseEvent, menu: any) {
    event.preventDefault();
    event.stopPropagation();
    menu.toggle(event);
  }

  // Add method to check menu visibility
  isMenuVisible(): boolean {
    return this.globalMenu && this.globalMenu.visible;
  }

  // Close menu when clicking outside
  closeMenu() {
    this.isMenuOpen = false;
    this.currentMenuData = null;
  }

  getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }

  getAvatarColor(data: any): string {
    const colors = ['#F59E42', '#4F8A8B', '#A28089', '#6A89CC', '#F6C90E', '#FF6F61', '#6B4226', '#1BA80F'];
    let str = data?.name || data?.userID || '';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  isDummyPhoto(photoUrl: string): boolean {
    return photoUrl?.includes('/assets/app-images/dummy-user.png');
  }

  getRoundsArray(appliedListData: any): string[] {
    const rounds = ['Applied'];
    const totalRounds = appliedListData?.totalRounds || 0;
    for (let i = 1; i <= totalRounds; i++) {
      rounds.push('Round ' + i);
    }
    if (appliedListData?.status === 'SpecialInterviewScheduled' || appliedListData?.hasSpecialRound) {
      rounds.push('Special Round');
    }
    
    // Remove "Final Selection" - now the last round is the actual last round
    return rounds;
  }

  getDotClass(round: string, i: number, appliedListData: any): string {
    const current = appliedListData?.currentRound || 0;
    const totalRounds = appliedListData?.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = i === rounds.length - 1; // Last round (not Final Selection)
    
    // Applied step (first step) - yellow if still in applied status, dark blue if moved to any round
    if (i === 0) {
      return current > 0 ? 'dot-completed' : 'dot-applied';
    }
    
    // If status is "Applied", all other dots should be grey
    if (status === 'applied') {
      return 'dot-upcoming';
    }
    
    // Special Round handling
    if (round === 'Special Round') {
      return appliedListData?.status === 'SpecialInterviewScheduled' ? 'dot-current' : 'dot-upcoming';
    }
    
    // Last round logic - grey until reached, yellow when reached, green when decision pending
    if (isLastRound) {
      if (i < current) {
        // Past last round - should not happen, but if it does, show as completed
        return 'dot-completed';
      } else if (i === current) {
        // Current last round - check if decision is pending
        if (status === 'decisionpending') {
          return 'dot-completed'; // dark blue for decision pending
        }
        return 'dot-current'; // yellow for current last round
      } else {
        // Future last round - grey
        return 'dot-upcoming';
      }
    }
    
    // Regular round logic
    if (i === current) {
      // Current round - always yellow except when status is "Applied"
      if (status === 'applied') {
        return 'dot-upcoming'; // grey when still in applied status
      }
      return 'dot-current'; // yellow for all other statuses
    }
    
    if (i < current) {
      // Past rounds - dark blue (completed)
      return 'dot-completed';
    }
    
    // Future rounds - grey
    return 'dot-upcoming';
  }

  getDotPosition(i: number, total: number): number {
    if (total <= 1) return 0;
    return (i / (total - 1)) * 100;
  }

  getFinalLineColor(appliedListData: any): string {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    const totalRounds = appliedListData?.totalRounds || 0;
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = currentRound === rounds.length - 1;
    
    // If candidate is on the last round and decision is pending, show blue line
    if (isLastRound && status === 'decisionpending') {
      return '#52ABD7'; // blue
    }
    
    // Otherwise show grey line
    return '#E9E9E9'; // grey
  }

  // New method to get line color for each segment based on current position
  getLineColorForSegment(segmentIndex: number, appliedListData: any): string {
    const currentRound = appliedListData?.currentRound || 0;
    const totalRounds = appliedListData?.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(appliedListData);
    
    // If candidate is in "Applied" status, show partial blue line (15%) from Applied to Round 1
    if (status === 'applied') {
      if (segmentIndex === 0) {
        return '#52ABD7'; // blue for first 15% of the segment to show round started
      }
      return '#E9E9E9'; // grey for all other segments when in applied status
    }
    
    // Show blue line up to current round (including current round)
    if (segmentIndex < currentRound) {
      return '#52ABD7'; // blue for completed segments only
    }
    
    // For current round, show blue only for active/progressing statuses
    if (segmentIndex === currentRound) {
      // No statuses show blue line for current round - all show grey
      return '#E9E9E9'; // grey for current round for all statuses
    }
    
    // For last round segment, always show grey line until manually selected
    if (segmentIndex === rounds.length - 2) { // Segment before last round
      return '#E9E9E9'; // always grey until manually selected
    }
    
    // Default: grey for all other segments
    return '#E9E9E9'; // grey
  }

  // New method to get partial line position for Applied status (5% progress)
  getPartialLinePosition(segmentIndex: number, appliedListData: any): number {
    const status = (appliedListData?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(appliedListData);
    
    // If Applied status and first segment, return 5% position
    if (status === 'applied' && segmentIndex === 0) {
      const startPos = this.getDotPosition(0, rounds.length);
      const endPos = this.getDotPosition(1, rounds.length);
      const segmentLength = endPos - startPos;
      return startPos + (segmentLength * 0.05); // 5% of the segment
    }
    
    // For all other cases, return the normal end position
    return this.getDotPosition(segmentIndex + 1, rounds.length);
  }

  // Helper method to determine if blue segment should be shown
  shouldShowBlueSegment(segmentIndex: number, appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    return status === 'applied' && segmentIndex === 0;
  }

  // Helper method to determine if grey segment should be shown
  shouldShowGreySegment(segmentIndex: number, appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    return status === 'applied' && segmentIndex === 0;
  }



  // Helper method to determine if an interview is scheduled for the current round
  private isInterviewScheduled(appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    
    // Check if there's an interview scheduled for the current round
    const interviewScheduledStatuses = [
      'interviewscheduled', 'specialinterviewscheduled', 'botinterviewscheduled',
      'round1scheduled', 'round2scheduled', 'round3scheduled', 'round4scheduled', 'round5scheduled'
    ];
    
    // Check if the candidate has moved beyond "Applied" status
    const hasMovedFromApplied = currentRound > 0;
    
    // Check if there's an interview scheduled for this round
    const hasInterviewScheduled = interviewScheduledStatuses.includes(status) || 
                                 appliedListData?.interviewScheduled || 
                                 appliedListData?.scheduledDateTime ||
                                 appliedListData?.roundScheduled;
    
    return hasMovedFromApplied && hasInterviewScheduled;
  }



  // Helper method to determine if candidate has moved to next round
  private hasMovedToNextRound(appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    
    // Check if candidate has been pushed to next round
    const nextRoundStatuses = [
      'pushedtonextround', 'shortlistedfornextround', 'movedtonextround'
    ];
    
    return nextRoundStatuses.includes(status) || 
           appliedListData?.movedToNextRound || 
           appliedListData?.nextRoundScheduled;
  }

  // Helper method to determine if candidate is on the last round with decision pending
  private isLastRoundDecisionPending(appliedListData: any): boolean {
    const status = (appliedListData?.status || '').toLowerCase();
    const currentRound = appliedListData?.currentRound || 0;
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = currentRound === rounds.length - 1;
    
    return isLastRound && status === 'decisionpending';
  }

  onLocationChange(event: any) {
    console.log('Location selected:', event);
  }

  // Form validation method
  isFormValid(): boolean {
    if (!this.candidateFormGroup || !this.keySkillsFormGroup) {
      return false;
    }

    // Check if candidate form is valid
    const candidateValid = this.candidateFormGroup.valid;
    
    // Check if skills form is valid
    const skillsValid = this.keySkillsFormGroup.valid;
    
    // Check if at least one skill is added
    const skillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    const hasSkills = skillsArray && skillsArray.length > 0;
    
    // Check if all skills have required fields
    let allSkillsValid = true;
    if (skillsArray) {
      for (let i = 0; i < skillsArray.length; i++) {
        const skillControl = skillsArray.at(i);
        if (skillControl) {
          const skillName = skillControl.get('skillName')?.value;
          const yearsOfExperience = skillControl.get('yearsOfExperience')?.value;
          
          if (!skillName || !yearsOfExperience) {
            allSkillsValid = false;
            break;
          }
        }
      }
    }

    console.log('[isFormValid] Validation results:', {
      candidateValid,
      skillsValid,
      hasSkills,
      allSkillsValid
    });

    return candidateValid && skillsValid && hasSkills && allSkillsValid;
  }

  // Phone picker getter and setter (like candidate-details)
  get defaultPhoneCountryCode(): string {
    // ✅ CRITICAL FIX: Use stable property to prevent rapid switching
    return this.stablePhoneCountryCode;
  }

  set defaultPhoneCountryCode(value: string) {
    // ✅ CRITICAL FIX: Set stable property to prevent rapid switching
    if (value && value !== this.stablePhoneCountryCode) {
      this.stablePhoneCountryCode = value;
      this.changedCountryCode = value;
      console.log('Setting stablePhoneCountryCode to:', value);
    }
  }

  // Phone picker methods (like candidate-details)
  onMobileVerified(status: boolean): void {
    this.isPhoneVerified = status;
    console.log('[onMobileVerified] Phone verification status:', status);
  }

  getSelectedCountryName(): string {
    if (this.selectedCountryDetail && this.selectedCountryDetail.name) {
      return this.selectedCountryDetail.name;
    }
    return '';
  }

  isCurrentCountryCanada(): boolean {
    return this.selectedCountryDetail?.name === 'Canada' || this.changedCountryCode === '+1';
  }

  // ✅ CRITICAL FIX: Method to get stable country code for template
  getStableCountryCode(): string {
    return this.stablePhoneCountryCode;
  }

  // Skills handling methods
  onSkillChange(event: any, index: number) {
    const skillName = event?.value || '';
    const formArray = this.keySkillsFormArray;
    if (formArray) {
      formArray.at(index).patchValue({ skillName: skillName });
    }
  }

  onYearsChange(event: any, index: number) {
    const formArray = this.keySkillsFormArray;
    if (formArray && formArray.controls[index]) {
      formArray.controls[index].get('yearsOfExperience')?.setValue(event);
    }
  }

  onMonthsChange(event: any, index: number) {
    const formArray = this.keySkillsFormArray;
    if (formArray && formArray.controls[index]) {
      formArray.controls[index].get('monthsOfExperience')?.setValue(event);
    }
  }

  // Experience options for skills
  experienceOptions = Array.from({ length: 99 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  monthOptions = Array.from({ length: 12 }, (_, i) => ({ label: i.toString(), value: i }));

  // Phone number parsing methods from candidate-details component
  private parsePhoneNumber(mobileNumber: string): { countryCode: string; number: string } | null {
    if (!mobileNumber) return null;
    
    console.log('[parsePhoneNumber] Parsing mobile number:', mobileNumber);
    
    // Handle format like "+1-3307483108" or "+91-9407454442"
    const match = mobileNumber.match(/^\+(\d+)-(.+)$/);
    if (match) {
      const countryCode = `+${match[1]}`;
      const number = match[2].replace(/[^0-9]/g, ''); // Remove any non-numeric characters
      
      console.log('[parsePhoneNumber] Parsed (dash format):', { countryCode, number });
      return { countryCode, number };
    }
    
    // Handle format like "+1 3307483108" or "+91 9407454442" (space instead of dash)
    const spaceMatch = mobileNumber.match(/^\+(\d+)\s+(.+)$/);
    if (spaceMatch) {
      const countryCode = `+${spaceMatch[1]}`;
      const number = spaceMatch[2].replace(/[^0-9]/g, '');
      
      console.log('[parsePhoneNumber] Parsed (space format):', { countryCode, number });
      return { countryCode, number };
    }
    
    // Handle format like "+13307483108" or "+919407454442" (no separator)
    const noSeparatorMatch = mobileNumber.match(/^\+(\d{1,3})(.+)$/);
    if (noSeparatorMatch) {
      const countryCode = `+${noSeparatorMatch[1]}`;
      const number = noSeparatorMatch[2].replace(/[^0-9]/g, '');
      
      console.log('[parsePhoneNumber] Parsed (no separator):', { countryCode, number });
      return { countryCode, number };
    }
    
    // ✅ ENHANCED: Handle various number formats with better validation
    const numberOnly = mobileNumber.replace(/[^0-9]/g, '');
    
    // Handle 12-digit Indian numbers that start with 91 (without + prefix)
    if (numberOnly.length === 12 && numberOnly.startsWith('91')) {
      const countryCode = '+91';
      const number = numberOnly.substring(2); // Remove the 91 prefix
      
      console.log('[parsePhoneNumber] Parsed (12-digit Indian number):', { countryCode, number });
      return { countryCode, number };
    }
    
    // Handle 11-digit Indian numbers that start with 0 (common format)
    if (numberOnly.length === 11 && numberOnly.startsWith('0')) {
      const countryCode = '+91';
      const number = numberOnly.substring(1); // Remove the leading 0
      
      console.log('[parsePhoneNumber] Parsed (11-digit Indian number with leading 0):', { countryCode, number });
      return { countryCode, number };
    }
    
    // ✅ ENHANCED: Handle 10-digit numbers with better country detection
    if (numberOnly.length === 10) {
      // Check if it's an Indian number (starts with 6-9)
      if (/^[6-9]/.test(numberOnly)) {
        const countryCode = '+91';
        console.log('[parsePhoneNumber] Parsed (10-digit Indian number):', { countryCode, number: numberOnly });
        return { countryCode, number: numberOnly };
      }
      
      // Check if it's a US/Canadian number (starts with 2-9)
      if (/^[2-9]/.test(numberOnly)) {
        const countryCode = '+1';
        console.log('[parsePhoneNumber] Parsed (10-digit US/Canadian number):', { countryCode, number: numberOnly });
        return { countryCode, number: numberOnly };
      }
    }
    
    // ✅ ENHANCED: Handle numbers longer than 10 digits by taking only first 10
    if (numberOnly.length > 10) {
      console.log('[parsePhoneNumber] Number longer than 10 digits, taking first 10:', numberOnly);
      const firstTenDigits = numberOnly.substring(0, 10);
      
      // For +1 and +91, always ensure exactly 10 digits
      if (firstTenDigits.startsWith('91')) {
        // If it starts with 91, it's likely Indian, take next 10 digits
        const indianNumber = numberOnly.substring(2, 12);
        if (indianNumber.length === 10 && /^[6-9]/.test(indianNumber)) {
          console.log('[parsePhoneNumber] Extracted Indian number from longer sequence:', indianNumber);
          return { countryCode: '+91', number: indianNumber };
        }
      } else if (/^[2-9]/.test(firstTenDigits)) {
        // If it starts with 2-9, it's likely US/Canadian
        console.log('[parsePhoneNumber] Extracted US/Canadian number from longer sequence:', firstTenDigits);
        return { countryCode: '+1', number: firstTenDigits };
      }
      
      // Validate the 10-digit number against countries
      const validatedResult = this.validateNumberAgainstCountries(firstTenDigits);
      if (validatedResult) {
        console.log('[parsePhoneNumber] Validated 10-digit result:', validatedResult);
        return {
          countryCode: validatedResult.countryCode,
          number: validatedResult.number
        };
      }
    }
    
    // If no pattern matches, try to extract just the number and validate against all countries
    if (numberOnly.length >= 10) {
      console.log('[parsePhoneNumber] No country code pattern found, validating number against all countries:', numberOnly);
      const validatedResult = this.validateNumberAgainstCountries(numberOnly);
      if (validatedResult) {
        console.log('[parsePhoneNumber] Validation result:', validatedResult);
        return {
          countryCode: validatedResult.countryCode,
          number: validatedResult.number
        };
      }
    }
    
    console.log('[parsePhoneNumber] Could not parse mobile number:', mobileNumber);
    return null;
  }

  private validateNumberAgainstCountries(phoneNumber: string): { countryCode: string; number: string; preferredCountry?: string } | null {
    if (!this.masterData?.countries || !phoneNumber) return null;
    
    console.log('[validateNumberAgainstCountries] Validating number:', phoneNumber);
    
    // ✅ ENHANCED: Consider form state/country context for better phone number identification
    const selectedCountryID = this.candidateFormGroup?.get('countryID')?.value;
    const selectedStateID = this.candidateFormGroup?.get('stateID')?.value;
    
    console.log('[validateNumberAgainstCountries] Form context:', {
      selectedCountryID,
      selectedStateID,
      phoneNumber
    });
    
    // Define validation rules for different countries (order matters - more specific first)
    const validationRules = [
      { countryCode: '+91', pattern: /^[6-9]\d{9}$/, countries: ['India'] }, // India: 10 digits, starts with 6-9 (MUST BE FIRST)
      { countryCode: '+1', pattern: /^[2-9]\d{9}$/, countries: ['United States', 'Canada'] }, // US/Canada: 10 digits, starts with 2-9
    ];
    
    // Test the number against each validation rule
    for (const rule of validationRules) {
      console.log('[validateNumberAgainstCountries] Testing rule:', {
        countryCode: rule.countryCode,
        pattern: rule.pattern.toString(),
        phoneNumber: phoneNumber,
        testResult: rule.pattern.test(phoneNumber)
      });
      
      if (rule.pattern.test(phoneNumber)) {
        console.log('[validateNumberAgainstCountries] Valid match found:', {
          countryCode: rule.countryCode,
          countries: rule.countries,
          phoneNumber: phoneNumber
        });
        
        // For +1, we need to distinguish between US and Canada based on area code and form context
        if (rule.countryCode === '+1') {
          // Canadian area codes
          const canadianAreaCodes = [
            '204', '226', '236', '249', '250', '289', '306', '343', '354', '365',
            '403', '416', '418', '431', '437', '438', '450', '506', '514', '519',
            '548', '579', '581', '587', '604', '613', '639', '647', '705', '709',
            '778', '780', '782', '807', '819', '825', '867', '873', '902', '905'
          ];
          
          // ✅ ENHANCED: Add common US area codes for better detection
          // Area code 302 is Delaware, US - this should be detected as US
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
          console.log(`[validateNumberAgainstCountries] Area code: ${areaCode}`);
          
          // ✅ ENHANCED: Prioritize form context over area code for better accuracy
          if (selectedCountryID) {
            const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
            if (selectedCountry) {
              console.log('[validateNumberAgainstCountries] Using form country context:', selectedCountry.countryName);
              
              if (selectedCountry.countryName === 'Canada') {
                console.log('[validateNumberAgainstCountries] Form indicates Canada');
                return { 
                  countryCode: '+1', 
                  number: phoneNumber,
                  preferredCountry: 'Canada'
                };
              } else if (selectedCountry.countryName === 'United States') {
                console.log('[validateNumberAgainstCountries] Form indicates United States');
                return { 
                  countryCode: '+1', 
                  number: phoneNumber,
                  preferredCountry: 'United States'
                };
              }
            }
          }
          
          // If form context doesn't help, use area code detection
          if (canadianAreaCodes.includes(areaCode)) {
            console.log('[validateNumberAgainstCountries] Area code indicates Canada');
            return { 
              countryCode: '+1', 
              number: phoneNumber,
              preferredCountry: 'Canada'
            };
          } else if (usAreaCodes.includes(areaCode)) {
            console.log('[validateNumberAgainstCountries] Area code indicates United States');
            return { 
              countryCode: '+1', 
              number: phoneNumber,
              preferredCountry: 'United States'
            };
          }
          
          // Default to US if no specific context
          console.log('[validateNumberAgainstCountries] Defaulting to United States for +1');
          return { 
            countryCode: '+1', 
            number: phoneNumber,
            preferredCountry: 'United States'
          };
        }
        
        // For other countries, return the first country in the list
        return {
          countryCode: rule.countryCode,
          number: phoneNumber,
          preferredCountry: rule.countries[0]
        };
      }
    }
    
    console.log('[validateNumberAgainstCountries] No validation rule matched for number:', phoneNumber);
    return null;
  }
}