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
    countryID: new FormControl(null),
    stateID: new FormControl(null),
    cityID: new FormControl(null),
    locationID: new FormControl(null),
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

  // Individual field modal visibility
  locationModalVisible: boolean = false;
  genderModalVisible: boolean = false;
  dobModalVisible: boolean = false;
  skillsModalVisible: boolean = false;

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
    console.log('ViewUserProfileComponent ngOnInit called');
    this.loginData = this.userService.getLoginData();
    console.log('Login data:', this.loginData);
    
    // Wait for login data to be available before fetching user data
    if (this.loginData?.userID) {
      this.fetchUserData();
    }
    
    this.store.select(selectMasterData).subscribe((masterData) => {
      console.log('Master data loaded:', masterData);
      this.masterData = masterData;
      this.buildFormattedCity(); // Build formatted city list for location dropdown
      if (!!this.loginData?.mobile) {
        this.phoneNumAndISDCode();
      }
      
      // Initialize interview-related data after master data is loaded
      this.interviewTypeList = JSON.parse(JSON.stringify(this.masterData?.interviewTypes || []));
      this.interviewRounds = this.generateArray();
      console.log('Interview type list:', this.interviewTypeList);
      console.log('Interview rounds:', this.interviewRounds);
      
      // Fetch interviews after master data is loaded and if we have company ID
      if (this.loginData?.companyID) {
        console.log('Company ID available, fetching interviews');
        this.fetchAllInterviews();
      } else {
        console.log('No company ID available');
      }
    });

    this.routerSubscription = this.router.events.subscribe((event: Event) => {
      if ((event as any).url != '/company/view-user' && event instanceof NavigationStart) {
        // Handle navigation start event

        if (!this.disableSaveButton()) {
          alert('Unsaved changes detected! Please save changes before proceeding.');
          const extras: NavigationExtras = {
            skipLocationChange: true // Prevents the URL from updating
          };
          this.router.navigate([], extras);
        }
      }
    })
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
    
    // If userId is provided, use it; otherwise use current user's ID
    const targetUserId = userId || this.fethedUser || this.loginData.userID;
    
    this.service.getCompanyUser(targetUserId).subscribe({
      next: (data: any) => {

        this.loadingService.hideLoading();
        this.fetchedData = data.data;

        if (data.data.dateOfBirth) {
          this.fetchedData.dateOfBirth = new Date(data.data.dateOfBirth)
        }
        this.clonedFetchedData = JSON.parse(JSON.stringify(this.fetchedData))
        this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills || []))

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
          locationID: this.fetchedData?.locationID,
          address: this.fetchedData?.address,
          postalCode: this.fetchedData?.postalCode,
          overallExperience: this.fetchedData?.overallExperience,
        });

        // Initialize skills form array with existing skills
        this.initializeSkillsFormArray();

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
          locationID: this.fetchedData?.locationID || null,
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

  // Save profile functionality
  onSave(): void {
    console.log('=== onSave called ===');
    
    // Validate mandatory fields
    if (!this.validateMandatoryFields()) {
      this.toastService.add({
        severity: 'error',
        detail: 'Please fill all mandatory fields',
        summary: 'Validation Error',
        life: 3000
      });
      return;
    }

    this.loadingService.showLoading();

    // Prepare the data to save
    const profileData = {
      firstName: this.basicDetailsFormGroup.get('firstName')?.value,
      lastName: this.basicDetailsFormGroup.get('lastName')?.value,
      email: this.basicDetailsFormGroup.get('email')?.value,
      phoneNumber: this.basicDetailsFormGroup.get('phoneNumber')?.value,
      gender: this.basicDetailsFormGroup.get('gender')?.value,
      dateOfBirth: this.basicDetailsFormGroup.get('dateOfBirth')?.value,
      locationID: this.basicDetailsFormGroup.get('locationID')?.value,
      experience: this.basicDetailsFormGroup.get('experience')?.value,
      skills: this.skillsFormGroup.get('skills')?.value || []
    };

    console.log('Saving profile data:', profileData);

    // Call the API to update the profile using CompanyService
    this.service.updateCompanyUserNew(profileData).subscribe({
      next: (response: any) => {
        console.log('Profile update response:', response);
        this.loadingService.hideLoading();
        
        this.toastService.add({
          severity: 'success',
          detail: 'Profile updated successfully',
          summary: 'Success',
          life: 3000
        });

        // Close the edit dialog
        this.visible = false;
        
        // Refresh the user data by calling ngOnInit
        this.ngOnInit();
      },
      error: (error: any) => {
        console.error('Error updating profile:', error);
        this.loadingService.hideLoading();
        
        let errorMessage = 'Error updating profile';
        if (error?.error?.message) {
          errorMessage = error.error.message;
        } else if (error?.message) {
          errorMessage = error.message;
        }
        
        this.toastService.add({
          severity: 'error',
          detail: errorMessage,
          summary: 'Error',
          life: 5000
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

    // Check if skills are added - fix the type issue
    const skillsArray = this.skillsFormArray;
    if (!skillsArray || skillsArray.length === 0) {
      isValid = false;
    }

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
    
    // Update skills from form array
    this.fetchedData.userSkills = this.getSkillsFromFormArray();
    
    // Close the dialog
    this.visible = false;
    
    // Show loading
    this.loadingService.showLoading();
    
    // Prepare payload and save to API
    let temp = this.preparePayload();
    
    // Update userSkills with userProfileID
    temp.userSkills.forEach((e: any, index: any) => {
      temp.userSkills[index]['userProfileID'] = temp.userProfileID;
    });
    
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
        // Refresh user data to show updated information
        this.fetchUserData();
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

    temp.userSkills.forEach((e: any, index: any) => {
      temp.userSkills[index]['userProfileID'] = temp.userProfileID
    })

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
            this.fetchUserData();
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
          this.fetchUserData();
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
        let yearsAndMonths = this.applyMonthsToYearAndMonths(dat.yearsOfExperience || 0, dat.monthsOfExperience || 0);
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
        userProfileID: this.fetchedData.userprofileID,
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

  preparePayload() {


    let formObject = {
      ...this.fetchedData,
      ...{
        firstName: this.basicDetailsFormGroup.value.firstName,
        lastName: this.basicDetailsFormGroup.value.lastName,
        email: this.basicDetailsFormGroup.value.email,
        gender: this.basicDetailsFormGroup.value.gender,
        maritalStatus: '',
        dateOfBirth: this.basicDetailsFormGroup.controls.dob.value,
        language: '',
        address: this.basicDetailsFormGroup.controls.address.value,
        stateID: this.basicDetailsFormGroup.controls.stateID.value,
        cityID: this.basicDetailsFormGroup.controls.cityID.value,
        postalCode: this.basicDetailsFormGroup.controls.postalCode.value,
        professionalSummary: '',
        executiveSummary: '',
        industryRoleID: this.basicDetailsFormGroup.controls.role.value,
        departmentID: this.basicDetailsFormGroup.controls.department.value,
        userID: this.loginData.userID,
        phone: '',
        profilePhoto: this.userProfile,
        mobile: this.number,
        countryID: this.basicDetailsFormGroup.controls.countryID.value,
        userSkills: this.updateSkillPayload(),
        createdBy: null,
        createdDate: new Date(),
        modifiedBy: null,
        modifiedDate: new Date(),
        isActive: true,
        detailID: this.fetchedData.detailID,
        userprofileID: this.fetchedData.userprofileID,
        overallExperience: this.basicDetailsFormGroup.controls.overallExperience.value,
      }
    }
    return formObject
  }

  updateSkillPayload() {
    let initialTemp = [...JSON.parse(JSON.stringify(this.initialSkillsArray || []))]
    let currentTemp = [...JSON.parse(JSON.stringify(this.userSkills || []))]
    let newArray: any[] = []
    currentTemp.forEach((initialData: any) => {
      let findTemp = initialTemp.find((dat: any) => dat.skillID == initialData.skillID)
      let formObject = { ...initialData }

      if (findTemp && (findTemp.yearsOfExperience != initialData.yearsOfExperience)) {
        formObject.action = 'UPDATE'
        newArray.push(formObject)
      }
      else if (!findTemp && initialData.userSkillID == 0) {
        formObject.action = 'CREATE'
        newArray.push(formObject)
      }
    })

    initialTemp.forEach((currentData: any) => {
      let findTemp = currentTemp.find((dat: any) => dat.skillID == currentData.skillID)
      if (!findTemp) {
        let formObject = { ...currentData }
        formObject.action = 'DELETE'
        newArray.push(formObject)
      }
    })
    return newArray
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

    const mime = event.target?.files[0]?.type;
    const imageSize = event.target?.files[0]?.size;
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
    } else {
      let reader = new FileReader();
      reader.readAsDataURL(event.target.files[0]); // read file as data url

      this.imageData = event.target.files
      reader.onload = (e) => {
        this.userImageUrl = e.target?.result as string;
        this.userProfile = {
          userProfile: this.userImageUrl.split(',')[1],
          userProfileFileType: mime.split('/')[1],
        }

        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail: 'Image updated successfully. Please click on Save button to update changes.',
        });
        this.isImageChanged = true;
        this.validImage = true;
      };
    }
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
        return '#1BA80F';
      case 'Cancel':
        return '#E0656B';
      case 'Reject':
        return '#E0656B';
      case 'Not Shortlisted':
        return '#0465CB';
      case 'Re-Scheduled':
        return '#0465CB';
      default:
        return '#1BA80F';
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
      console.log('Building formatted city from master data:', this.masterData.cities.length, 'cities');
      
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
    
    console.log('Formatted city options created:', this.formattedCity.length, 'options');
    console.log('First few options:', this.formattedCity.slice(0, 3));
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
    const skill = event;
    const formArray = this.skillsFormArray;
    if (formArray && formArray.at(index)) {
      const skillControl = formArray.at(index);
      skillControl.get('skillID')?.setValue(skill.skillID);
      // skillName is not stored in the form, it's retrieved from master data when displaying
    }
  }

  // Initialize skills form array with existing skills
  initializeSkillsFormArray() {
    const formArray = this.skillsFormArray;
    formArray.clear(); // Clear existing form array
    
    if (this.fetchedData?.userSkills && this.fetchedData.userSkills.length > 0) {
      // Add existing skills to form array
      this.fetchedData.userSkills.forEach((skill: any) => {
        formArray.push(new FormGroup({
          skillID: new FormControl<string>(skill.skillID, {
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
  }

  getSkillsFromFormArray(): any[] {
    const formArray = this.skillsFormArray;
    const skills: any[] = [];

    formArray.controls.forEach((skillGroup: AbstractControl) => {
      const skillFormGroup = skillGroup as FormGroup;
      const skillID = skillFormGroup.get('skillID')?.value;
      const userSkillID = skillFormGroup.get('userSkillID')?.value;
      const userProfileID = skillFormGroup.get('userProfileID')?.value;
      const yearsOfExperience = skillFormGroup.get('yearsOfExperience')?.value;
      const monthsOfExperience = skillFormGroup.get('monthsOfExperience')?.value;
      const isPrimary = skillFormGroup.get('isPrimary')?.value;

      if (skillID) {
        skills.push({
          userProfileID: userProfileID,
          userSkillID: userSkillID,
          isPrimary: isPrimary,
          skillID: skillID,
          yearsOfExperience: yearsOfExperience,
          monthsOfExperience: monthsOfExperience,
          modifiedBy: null,
          modifiedDate: null,
          isActive: true,
        });
      }
    });

    return skills;
  }

  // Individual field modal methods
  
  // Location Modal
  openLocationModal(): void {
    this.locationModalVisible = true;
    this.locationFormGroup.reset();
    
    console.log('Location modal opened');
    console.log('Formatted city options:', this.formattedCity);
    console.log('Current fetchedData:', this.fetchedData);
  }
  
  closeLocationModal(): void {
    this.locationModalVisible = false;
    this.locationFormGroup.reset();
  }
  
  saveLocation(): void {
    if (this.locationFormGroup.valid) {
      const locationID = this.locationFormGroup.get('locationID')?.value;
      console.log('Selected location value:', locationID);
      
      if (locationID) {
        // Check if locationID is a string that can be split
        if (typeof locationID === 'string' && locationID.includes('-')) {
          // Parse the location ID to get city, state, and country
          const locationParts = locationID.split('-');
          console.log('Location parts:', locationParts);
          
          if (locationParts.length === 3) {
            this.fetchedData.cityID = parseInt(locationParts[0]);
            this.fetchedData.stateID = parseInt(locationParts[1]);
            this.fetchedData.countryID = parseInt(locationParts[2]);
            
            console.log('Location parsed and set:', {
              cityID: this.fetchedData.cityID,
              stateID: this.fetchedData.stateID,
              countryID: this.fetchedData.countryID
            });
            
            // Update the profile
            this.updateProfileField('location', locationID);
          } else {
            console.error('Invalid location format:', locationParts);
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
          
          console.log('Location object set:', {
            cityID: this.fetchedData.cityID,
            stateID: this.fetchedData.stateID,
            countryID: this.fetchedData.countryID
          });
          
          // Update the profile
          this.updateProfileField('location', locationID);
        } else {
          console.error('Unexpected location value type:', typeof locationID, locationID);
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
    
    // Initialize skills form array
    this.initializeSkillsFormArray();
    
    // If editing existing skills, populate the form
    if (this.fetchedData?.userSkills?.length > 0) {
      // Clear existing form array
      this.skillsFormArray.clear();
      
      // Add existing skills to form
      this.fetchedData.userSkills.forEach((skill: any) => {
        const skillGroup = this.fb.group({
          skillID: [skill.skillID, [Validators.required]],
          yearsOfExperience: [skill.yearsOfExperience || 0, [Validators.required]],
          monthsOfExperience: [skill.monthsOfExperience || 0],
          isPrimary: [skill.isPrimary || false]
        });
        this.skillsFormArray.push(skillGroup);
      });
    } else {
      // If no skills exist, add one empty skill row
      this.addSkill();
    }
  }
  
  closeSkillsModal(): void {
    this.skillsModalVisible = false;
    this.skillsFormArray.clear();
  }
  
  saveSkills(): void {
    console.log('=== saveSkills called ===');
    console.log('Skills form array valid:', this.skillsFormArray.valid);
    console.log('Skills form array value:', this.skillsFormArray.value);
    
    if (this.skillsFormArray.valid) {
      const skills = this.getSkillsFromFormArray();
      console.log('Extracted skills from form:', skills);
      
      if (skills.length > 0 && skills[0].skillID) {
        console.log('Skills before updating fetchedData:', this.fetchedData.userSkills);
        
        // Update the profile with new skills
        this.fetchedData.userSkills = skills;
        console.log('Skills after updating fetchedData:', this.fetchedData.userSkills);
        
        // Call updateProfileField with correct field name 'userSkills'
        this.updateProfileField('userSkills', skills);
        
        // Force change detection to update the UI
        this.changeDetectorRef.detectChanges();
        
        // Refresh profile display after skills update
        this.refreshProfileAfterSkillsUpdate();
        
        this.closeSkillsModal();
        
        // Show success message
        this.toastService.add({
          severity: 'success',
          summary: 'Skills Updated',
          detail: 'Skills have been updated successfully!'
        });
      } else {
        console.log('No valid skills found in form');
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Please add at least one skill with experience.'
        });
      }
    } else {
      console.log('Skills form array is invalid');
      console.log('Form errors:', this.skillsFormArray.errors);
    }
  }
  
  // Method to refresh location display locally
  private refreshLocationDisplay(): void {
    console.log('=== refreshLocationDisplay called ===');
    console.log('Current fetchedData:', {
      cityID: this.fetchedData?.cityID,
      stateID: this.fetchedData?.stateID,
      countryID: this.fetchedData?.countryID,
      address: this.fetchedData?.address
    });
    
    // Force change detection to update the UI
    this.changeDetectorRef.detectChanges();
    
    // Also trigger change detection in the next tick to ensure UI updates
    setTimeout(() => {
      console.log('=== setTimeout change detection ===');
      console.log('fetchedData after timeout:', {
        cityID: this.fetchedData?.cityID,
        stateID: this.fetchedData?.stateID,
        countryID: this.fetchedData?.countryID
      });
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
    
    console.log('Updating profile field:', fieldName, 'with payload:', payload);
    
    this.service.updateCompanyUserNew(payload).subscribe({
      next: (response: any) => {
        console.log('Profile update response:', response);
        if (response.success) {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} updated successfully!`
          });
          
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
        console.error('Profile update error:', error);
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
      console.log('Location updated locally:', this.fetchedData.cityID, this.fetchedData.stateID, this.fetchedData.countryID);
    } else if (fieldName === 'userSkills') {
      // Skills are already updated in fetchedData
      console.log('Skills updated locally:', this.fetchedData.userSkills);
      // Refresh skills display specifically
      this.refreshSkillsDisplay();
    } else if (fieldName === 'gender') {
      // Gender is already updated in fetchedData
      console.log('Gender updated locally:', this.fetchedData.gender);
    } else if (fieldName === 'dateOfBirth') {
      // Date of Birth is already updated in fetchedData
      console.log('Date of Birth updated locally:', this.fetchedData.dateOfBirth);
    }
    
    // Force change detection in the next tick to avoid ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      this.changeDetectorRef.detectChanges();
    }, 0);
  }

  // Method to refresh skills display locally
  private refreshSkillsDisplay(): void {
    console.log('=== refreshSkillsDisplay called ===');
    console.log('Current skills in fetchedData:', this.fetchedData.userSkills);
    
    // Force change detection to update the UI
    this.changeDetectorRef.detectChanges();
    
    // Also trigger change detection in the next tick to ensure UI updates
    setTimeout(() => {
      console.log('=== setTimeout skills change detection ===');
      console.log('Skills after timeout:', this.fetchedData.userSkills);
      this.changeDetectorRef.detectChanges();
    }, 100);
  }

  // Method to refresh profile data after skills update
  private refreshProfileAfterSkillsUpdate(): void {
    console.log('=== refreshProfileAfterSkillsUpdate called ===');
    
    // Force change detection immediately
    this.changeDetectorRef.detectChanges();
    
    // Also refresh in the next tick to ensure all bindings are updated
    setTimeout(() => {
      console.log('=== setTimeout profile refresh ===');
      console.log('Current skills in fetchedData:', this.fetchedData.userSkills);
      
      // Force change detection again
      this.changeDetectorRef.detectChanges();
      
      // If the skills are still not showing, we might need to refresh the entire profile
      if (!this.fetchedData.userSkills || this.fetchedData.userSkills.length === 0) {
        console.log('Skills not showing, refreshing entire profile...');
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
    console.log('Filter changed, updating form and fetching interviews');
    this.currentPage = 1;
    this.filterForm.patchValue({ pageOffSet: 1 });
    
    // Update the form with current filter values
    const currentValues = this.filterForm.value;
    console.log('Current filter values:', currentValues);
    
    this.fetchAllInterviews();
  }

  onSortChange(): void {
    console.log('Sort changed, fetching interviews');
    this.fetchAllInterviews();
  }

  // Update filter form values
  updateFilterValue(field: string, value: any): void {
    this.filterForm.patchValue({ [field]: value });
  }

  goToPage(page: number): void {
    this.currentPage = page;
    this.filterForm.patchValue({ pageOffSet: page });
    this.fetchAllInterviews();
  }
}
