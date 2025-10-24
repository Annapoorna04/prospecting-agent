import { Component, EventEmitter, HostListener, Input, Output, ViewChild, ChangeDetectorRef } from '@angular/core';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { CompanyService } from '../services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ICity, ISkill, IState } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { NavigationExtras, NavigationStart, Router, Event, ActivatedRoute } from '@angular/router';
import { debounceTime, lastValueFrom, Subscription } from 'rxjs';
import { PostJobService } from '../job-post/post-job.service';
// import { OtpVerificationService } from '../../../shared/components/otp-verification/otp-verification.service';
import { CommonService } from '../../../shared/services/common.service';
import { HeaderNavbarComponent } from '../../../shared/components/layout/header-navbar/header-navbar.component';
import { Renderer2, ElementRef, AfterViewInit } from '@angular/core';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { NewSkillUtilService } from '../../../shared/new-skill-util.service';
import { TimezoneService } from '../../../shared/services/timezone.service';

@Component({
  selector: 'hb-view-user-profile',
  templateUrl: './view-user-profile.component.html',
  styleUrl: './view-user-profile.component.scss',
})
export class ViewUserProfileComponent implements AfterViewInit {
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!: HeaderNavbarComponent;
  activeTabIndex = 0;

  @Input() candidateID!: any;
  @Input() fromInnerTab = false
  @Input() isSpecial = false


  isVerified = '';
  selectedCountry: any;
  isCanada: boolean = false;
  selectedCountryName: string = '';
  masterData: any;
  visible: boolean = false;
  gender = [
    {
      genderName: 'Male',
    },
    {
      genderName: 'Female',
    },
  ];
  maxDate: Date = new Date();
  basicDetailsFormGroup = new FormGroup({
    firstName: new FormControl('', [Validators.required]),
    lastName: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    role: new FormControl(null),
    department: new FormControl(null),
    gender: new FormControl(null),
    dob: new FormControl<null | any>(null),
    countryID: new FormControl<number | null>(null),
    stateID: new FormControl<number | null>(null),
    cityID: new FormControl<number | null>(null),
    locationID: new FormControl<string | null>(null),
    address: new FormControl(''),
    zipCode: new FormControl(''),
    postalCode: new FormControl('', [
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
    userSkills: new FormControl(''),
    yearsOfExperience: new FormControl(0),
    monthsOfExperience: new FormControl(0),
    isPrimary: new FormControl(false),
    phoneNumber: new FormControl('', [Validators.required]),
    phoneISDCode: new FormControl(''),
    overallExperience: new FormControl(0),
  });

  skillsFormGroup = new FormGroup({
    keySkillData: new FormArray([])
  });
  number: string = '';
  isPhoneValid = false;
  loginData: any;
  filter: boolean = true;
  dropdownOpen = false;
  currentIndex: number | null = null;
  searchTerm: string = '';
  keySkillsFormGroup: any;
  states?: IState[] = [];
  cities?: ICity[] = [];
  fetchedData: any;
  userSkills: any[] = [];
  validImage = false;
  initialSkillsArray: any[] = []
  formattedCity: any[] = []

  userImageUrl: any;
  userProfile = {
    userProfile: "dGVzdA==",
    userProfileFileType: "png",
  }
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };

  filterForm: FormGroup = new FormGroup({})

  paginationArray: any[] = []
  interviewsList: any = []
  totalRecords: number = 0;
  currentPage: number = 1;
  pageSize: number = 10;
  totalPages: number = 1;
  jobCodeList: any[] = [];
  jobSeekerList: any[] = [];

  clonedFetchedData: any;
  private routerSubscription?: Subscription;
  interviewTypeList: any = []
  interviewRounds: any[] = []
  isImageChanged: boolean = false;
  imageData: any;
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;

  interviewStatusList = [
    { name: 'AppShortlisted', value: 'AppShortlisted' },
    { name: 'AppNotShortlisted', value: 'AppNotShortlisted' },
    { name: 'Canceled', value: 'Canceled' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackRemaining', value: 'FeedbackRemaining' },
  ]

  sortByList = [
    { name: 'Total experience asc', value: true },
    { name: 'Total experience desc', value: false }
  ]

  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]

  fethedUser: any
  previewMode = false
  initialMonthsOfExperience: number = 0;
  initialYearsOfExperience: number = 1;

  // Track uploaded photo key for API calls
  private uploadedPhotoKey: string | null = null;

  // Individual field modal visibility
  locationModalVisible: boolean = false;
  genderModalVisible: boolean = false;
  dobModalVisible: boolean = false;
  skillsModalVisible: boolean = false;
  isAddingNewSkill: boolean = false; // Loading state for adding new skills

  // Individual field form groups
  locationFormGroup: FormGroup;
  genderFormGroup: FormGroup;
  dobFormGroup: FormGroup;

  constructor(
    private store: Store<IAppState>,
    private service: CompanyService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private router: Router,
    private route: ActivatedRoute,
    private jobPostService: PostJobService,
    private fb: FormBuilder,
    // private otpVerificationService: OtpVerificationService,
    private CommonService: CommonService,
    private commonService: CommonService,
    private newSkillUtilService: NewSkillUtilService,
    private renderer: Renderer2, private el: ElementRef,
    private timezoneService: TimezoneService,
    private changeDetectorRef: ChangeDetectorRef
  ) {
    this.userImageUrl = this.images.dummy;
    
    // Set max date for date of birth (18 years ago)
    this.maxDate.setFullYear(this.maxDate.getFullYear() - 18);
    
    // Initialize individual field form groups
    this.locationFormGroup = this.fb.group({
      locationID: [null, [Validators.required]]
    });
    
    this.genderFormGroup = this.fb.group({
      gender: [null, [Validators.required]]
    });
    
    this.dobFormGroup = this.fb.group({
      dob: [null, [Validators.required]]
    });

    // Initialize filter form
    this.filterForm = this.fb.group({
      pageOffSet: [1],
      pageSize: [10],
      interviewStatus: [null],
      interviewType: [null],
      interviewRound: [null],
      sortBy: [false], // Default to "Total experience desc"
      searchParameter: [null],
      jobPostID: [null],
      companyID: [null],
      // Add required fields
      interviewSearch: [true],
      candidateID: [null]
    });

    this.route.queryParams.subscribe((params: any) => {
      if (params?.userId) {
        // Viewing someone else's profile
        this.fethedUser = params?.userId;
        this.previewMode = true;
      } else {
        // Viewing your own profile
        this.fethedUser = null;
        this.previewMode = false;
      }
    });
  }

  private skillsChanged(): boolean {
    const a = JSON.stringify(this.initialSkillsArray || []);
    const b = JSON.stringify(this.userSkills || []);
    return a !== b;
  }
  
  private hasPendingChanges(): boolean {
    // Only warn when the edit dialog is open and something changed
    return !!this.visible && (
      this.basicDetailsFormGroup.dirty ||
      this.skillsChanged() ||
      this.isImageChanged === true
    );
  }

  focusStreet() {
    this.obs = this.basicDetailsFormGroup?.controls['address']?.valueChanges
      .pipe(
        debounceTime(500))
      .subscribe((data: any) => {

        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });
  }

  ngOnInit() {
    this.loginData = this.userService.getLoginData();    
    if (this.loginData?.userID) {
      this.fetchUserData();
    }
    
    this.store.select(selectMasterData).subscribe((masterData) => {
      this.masterData = masterData;
      this.buildFormattedCity(); // Build formatted city list for location dropdown
      if (!!this.loginData?.mobile) {
        this.phoneNumAndISDCode();
      }
      
      // Initialize interview-related data after master data is loaded
      this.interviewTypeList = JSON.parse(JSON.stringify(this.masterData?.interviewTypes || []));
      this.interviewRounds = this.generateArray();
      
      // Fetch interviews after master data is loaded and if we have company ID
      if (this.loginData?.companyID) {
        this.fetchAllInterviews();
      }
    });

    this.routerSubscription = this.router.events.subscribe((event: Event) => {
      if (event instanceof NavigationStart && (event as any).url !== '/company/view-user') {
        if (this.hasPendingChanges()) {
          alert('Unsaved changes detected! Please save changes before proceeding.');
          // stay on current page
          this.router.navigateByUrl(this.router.url);
        }
      }
    });
    this.buildForm();
    this.fetchAllInterviews();
    this.interviewRounds = this.generateArray();
    if (!!this.loginData?.mobile) {
      this.phoneNumAndISDCode();
    }
    
    // Ensure userSkills is always initialized as an array
    if (!this.userSkills) {
      this.userSkills = [];
    }
  }

  // Handle route parameter changes
  ngOnDestroy() {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }


  cancelModalEdit() {
    this.visible = false;
    if (!!this.loginData?.mobile) {
      this.phoneNumAndISDCode();
    }
  }

  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
  }

  fetchUserData(userId?: any) {
    
    this.loadingService.showLoading();
    
    const targetUserId = userId || this.fethedUser || this.loginData.userID;
    
    this.service.getCompanyUser(targetUserId).subscribe({
      next: (data: any) => {

        this.loadingService.hideLoading();
        
        this.fetchedData = data.data;

        if (data.data.dateOfBirth) {
          this.fetchedData.dateOfBirth = new Date(data.data.dateOfBirth)
        }
        
        // Normalize skills data - convert total months back to years+months
        // NOTE: The backend stores yearsOfExperience as total months (e.g., 720 for 60 years)
        // but the frontend expects it as years. This normalization ensures consistent display.
        this.fetchedData.userSkills = (data.data.userSkills || []).map((s: any) => {
          const { years, months } = this.fromTotalMonths(s.yearsOfExperience || 0);
          let skillName = s.skillName || '';
          
          // If skill name is missing, try to look it up from master data
          if (!skillName || skillName.trim() === '') {
            const masterSkill = this.masterData?.skills?.find((ms: any) => ms.skillID === s.skillID);
            skillName = masterSkill?.skillName || '';
          }
          
          return {
            ...s,
            yearsOfExperience: years,
            monthsOfExperience: months,
            skillName: skillName // Ensure skill name is included
          };
        });
        
        this.clonedFetchedData = JSON.parse(JSON.stringify(this.fetchedData))
        this.initialSkillsArray = [...this.fetchedData.userSkills];
        

        this.userProfile = this.fetchedData.profilePhoto
        if (this.fetchedData?.profilePhoto) {
          this.CommonService.getFiles(this.fetchedData?.profilePhoto).subscribe({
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
            }, error: (err: Error) => {
              this.validImage = false;
            }
          })
        }

        this.basicDetailsFormGroup.patchValue({
          firstName: this.fetchedData?.firstName,
          lastName: this.fetchedData?.lastname,
          email: this.fetchedData?.email,
          role: this.fetchedData?.industryRoleID,
          department: this.fetchedData?.departmentID,
          gender: this.fetchedData?.gender,
          dob: this.fetchedData.dateOfBirth ? new Date(this.fetchedData.dateOfBirth) : '',
          countryID: this.fetchedData?.countryID,
          stateID: this.fetchedData?.stateID,
          cityID: this.fetchedData?.cityID,
          locationID: this.constructLocationID(this.fetchedData?.cityID, this.fetchedData?.stateID, this.fetchedData?.countryID),
          address: this.fetchedData?.address,
          postalCode: this.fetchedData?.postalCode,
          overallExperience: this.fetchedData?.overallExperience,
        });

        // Initialize skills form array with existing skills
        this.initializeSkillsFormArray();
        
        // Ensure skill names are properly populated in fetched data
        this.ensureSkillNamesInFetchedData();

        this.userSkills = this.fetchedData?.userSkills || [];
        this.setStates(this.fetchedData?.countryID);
        this.setCities(this.fetchedData?.stateID);
        this.setPhoneNumber();
        this.loginData.mobile = this.fetchedData?.mobile;
        this.phoneNumAndISDCode();
        if (this.selectedCountry === "") {
          this.selectedCountry = this.getIsdCodeByCountryId(this.fetchedData?.countryID)
        }
        // Set timezone based on country - with error handling
        try {
          if (this.fetchedData?.countryID) {
            this.fetchedData.timezone = this.timezoneService.getTimezoneOffsetByCountryId(this.fetchedData.countryID);
          }
        } catch (error) {
          console.warn('Could not set timezone for country ID:', this.fetchedData?.countryID);
          this.fetchedData.timezone = null; // Set to null if timezone fails
        }
        this.basicDetailsFormGroup.markAsPristine();
        this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData?.userSkills || []));
        this.clonedFetchedData = JSON.parse(JSON.stringify(this.fetchedData));
        
        // Ensure skills form array is pristine to prevent unwanted processing
        if (this.skillsFormArray) {
          this.skillsFormArray.markAsPristine();
        }

        
        // Fetch interviews after user data is loaded
        if (this.loginData?.companyID) {
          this.fetchAllInterviews();
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      },
    });
  }

  showDialog() {
    // Initialize form with current data instead of calling ngOnInit
    this.initializeFormWithCurrentData();
    this.visible = true;
    
    // Defer non-critical operations to make popup open faster
    setTimeout(() => {
      this.setPhoneNumber();
      if (!!this.loginData?.mobile) {
        this.phoneNumAndISDCode();
      }
      // Defer skills initialization to make popup open faster
      this.initializeSkillsFormArray();
      
      // Ensure skills form array is pristine to prevent unwanted processing
      if (this.skillsFormArray) {
        this.skillsFormArray.markAsPristine();
      }
    }, 50);
  }

  // New method to initialize form data without expensive operations
  initializeFormWithCurrentData() {
    try {
      if (this.fetchedData) {
        this.basicDetailsFormGroup.patchValue({
          firstName: this.fetchedData?.firstName || '',
          lastName: this.fetchedData?.lastname || '',
          email: this.fetchedData?.email || '',
          role: this.fetchedData?.industryRoleID || null,
          department: this.fetchedData?.departmentID || null,
          gender: this.fetchedData?.gender || null,
          dob: this.fetchedData?.dateOfBirth || null,
          countryID: this.fetchedData?.countryID || null,
          stateID: this.fetchedData?.stateID || null,
          cityID: this.fetchedData?.cityID || null,
          locationID: this.constructLocationID(this.fetchedData?.cityID, this.fetchedData?.stateID, this.fetchedData?.countryID),
          address: this.fetchedData?.address || '',
          zipCode: this.fetchedData?.zipCode || '',
          postalCode: this.fetchedData?.postalCode || '',
          overallExperience: this.fetchedData?.overallExperience || 0,
          phoneNumber: this.fetchedData?.mobile || '',
          phoneISDCode: this.fetchedData?.phoneISDCode || ''
        });
      }
    } catch (error) {
      console.error('Error initializing form data:', error);
      // Initialize with empty values if there's an error
      this.basicDetailsFormGroup.patchValue({
        firstName: '',
        lastName: '',
        email: '',
        role: null,
        department: null,
        gender: null,
        dob: null,
        countryID: null,
        stateID: null,
        cityID: null,
        locationID: null,
        address: '',
        zipCode: '',
        postalCode: '',
        overallExperience: 0,
        phoneNumber: '',
        phoneISDCode: ''
      });
    }
  }

  // Convert year + month controls into a single integer (months)
  private toTotalMonths(years?: number, months?: number): number {
    const y = Number(years ?? 0);
    const m = Number(months ?? 0);
    return (isNaN(y) ? 0 : y) * 12 + (isNaN(m) ? 0 : m);
  }

  // Convert total months back to years and months
  private fromTotalMonths(totalMonths: number): { years: number; months: number } {
    const total = Number(totalMonths ?? 0);
    const years = Math.floor(total / 12);
    const months = total % 12;
    return { years, months };
  }

  // Convert server data for display purposes
  getDisplayExperience(skill: any): string {
    // Handle server data where yearsOfExperience contains total months
    if (skill.monthsOfExperience !== undefined && skill.monthsOfExperience !== null) {
      // If monthsOfExperience is provided, use both values
      return this.applyMonthsToYearAndMonths(skill.yearsOfExperience || 0, skill.monthsOfExperience || 0);
    } else {
      // If only yearsOfExperience is provided and it's likely total months, convert it
      const { years, months } = this.fromTotalMonths(skill.yearsOfExperience || 0);
      return this.applyMonthsToYearAndMonths(years, months);
    }
  }

  /**
   * Build the skill change set expected by the API:
   *  - CREATE for new skills (no userSkillID)
   *  - UPDATE when experience or isPrimary changed
   *  - DELETE for removed skills
   */
  private buildSkillDiff(): any[] {
    const userProfileID = this.fetchedData?.userProfileID ?? 0;

    // Original skills from when the modal was opened
    const originalSkills = this.initialSkillsArray || [];
    
    // Current skills from the form array
    const formSkills = this.getSkillsFromFormArray();
    
    const result: any[] = [];
    
    // Process current form skills (CREATE/UPDATE) - deduplicate by skillID
    const current = formSkills.map((s: any) => ({
      userSkillID: Number(s.userSkillID || 0),
      skillID: String(s.skillID),
      skillName: s.skillName || '', // Include skill name for backend
      yearsOfExperience: this.toTotalMonths(s.yearsOfExperience, s.monthsOfExperience),
      monthsOfExperience: 0, // Reset months since we're storing total in yearsOfExperience
      isPrimary: !!s.isPrimary,
    }));
    
    // Deduplicate current skills by skillID - keep the last occurrence (most recent changes)
    const deduplicatedCurrent = new Map();
    current.forEach((skill: any) => {
      if (skill.skillID) {
        deduplicatedCurrent.set(skill.skillID, skill);
      }
    });
    
    // Validate skills before processing
    const skillsToProcess = Array.from(deduplicatedCurrent.values());
    if (skillsToProcess.length > 0 && skillsToProcess[0].skillID) {
      if (!this.validateSkills(skillsToProcess)) {
        return []; // Return empty array if validation fails
      }
      
      // Add CREATE/UPDATE actions for current skills
      skillsToProcess.forEach((skill: any) => {
        result.push({
          ...skill,
          userProfileID,
          Action: skill.userSkillID && skill.userSkillID > 0 ? 'UPDATE' : 'CREATE'
        });
      });
    }
    
    // Find deleted skills (skills that were in original but not in current)
    const currentSkillIDs = new Set(skillsToProcess.map(s => s.skillID));
    const deletedSkills = originalSkills.filter((originalSkill: any) => {
      // Only consider skills that have a userSkillID (existing skills, not new ones)
      return originalSkill.userSkillID && originalSkill.userSkillID > 0 && 
             !currentSkillIDs.has(String(originalSkill.skillID));
    });
    
    // Add DELETE actions for removed skills
    deletedSkills.forEach((skill: any) => {
      result.push({
        userProfileID: skill.userProfileID || userProfileID,
        userSkillID: skill.userSkillID,
        skillID: skill.skillID,
        skillName: skill.skillName || '', // Include skill name for backend
        yearsOfExperience: skill.yearsOfExperience || 0,
        monthsOfExperience: skill.monthsOfExperience || 0,
        isPrimary: skill.isPrimary || false,
        Action: 'DELETE'
      });
    });
    
    return result;
  }

  /**
   * Get skills for profile updates when skills are NOT being edited
   * This prevents the experience multiplication issue
   */
  private getSkillsForProfileUpdate(): any[] {
    // When updating other profile fields (not skills), just return the skills as-is
    // without any processing to prevent experience multiplication
    return this.fetchedData?.userSkills || [];
  }

  /**
   * Validate skills to ensure experience doesn't exceed 80 years
   */
  private validateSkills(skills: any[]): boolean {
    for (const skill of skills) {
      const totalMonths = this.toTotalMonths(skill.yearsOfExperience, skill.monthsOfExperience);
      const totalYears = totalMonths / 12;
      
      if (totalYears > 80) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid Experience',
          detail: `Experience for ${skill.skillID} cannot exceed 80 years. Current: ${totalYears.toFixed(1)} years.`,
          life: 5000
        });
        return false;
      }
    }
    return true;
  }

  /** Build the full payload for the save call */
  private buildSavePayload(): any {
    const sID = this.basicDetailsFormGroup.value.stateID ?? undefined;
    const cID = this.basicDetailsFormGroup.value.cityID ?? undefined;
    const countryID = this.basicDetailsFormGroup.value.countryID ?? undefined;

    return {
      ...this.fetchedData,
      firstName: this.basicDetailsFormGroup.value.firstName,
      lastName: this.basicDetailsFormGroup.value.lastName,
      email: this.basicDetailsFormGroup.value.email,
      gender: this.basicDetailsFormGroup.value.gender,
      maritalStatus: '',
      dateOfBirth: this.basicDetailsFormGroup.controls.dob.value ?? undefined,
      address: this.basicDetailsFormGroup.controls.address.value ?? '',
      stateID: sID,
      cityID: cID,
      postalCode: this.basicDetailsFormGroup.controls.postalCode.value ?? '',
      industryRoleID: this.basicDetailsFormGroup.controls.role.value ?? undefined,
      departmentID: this.basicDetailsFormGroup.controls.department.value ?? undefined,
      userID: this.loginData.userID,
      phone: '',
      profilePhoto: this.uploadedPhotoKey ?? this.fetchedData?.profilePhoto ?? '',
      mobile: this.number,
      countryID,
      // IMPORTANT: send the actioned skills - only process if skills were actually edited
      userSkills: this.skillsFormArray?.dirty ? this.buildSkillDiff() : this.getSkillsForProfileUpdate(),
      createdBy: null,
      createdDate: new Date(),
      modifiedBy: null,
      modifiedDate: new Date(),
      isActive: true,
      detailID: this.fetchedData.detailID ?? 0,
      userProfileID: this.fetchedData.userProfileID ?? 0,   // casing fixed
      overallExperience: this.basicDetailsFormGroup.controls.overallExperience.value ?? 0,
    };
  }

  // Save profile functionality
  onSave(): void {
    if (this.disableSaveButton()) { return; }

    // Ensure any single-select "Location" control is expanded into IDs
    // (skip if you already set cityID/stateID/countryID when the modal saves)
    const locVal: unknown = this.locationFormGroup?.get('locationID')?.value;
    if (typeof locVal === 'string' && locVal.includes('-')) {
      const parts = locVal.split('-');
      if (parts.length >= 3) {
        const city = parseInt(parts[0], 10);
        const state = parseInt(parts[1], 10);
        const country = parseInt(parts[2], 10);
        
        (this.basicDetailsFormGroup.controls.cityID as FormControl<number | null>).setValue(isNaN(city) ? null : city);
        (this.basicDetailsFormGroup.controls.stateID as FormControl<number | null>).setValue(isNaN(state) ? null : state);
        (this.basicDetailsFormGroup.controls.countryID as FormControl<number | null>).setValue(isNaN(country) ? null : country);
      }
    }

    const payload = this.buildSavePayload();

    this.loadingService.showLoading();
    this.service.updateCompanyUserNew(payload).subscribe({
      next: (res) => {
        this.loadingService.hideLoading();

        if (res?.success) {
          // Clear dirty state so guards won't block navigation
          this.basicDetailsFormGroup.markAsPristine();
          this.skillsFormArray?.markAsPristine();
          this.isImageChanged = false;
          
          // Reset the skills changed state - only update if skills were actually edited
          if (this.skillsFormArray?.dirty) {
            const currentSkills = this.getSkillsFromFormArray();
            this.initialSkillsArray = JSON.parse(JSON.stringify(currentSkills));
            // Update local fetchedData with the new skills to prevent reversion
            this.fetchedData.userSkills = currentSkills;
            
            // Ensure skill names are preserved in local data for display
            this.fetchedData.userSkills = this.fetchedData.userSkills.map((skill: any) => {
              if (!skill.skillName || skill.skillName.trim() === '') {
                const masterSkill = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
                if (masterSkill?.skillName) {
                  skill.skillName = masterSkill.skillName;
                }
              }
              return skill;
            });
          } else {
            // Skills weren't edited, keep the existing skills unchanged
            this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills || []));
          }

          // Clear the uploaded photo key after successful save
          this.uploadedPhotoKey = null;
          
          this.toastService.add({
            severity: 'success',
            summary: 'Saved',
            detail: 'Profile saved successfully.',
            life: 3000
          });
          
          this.visible = false; // close the dialog
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Save failed',
            detail: res?.message || 'Save failed',
            life: 3000
          });
        }
      },
      error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Save failed',
          detail: err?.error?.message || err?.message || 'Something went wrong',
          life: 3000
        });
      }
    });
  }
  

  // Validate mandatory fields
  validateMandatoryFields(): boolean {
    const mandatoryFields = [
      'firstName',
      'lastName', 
      'email',
      'phoneNumber'
    ];

    let isValid = true;

    mandatoryFields.forEach(fieldName => {
      const control = this.basicDetailsFormGroup.get(fieldName);
      if (!control?.value || control.value.trim() === '') {
        isValid = false;
        // Mark field as touched to show validation
        control?.markAsTouched();
      }
    });

    // Skills are now handled in a separate popup, so we don't validate them here
    // Skills validation is handled in the skills popup

    return isValid;
  }

  // Check if field should be highlighted red
  shouldHighlightField(fieldName: string): boolean {
    const control = this.basicDetailsFormGroup.get(fieldName);
    return !!(control?.touched && (!control.value || control.value.trim() === ''));
  }

  // Disable save button based on validation
  disableSaveButton(): boolean {
    return !this.validateMandatoryFields();
  }

  onUpdate() {
    // Check mobile verification
    if (this.isVerified === 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000
      });
      return;
    }
    
    // Validate only mandatory fields
    if (!this.validateMandatoryFields()) {
      // Don't show error message, just mark fields as touched for visual highlighting
      return;
    }
    
    // Ensure location is properly parsed before updating fetchedData
    const locationID = this.basicDetailsFormGroup.get('locationID')?.value;
    if (locationID && typeof locationID === 'string' && locationID.includes('-')) {
      this.onLocationChange(locationID);
    } else if (locationID && typeof locationID === 'object' && (locationID as any).id) {
      this.onLocationChange(locationID);
    }
    
    // Update local data
    this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
    this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
    this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
    this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
    this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
    this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
    this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
    this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
    this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
    this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
    this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
    this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
    this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
    
    // Update skills from form array only if skills were actually edited
    if (this.skillsFormArray?.dirty) {
      this.fetchedData.userSkills = this.getSkillsFromFormArray();
    }
    // If skills weren't edited, keep the existing skills unchanged
    
    // Close the dialog
    this.visible = false;
    
    // Show loading
    this.loadingService.showLoading();
    
    // Prepare payload and save to API
    let temp = this.preparePayload();
    
    // Call the API to save changes
    this.service.updateCompanyUserNew(temp).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Profile Update',
          detail: 'Profile details saved successfully.',
          life: 3000
        });
        // Update local data to reflect changes without API call
        this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
        this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
        this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
        this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
        this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
        this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
        this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
        this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
        this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
        this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
        this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
        this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
        this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
        
        // Update skills from form array only if skills were actually edited
        if (this.skillsFormArray?.dirty) {
          this.fetchedData.userSkills = this.getSkillsFromFormArray();
          
          // Ensure skill names are preserved in local data for display
          this.fetchedData.userSkills = this.fetchedData.userSkills.map((skill: any) => {
            if (!skill.skillName || skill.skillName.trim() === '') {
              const masterSkill = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
              if (masterSkill?.skillName) {
                skill.skillName = masterSkill.skillName;
              }
            }
            return skill;
          });
        }
        
        // Update initialSkillsArray to prevent "unsaved changes" dialog
        this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
        
        // Force change detection to update the UI
        this.changeDetectorRef.detectChanges();
        
        // Mark the skills form array as pristine to prevent unwanted processing
        this.skillsFormArray?.markAsPristine();
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Profile Update',
          detail: err?.message || 'Failed to save profile details.',
          life: 3000
        });
      }
    });
  }
  updateUserProfile() {
    this.loadingService.showLoading()
    let temp = this.preparePayload()

    if (this.imageData) {
      this.service.updateCompanyUserProfile(this.imageData, this.fetchedData.userID).subscribe((data: any) => {
        temp.profilePhoto = data.data
        let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
        userData.profilePhoto = data.data;
        localStorage.setItem('loginData', JSON.stringify(userData));
        this.headerCompnent.setUserImage();
        this.isImageChanged = false;
        this.service.updateCompanyUserNew(temp).subscribe({
          next: (data: any) => {
            this.toastService.add({
              severity: 'success',
              summary: 'Company user update',
              detail: 'Company details saved successfully.',
              life: 3000
            });
            // Update local data to reflect changes without API call
            this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
            this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
            this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
            this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
            this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
            this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
            this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
            this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
            this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
            this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
            this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
            this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
            this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
            
            // Update skills from form array only if skills were actually edited
            if (this.skillsFormArray?.dirty) {
              this.fetchedData.userSkills = this.getSkillsFromFormArray();
              
              // Ensure skill names are preserved in local data for display
              this.fetchedData.userSkills = this.fetchedData.userSkills.map((skill: any) => {
                if (!skill.skillName || skill.skillName.trim() === '') {
                  const masterSkill = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
                  if (masterSkill?.skillName) {
                    skill.skillName = masterSkill.skillName;
                  }
                }
                return skill;
              });
            }
            
            // Update initialSkillsArray to prevent "unsaved changes" dialog
            this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
            
            // Force change detection to update the UI
            this.changeDetectorRef.detectChanges();
            
            // Mark the skills form array as pristine to prevent unwanted processing
            this.skillsFormArray?.markAsPristine();
            
            this.loadingService.hideLoading()
          },
          error: (err: any) => {
            this.toastService.add({
              severity: 'error',
              summary: 'Company user update',
              detail: err?.message,
            });
            this.loadingService.hideLoading()
          }
        })

      }, error => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Company user update',
          detail: this.userService.getErrorMassage()
        });
      })

    } else {
      this.service.updateCompanyUserNew(temp).subscribe({
        next: (data: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Company user update',
            detail: 'Company details saved successfully.',
            life: 3000
          });
          // Update local data to reflect changes without API call
          this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
          this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
          this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
          this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
          this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
          this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
          this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
          this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
          this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
          this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
          this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
          this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
          this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
          
          // Update skills from form array only if skills were actually edited
          if (this.skillsFormArray?.dirty) {
            this.fetchedData.userSkills = this.getSkillsFromFormArray();
          }
          
          // Update initialSkillsArray to prevent "unsaved changes" dialog
          this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
          
                      // Force change detection to update the UI
            this.changeDetectorRef.detectChanges();
            
            // Mark the skills form array as pristine to prevent unwanted processing
            this.skillsFormArray?.markAsPristine();
            
            this.loadingService.hideLoading()
        },
        error: (err: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Company user update',
            detail: err?.message,
          });
          this.loadingService.hideLoading()
        }
      })

    }



  }

  getSkills(data: any) {
    let temp: any = [];
    if (data?.length >= 1) {
      data.forEach((dat: any) => {
        let transformedValue =
          this.masterData?.skills?.find((c: any) => c.skillID === dat.skillID)
            ?.skillName ?? '';
        
        // Handle server data where yearsOfExperience contains total months
        let yearsAndMonths: string;
        if (dat.monthsOfExperience !== undefined && dat.monthsOfExperience !== null) {
          // If monthsOfExperience is provided, use both values
          yearsAndMonths = this.applyMonthsToYearAndMonths(dat.yearsOfExperience || 0, dat.monthsOfExperience || 0);
        } else {
          // If only yearsOfExperience is provided and it's likely total months, convert it
          const { years, months } = this.fromTotalMonths(dat.yearsOfExperience || 0);
          yearsAndMonths = this.applyMonthsToYearAndMonths(years, months);
        }
        
        temp.push(` ${transformedValue} [${yearsAndMonths}]`);
      });
    }
    return temp.toString();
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

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter((s: any) => s.countryID === countryId)
      .sort((a: any, b: any) => a.stateName.localeCompare(b.stateName));
    this.setCities(this.basicDetailsFormGroup.controls.stateID.value);
  }
  
  onCountryChange(): void {
    this.basicDetailsFormGroup.controls.zipCode.setValue('');
    this.basicDetailsFormGroup.controls.postalCode.setValue('');
    this.basicDetailsFormGroup.controls.cityID.setValue(null);
    this.cities = [];
  
    const countryId = this.basicDetailsFormGroup.controls['countryID'].value;
    if (countryId != null) {
      this.updatePostalCodeValidators(countryId);
    }
  }
  
  updatePostalCodeValidators(countryId: number): void {
    const postalControl = this.basicDetailsFormGroup.controls.postalCode;
    postalControl.clearValidators();
  
    if (countryId === 39) {
      postalControl.setValidators([
        Validators.required,
        Validators.pattern(/^[A-Za-z0-9\s\-]{5,10}$/)
      ]);
    } else {
      postalControl.setValidators([
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(10),
        Validators.pattern(/^\d+$/)
      ]);
    }
  
    postalControl.updateValueAndValidity();
  }
  
  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const selectedCountryId = this.basicDetailsFormGroup.controls['countryID'].value;
  
    if (selectedCountryId !== 39) {
      const isDigit = /^[0-9]$/.test(event.key);
      if (!isDigit) {
        event.preventDefault();
      }
    }
  }
  
  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter((s: any) => s.stateID === stateId)
      ?.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
  }

  addSkills() {
    // Ensure userSkills is always an array
    if (!this.userSkills) {
      this.userSkills = [];
    }
    
    let skills: any = [];
    const index = this.userSkills.findIndex(
      (skill) =>
        skill.skillID === this.basicDetailsFormGroup.controls.userSkills.value
    );
    if (index !== -1) {
      this.userSkills[index].yearsOfExperience =
        (this.basicDetailsFormGroup.controls.yearsOfExperience.value !== null ? (this.basicDetailsFormGroup.controls.yearsOfExperience.value * 12) + (this.basicDetailsFormGroup.controls.monthsOfExperience.value !== null ? this.basicDetailsFormGroup.controls.monthsOfExperience.value : 0) : 0);
    } else {
      skills = {
        userProfileID: this.fetchedData.userProfileID,
        userSkillID: 0,
        isPrimary: this.basicDetailsFormGroup.controls.isPrimary.value,
        skillID: this.basicDetailsFormGroup.controls.userSkills.value,
        yearsOfExperience:
          (this.basicDetailsFormGroup.controls.yearsOfExperience.value !== null ? (this.basicDetailsFormGroup.controls.yearsOfExperience.value * 12) + (this.basicDetailsFormGroup.controls.monthsOfExperience.value !== null ? this.basicDetailsFormGroup.controls.monthsOfExperience.value : 0) : 0),
        modifiedBy: null,
        modifiedDate: null,
        isActive: true,
      };
      this.userSkills.push(skills);

    }


    this.basicDetailsFormGroup.controls.userSkills.reset();
    this.basicDetailsFormGroup.controls.yearsOfExperience.setValue(0);
    this.basicDetailsFormGroup.controls.monthsOfExperience.setValue(0);
  }

  removeSkill(skill: any) {
    // Ensure userSkills is always an array
    if (!this.userSkills) {
      this.userSkills = [];
      return;
    }
    
    this.userSkills = this.userSkills.filter(
      (skills) => skills.skillID !== skill.skillID
    );
  }

  updateValue(e: any) {
    this.selectedCountryName = e?.countryName ?? '';
    if (!e.validNumber)
      this.isVerified = '';
    const checkPrevSetMobile = this.basicDetailsFormGroup?.get('phoneNumber')?.value;
    this.basicDetailsFormGroup?.get('phoneNumber')?.setValue(e.number);
    this.basicDetailsFormGroup
      ?.get('phoneISDCode')
      ?.setValue(e.countryCode.substring(1));
    this.selectedCountry = e.countryCode.substring(1);
    this.number = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
    if (e.countryCode == '+91') {
      this.isVerified = ''
      this.isCanada = false;
    } else if (this.selectedCountryName !== "United States") {
      this.isCanada = true;
    } else {
      this.isCanada = false;
    }
  }

  // Construct locationID from individual IDs
  constructLocationID(cityID: number, stateID: number, countryID: number): string | null {
    if (cityID && stateID && countryID) {
      return `${cityID}-${stateID}-${countryID}`;
    }
    return null;
  }

  // Handle location dropdown change
  onLocationChange(selectedOption: any): void {
    
    // Extract the locationID from the selected option
    const locationID = selectedOption?.id || selectedOption;
    
    if (locationID && typeof locationID === 'string' && locationID.includes('-')) {
      const locationParts = locationID.split('-');
      if (locationParts.length === 3) {
        const cityID = parseInt(locationParts[0]);
        const stateID = parseInt(locationParts[1]);
        const countryID = parseInt(locationParts[2]);
        
        // Update individual form controls
        this.basicDetailsFormGroup.patchValue({
          cityID: cityID,
          stateID: stateID,
          countryID: countryID
        });
        
      }
    }
  }

  preparePayload() {
    // Parse locationID if it exists, otherwise use individual IDs
    let sID: number | undefined = this.basicDetailsFormGroup.value.stateID ?? undefined;
    let cID: number | undefined = this.basicDetailsFormGroup.value.cityID ?? undefined;
    let countryID: number | undefined = this.basicDetailsFormGroup.value.countryID ?? undefined;
    
    // If locationID is set, parse it to get individual IDs
    const locationID = this.basicDetailsFormGroup.value.locationID;
    
    // Handle both string and object formats
    let locationIDString = locationID;
    if (locationID && typeof locationID === 'object' && (locationID as any).id) {
      locationIDString = (locationID as any).id;
    }
    
    if (locationIDString && typeof locationIDString === 'string' && locationIDString.includes('-')) {
      const locationParts = locationIDString.split('-');
      if (locationParts.length === 3) {
        cID = parseInt(locationParts[0]);
        sID = parseInt(locationParts[1]);
        countryID = parseInt(locationParts[2]);
      }
    }
    
  
    return {
      ...this.fetchedData,
      firstName: this.basicDetailsFormGroup.value.firstName,
      lastName: this.basicDetailsFormGroup.value.lastName,
      email: this.basicDetailsFormGroup.value.email,
      gender: this.basicDetailsFormGroup.value.gender,
      maritalStatus: '',
      dateOfBirth: this.basicDetailsFormGroup.controls.dob.value ?? undefined,
      address: this.basicDetailsFormGroup.controls.address.value ?? '',
      stateID: sID,          // undefined → omitted in JSON
      cityID: cID,
      postalCode: this.basicDetailsFormGroup.controls.postalCode.value ?? '',
      industryRoleID: this.basicDetailsFormGroup.controls.role.value ?? undefined,
      departmentID: this.basicDetailsFormGroup.controls.department.value ?? undefined,
      userID: this.loginData.userID,
      phone: '',
      profilePhoto: this.uploadedPhotoKey ?? this.fetchedData?.profilePhoto ?? '',
      mobile: this.number,   // "+ISD-number"
      countryID: countryID,
      userSkills: this.skillsFormArray?.dirty ? this.buildSkillDiff() : this.getSkillsForProfileUpdate(),
      createdBy: null,
      createdDate: new Date(),
      modifiedBy: null,
      modifiedDate: new Date(),
      isActive: true,
      detailID: this.fetchedData.detailID ?? 0,
      userProfileID: this.fetchedData.userProfileID ?? 0,
      overallExperience: this.basicDetailsFormGroup.controls.overallExperience.value ?? 0,
    };
  }  




  setPhoneNumber() {
    let match = this.fetchedData?.mobile?.match(/\+(\d+)-(\d+)/);
    if (match) {
      const currentCountryIsd = match[1];
      const remainingNumbers = match[2];
      this.basicDetailsFormGroup
        .get('phoneISDCode')
        ?.setValue(currentCountryIsd);
      this.basicDetailsFormGroup.get('phoneNumber')?.setValue(remainingNumbers);
    }
  }
  handleFileUpload(event: any) {
    const file = event.target?.files[0];
    if (!file) return;

    const mime = file.type;
    const imageSize = file.size;
    
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
      return;
    }

    // Show preview immediately
    let reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      this.userImageUrl = e.target?.result as string;
      this.validImage = true;
    };

    // Upload file to server first
    this.loadingService.showLoading();
    
    this.service.uploadUserProfilePhoto(this.fetchedData?.userID || this.loginData?.userID, [file]).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        // Backend returns the storage path/key in res.data
        this.uploadedPhotoKey = res?.data ?? null;
        
        if (this.uploadedPhotoKey) {
          this.toastService.add({
            summary: 'Upload Logo',
            severity: 'success',
            detail: 'Image uploaded successfully. Please click Save to update profile.',
          });
          this.isImageChanged = true;
        } else {
          this.toastService.add({
            summary: 'Upload Logo',
            severity: 'error',
            detail: 'Failed to get upload key from server.',
          });
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.uploadedPhotoKey = null;
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'error',
          detail: 'Image upload failed. Please try again.',
        });
        console.error('Upload error:', err);
      }
    });
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();
    reader.readAsDataURL(file); // read file as data url
    reader.onload = (event) => { // called once readAsDataURL is completed
      this.userImageUrl = event.target?.result;
    }
  }

  deepValueEqual(obj1: any, obj2: any): boolean {
    const stringifiedObj1 = JSON.stringify(obj1);
    const stringifiedObj2 = JSON.stringify(obj2);

    return stringifiedObj1 === stringifiedObj2;
  }


  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [1],
      pageSize: [10],
      interviewStatus: [null],
      interviewType: [null],
      interviewRound: [null],
      sortBy: [false],
      searchParameter: [null],
      jobPostID: [null],
      companyID: [null]
    })
  }

  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }

  fetchAllInterviews() {
    this.loadingService.showLoading()

    let formObject = { ...this.filterForm.value }
    formObject.interviewType = this.filterForm.value.interviewType == "" || this.filterForm.value.interviewType == null ? [] : [this.filterForm.value.interviewType]
    formObject.interviewRound = this.filterForm.value.interviewRound == "" || this.filterForm.value.interviewRound == null ? [] : [this.filterForm.value.interviewRound]
    formObject.interviewStatus = this.filterForm.value.interviewStatus == "" || this.filterForm.value.interviewStatus == null ? [] : [this.filterForm.value.interviewStatus]
    formObject.userID = this.loginData.userID

    this.jobPostService.getInterviews(formObject).subscribe({
      next: (data: any) => {

        this.paginationArray = []
        this.interviewsList = data.data.interviewSearchData;
        this.totalRecords = data.data.totalRecords;
        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }


        this.loadingService.hideLoading()
      },
      error: (err: any) => {
        this.loadingService.hideLoading()
      }
    })
  }

  generateArray() {
    let array = [];
    for (let i = 1; i <= 10; i++) {
      array.push({ interviewRound: 'Round' + i, value: i });
    }
    return array;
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

  currentSelectedLocation: any

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data

    this.basicDetailsFormGroup.get('countryID')?.setValue(this.loginData?.countryID)
    this.basicDetailsFormGroup.get('stateID')?.setValue(null)
    this.basicDetailsFormGroup.get('cityID')?.setValue(null)
    this.basicDetailsFormGroup.get('postalCode')?.setValue(null)
    this.loadingService.showLoading();
    try {
      let result = await lastValueFrom(this.service.getPlaceDetailLocal(this.currentSelectedLocation.place_id))
      this.showSuggestionDropdown = false
      this.currentSelectedLocation = result?.result
      this.basicDetailsFormGroup.get('address')?.setValue(result?.result?.name)

      let temp = result?.result
      let countryListTemp: any = this.masterData?.countries
      let selectedCountry: any
      temp.address_components.forEach((e: any) => {
        if (e?.types?.includes("country")) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedCountry.length > 0) {
            this.basicDetailsFormGroup.get('countryID')?.setValue(selectedCountry[0]?.countryID)
            this.setStates(selectedCountry[0]?.countryID)
          }
        }
      })

      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountry[0]?.countryID
      })

      let selectedState: any
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("administrative_area_level_1")) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
          })


          if (selectedState.length > 0) {
            this.basicDetailsFormGroup.get('stateID')?.setValue(selectedState[0].stateID)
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
            this.basicDetailsFormGroup.get('cityID')?.setValue(selectedCity[0].cityID);
            break; // Exit the loop once the condition is met
          }
        }
      }

      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("postal_code")) {
          this.basicDetailsFormGroup.get('postalCode')?.setValue(e?.long_name)
        }
      })
    }
    catch {
    } finally {
      this.loadingService.hideLoading()
    }
  }

  async serachLocations(data: any) {
    if (!data) return
    let result = await lastValueFrom(this.service.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }

  obs: Subscription = new Subscription
  locationSuggestionList: any = []
  showSuggestionDropdown = false

  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false
      this.obs?.unsubscribe();
    }, 200)
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(this.service.validateAddressLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))

  }

  applyMonthsToYearAndMonths(years: number, months: number = 0): string {
    if (years === null && months === null) {
      return '';
    }
    
    const totalMonths = (years || 0) * 12 + (months || 0);
    const totalYears = Math.floor(totalMonths / 12);
    const remainingMonths = totalMonths % 12;
    
    if (remainingMonths === 0) {
      return `${totalYears} yrs`;
    } else {
      const decimal = +(totalYears + remainingMonths / 12).toFixed(1);
      return `${decimal} yrs`;
    }
  }

  // Method to calculate total months from years and months
  calculateTotalMonths(years: number, months: number = 0): number {
    return (years || 0) * 12 + (months || 0);
  }

  setValue(e: any, formControl: AbstractControl | any, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
    }, 100)
  }

  changeIndex(index: any) {
    this.activeTabIndex = index.index
    this.router.navigateByUrl(`company/interviews?activeTab=${index.index}`)
  }

  ngAfterViewInit() {
    const spans = this.el.nativeElement.querySelectorAll('span.ng-value-label');
    spans.forEach((span: HTMLElement) => {
      const itemLabel = span.getAttribute('ng-reflect-ng-item-label');
      if (itemLabel === '1') {
        this.renderer.setStyle(span, 'color', 'white');
      }
    });
  }

  getIsdCodeByCountryId(countryId: number): string | null {
    const country = this.masterData.countries.find((c: any) => c.countryID === countryId);
    return country ? country.isdCode : "";
  }

  phoneNumAndISDCode() {
    const codenmobile = this.loginData?.mobile?.split("-");
    const mblno = codenmobile?.[1];
    const isdcode = (this.loginData?.mobile?.startsWith('+')) ? (codenmobile?.[0].slice(1)) : (codenmobile?.[0]);
    this.selectedCountry = isdcode;
    this.basicDetailsFormGroup.patchValue({ phoneNumber: mblno, phoneISDCode: isdcode });
  }
  onDropdownOpen(): void {
    setTimeout(() => {
      this.dropdownOpen = true;
    }, 0);
  }

  onFilter(event: any): void {
    this.searchTerm = event?.filter || '';
  }


  @HostListener('document:click', ['$event'])
  async onOutsideClick(event: MouseEvent): Promise<void> {
    const targetElement = event.target as HTMLElement;

    const isInsideDropdown =
      this.newskilladdedRef?.nativeElement.contains(targetElement) ||
      !!targetElement.closest('p-dropdown');

    if (!isInsideDropdown && this.dropdownOpen) {
      this.dropdownOpen = false;
      await this.onDropdownClose(this.basicDetailsFormGroup);
    }
  }


  onDropdownClose(targetFormGroup: FormGroup): void {
    const search = (this.searchTerm || '').trim();
    if (!search) return;

    const alreadyExists = this.masterData.skills?.some(
      (s: ISkill) => s.skillName.trim().toLowerCase() === search.toLowerCase()
    );

    if (!alreadyExists) {
      this.newSkillUtilService
        .addSkillAndUpdateMasterData(search, this.loginData)
        .then((skill) => {
          if (skill) {
            targetFormGroup.get('userSkills')?.setValue(skill.skillID);
            this.searchTerm = '';
          }
        })
        .catch(() => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add skill.',
          });
        });
    }
  }

  // Getter to ensure userSkills is always an array
  get safeUserSkills(): any[] {
    return this.userSkills || [];
  }

  // Profile completion percentage calculation
  getProfileCompletionPercentage(): number {
    let completedFields = 0;
    let totalFields = 0;

    if (this.fetchedData) {
      // Basic profile fields
      totalFields += 8;
      if (this.fetchedData.firstName) completedFields++;
      if (this.fetchedData.lastname) completedFields++;
      if (this.fetchedData.email) completedFields++;
      if (this.fetchedData.mobile) completedFields++;
      if (this.fetchedData.userRoles && this.fetchedData.userRoles.length > 0) completedFields++;
      if (this.fetchedData.departmentID) completedFields++;
      if (this.fetchedData.address) completedFields++;
      if (this.fetchedData.dateOfBirth) completedFields++;
    }

    // Skills
    totalFields += 1;
    if (this.userSkills && this.userSkills.length > 0) completedFields++;

    // Location fields
    totalFields += 3;
    if (this.fetchedData?.cityID) completedFields++;
    if (this.fetchedData?.stateID) completedFields++;
    if (this.fetchedData?.countryID) completedFields++;

    return totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;
  }

  // Calculate progress circle offset for SVG
  getProgressOffset(): number {
    const percentage = this.getProfileCompletionPercentage();
    const circumference = 2 * Math.PI * 54;
    return circumference - (circumference * percentage / 100);
  }

  // Calculate stroke dasharray for SVG circle
  getStrokeDasharray(): string {
    const circumference = 2 * Math.PI * 54;
    return circumference.toString();
  }

  // Calculate stroke dashoffset for SVG circle
  getStrokeDashoffset(): string {
    const percentage = this.getProfileCompletionPercentage();
    const circumference = 2 * Math.PI * 54;
    const offset = circumference - (circumference * percentage / 100);
    return offset.toString();
  }



  // Get status class for styling
  getStatusClass(status: string): string {
    if (!status) return '';
    
    const statusLower = status.toLowerCase();
    if (statusLower.includes('shortlisted')) return 'shortlisted';
    if (statusLower.includes('complete')) return 'interview-complete';
    if (statusLower.includes('hold')) return 'on-hold';
    if (statusLower.includes('rejected')) return 'rejected';
    if (statusLower.includes('open')) return 'open';
    if (statusLower.includes('closed')) return 'closed';
    
    return 'open'; // default
  }

  // Get interviewer type icon class
  getInterviewTypeIcon(interviewType: number): string {
    if (!interviewType) return '';
    
    switch (interviewType) {
      case 1: return 'bot-interview';
      case 2: return 'group-interview';
      case 3: return 'virtual-interview';
      default: return 'virtual-interview';
    }
  }

  // Check if current user is a Company User or Company Admin
  isCompanyUser(): boolean {
    return this.loginData?.userType?.includes('COMPANY_USER') || 
           this.loginData?.userType?.includes('COMPANY_ADMIN') || 
           false;
  }

  // Verify profile method (placeholder)
  verifyProfile(): void {
    // Implement profile verification logic here
    console.log('Profile verification requested');
  }

  // Show edit overlay on hover
  showEditOverlay(element: HTMLElement): void {
    if (element) {
      element.style.opacity = '1';
    }
  }

  // Hide edit overlay on mouse leave
  hideEditOverlay(element: HTMLElement): void {
    if (element) {
      element.style.opacity = '0';
    }
  }

  // Build formattedCity for location dropdown
  buildFormattedCity() {
    this.formattedCity = [];
    // Build formattedCity for display (city-state-country)
    if (this.masterData?.cities) {      
      this.masterData.cities.forEach((cityData: any) => {
        let stateTemp: any = this.masterData?.states?.filter((stateData: any) => stateData.stateID == cityData.stateID);
        let counterTemp: any = this.masterData?.countries?.filter((countryData: any) => countryData.countryID == stateTemp?.[0]?.countryID);
        
        if (stateTemp?.[0] && counterTemp?.[0]) {
          const locationOption = { 
            name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, 
            id: `${cityData.cityID}-${stateTemp[0].stateID}-${counterTemp[0].countryID}`, 
            city: cityData.cityName 
          };
          
          this.formattedCity.push(locationOption);
          
          // Log a few examples
          if (this.formattedCity.length <= 3) {
            console.log('Location option created:', locationOption);
          }
        }
      });
    }
  }

  // Skills Form Array Getter
  get skillsFormArray(): FormArray {
    if (!this.skillsFormGroup) {
      this.skillsFormGroup = new FormGroup({
        keySkillData: new FormArray([])
      });
    }

    const formArray = this.skillsFormGroup.get('keySkillData') as FormArray;

    if (formArray && formArray.length === 0) {
      formArray.push(this.createSkillFormArray());
    }

    return formArray;
  }

  // Create a new skill form array
  createSkillFormArray() {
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
      userProfileID: new FormControl<number | null>(this.fetchedData?.userProfileID ?? null),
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

  // Get skill form control
  getSkillFormControl(data: AbstractControl, controlName: string): FormControl {
    const control = data.get(controlName);
    return control as FormControl;
  }

  // Add new skill
  addSkill() {
    const formArray = this.skillsFormArray;
    if (formArray) {
      const lastControl = formArray.at(formArray.length - 1);
      if (lastControl && !lastControl.get('skillID')?.value) {
        return;
      }
      formArray.push(this.createSkillFormArray());
    }
  }

  // Remove skill from form
  removeSkillFromForm(index: number) {
    const formArray = this.skillsFormArray;
    if (formArray) {
      formArray.removeAt(index);
      if (formArray.length === 0) {
        formArray.push(this.createSkillFormArray());
      }
    }
  }

  // Handle skill change
  onSkillChange(event: any, index: number) {
    if (event && event.isNew) {
      // Handle new skill creation
      this.handleNewSkillCreation(event.label, index);
    } else if (event && event.skillID) {
      // Handle existing skill selection - set both skillID and skillName
      const formArray = this.skillsFormArray;
      if (formArray && formArray.at(index)) {
        const skillControl = formArray.at(index);
        skillControl.get('skillID')?.setValue(event.skillID.toString());
        skillControl.get('skillName')?.setValue(event.skillName || event.label || '');
      }
    } else if (event && typeof event === 'object' && event.value) {
      // Handle direct object selection
      const formArray = this.skillsFormArray;
      if (formArray && formArray.at(index)) {
        const skillControl = formArray.at(index);
        skillControl.get('skillID')?.setValue(event.value.toString());
        skillControl.get('skillName')?.setValue(event.label || '');
      }
    } else {
      // Handle direct value selection (string/number)
      const formArray = this.skillsFormArray;
      if (formArray && formArray.at(index)) {
        const skillControl = formArray.at(index);
        // Find the skill name for the given skillID
        const skill = this.masterData?.skills?.find((s: any) => s.skillID === event);
        if (skill) {
          skillControl.get('skillID')?.setValue(skill.skillID.toString());
          skillControl.get('skillName')?.setValue(skill.skillName);
        } else {
          skillControl.get('skillID')?.setValue(event.toString());
        }
      }
    }
  }

  // Handle new skill creation
  private handleNewSkillCreation(skillName: string, index: number) {
    const search = skillName.trim();
    
    if (!search) {
      return;
    }
    
    // Check if skill already exists in master data
    const alreadyExists = this.masterData?.skills?.some(
      (s: any) => s.skillName?.toLowerCase() === search.toLowerCase()
    );
    
    // Check if skill already exists in form array to prevent duplicates
    const alreadyInFormArray = this.skillsFormArray.controls.some((control, i) => {
      if (i === index) return false; // Skip current index
      const skillID = control.get('skillID')?.value;
      if (skillID) {
        const skill = this.masterData?.skills?.find((s: any) => s.skillID === skillID);
        return skill?.skillName?.toLowerCase() === search.toLowerCase();
      }
      return false;
    });
    
    if (alreadyInFormArray) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skill',
        detail: `Skill "${search}" is already added. Please select a different skill.`,
        life: 3000
      });
      return; // Prevent adding duplicate
    }
    
    if (!alreadyExists) {
      // Show loading indicator
      this.isAddingNewSkill = true;
      
      // Use the saveNewSkill method to add the skill
      this.saveNewSkill(search)
        .then((newSkill) => {
          if (newSkill) {
            // Update the form control with the new skill (matching view-applied-candidate pattern)
            const skillControl = this.skillsFormArray.at(index);
            if (skillControl) {
              skillControl.get('skillID')?.setValue(newSkill.skillID.toString());
              skillControl.get('skillName')?.setValue(newSkill.skillName);
              
              // Ensure the skill is added to master data for proper saving (create new array to avoid extensibility issues)
              if (this.masterData?.skills && !this.masterData.skills.find((s: any) => s.skillID === newSkill.skillID)) {
                this.masterData.skills = [...(this.masterData.skills || []), {
                  skillID: newSkill.skillID,
                  skillName: newSkill.skillName
                }];
              }
            }
            
            // Force change detection to update the dropdown display
            this.changeDetectorRef.detectChanges();
            
            setTimeout(() => {
              this.changeDetectorRef.detectChanges();
            }, 100);
            
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: `Skill "${newSkill.skillName}" is now available.`,
              life: 3000
            });
          }
        })
        .catch((error) => {
          console.error('Error adding new skill:', error);
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: error || 'Add skill failed.',
            life: 3000
          });
        })
        .finally(() => {
          // Hide loading indicator
          this.isAddingNewSkill = false;
        });
      
      // Add a timeout safety net to ensure loading state is always reset
      setTimeout(() => {
        if (this.isAddingNewSkill) {
          console.warn('Loading state timeout - forcing reset of isAddingNewSkill');
          this.isAddingNewSkill = false;
        }
      }, 10000); // 10 second timeout
    } else {
      // Skill already exists, just select it
      const existingSkill = this.masterData?.skills?.find(
        (s: any) => s.skillName?.toLowerCase() === search.toLowerCase()
      );
      
      if (existingSkill) {
        const skillControl = this.skillsFormArray.at(index);
        if (skillControl) {
          skillControl.get('skillID')?.setValue(existingSkill.skillID.toString());
          skillControl.get('skillName')?.setValue(existingSkill.skillName);
        }
        this.changeDetectorRef.detectChanges();
      }
    }
  }

  // Get filtered skills for dropdown (similar to view-applied-candidate)
  getFilteredSkills(index: number): { skillID: string; skillName: string }[] {
    const formArray = this.skillsFormArray;
    if (!formArray || !formArray.controls || index >= formArray.controls.length) {
      return [];
    }

    const masterSkills = this.masterData?.skills || [];
    const currentSkillControl = formArray.controls[index];

    if (!currentSkillControl) {
      return [];
    }

    const currentSkillID = currentSkillControl.get('skillID')?.value;
    const currentSkillName = currentSkillControl.get('skillName')?.value;

    const allSkills = masterSkills.map((skill: any) => ({
      skillID: skill.skillID?.toString() || '',
      skillName: skill.skillName?.trim() || ''
    })).filter((skill: any) => skill.skillName);

    const customSkills: { skillID: string; skillName: string }[] = formArray.controls
      .map((control, idx) => {
        const skillID = control.get('skillID')?.value;
        const skillName = control.get('skillName')?.value;
        if (skillName && (skillID?.toString().startsWith('custom_') || !skillID)) {
          return {
            skillID: skillID?.toString().startsWith('custom_') ? skillID : `custom_${idx}`,
            skillName: skillName
          };
        }
        return null;
      })
      .filter((skill): skill is { skillID: string; skillName: string } => skill !== null);

    const combinedSkills = [...allSkills, ...customSkills];

    const selectedSkillIDs = formArray.controls
      .map((control, idx) => idx !== index ? control.get('skillID')?.value : null)
      .filter(id => id && id !== '');

    let filteredSkills = combinedSkills.filter(skill =>
      skill && (!selectedSkillIDs.includes(skill.skillID) || skill.skillID === currentSkillID)
    );

    if (currentSkillName && !filteredSkills.find(s => s && s.skillName === currentSkillName)) {
      filteredSkills.unshift({
        skillID: currentSkillID || `custom_${index}`,
        skillName: currentSkillName
      });
    }

    return filteredSkills;
  }

  // Initialize skills form array with existing skills
  initializeSkillsFormArray() {
    const formArray = this.skillsFormArray;
    formArray.clear(); // Clear existing form array
    
    if (this.fetchedData?.userSkills && this.fetchedData.userSkills.length > 0) {
      // Add existing skills to form array
      this.fetchedData.userSkills.forEach((skill: any) => {
        // Use skill name from skill data if available, otherwise look up from master data
        let skillName = skill.skillName || '';
        // If skillName is empty (backend doesn't persist skillName), look it up from master data
        if (!skillName || skillName.trim() === '') {
          const masterSkill = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
          skillName = masterSkill?.skillName || '';          
          
          // If still empty, try to refresh master data and look again
          if (!skillName) {
            this.refreshMasterDataForSkills();
            // Use a temporary name while master data refreshes
            skillName = `Loading...`;
          }
        }
        
        // Ensure we always have a skill name to prevent N/A display
        if (!skillName || skillName.trim() === '') {
          skillName = `Unknown Skill (${skill.skillID})`;
        }
        
        formArray.push(new FormGroup({
          skillID: new FormControl<string>(skill.skillID.toString(), {
            nonNullable: true,
            validators: [Validators.required]
          }),
          skillName: new FormControl<string>(skillName, {
            nonNullable: true,
            validators: [Validators.required]
          }),
          userSkillID: new FormControl<number | null>(skill.userSkillID || 0),
          userProfileID: new FormControl<number | null>((skill.userProfileID || this.fetchedData?.userProfileID) ?? null),
          yearsOfExperience: new FormControl<number>(skill.yearsOfExperience || 0, {
            nonNullable: true,
            validators: [Validators.required]
          }),
          monthsOfExperience: new FormControl<number>(skill.monthsOfExperience || 0, {
            nonNullable: true
          }),
          isPrimary: new FormControl<boolean>(skill.isPrimary || false, {
            nonNullable: true
          }),
        }));
      });
    } else {
      // Add one empty skill row if no skills exist
      formArray.push(this.createSkillFormArray());
    }
    
    // Mark the form array as pristine to prevent unwanted processing
    formArray.markAsPristine();
  }

  getSkillsFromFormArray(): any[] {
    const formArray = this.skillsFormArray;
    const skills: any[] = [];
    const seenSkills = new Set<string>(); // Track seen skill IDs to prevent duplicates

    for (const skillGroup of formArray.controls) {
      const skillFormGroup = skillGroup as FormGroup;
      const skillID = skillFormGroup.get('skillID')?.value;
      const skillName = skillFormGroup.get('skillName')?.value;
      const userSkillID = skillFormGroup.get('userSkillID')?.value;
      const userProfileID = skillFormGroup.get('userProfileID')?.value;
      const yearsOfExperience = skillFormGroup.get('yearsOfExperience')?.value;
      const monthsOfExperience = skillFormGroup.get('monthsOfExperience')?.value;
      const isPrimary = skillFormGroup.get('isPrimary')?.value;

      if (skillID && !seenSkills.has(skillID)) {
        // Validate experience before adding to skills array
        const totalMonths = this.toTotalMonths(yearsOfExperience, monthsOfExperience);
        const totalYears = totalMonths / 12;
        
        if (totalYears > 80) {
          this.toastService.add({
            severity: 'error',
            summary: 'Invalid Experience',
            detail: `Experience for ${skillName || skillID} cannot exceed 80 years. Current: ${totalYears.toFixed(1)} years.`,
            life: 5000
          });
          return []; // Return empty array if validation fails
        }
        
        seenSkills.add(skillID);
        const skillData = {
          userProfileID: userProfileID,
          userSkillID: userSkillID,
          isPrimary: isPrimary,
          skillID: skillID,
          skillName: skillName, // Include skill name for proper display
          yearsOfExperience: yearsOfExperience,
          monthsOfExperience: monthsOfExperience,
          modifiedBy: null,
          modifiedDate: null,
          isActive: true,
        };
        
        skills.push(skillData);
      }
    }

    return skills;
  }

  // Individual field modal methods
  
  // Location Modal
  openLocationModal(): void {
    this.locationModalVisible = true;
    this.locationFormGroup.reset();
    
  }
  
  closeLocationModal(): void {
    this.locationModalVisible = false;
    this.locationFormGroup.reset();
  }
  
  saveLocation(): void {
    if (this.locationFormGroup.valid) {
      const locationID = this.locationFormGroup.get('locationID')?.value; 
      
      if (locationID) {
        // Check if locationID is a string that can be split
        if (typeof locationID === 'string' && locationID.includes('-')) {
          // Parse the location ID to get city, state, and country
          const locationParts = locationID.split('-');
          
          if (locationParts.length === 3) {
            const cityID = parseInt(locationParts[0]);
            const stateID = parseInt(locationParts[1]);
            const countryID = parseInt(locationParts[2]);
            
            // Update fetchedData
            this.fetchedData.cityID = cityID;
            this.fetchedData.stateID = stateID;
            this.fetchedData.countryID = countryID;
            
            // Update form controls
            this.basicDetailsFormGroup.patchValue({
              cityID: cityID,
              stateID: stateID,
              countryID: countryID,
              locationID: locationID
            });
            
            // Update the profile
            this.updateProfileField('location', locationID);
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Location Error',
              detail: 'Invalid location format. Please try again.',
              life: 3000
            });
            return;
          }
        } else if (typeof locationID === 'object' && locationID.cityID) {
          // Handle case where locationID is an object with city, state, country
          this.fetchedData.cityID = locationID.cityID;
          this.fetchedData.stateID = locationID.stateID;
          this.fetchedData.countryID = locationID.countryID;
          
          // Update the profile
          this.updateProfileField('location', locationID);
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Location Error',
            detail: 'Unexpected location value. Please try again.',
            life: 3000
          });
          return;
        }
        
        // Refresh the location display locally
        this.refreshLocationDisplay();
        
        // Close modal after successful save
        this.closeLocationModal();
        
        // Show success message
        this.toastService.add({
          severity: 'success',
          summary: 'Location Updated',
          detail: 'Location has been saved successfully.',
          life: 3000
        });
      } else {
        // Show error if no location selected
        this.toastService.add({
          severity: 'error',
          summary: 'Location Required',
          detail: 'Please select a location before saving.',
          life: 3000
        });
      }
    } else {
      // Show validation error
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill in the required fields.',
        life: 3000
      });
    }
  }
  
  // Gender Modal
  openGenderModal(): void {
    this.genderModalVisible = true;
    this.genderFormGroup.reset();
  }
  
  closeGenderModal(): void {
    this.genderModalVisible = false;
    this.genderFormGroup.reset();
  }
  
  saveGender(): void {
    if (this.genderFormGroup.valid) {
      const gender = this.genderFormGroup.get('gender')?.value;
      if (gender) {
        // Store only the gender name, not the entire object
        const genderName = typeof gender === 'object' ? gender.genderName : gender;
        this.fetchedData.gender = genderName;
        this.updateProfileField('gender', genderName);
        
        // Force change detection to update the UI
        this.changeDetectorRef.detectChanges();
      }
      this.closeGenderModal();
    }
  }
  
  // Calendar debugging methods
  onCalendarShow(): void {
    // Calendar show event - no debug needed
  }

  onCalendarHide(): void {
    // Calendar hide event - no debug needed
  }

  // Date of Birth Modal
  openDobModal(): void {
    this.dobModalVisible = true;
    
    // Initialize form with current date of birth if available, or set a default date
    let currentDob = this.fetchedData?.dateOfBirth || this.fetchedData?.dob || null;
    
    // If no date exists, set a default date (18 years ago from today)
    if (!currentDob) {
      const defaultDate = new Date();
      defaultDate.setFullYear(defaultDate.getFullYear() - 18);
      currentDob = defaultDate;
    }
    
    this.dobFormGroup.patchValue({
      dob: currentDob
    });
  }
  
  closeDobModal(): void {
    this.dobModalVisible = false;
    this.dobFormGroup.reset();
  }
  
  saveDob(): void {
    if (this.dobFormGroup.valid) {
      const dob = this.dobFormGroup.get('dob')?.value;
      if (dob) {
        this.fetchedData.dateOfBirth = dob;
        this.updateProfileField('dateOfBirth', dob);
        
        // Force change detection to update the UI
        this.changeDetectorRef.detectChanges();
      }
      this.closeDobModal();
    }
  }
  
  // Skills Modal
  openSkillsModal(): void {
    this.skillsModalVisible = true;
    
    
    // Initialize skills form array (this handles the conversion from total months to years/months)
    this.initializeSkillsFormArray();
    
    // Clean up any duplicate skills in the form array
    this.removeDuplicateSkillsFromFormArray();
    
    // Mark the form array as pristine to prevent unwanted processing
    this.skillsFormArray.markAsPristine();
  }
  
  closeSkillsModal(): void {
    this.skillsModalVisible = false;
    this.skillsFormArray.clear();
    // Mark the form array as pristine to prevent unwanted processing
    this.skillsFormArray.markAsPristine();
  }

  /**
   * Remove duplicate skills from the form array to prevent duplicate entries
   */
  private removeDuplicateSkillsFromFormArray(): void {
    const formArray = this.skillsFormArray;
    const seenSkills = new Map<string, number>(); // skillID -> index
    const indicesToRemove: number[] = [];

    // Find duplicates
    for (let i = 0; i < formArray.controls.length; i++) {
      const skillGroup = formArray.controls[i] as FormGroup;
      const skillID = skillGroup.get('skillID')?.value;

      if (skillID) {
        if (seenSkills.has(skillID)) {
          // This is a duplicate, mark for removal
          indicesToRemove.push(i);
        } else {
          seenSkills.set(skillID, i);
        }
      }
    }

    // Remove duplicates (in reverse order to maintain indices)
    indicesToRemove.reverse().forEach(index => {
      formArray.removeAt(index);
    });

    // If we removed duplicates, show a notification
    if (indicesToRemove.length > 0) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skills Removed',
        detail: `Removed ${indicesToRemove.length} duplicate skill(s) from the form.`,
        life: 3000
      });
    }
  }
  
  saveSkills(): void {
    
    if (this.skillsFormArray.valid) {
      // Clean up any duplicate skills before saving
      this.removeDuplicateSkillsFromFormArray();
      
      const skills = this.getSkillsFromFormArray();
      
      if (skills.length > 0 && skills[0].skillID) {
        // Validate skills before saving
        if (!this.validateSkills(skills)) {
          return; // Stop if validation fails
        }
        
        const skillsWithNames = this.ensureSkillNamesArePopulated(skills);
        
        // Update the profile with new skills - ensure skill names are populated
        this.fetchedData.userSkills = skillsWithNames;
        
        // Mark skills form array as dirty to ensure buildSkillDiff is used in preparePayload
        this.skillsFormArray.markAsDirty();
        
        // Use the same approach as the main profile update
        this.loadingService.showLoading();
        
        // Prepare payload using the same method as main profile update
        const payload = this.preparePayload();
        
        this.service.updateCompanyUserNew(payload).subscribe({
          next: (response: any) => {
            this.loadingService.hideLoading();
            
            if (response.success) {
              // Update local data to reflect changes - ensure skill names are populated
              const finalSkills = this.ensureSkillNamesArePopulated(skills);
              this.fetchedData.userSkills = finalSkills;
              
              // Update the initialSkillsArray to prevent "unsaved changes" dialog
              this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
              
              // Force change detection to update the UI
              this.changeDetectorRef.detectChanges();
              
              // Refresh master data to ensure newly added skills are included
              this.refreshMasterDataIfNeeded();
              
              // Refresh profile display after skills update
              this.refreshProfileAfterSkillsUpdate();
              
              // Mark the form array as pristine to prevent unwanted processing
              this.skillsFormArray.markAsPristine();
              
              this.closeSkillsModal();
              
              // Show success message
              this.toastService.add({
                severity: 'success',
                summary: 'Skills Updated',
                detail: 'Skills have been updated successfully!',
                life: 3000
              });
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: response.message || 'Failed to update skills',
                life: 3000
              });
            }
          },
          error: (error: any) => {
          
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to update skills. Please try again.',
              life: 3000
            });
          }
        });
      } else {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Please add at least one skill with experience.'
        });
      }
    }
  }
  
  // Method to refresh location display locally
  private refreshLocationDisplay(): void {
    
    
    // Force change detection to update the UI
    this.changeDetectorRef.detectChanges();
    
    // Also trigger change detection in the next tick to ensure UI updates
    setTimeout(() => {
      
      this.changeDetectorRef.detectChanges();
    }, 100);
  }

  // Helper method to update profile field
  private updateProfileField(fieldName: string, value: any): void {
    this.loadingService.showLoading();
    
    // Prepare payload with all required fields
    const payload: any = {
      userProfileID: this.fetchedData.userProfileID,
      userID: this.fetchedData.userID,
      // Include existing data to prevent data loss
      firstName: this.fetchedData.firstName,
      lastName: this.fetchedData.lastname,
      email: this.fetchedData.email,
      mobile: this.fetchedData.mobile,
      phoneISDCode: this.fetchedData.phoneISDCode,
      industryRoleID: this.fetchedData.industryRoleID,
      departmentID: this.fetchedData.departmentID,
      address: this.fetchedData.address,
      postalCode: this.fetchedData.postalCode,
      zipCode: this.fetchedData.zipCode,
      overallExperience: this.fetchedData.overallExperience
    };
    
    // Add location-specific fields if updating location
    if (fieldName === 'location') {
      payload['cityID'] = this.fetchedData.cityID;
      payload['stateID'] = this.fetchedData.stateID;
      payload['countryID'] = this.fetchedData.countryID;
    } else if (fieldName === 'userSkills') {
      payload['userSkills'] = value;
    } else if (fieldName === 'gender') {
      payload['gender'] = value;
    } else if (fieldName === 'dateOfBirth') {
      payload['dateOfBirth'] = value;
    }
    
    
    
    this.service.updateCompanyUserNew(payload).subscribe({
      next: (response: any) => {
        
        if (response.success) {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} updated successfully!`
          });
          
          // For skills, we need to update the local data with the server response
          // because the server might return updated userSkillID values
          if (fieldName === 'userSkills' && response.data) {
            
            
            // Update the local skills with the server response
            if (response.data.userSkills && Array.isArray(response.data.userSkills)) {
              this.fetchedData.userSkills = response.data.userSkills;
              
            }
            
            // Update the initialSkillsArray to prevent "unsaved changes" dialog
            this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
          }
          
          // Update local data and refresh UI without API call
          this.refreshUIAfterUpdate(fieldName, value);
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: response.message || 'Failed to update profile'
          });
        }
        this.loadingService.hideLoading();
      },
      error: (error: any) => {
        
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to update profile. Please try again.'
        });
        this.loadingService.hideLoading();
      }
    });
  }

  // Method to refresh UI after successful update without API call
  private refreshUIAfterUpdate(fieldName: string, value: any): void {
    
    
    // Update the local data based on field type
    if (fieldName === 'location') {
      // Location is already updated in fetchedData
      
    } else if (fieldName === 'userSkills') {
      // Skills are already updated in fetchedData
      
      // Refresh skills display specifically
      this.refreshSkillsDisplay();
    } else if (fieldName === 'gender') {
      // Gender is already updated in fetchedData
      
    } else if (fieldName === 'dateOfBirth') {
      // Date of Birth is already updated in fetchedData
      
    }
    
    // Force change detection in the next tick to avoid ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      
      this.changeDetectorRef.detectChanges();
    }, 0);
  }

  // Method to refresh skills display locally
  private refreshSkillsDisplay(): void {
    
    
    // Force change detection to update the UI
    this.changeDetectorRef.detectChanges();
    
    // Also trigger change detection in the next tick to ensure UI updates
    setTimeout(() => {
      this.changeDetectorRef.detectChanges();
    }, 100);
  }

  // Method to refresh profile data after skills update
  private refreshProfileAfterSkillsUpdate(): void {
    
    // Force change detection immediately
    this.changeDetectorRef.detectChanges();
    
    // Also refresh in the next tick to ensure all bindings are updated
    setTimeout(() => {
      
      // Force change detection again
      this.changeDetectorRef.detectChanges();
      
      // If the skills are still not showing, we might need to refresh the entire profile
      if (!this.fetchedData.userSkills || this.fetchedData.userSkills.length === 0) {
        // You can add a method to refresh the entire profile data here if needed
      }
    }, 200);
  }

  // Getter methods for form controls with proper typing
  get locationIDControl() {
    return this.locationFormGroup.get('locationID') as FormControl;
  }
  
  get genderControl() {
    return this.genderFormGroup.get('gender') as FormControl;
  }
  
  get dobControl() {
    return this.dobFormGroup.get('dob') as FormControl;
  }

  // Helper method to get gender display value
  getGenderDisplay(gender: any): string {
    if (!gender) return '';
    if (typeof gender === 'object' && gender.genderName) {
      return gender.genderName;
    }
    return gender;
  }

  // Getter methods for filter form controls
  get interviewStatusControl(): FormControl {
    return this.filterForm?.get('interviewStatus') as FormControl;
  }

  get interviewTypeControl(): FormControl {
    return this.filterForm?.get('interviewType') as FormControl;
  }

  get interviewRoundControl(): FormControl {
    return this.filterForm?.get('interviewRound') as FormControl;
  }

  get sortByControl(): FormControl {
    return this.filterForm?.get('sortBy') as FormControl;
  }

  get searchParameterControl(): FormControl {
    return this.filterForm?.get('searchParameter') as FormControl;
  }

  // Filter change handlers
  onFilterChange(): void {
    this.currentPage = 1;
    this.filterForm.patchValue({ pageOffSet: 1 });
    
    // Update the form with current filter values
    const currentValues = this.filterForm.value;
    
    this.fetchAllInterviews();
  }

  onSortChange(): void {
    this.fetchAllInterviews();
  }

  // Update filter form values
  updateFilterValue(field: string, value: any): void {
    this.filterForm.patchValue({ [field]: value });
  }

  // Helper method to format timezone display using centralized TimezoneService
  getFormattedTimezone(timezoneOffset: string | undefined | null): string {
    return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.filterForm.patchValue({ pageOffSet: page });
    this.fetchAllInterviews();
  }

  // Method to refresh master data and ensure newly added skills are included
  private refreshMasterDataIfNeeded(): void {
    this.commonService.getMasterData().subscribe({
      next: (masterData) => {
        this.masterData = masterData;
        // Re-initialize skills form array to pick up any new skills
        this.initializeSkillsFormArray();
      },
      error: (error) => {
        console.error('Error refreshing master data:', error);
      }
    });
  }

  /**
   * Refresh master data to get the latest skills, especially for newly added ones
   */
  private refreshMasterDataForSkills(): void {
    this.commonService.getMasterData().subscribe({
      next: (masterData) => {
        if (masterData?.skills) {
          this.masterData.skills = masterData.skills;
          
          // Update the store with new master data (create a new object to avoid extensibility issues)
          this.store.dispatch(loadMasterDataAction({ masterData: { ...masterData } }));
          
          // Reinitialize skills form array with updated master data
          this.initializeSkillsFormArray();
          
          // Force change detection to update the UI
          this.changeDetectorRef.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error refreshing master data for skills:', error);
      }
    });
  }

  /**
   * Ensure skill names are properly populated in fetched data from master data
   */
  private ensureSkillNamesInFetchedData(): void {
    if (this.fetchedData?.userSkills && this.masterData?.skills) {
      this.fetchedData.userSkills = this.fetchedData.userSkills.map((skill: any) => {
        if (!skill.skillName || skill.skillName.trim() === '') {
          const masterSkill = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
          if (masterSkill?.skillName) {
            skill.skillName = masterSkill.skillName;
          }
        }
        return skill;
      });
    }
  }

  /**
   * Ensure skill names are populated for a given skills array
   */
  private ensureSkillNamesArePopulated(skills: any[]): any[] {
    return skills.map((skill: any) => {
      // If skill name is already populated, keep it
      if (skill.skillName && skill.skillName.trim() !== '') {
        return skill;
      }
      
      // Try to find the skill name from master data
      const masterSkill = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
      if (masterSkill?.skillName) {
        return {
          ...skill,
          skillName: masterSkill.skillName
        };
      }
      
      // If we can't find the skill name, trigger a master data refresh and use a fallback
      this.refreshMasterDataForSkills();
      
      // Use a fallback name
      return {
        ...skill,
        skillName: `Unknown Skill (${skill.skillID})`
      };
    });
  }

  // Enhanced saveNewSkill method for adding new skills
  async saveNewSkill(label: string): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!label || !label.trim()) {
        reject('Invalid skill name');
        return;
      }

      // Check if skill already exists in master data before making API call
      const skillExists = this.masterData?.skills?.some(
        (s: any) => s.skillName?.toLowerCase() === label.trim().toLowerCase()
      );
      
      if (skillExists) {
        const existingSkill = this.masterData?.skills?.find(
          (s: any) => s.skillName?.toLowerCase() === label.trim().toLowerCase()
        );
        resolve(existingSkill);
        return;
      }
      

      // Use the exact same payload format as post-job component
      const payload = {
        skillName: label.trim(),
        skillCategoryID: 0,
        createdBy: this.loginData?.email || 'system',
      };

      this.loadingService.showLoading();

      // Use the job post service to add the skill (exact same approach as post-job component)
      this.jobPostService.getAddSkill(payload).subscribe({
        next: (response: any) => {
          
          if (response?.success) {
            // If data is false, it means the skill already exists in the database
            // This is still a success case - the skill is available for use
            if (response.data === false) {
              
              // Refresh master data to get the existing skill
              this.commonService.getMasterData().subscribe({
                next: (masterData) => {
                  this.loadingService.hideLoading();
                  const updatedSkills = masterData?.skills || [];
                  const matchedSkill = updatedSkills.find(
                    (e: any) => e?.skillName?.trim().toLowerCase() === label.trim().toLowerCase()
                  );

                  if (matchedSkill) {
                    // Ensure the skill name is properly set
                    const skillWithName = {
                      ...matchedSkill,
                      skillName: matchedSkill.skillName || label.trim()
                    };
                    resolve(skillWithName);
                  } else {
                    // If still not found, create a skill with the label and a reasonable ID
                    const tempSkill = {
                      skillID: Date.now(), // Temporary ID
                      skillName: label.trim(),
                    };
                    // Add to master data for future lookups
                    if (this.masterData?.skills) {
                      this.masterData.skills = [...(this.masterData.skills || []), tempSkill];
                    }
                    resolve(tempSkill);
                  }
                },
                error: (error) => {
                  this.loadingService.hideLoading();
                  // Create a temporary skill as fallback
                  const tempSkill = {
                    skillID: Date.now(),
                    skillName: label.trim(),
                  };
                  resolve(tempSkill);
                }
              });
              return;
            }
            
            // Create temporary skill first (when data contains the new skill info)
            const tempSkill = {
              skillID: response.data?.skillID || Date.now(),
              skillName: label.trim(),
            };
            
            
            // Add to master data immediately (create new array to avoid extensibility issues)
            if (this.masterData?.skills) {
              this.masterData.skills = [...(this.masterData.skills || []), tempSkill];
            }
            
            // Refresh master data to get the real skill (same as post-job component)
            this.commonService.getMasterData().subscribe({
              next: (masterData) => {
                this.loadingService.hideLoading();
                const updatedSkills = masterData?.skills || [];
                const matchedSkill = updatedSkills.find(
                  (e: any) => e?.skillName?.trim().toLowerCase() === label.trim().toLowerCase()
                );

                if (matchedSkill) {
                  // Ensure the skill name is properly set
                  const skillWithName = {
                    ...matchedSkill,
                    skillName: matchedSkill.skillName || label.trim()
                  };
                  resolve(skillWithName);
                } else {
                  // Fallback to temporary skill if not found in refreshed data
                  resolve(tempSkill);
                }
              },
              error: (error) => {
                this.loadingService.hideLoading();
                console.error('Error refreshing master data:', error);
                // Fallback to temporary skill
                resolve(tempSkill);
              }
            });
          } else {
            this.loadingService.hideLoading();
            console.error('saveNewSkill - API returned success: false:', response);
            reject('Add skill failed.');
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          console.error('Error adding skill:', error);
          reject(error?.error?.message || 'Failed to add skill.');
        }
      });
    });
  }

  onBack() {
    window.history.back();
  }
}
