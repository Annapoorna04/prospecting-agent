import { Component, ElementRef, HostListener, Inject, OnInit, PLATFORM_ID, ViewChild, SimpleChanges, ChangeDetectorRef, forwardRef } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors, Validators, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MenuItem, MessageService, PrimeNGConfig } from 'primeng/api';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { IAppState } from '../../../core/store/core.state';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { Menu } from 'primeng/menu';
import { QuillEditorComponent } from 'ngx-quill';
import { InterviewerService } from '../interviewer.service';
import { isPlatformBrowser } from '@angular/common';
import { Subscription, debounceTime, lastValueFrom, take } from 'rxjs';
import { CompanyService } from '../../company/services/company.service';
import { IInterviewType } from '../../company/job-post/models/post-job.model';
import { PaymentService } from '../../company/services/payment.service';
import { NewSkillUtilService } from '../../../shared/new-skill-util.service';
import { ToastrService } from 'ngx-toastr';
import { DomSanitizer } from '@angular/platform-browser';
import { FileUploadModule } from 'primeng/fileupload';
import { HttpClient } from '@angular/common/http';
import { SafeResourceUrl } from '@angular/platform-browser';
import { CountryService } from '../../company/services/country.service';
import { CustomDropdownComponent } from '../../../shared/custom-dropdown/custom-dropdown.component';
import { ICity, IMasterData, ISkill, IState } from '../../../shared/models/master-data.model';
import { OtpVerificationService } from '../../../shared/components/otp-verification/otp-verification.service';
import { OtpVerificationComponent } from '../../../shared/components/otp-verification/otp-verification.component';

@Component({
  selector: 'hb-interviewer-details',
  templateUrl: './interviewer-details.component.html',
  styleUrl: './interviewer-details.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomDropdownComponent),
      multi: true
    }
  ]
})
export class InterviewerDetailsComponent implements OnInit, ControlValueAccessor {

  isVerified: string = ''
  selectedCountryDetail: any = null;
  isPhoneVerified: boolean = false;
  showOtpModal: boolean = false;
  @ViewChild(OtpVerificationComponent) otpComponent?: OtpVerificationComponent;
  private otpModalWasShown = false;
  @ViewChild('mymenu') mymenu!: Menu;
  @ViewChild('imageUpload') imageUpload!: ElementRef<HTMLInputElement>;
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;
  @ViewChild(QuillEditorComponent) editorComponent!: QuillEditorComponent;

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



  masterData: any;
  currentCompany: ICompany | null = getDefaultCompany();
  items: MenuItem[] | undefined;
  todayDate = new Date()
  interviewerFormGroup: any
  professionalDetailsFormGroup: any
  keySkillsFormGroup: any
  experienceFormGroup: any
  ProjectFormGroup: any
  bankDetailsFromGroup: any
  interviewPreferanceFormGroup: any
  verificationFromGroup: any
  submitted: boolean = false;
  faceProgressBar = 60
  idProgressBar = 60
  maskValue: any = ''
  isMobileValid = false
  isTelValid = false
  isOtpSuccess: boolean = false;
  loginData: any
  states?: IState[] = [];
  cities?: ICity[] = [];
  filter = true
  userSkills: any[] = [];
  experienceOptions = Array.from({ length: 99 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  monthOptions = Array.from({ length: 12 }, (_, i) => ({ label: i.toString(), value: i }));
  activeSection = 1 // Start with the first section
  routeData: any
  transactionStatus: any
  paymentId: any
  allowForIDVerification: any;

  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ]

  languages: any[] = []

  employmentType: any[] = [];

  DegreeType: any[] = [
    { name: 'Bachelor', value: 'Bachelor' },
    { name: 'Masters', value: 'Masters' },
    { name: 'PHD', value: 'PHD' },
    { name: 'Diploma', value: 'Diploma' }
  ]
  currencyList: any[] = [
    { label: '$ Dollar', value: '1' },
    // { name: 'Rs Rupee',symbol: 'Rs', value: "2" },
  ];
  // { name: '€ Euro', value: '3' }
  months = [
    { name: "January", number: 1, value: "January" },
    { name: "February", number: 2, value: "February" },
    { name: "March", number: 3, value: "March" },
    { name: "April", number: 4, value: "April" },
    { name: "May", number: 5, value: "May" },
    { name: "June", number: 6, value: "June" },
    { name: "July", number: 7, value: "July" },
    { name: "August", number: 8, value: "August" },
    { name: "September", number: 9, value: "September" },
    { name: "October", number: 10, value: "October" },
    { name: "November", number: 11, value: "November" },
    { name: "December", number: 12, value: "December" }
  ];
  years: any
  industry: any[] = []

  projectStatus: any[] = [
    { name: 'Completed', value: 'Completed' },
    { name: 'Ongoing', value: 'Ongoing' }
  ]

  RoleType: any[] = [
    { name: 'Team Lead', value: 'Team Lead' },
    { name: 'Senior Developer', value: 'Senior Developer' },
    { name: 'Junior Developer', value: 'Junior Developer' },
    { name: 'Intern', value: 'Intern' },
  ]

  TeamSize: any[] = [
    { name: 'Solo', value: 'Solo' },
    { name: '< 5', value: '< 5' },
    { name: '< 10', value: '< 10' },
    { name: '10+', value: '10+' },
  ]

  duration: any[] = [
    { name: 'Less than year', value: 'Less than year' },
    { name: '2 year +', value: '2 year +' },
    { name: '2-5 years', value: '2-5 years' },
    { name: '5 year +', value: '5 year +' },
  ]

  skillsUsed: any[] = [
    { name: 'Angular', value: 'Angular' },
    { name: 'DotNet', value: 'DotNet' },
    { name: 'Java', value: 'Java' },
    { name: 'React', value: 'React' },
    { name: 'Node', value: 'Node' },
  ]

  activity: any[] = [
    { name: 'Singing', value: 'Singing' },
    { name: 'Dancing', value: 'Dancing' },
    { name: 'Reading', value: 'Reading' },
    { name: 'Football', value: 'Football' },
  ]

  IdType: any[] = [
    { name: 'Driving License', value: 'Driving License' },
    { name: 'Citizenship', value: 'Citizenship' },
    { name: 'Passport', value: 'Passport' },
    { name: 'Aadhar Card', value: 'Aadhar Card' },
  ]

  noticePeriod: any[] = [
    { name: '1 Month', value: '1' },
    { name: '3 Month', value: '3' },
    { name: '6 Month', value: '6' },
    { name: 'One Year', value: '12' }
  ]

  gradingSystemList: any[] = [
    { gradingSystemName: 'Scale 10 Grading System', gradingSystemID: 1 },
    { gradingSystemName: 'Scale 4 Grading System', gradingSystemID: 2 },
    { gradingSystemName: '% Marks of 100 Maximun', gradingSystemID: 3 },
    { gradingSystemName: 'Course Requires a Pass', gradingSystemID: 4 },
  ]

  RefrenceVerificationFromGroup: any
  registrationRoute = false
  subscription: Subscription | undefined
  isCanada = false
  serviceCharge: number = 0;
  interviewTypes!: IInterviewType[];
  selectedCountryName: string = '';
  searchTerm: string = '';
  otpDialogVisible = false;
  otpPhoneNumber = '';
  otpCountryCode = '';
  otpCountryName = '';
  otpVerified = false;
  @ViewChild('userResume') userResumeInput!: ElementRef;
  uploadedResumeUrl: string | null = null;
  resumeFileName: string = '';
  lastUpdatedDate: Date | null = null;
  showResumeViewer: boolean = false;
  resumeViewerUrl: SafeResourceUrl | null = null;
  showErrorDialog: boolean = false;
  errorMessage: string = '';
  isUploading: boolean = false;
  isDragging: boolean = false;
  dropdownOpen = false;
  currentIndex: number | null = null;
  //experienceOptions = Array.from({length: 31}, (_, i) => i.toString().padStart(2, '0'));
  resumeFileSize: string | null = null;

  interviewTypeOptions: any[] = [];
  cityOptions: any[] = [];
  stateOptions: any[] = [];
  loading: boolean = true;
  stateSearchText: string = '';
  citySearchText: string = '';

  //countryOptions: any[] = [];

  constructor(private userService: UserService,
    private commonService: CommonService,
    private interviewerservice: InterviewerService,
    private is: InterviewerService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private primengConfig: PrimeNGConfig,
    private companyService: CompanyService,
    private countryService: CountryService,
    private router: Router,
    private route: ActivatedRoute,
    private paymentService: PaymentService,
    private newSkillUtilService: NewSkillUtilService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private toast: ToastrService,
    private sanitizer: DomSanitizer,
    private store: Store<IAppState>,
    private otpVerificationService: OtpVerificationService,
    private cdr: ChangeDetectorRef) {
    this.items = [{
      label: 'Upload Document',
      icon: 'pi pi-fw pi-plus',
      command: () => {
        if (this.imageUpload) {
          this.imageUpload.nativeElement.click();
          if (this.mymenu) {
            let temp: any
            this.mymenu.toggle(temp);
          }
        }
      }
    },
    {
      label: 'Capture Document',
      icon: 'pi pi-fw pi-plus',
      command: () => {
        this.initiateIdCamera()
      }
    }]

  }
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForinterviewPreferance: any[] = []

  ngOnInit() {
    // Force redirect to dashboard for testing
   // this.router.navigate(['/interviewer/dashboard']);
    // Check if profile is already completed
    const loginDataRaw = localStorage.getItem('loginData');
    const loginData = loginDataRaw ? JSON.parse(loginDataRaw) : null;
    if (loginData?.userEmployments?.length > 0) {
      loginData.isKYC = true;
      localStorage.setItem('loginData', JSON.stringify(loginData));
      this.router.navigate(['/interviewer/dashboard'], { replaceUrl: true });
      return;
    }
    this.loading = false;
    if (!this.checkLoginValid()) return;

    this.loginData = this.userService.getLoginData();
    //this.loggedInUser = this.userService.getLoginData();

    this.store.select(selectMasterData).pipe(take(1)).subscribe(masterData => {
      if (!masterData || !masterData.countries?.length) {
        this.commonService.getMasterData().subscribe((data: IMasterData) => {
          this.masterData = {
            ...data,
            skills: (masterData?.skills || []).map((item: any) => ({ label: item.skillName, value: item.skillID })),
          };
          // Bind employmentType to jobTypes from masterData
          this.employmentType = (this.masterData.jobTypes || []).map((jt: any) => ({ label: jt.jobTypeName, value: jt.jobTypeID }));
          this.setInterviewTypeOptions();
          this.initFormAndOptions();
          this.initSectionForm();
          if (this.activeSection === 2 && (!this.experienceFormGroup || this.experienceFormArray?.length === 0)) {
            this.buildSecondPageData();
          }
        });
      } else {
        this.masterData = {
          ...masterData,
          skills: (masterData?.skills || []).map((item: any) => ({ label: item.skillName, value: item.skillID })),
        };
        // Bind employmentType to jobTypes from masterData
        this.employmentType = (this.masterData.jobTypes || []).map((jt: any) => ({ label: jt.jobTypeName, value: jt.jobTypeID }));
        this.setInterviewTypeOptions();
        this.initFormAndOptions();
        this.initSectionForm();
        if (this.activeSection === 2 && (!this.experienceFormGroup || this.experienceFormArray?.length === 0)) {
          this.buildSecondPageData();
        }
      }
    });
    this.generateYears();
    this.setupRouteAndEvents();
    this.primengConfig.ripple = true;
    this.fetchUploadedResume();

    if (this.userSkills.length === 0) {
      this.addSkillsRow();
    }
  }


  private initSectionForm() {
    switch (this.activeSection) {
      case 1:
        this.buildFristPageData();
        this.cdr.detectChanges();
        break;
      case 2:
        this.buildSecondPageData();
        this.cdr.detectChanges();
        break;
      case 3:
        this.buildThirdPageData();
        this.cdr.detectChanges();
        break;
    }
  }

  private setupRouteAndEvents(): void {
    this.registrationRoute = this.router.url.startsWith('/interviewer/registration');

    if (isPlatformBrowser(this.platformId)) {
      this.subscription = this.router.events.subscribe(event => {
        if (event instanceof NavigationEnd) {
          this.registrationRoute = this.router.url.startsWith('/interviewer/registration');
        }
      });
    }

    this.route.params.subscribe(params => {
      const id = params?.['id'];
      this.activeSection = id ? +id : 1;
      this.initSectionForm();
    });
  }


  initFormAndOptions() {
    this.buildFristPageData(); // Only called once!
    // Subscribe to valueChanges ONCE
    this.interviewerFormGroup.get('countryID')?.valueChanges.subscribe((countryID: number) => {
      this.setStates(countryID);
      this.interviewerFormGroup.get('stateID')?.setValue('');
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });
    this.interviewerFormGroup.get('stateID')?.valueChanges.subscribe((stateID: number) => {
      this.setCities(stateID);
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });
    // Set initial state/city options
    const countryID = this.interviewerFormGroup?.get('countryID')?.value;
    if (countryID) {
      this.setStates(countryID);
      const stateID = this.interviewerFormGroup?.get('stateID')?.value;
      if (stateID) {
        this.setCities(stateID);
      }
    }
  }
  

  currentSelectedLocation: any

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data

    this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user?.countryID)
    this.interviewerFormGroup.get('stateID')?.setValue(null)
    this.interviewerFormGroup.get('cityID')?.setValue(null)
    this.interviewerFormGroup.get('postalCode')?.setValue(null)
    this.loadingService.showLoading();
    try {
      let result = await lastValueFrom(this.companyService.getPlaceDetailLocal(this.currentSelectedLocation.place_id))
      this.showSuggestionDropdown = false
      this.currentSelectedLocation = result?.result
      this.interviewerFormGroup.get('address')?.setValue(result?.result?.name)

      let temp = result?.result

      let countryListTemp: any = this.masterData?.countries
      let selectedCountry: any
      temp.address_components.forEach((e: any) => {
        if (e?.types?.includes("country")) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedCountry[0].countryID != this.loginData?.user?.countryID) {

            let originalCountry = countryListTemp.filter((daat: any) => {
              return daat.countryID == this.loginData?.user?.countryID
            })
            this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user?.countryID)
            this.interviewerFormGroup.get('stateID')?.setValue(null)
            this.interviewerFormGroup.get('cityID')?.setValue(null)
            this.interviewerFormGroup.get('postalCode')?.setValue(null)

            this.toastService.add({
              severity: 'error',
              summary: 'Location',
              detail: `Please select address inside ${originalCountry[0].countryName}`,
              life: 3000
            });
            this.interviewerFormGroup.get('address')?.setValue('')
            selectedCountry[0].countryID = this.loginData?.user?.countryID
            return
          }
          if (selectedCountry.length > 0) {
            this.interviewerFormGroup.get('countryID')?.setValue(selectedCountry[0]?.countryID)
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
            this.interviewerFormGroup.get('stateID')?.setValue(selectedState[0].stateID)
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
            this.interviewerFormGroup.get('cityID')?.setValue(selectedCity[0].cityID);
            break; // Exit the loop once the condition is met
          }
        }
      }

      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("postal_code")) {
          this.interviewerFormGroup.get('postalCode')?.setValue(e?.long_name)
        }
      })
    } catch { }
    finally {
      this.loadingService.hideLoading()
    }
  }
  onPhoneCountryChange(event: any) { }
  async serachLocations(data: any) {
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data?.replace(/,/g, '%2c').replace(/ /g, '%20')))
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }
  get countries() {
    const countryList = this.countryService.GetCountryList();
    const allowedCountries = ['Canada', 'India', 'United States'];
    return countryList
      .filter((c: any) => allowedCountries.includes(c.Name))
      .map((c: any) => ({
        label: `${c.CountryPhoneCode.trim()} ${c.ISOCode}`.trim(),
        value: c.CountryPhoneCode.trim(),
        ISOCode: c.ISOCode,
        ...c
      }));
  }
  obs: Subscription = new Subscription

  locationSuggestionList: any = []
  showSuggestionDropdown = false

  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false
    }, 200)
  }

  buildFristPageData() {
    this.formattedCity = [];
    // Build formattedCity for display (city-state-country)
    if (this.masterData?.cities) {
      this.masterData.cities.forEach((cityData: any) => {
        let stateTemp: any = this.masterData?.states?.filter((stateData: any) => stateData.stateID == cityData.stateID);
        let counterTemp: any = this.masterData?.countries?.filter((countryData: any) => countryData.countryID == stateTemp?.[0]?.countryID);
        if (stateTemp?.[0] && counterTemp?.[0]) {
          this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, id: cityData.cityID, city: cityData.cityName });
        }
      });
    }

    this.interviewerFormGroup = new FormGroup({
      userID: new FormControl(this.loginData?.user?.userID || ''),
      firstName: new FormControl(this.loginData?.user?.firstName || '', { nonNullable: true, validators: [Validators.required] }),
      lastName: new FormControl(this.loginData?.user?.lastname || '', { nonNullable: true, validators: [Validators.required] }),
      phone: new FormControl(''),
      userProfileID: new FormControl(0),
      detailID: new FormControl(0),
      address: new FormControl('', { nonNullable: true }),
      cityID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      stateID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      postalCode: new FormControl('', { nonNullable: true, validators: [Validators.minLength(5), Validators.maxLength(10)] }),
      email: new FormControl(this.loginData?.user?.email || ''),
      countryID: new FormControl(this.loginData?.user?.countryID || ''),
      country: new FormControl('India', { nonNullable: true, validators: [Validators.required] }),
      overallExperience: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      mobile: new FormControl(this.loginData?.user?.mobile && this.loginData?.user?.mobile.startsWith('+') ? this.loginData?.user?.mobile.split('-')[1] : this.loginData?.user?.mobile || '', { nonNullable: true, validators: [Validators.required] }),
      phoneISDCode: new FormControl(''),
      mobileISDCode: new FormControl(''),
    });

    // Populate stateOptions based on selected countryID (from loginData or form)
    const userCountryID = this.loginData?.user?.countryID;
    const formCountryID = this.interviewerFormGroup?.get('countryID')?.value;
    const countryID = formCountryID || userCountryID;
    if (countryID) {
      this.setStates(countryID);
    }
    this.cityOptions = (this.cities ?? []) as any[];
    this.filterStates();
    this.filterCities();

    // Disable country dropdown if countryID is present
    if (userCountryID) {
      this.interviewerFormGroup.get('countryID')?.disable();
    }
    // Do not pre-select state or city
    this.interviewerFormGroup.get('stateID')?.setValue('');
    this.interviewerFormGroup.get('cityID')?.setValue('');

    // Subscribe to stateID changes to update cityOptions
    this.interviewerFormGroup.get('stateID')?.valueChanges.subscribe((stateID: number) => {
      this.cityOptions = (this.masterData?.cities ?? []).filter((c: any) => c.stateID === stateID).map((city: any) => ({
        label: city.cityName,
        value: city.cityID
      }));
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });

    this.interviewerFormGroup.get('countryID')?.valueChanges.subscribe((countryID: number) => {
      this.setStates(countryID);
      this.cityOptions = [];
      this.interviewerFormGroup.get('stateID')?.setValue('');
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });

    // Initialize interviewPreferanceFormGroup for the first section
    if (!this.interviewPreferanceFormGroup) {
      this.interviewPreferanceFormGroup = new FormGroup({
        interviewPreferenceType: new FormControl('', Validators.required),
        hourlyRate: new FormControl('', Validators.required),
        currency: new FormControl('', Validators.required),
      });
    }
  }

  verifyExperience(e: any, formGrading?: any, index?: any) {

    if (e.target.value.endsWith('.0')) {
      this.interviewerFormGroup.get('overallExperience')?.setValue(e.target.value.split('.')[0])
    }
    else if (e.target.value.split('.')[1]?.endsWith('0')) {
      this.interviewerFormGroup.get('overallExperience')?.setValue(Number(e.target.value).toFixed(1))
    }
  }

  buildSecondPageData() {
    if (!this.keySkillsFormGroup) {
      this.keySkillsFormGroup = new FormGroup({
        keySkillData: new FormArray([this.createKeySkillFormArray()])
      });
    }
    if (!this.experienceFormGroup) {
      this.experienceFormGroup = new FormGroup({
        experienceData: new FormArray([this.createExperienceFormGroup()])
      });
    }
    if (!this.experienceFormArray || this.experienceFormArray.length === 0) {
      this.experienceFormArray.push(this.createExperienceFormGroup());
    }
  }


  buildThirdPageData() {
    if (!this.userSkills || this.userSkills.length === 0) {
      this.userSkills = [{
        skillID: null,
        years: null,
        months: null,
        yearsOfExperience: 0,
        primary: false
      }];
    }
    
    this.skipVerification();
  }

  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }

  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl('', { nonNullable: true }), // Removed Validators.required to make optional
      userSkillID: new FormControl(0),
      // Add null check and fallback for userProfileID
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
      yearsOfExperience: new FormControl(null, { nonNullable: true }), // Removed Validators.required to make optional
      monthsOfExperience: new FormControl(0),
      isPrimary: new FormControl(true),
    })
  }

  addKeySkill() {
    this.keySkillsFormArray.push(this.createKeySkillFormArray())
  }

  removekeySkillData(index: any) {
    if (this.keySkillsFormArray.length === 1) {
      this.keySkillsFormArray.at(0).reset();
    } else {
      this.keySkillsFormArray.removeAt(index);
    }
  }

  get experienceFormArray(): FormArray {
    return this.experienceFormGroup?.get('experienceData') as FormArray;
  }

  createExperienceFormGroup(): FormGroup {
    const group = new FormGroup({
      companyName: new FormControl('', Validators.required),
      jobTitle: new FormControl('', Validators.required),
      employmentType: new FormControl('', Validators.required),
      locationID: new FormControl('', Validators.required),
      IndustryID: new FormControl(1), // Default industry ID
      jobDescription: new FormControl(''),
      // Hidden fields for backward compatibility with API
      countryID: new FormControl(''),
      stateID: new FormControl(''),
      cityID: new FormControl(''),
      startDate: new FormControl(null),
      endDate: new FormControl(null),
      endDateMonth: new FormControl(''),
      endDateYear: new FormControl(''),
      noticePeriod: new FormControl(''),
      isWorkingCurrently: new FormControl(false),
      isBuyoutAvailable: new FormControl(false),
      media: new FormControl(''),
      containerName: new FormControl(null),
      userEmploymentID: new FormControl(0)
    });
  
    return group;

    // Subscribe to isWorkingCurrently changes
    group.get('isWorkingCurrently')!.valueChanges.subscribe((checked: boolean | null) => {
      if (checked) {
        group.get('endDate')?.disable();
        group.get('endDateMonth')?.disable();
        group.get('endDateYear')?.disable();
        group.get('endDate')?.setValue(null);
        group.get('endDateMonth')?.setValue(null);
        group.get('endDateYear')?.setValue(null);
        // Do NOT disable noticePeriod
      } else {
        group.get('endDate')?.enable();
        group.get('endDateMonth')?.enable();
        group.get('endDateYear')?.enable();
        // Do NOT enable noticePeriod (it should always be enabled)
      }
    });

    // Initial state
    if (group.get('isWorkingCurrently')?.value) {
      group.get('endDate')?.disable();
      group.get('endDateMonth')?.disable();
      group.get('endDateYear')?.disable();
    }

    return group;
  }

  addexperience() {
    if (!this.experienceFormGroup || !this.experienceFormArray) return;
    this.experienceFormArray.push(this.createExperienceFormGroup())
  }

  removexperienceData(index: any) {
    if (this.experienceFormArray.length === 1) {
      this.experienceFormArray.at(0).reset();
    } else {
      this.experienceFormArray.removeAt(index);
    }
  }

  employmentDateChanged(index: any) {
    this.experienceFormArray.controls[index].get('isWorkingCurrently')?.setValue(this.compareDate(this.experienceFormArray.controls[index].get('endDate')?.value))
  }

  compareDate(date: any) {
    if (date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const compareDate = new Date(date);
      const isGreaterOrEqual = compareDate >= today;
      return isGreaterOrEqual
    }
    else {
      return false
    }

  }

  get bankDetailsArray() {
    return this.bankDetailsFromGroup.get('bankDetailsData') as FormArray
  }

  createbankDetailsArray() {
    return new FormGroup({
      userID: new FormControl(this.loginData.userID),
      createdBy: new FormControl(this.loginData.userDetail.createdBy),
      interviewerBankDetailID: new FormControl(0),
      otherInformation: new FormControl(''),
      accountHolderName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(9), Validators.maxLength(34)] }),
      accountNumber: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      bankName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      bankAddress: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      branch: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      ifscCode: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(9)] }),
    })
  }

  addBankDetails() {
    this.bankDetailsArray.push(this.createbankDetailsArray())
  }

  removbankDetailsData(index: any) {
    this.bankDetailsArray.removeAt(index)
  }


  get interviewPreferanceArray() {
    return this.interviewPreferanceFormGroup?.get('interviewPreferanceData') as FormArray
  }

  createinterviewPreferanceArray() {
    return new FormGroup({
      // Add null check and fallback for userProfileID
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0, { nonNullable: true, validators: [Validators.required] }),
      userinterviewPreferenceID: new FormControl(0),
      hourlyRate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      currency: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      interviewPreferenceType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      openToWork: new FormControl(true),
    })
  }

  addInterviewPreference() {
    this.interviewPreferanceArray?.push(this.createinterviewPreferanceArray())
  }

  removeInterviewPreferenceData(index: any) {
    this.interviewPreferanceArray.removeAt(index)
  }

  get RefrenceVerificationArray() {
    return this.RefrenceVerificationFromGroup.get('refrenceVerificationData') as FormArray
  }

  createRefrenceVerificationArray() {
    return new FormGroup({
      // Add null check and fallback for userProfileID
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
      userReferenceId: new FormControl(0),
      supervisorName: new FormControl('', Validators.required),
      mobileNumber: new FormControl('', Validators.required),
      email: new FormControl('', Validators.required),
      isMobileValid: new FormControl(false),
      mobileISDCode: new FormControl(''),
    })
  }

  addRefrenceVerification() {
    this.RefrenceVerificationArray.push(this.createRefrenceVerificationArray())
  }

  removRefrenceVerificationData(index: any) {
    this.RefrenceVerificationArray.removeAt(index)
  }


  updateinterviewerDetails(): void {
    this.activeSection = this.activeSection + 1
  }

  async submitinterviewerDetails() {
    if (this.activeSection == 1) {
      if (this.isVerified == 'notverified') {
        this.toastService.add({
          severity: 'error',
          summary: 'Verification',
          detail: 'Please verify your Mobile number before proceeding further.',
          life: 3000
        });
        return
      }

      if (this.interviewerFormGroup.invalid || this.professionalDetailsFormGroup.invalid) return
      this.loadingService.showLoading()

      let formObject = { ...this.interviewerFormGroup.value, ...this.professionalDetailsFormGroup.value }
      formObject.language = formObject?.language?.toString()
      formObject.phone = `${formObject.phoneISDCode}-${formObject.phone}`
      formObject.resume = this.uploadedResumeUrl || formObject.resume
      this.interviewerservice.interviewerProfileCreation(formObject).subscribe({
        next: (data: any) => {
          // Update userProfileID in loginData after successful create
          if (data?.data?.userProfileID) {
            if (!this.loginData.userDetail) {
              this.loginData.userDetail = {};
            }
            this.loginData.userDetail.userProfileID = data.data.userProfileID;
            localStorage.setItem('loginData', JSON.stringify(this.loginData));
          }
          let userDetailObject = { ...this.loginData, userDetail: { ...formObject, ...data.data } }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          if (this.activeSection === 1) {
            this.activeSection = 2;
          }
          this.loadingService.hideLoading()
          this.buildSecondPageData()

        },
        error: (err: any) => {
          this.loadingService.hideLoading()

        }
      })


    }
    else if (this.activeSection == 2) {

      this.keySkillsFormGroup.markAllAsTouched()
      this.experienceFormGroup.markAllAsTouched()
     // this.bankDetailsFromGroup.markAllAsTouched()
      this.interviewPreferanceFormGroup.markAllAsTouched()

      if (this.keySkillsFormGroup.invalid || this.experienceFormGroup.invalid || this.interviewPreferanceFormGroup.invalid || this.bankDetailsFromGroup.invalid) return

      this.loadingService.showLoading()

      let formObject: any = { 'userQualifications': null, 'userSkills': [...this.keySkillsFormGroup.value.keySkillData], 'userEmployments': [...this.experienceFormGroup.value.experienceData], 'userbankDetails': [...this.bankDetailsFromGroup.value.bankDetailsData], 'userinterviewPreferences': [...this.interviewPreferanceFormGroup.value] }

      Object.keys(formObject).forEach((key: string) => {
        if (formObject[key]) {
          let temp = formObject[key]
          if (temp?.length >= 1) {
          }
          else {
            formObject[key] = null
          }
        }
      });

      if (formObject.userEducation?.length > 0) {
        formObject.userEducation.forEach((educationData: any, index: any) => {
          formObject.userEducation[index].activities = formObject.userEducation[index].activities.toString()
        })
      }

      if (formObject.userinterviewPreferences?.length > 0) {
        formObject.userinterviewPreferences = formObject.userinterviewPreferences[0]
      }

      formObject.userDetailID = 0
      formObject.userProfileID = this.loginData.userDetail.userProfileID
      formObject.overalLExperience = 0



      // return

      this.interviewerservice.interviewerProfileAdditionalDetails(formObject).subscribe({
        next: (data: any) => {

          this.toastService.add({
            severity: 'success',
            summary: 'Profile updated',
            detail: data?.message,
            life: 3000
          });
          this.loadingService.hideLoading()
          let userDetailObject = { ...this.loginData, educations: [...formObject.userEducation] }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          this.loadingService.hideLoading()
          this.router.navigate(['/interviewer/dashboard']);
        },
        error: (err: any) => {
          let error: any = sessionStorage.getItem('errorMessage')
          this.toastService.add({
            severity: 'error',
            summary: 'User details update error',
            detail: error,
            life: 3000
          });
          this.loadingService.hideLoading()

        }
      })

    }
    // else if (this.activeSection == 3) {

    //   this.verificationFromGroup.markAllAsTouched()
    //   this.RefrenceVerificationFromGroup.markAllAsTouched()

    //   if (this.verificationFromGroup.invalid || this.RefrenceVerificationFromGroup.invalid) return
    //   this.loadingService.showLoading()

    //   let formObject = { ...this.verificationFromGroup.value, 'userReferences': this.RefrenceVerificationFromGroup.value.refrenceVerificationData.length >= 1 ? [...this.RefrenceVerificationFromGroup.value.refrenceVerificationData] : null }

    //   if (formObject.userReferences?.length >= 1) {
    //     formObject.userReferences = formObject.userReferences.map((data: any) => {
    //       data.mobileNumber = `${data.mobileISDCode}-${data.mobileNumber}`
    //       return data
    //     })
    //   }

    //   try {

    //     const formData = new FormData();
    //     formData.append('file', this.actualUploadedImage ? this.actualUploadedImage : this.capturesid[0]);
    //     this.interviewerservice.uploadinterviewerId(formData, this.loginData?.user?.userID).subscribe((response: any) => {
    //       this.verificationFromGroup.get('document').setValue(response?.data)

    //       const formData1 = new FormData();
    //       formData1.append('file', this.captures[0]);
    //       this.interviewerservice.uploadinterviewerPhoto(formData1, this.loginData?.user?.userID).subscribe((response: any) => {
    //         this.verificationFromGroup.get('photo').setValue(response?.data)

    //         this.interviewerservice.interviewerKycDetailsSubmit(formObject).subscribe({
    //           next: (response: any) => {
    //             this.toastService.add({
    //               severity: 'success',
    //               summary: 'KYC verification',
    //               detail: response?.message,
    //               life: 3000
    //             });
    //             let userDetailObject = { ...this.loginData, isKYC: true }
    //             localStorage.setItem('loginData', JSON.stringify(userDetailObject))
    //             this.loginData = userDetailObject
    //             this.is.initializeVariables();
    //             this.router.navigateByUrl('/id-verification')

    //             this.loadingService.hideLoading()
    //           }, error: (err: any) => {
    //             let error: any = sessionStorage.getItem('errorMassage')
    //             this.toastService.add({
    //               severity: 'error',
    //               summary: 'KYC verification error',
    //               detail: error,
    //               life: 3000
    //             });
    //             this.loadingService.hideLoading()
    //           }
    //         })
    //       });
    //     })
    //   } catch (err) {
    //     let error: any = sessionStorage.getItem('errorMassage')
    //     this.toastService.add({
    //       severity: 'error',
    //       summary: 'Error uploading photo',
    //       detail: error,
    //       life: 3000
    //     });
    //     return
    //   }
    // }
  }

  markAllAsTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markAllAsTouched(control);
      }
    });
  }

  onBackClick() {
    this.activeSection = this.activeSection - 1
  }

  updateMobileValue(e: any) {
    if (!e.validNumber) this.isVerified = '';
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('mobileISDCode')?.setValue(e.countryCode);
    this.selectedCountryDetail = e.countryDetail || null;
    this.isMobileValid = e.validNumber;
    this.isPhoneVerified = false; // Reset if number changes
    if (e.countryCode == '+91') {
      this.isVerified = ''
      this.isCanada = false;
    } else if (this.selectedCountryDetail?.Name !== "United States") {
      this.isCanada = true;
    } else {
      this.isCanada = false;
    }
  }

  updateRefrenceValue(e: any, index: any) {
    this.RefrenceVerificationArray?.controls[index]?.get('mobileNumber')?.setValue(e.number)
    this.RefrenceVerificationArray?.controls[index]?.get('mobileISDCode')?.setValue(e.countryCode)
    this.RefrenceVerificationArray?.controls[index]?.get('isMobileValid')?.setValue(e.validNumber)
  }


  updateTelValue(e: any) {
    this.selectedCountryName = e?.countryName ?? '';
    this.interviewerFormGroup?.get('phone')?.setValue(e.number)
    this.interviewerFormGroup?.get('phoneISDCode')?.setValue(e.countryCode)
    this.isTelValid = e.validNumber;
  }

  setStates(countryId: any): void {
    this.states = (this.masterData?.states ?? []).filter((s: any) => s.countryID === Number(countryId));
    this.stateOptions = (this.states ?? []).map((s: any) => ({ label: s.stateName, value: s.stateID }));
    this.filteredStateOptions = [...this.stateOptions];
    this.cdr.detectChanges();
  }

  setCities(stateId: any): void {
    this.cities = (this.masterData?.cities ?? []).filter((c: any) => c.stateID === stateId).map((city: any) => ({
      label: city.cityName,
      value: city.cityID
    }));
    this.cityOptions = (this.cities ?? []) as any[];
    this.filteredCityOptions = [...this.cityOptions];
    this.cdr.detectChanges();
  }

  filterStates(): void {
    const search = (this.stateSearchText || '').toLowerCase();
    if (!search) {
      this.filteredStateOptions = this.stateOptions;
    } else {
      this.filteredStateOptions = this.stateOptions.filter(opt => opt.label.toLowerCase().includes(search));
    }
  }

  filterCities(): void {
    const search = (this.citySearchText || '').toLowerCase();
    if (!search) {
      this.filteredCityOptions = this.cityOptions;
    } else {
      this.filteredCityOptions = this.cityOptions.filter(opt => opt.label.toLowerCase().includes(search));
    }
  }

  onCountryChange(event: any) {
    const selectedCountryID = event.target ? event.target.value : event;
    this.setStates(selectedCountryID);
  }

  onStateChange(option: any) {
    this.interviewerFormGroup.get('stateID')?.setValue(option.value);
    this.setCities(option.value);
  }

  onCityChange(option: any) {
    this.interviewerFormGroup.get('cityID')?.setValue(option.value);
  }

  get selectedStateOption() {
    const stateID = this.interviewerFormGroup?.get('stateID')?.value;
    return this.stateOptions.find(opt => opt.value === stateID) || null;
  }

  get selectedCityOption() {
    const cityID = this.interviewerFormGroup?.get('cityID')?.value;
    return this.cityOptions.find(opt => opt.value === cityID) || null;
  }

  // Allowed countries for dropdown
  allowedCountries = ['Canada', 'India', 'United States'];

  get countryOptions() {
    return (this.masterData?.countries || [])
      .filter((c: any) => this.allowedCountries.includes(c.countryName))
      .map((c: any) => ({ label: c.countryName, value: c.countryID }));
  }

  get selectedCountryOption() {
    const countryID = this.interviewerFormGroup?.get('countryID')?.value;
    return this.countryOptions.find((opt: any) => opt.value === countryID) || null;
  }

  get countryDisabled() {
    // Disable if countryID is set from loginData
    return !!this.loginData?.user?.countryID;
  }

  onChangeCountry(): void {
    const controls = this.interviewerFormGroup.controls;
    controls.postalCode.setValue('');
    controls.postalCode.markAsPristine();
    controls.postalCode.markAsUntouched();
    controls.postalCode.updateValueAndValidity();

    const countryId = controls['countryID']?.value;
    if (countryId != null) {
      this.updateInterviewerPostalCodeValidators(countryId);
    }
  }

  updateInterviewerPostalCodeValidators(countryId: number): void {
    const postalControl = this.interviewerFormGroup.controls.postalCode;
    postalControl.clearValidators();

    if (countryId === 39) {
      postalControl.setValidators([
        Validators.required,
        Validators.pattern(/^[A-Za-z0-9\s\-]{5,10}$/) // Canada
      ]);
    } else {
      postalControl.setValidators([
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(10),
        Validators.pattern(/^\d+$/) // Only digits
      ]);
    }

    postalControl.updateValueAndValidity();
  }

  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const selectedCountryId = this.interviewerFormGroup.controls['countryID']?.value;

    if (selectedCountryId !== 39) {
      const isDigit = /^[0-9]$/.test(event.key);
      if (!isDigit) {
        event.preventDefault();
      }
    }
  }

  pSearch(e: any) {
  }



  selectedItems: any[] | undefined;

  Languageitemss: any[] = [];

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

  generateYears() {
    const years = [];
    for (let year = 1990; year <= 2030; year++) {
      years.push({ name: year, value: year });
    }


    this.years = years
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    if (!allowedTypes.includes(file.type)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Unsupported Format',
        detail: 'Only PDF, DOC, and DOCX files are allowed.'
      });
      return;
    }

    if (file.size > maxSize) {
      this.toastService.add({
        severity: 'error',
        summary: 'File Too Large',
        detail: 'Maximum allowed file size is 5MB.'
      });
      return;
    }

    this.uploadFile(file);
  }

  uploadFile(file: File) {
    this.isUploading = true;
    const formData = new FormData();
    formData.append('file', file);
    const userId = this.loginData?.user?.userID;
    this.resumeFileSize = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
    this.interviewerservice.uploadFreelancerResume(userId, file).subscribe({
      next: (res: any) => {
        this.uploadedResumeUrl = res.data;
        this.resumeFileName = decodeURIComponent(file.name);
        this.lastUpdatedDate = new Date();
        this.professionalDetailsFormGroup.get('resume')?.setValue(this.uploadedResumeUrl);
        this.toastService.add({
          severity: 'success',
          summary: 'Resume Submitted',
          detail: 'Your resume has been successfully submitted! Please review it before finalizing your application.',
          life: 5000,
          icon: 'pi pi-check',
          styleClass: 'figma-success-toast'
        });
        this.isUploading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to upload resume. Please try again.';
        this.showErrorDialog = true;
        this.isUploading = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Upload Failed',
          detail: 'Failed to upload resume. Please try again.'
        });
      }
    });
  }

  fetchUploadedResume() {
    const userId = this.loginData?.user?.userID;
    if (!userId) return;
    this.interviewerservice.getFreelancerProfile(userId).subscribe({
      next: (res: any) => {
        if (res && res.data && res.data.resume) {
          this.uploadedResumeUrl = res.data.resume;
          this.resumeFileName = decodeURIComponent(res.data.resume.split('/').pop()?.split('?')[0] || 'resume');
          this.lastUpdatedDate = new Date(res.data.modifiedDate || new Date());
          if (this.professionalDetailsFormGroup && this.professionalDetailsFormGroup.get('resume')) {
            this.professionalDetailsFormGroup.get('resume')?.setValue(this.uploadedResumeUrl);
          }
          if (res.data.resumeSize) {
            this.resumeFileSize = (res.data.resumeSize / (1024 * 1024)).toFixed(1) + ' MB';
          }
        }
      },
      error: () => {
        this.uploadedResumeUrl = null;
      }
    });
  }

  viewResume(event?: Event): void {
    // Prevent any default behavior that might cause page refresh
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
   
    if (!this.uploadedResumeUrl) {
      this.toastService.add({
        severity: 'error',
        summary: 'Resume not available',
        detail: 'No resume has been uploaded yet.',
        life: 3000
      });
      return;
    }
   
    // Use commonService.getFiles to fetch the file as a Blob and open it
    this.commonService.getFiles(this.uploadedResumeUrl).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        window.open(url, '_blank');
      },
      error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Resume not available',
          detail: 'Failed to view resume.',
          life: 3000
        });
        console.error('Failed to fetch resume via commonService.getFiles:', err);
      }
    });
  }

  downloadResume() {
    if (!this.uploadedResumeUrl) {
      this.toastService.add({
        severity: 'warn',
        summary: 'No Resume',
        detail: 'No resume uploaded yet.'
      });
      return;
    }

    const safeFilePath = this.uploadedResumeUrl.replace(/^"|"$/g, '');

    this.interviewerservice.downloadFreelancerResume(safeFilePath).subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = this.resumeFileName || 'resume';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    }, error => {
      this.toastService.add({
        severity: 'error',
        summary: 'Download Failed',
        detail: 'Failed to download resume. Please try again.'
      });
    });
  }


  isPdfFile(fileUrl: string): boolean {
    return fileUrl.toLowerCase().endsWith('.pdf');
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;

    const file = event.dataTransfer?.files[0];
    if (file) {
      this.onFileSelected({ target: { files: [file] } });
    }
  }

  WIDTHFACE = window.innerWidth * 0.5;
  HEIGHTFACE = window.innerHeight * 0.5

  @ViewChild("video")
  public video!: ElementRef;

  @ViewChild("canvas")
  public canvas!: ElementRef;

  captures: string[] = [];
  error: any;
  isCaptured: boolean = false
  faceCameraInitialized = false
  async initiateCamera() {
    await this.setupDevices();
    this.faceCameraInitialized = true

  }

  async setupDevices() {
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true
        });
        if (stream) {
          this.video.nativeElement.srcObject = stream;
          this.video.nativeElement.play();
          this.error = null;
        } else {
          this.error = "You have no output video device";
        }
      } catch (e) {
        this.error = e;
      }
    }
  }

  capture() {

    this.drawImageToCanvas(this.video.nativeElement);
    const base64Image = this.canvas.nativeElement.toDataURL("image/png");
    const byteCharacters = atob(base64Image.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'image/png' });

    const file: any = new File([blob], 'image.png', { type: 'image/png' });
    this.captures.push(file);
    this.isCaptured = true;
    this.verificationFromGroup.get('photo').setValue('face captured')
    this.closeFaceCamera()
  }

  closeFaceCamera() {
    if (this.video) {
      const videoStream = this.video.nativeElement.srcObject;
      if (videoStream instanceof MediaStream) {
        videoStream.getTracks().forEach((track) => {
          track.stop();
        });
        this.video.nativeElement.srcObject = null;
      }

    }
  }

  resetFaceCamera() {
    this.isCaptured = false
    this.verificationFromGroup.get('photo').setValue(null)
    this.setupDevices()
  }



  removeCurrent() {
    this.isCaptured = false;
  }

  setPhoto(idx: number) {
    this.isCaptured = true;
    let image = new Image();
    image.src = this.captures[idx];
    this.drawImageToCanvas(image);
  }

  drawImageToCanvas(image: any) {
    this.canvas.nativeElement
      .getContext("2d")
      .drawImage(image, 0, 0, this.WIDTHFACE, this.HEIGHTFACE);
  }


  WIDTH = window.innerWidth * 0.5;
  HEIGHT = window.innerHeight * 0.5

  @ViewChild("videoid")
  public videoid!: ElementRef;

  @ViewChild("canvasid")
  public canvasid!: ElementRef;

  capturesid: string[] = [];
  errorid: any;
  isCapturedid: boolean = false
  idCameraInitialized = false
  async initiateIdCamera() {
    if (this.mymenu) {
      let temp: any
      this.mymenu.toggle(temp);
    }
    await this.setupDevicesid();
    this.idCameraInitialized = true

  }

  async setupDevicesid() {
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true
        });
        if (stream) {
          this.videoid.nativeElement.srcObject = stream;
          this.videoid.nativeElement.play();
          this.error = null;
        } else {
          this.error = "You have no output video device";
        }
      } catch (e) {
        this.error = e;
      }
    }
  }

  captureid() {

    this.drawImageToCanvasid(this.videoid.nativeElement);
    const base64Image = this.canvasid.nativeElement.toDataURL("image/png");
    const byteCharacters = atob(base64Image.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'image/png' });

    const file: any = new File([blob], 'image.png', { type: 'image/png' });
    this.capturesid.push(file);
    this.isCapturedid = true;
    this.verificationFromGroup.get('document').setValue('document captured')

    this.closeIdCamera()
  }

  resetIdCamera() {
    this.isCapturedid = false
    this.verificationFromGroup.get('document').setValue(null)
    this.setupDevicesid()
  }



  closeIdCamera() {
    if (this.videoid) {
      const videoStreamID = this.videoid.nativeElement.srcObject;
      if (videoStreamID instanceof MediaStream) {
        videoStreamID.getTracks().forEach((track) => {
          track.stop();
        });
        this.videoid.nativeElement.srcObject = null;
      }
    }
  }

  removeCurrentid() {
    this.isCapturedid = false;
  }

  setPhotoid(idx: number) {
    this.isCapturedid = true;
    let image = new Image();
    image.src = this.capturesid[idx];
    this.drawImageToCanvasid(image);
  }

  drawImageToCanvasid(image: any) {
    this.canvasid.nativeElement
      .getContext("2d")
      .drawImage(image, 0, 0, this.WIDTH, this.HEIGHT);
  }

  removeImageFromdCanves() {
    const canvas = this.canvasid.nativeElement;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  resetCamera() {
    this.idCameraInitialized = false
    this.isCapturedid = false
    this.actualUploadedImage = null
    this.uploadedImage = null
    this.verificationFromGroup.get('document').setValue(null)
    this.removeImageFromdCanves()
  }

  uploadedImage: string | ArrayBuffer | null = null;
  isImageUploaded: any = null
  actualUploadedImage: any = null

  handleFileUpload(event: any) {
    const file = event.target?.files[0];
    const imageSize = file?.size;
    const mime = file?.type;
    if (imageSize && imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload photo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
      this.isImageUploaded = null
    }
    else if (!['image/jpeg', 'image/png', 'image/jpg', 'image/webp'].includes(mime)) {
      this.toastService.add({
        summary: 'ImageUpload',
        severity: 'error',
        detail: 'The file format is not supported',
      });
      this.isImageUploaded = null
    } else {
      this.actualUploadedImage = file
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        this.uploadedImage = reader.result;
        this.verificationFromGroup.get('document').setValue('photo uploaded')
        this.isImageUploaded = null
      };
      event.target.value = null
    }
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

  ngOnDestroy() {
    this.closeFaceCamera()
    this.closeIdCamera()
  }

  skipVerification() {
    let userDetailObject = { ...this.loginData, userID: this.loginData.user.userID, isKYC: true }
    localStorage.setItem('loginData', JSON.stringify(userDetailObject))
    this.loginData = userDetailObject;
    this.router.navigate(['/interviewer/dashboard'])
  }



  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
    }, 100)
  }

  submitSkills() {
    this.keySkillsFormGroup.markAllAsTouched();
    // If no skills or all skills are empty, skip API call and redirect
    const skillsArray = this.keySkillsFormArray.value;
    const hasSkills = skillsArray.some((skill: any) => skill.skillID);
    if (!hasSkills) {
      // No skills provided, redirect to dashboard
      this.router.navigate(['/interviewer/dashboard']);
      return;
    }
    // If skills are present, transform and submit
    const transformSkills = (skills: any[]) => {
      return skills.map((skill: any) => ({
        skillID: typeof skill.skillID === 'object' ? skill.skillID.value : skill.skillID,
        userSkillID: skill.userSkillID,
        userProfileID: skill.userProfileID,
        yearsOfExperience: (skill.yearsOfExperience * 12) + (typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : 0),
        monthsOfExperience: skill.monthsOfExperience,
        isPrimary: skill.isPrimary
      }));
    };
    const transformedSkills = transformSkills(this.keySkillsFormArray.value);
    this.keySkillsFormArray.setValue(transformedSkills);
    this.interviewerservice.interviewerSkillsDetailsSubmit([...this.keySkillsFormArray.value]).subscribe({
      next: (data: any) => {
        this.toastService.add({
          severity: 'success',
          summary: 'Skills Updated',
          detail: 'Your skills have been successfully submitted.',
          life: 3000
        });
        // Save userSkills under userDetail
        const userDetailObject = {
          ...this.loginData,
          userDetail: {
            ...this.loginData.userDetail,
            userSkills: [...this.keySkillsFormArray.value]
          }
        };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        this.router.navigate(['/interviewer/dashboard']);
      },
      error: (err: any) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Submission Failed',
          detail: 'Failed to submit skill data. Please try again.',
          life: 3000
        });
      }
    });
  }
  
  

  submitBankDetails() {
    this.bankDetailsFromGroup.markAllAsTouched()
    if (this.bankDetailsFromGroup.invalid) return

    this.interviewerservice.interviewerBankDetailsSubmit({ ...this.bankDetailsArray.value[0] }).subscribe({
      next: (data: any) => {

      },
      error: (err: any) => {

      }
    })
  }
  onNext() {
    this.submitted = true;
    if (this.activeSection === 1) {
      this.activeSection = 2;
      this.submitted = false;
    } else if (this.activeSection === 2) {
      this.activeSection = 3;
      this.submitted = false;
    }
  }
  onBack() {
    if (this.activeSection > 1) {
      this.activeSection--;
      this.submitted = false;
    }
  }
  async submitBasicDetails(): Promise<boolean> {
    return new Promise((resolve, reject) => {
      //uncomment
      if (this.isVerified == 'notverified') {
        this.toastService.add({
          severity: 'error',
          summary: 'Verification',
          detail: 'Please verify your Mobile number before proceeding further.',
          life: 3000
        });
        reject(false);
        return;
      }
      this.interviewerFormGroup.markAllAsTouched()
      let formObject = { ...this.interviewerFormGroup.value };
      if (formObject.mobile && formObject.mobileISDCode) {
        formObject.mobile = `${formObject.mobileISDCode}-${formObject.mobile}`;
      }
      if (formObject.phone && formObject.phoneISDCode) {
        formObject.phone = `${formObject.phoneISDCode}-${formObject.phone}`;
      }
      if (typeof formObject.country === 'object') {
        delete formObject.country;
      }

      formObject.resume = this.uploadedResumeUrl || formObject.resume;
      delete formObject.country;
      delete formObject.firstName;
      delete formObject.lastName;
      formObject.gender = '';
      formObject.dateOfBirth = '';
      formObject.language = '';
      this.interviewerservice.interviewerBasicDetailsSubmit(formObject).subscribe({
        next: (data: any) => {
          if (data?.data?.userProfileID) {
            if (!this.loginData.userDetail) {
              this.loginData.userDetail = {};
            }
            this.loginData.userDetail.userProfileID = data.data.userProfileID;
            localStorage.setItem('loginData', JSON.stringify(this.loginData));
          }
          let userDetailObject = { ...this.loginData, userDetail: { ...formObject, ...data.data } }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          // Remove this line since onNext() will handle section navigation
          // if (this.activeSection === 1) {
          //   this.activeSection = 2;
          // }
          this.loadingService.hideLoading()
          this.buildSecondPageData()
          resolve(true);
        },
        error: (err: any) => {
          this.loadingService.hideLoading()
          reject(false);
        }
      })
    });
  }
  submittedStep2 = false;

  async submitAdditionlaDetails() {
    this.submittedStep2 = true;
    this.keySkillsFormGroup.markAllAsTouched();
    this.bankDetailsArray.controls.forEach(control => control.markAllAsTouched?.());
    this.interviewPreferanceFormGroup.markAllAsTouched();
    this.keySkillsFormArray.controls.forEach(control => control.markAllAsTouched?.());
    this.experienceFormArray.controls.forEach(control => control.markAllAsTouched?.());
    try {
      this.loadingService.showLoading();
      if (this.bankDetailsArray.valid && this.bankDetailsArray.value.length > 0) {
        await lastValueFrom(this.interviewerservice.interviewerBankDetailsSubmit({ ...this.bankDetailsArray.value[0] }));
      }
      if (this.interviewPreferanceFormGroup.valid) {
        await lastValueFrom(this.interviewerservice.interviewerPreferanceDetailsSubmit({ ...this.interviewPreferanceFormGroup.value }));
      }
      const skillsArray = this.keySkillsFormArray.value;
      const hasSkills = skillsArray.some((skill: any) => skill.skillID);
      if (hasSkills) {
        const transformSkills = (skills: any) => {
          return skills.map((skill: any) => ({
            skillID: skill.skillID,
            userSkillID: skill.userSkillID,
            userProfileID: skill.userProfileID,
            yearsOfExperience: (skill.yearsOfExperience * 12) + (typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : 0),
            monthsOfExperience: skill.monthsOfExperience,
            isPrimary: skill.isPrimary
          }));
        };
        this.keySkillsFormArray.setValue(transformSkills(this.keySkillsFormArray.value));
        await lastValueFrom(this.interviewerservice.interviewerSkillsDetailsSubmit([...this.keySkillsFormArray.value]));
      }
      if (this.interviewPreferanceFormGroup.invalid) {
        return;
      }
      if (this.experienceFormArray.valid && this.experienceFormArray.value.length > 0) {
        await lastValueFrom(this.interviewerservice.interviewerEmploymentDetailsSubmit([...this.experienceFormArray.value]));
      }
      const userDetailObject = {
        ...this.loginData,
        userDetail: {
          ...this.loginData.userDetail,
          userSkills: [...this.keySkillsFormArray.value],
          userEmployments: [...this.experienceFormArray.value]
        }
      };
      localStorage.setItem('loginData', JSON.stringify(userDetailObject));
      this.loginData = userDetailObject;
      this.activeSection = 3;
      this.loadingService.hideLoading();
      this.buildThirdPageData();
    } catch (e: any) {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Error submiting details',
        life: 3000
      });
    } finally {
      this.loadingService.hideLoading();
    }
  }


  submitEmployments() {
    this.experienceFormGroup.markAllAsTouched();
    if (this.experienceFormGroup.invalid) return;

    const transformedPayload = this.experienceFormArray.value.map((exp: any) => {
      const cityID = exp.cityID || exp.locationID || null;
      
      const payload = {
        UserEmploymentID: exp.userEmploymentID || 0,
        CompanyName: exp.companyName || '',
        JobTitle: exp.jobTitle || '',
        EmploymentType: typeof exp.employmentType === 'object' ? exp.employmentType.label : exp.employmentType || '',
        CityID: typeof cityID === 'object' ? cityID.id : cityID,
        IsWorkingCurrently: exp.isWorkingCurrently || false,
        StartDate: exp.startDate || new Date(),
        EndDate: exp.endDate || null,
        IndustryID: exp.IndustryID || 1,
        NoticePeriod: parseInt(exp.noticePeriod) || 0,
        IsBuyoutAvailable: exp.isBuyoutAvailable || false,
        JobDescription: exp.jobDescription || '',
        Media: exp.media || '',
        UserProfileID: this.loginData?.userDetail?.userProfileID || 0,
        ContainerName: exp.containerName || null
      };
      return payload;
    });

    this.interviewerservice.interviewerEmploymentDetailsSubmit(transformedPayload).subscribe({
      next: (data: any) => {
        // Update loginData.userEmployments and save to localStorage
        const userDetailObject = {
          ...this.loginData,
          userEmployments: [...transformedPayload]
        };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        // handle success
      },
      error: (err: any) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Submission Failed',
          detail: 'Failed to submit employment details.',
          life: 3000
        });
      }
    });
  }

  submitInterviewPreferance() {
    this.interviewPreferanceFormGroup.markAllAsTouched();
    if (this.interviewPreferanceFormGroup.invalid) return;
    
    // Safety check: ensure userProfileID is available
    const userProfileID = this.loginData?.userDetail?.userProfileID;
    if (!userProfileID) {
      console.error('userProfileID not available for interview preference submission');
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'User profile ID not available. Please try again.',
        life: 3000
      });
      return;
    }
    
    const raw = this.interviewPreferanceFormGroup.value;
    const payload = {
      interviewPreferenceType: raw.interviewPreferenceType?.value || raw.interviewPreferenceType,
      hourlyRate: Number(raw.hourlyRate),
      currency: raw.currency?.value || raw.currency,
      openToWork: true,
      userProfileID: userProfileID,
      userinterviewPreferenceID: 0
    };

    this.interviewerservice.interviewerPreferanceDetailsSubmit(payload).subscribe({
      next: (data: any) => {
        // handle success
      },
      error: (err: any) => {
        // handle error
      }
    });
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

  getFilteredSkills(index: number) {
    const selectedSkills = this.keySkillsFormArray?.value.map((skill: any) => skill?.skillID);
    const currentSkillID = this.keySkillsFormArray?.at(index)?.get('skillID')?.value;
    return (this.masterData?.skills ?? []).filter((skill: any) => !selectedSkills?.includes(skill.value))
  }

  twelveDigitValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value as string;
    const regex = /^[2-9]\d{11}$/;
    return value && !regex.test(value) ? { twelveDigits: true } : null;
  }

  onIDcardChange(event: any) {
    this.verificationFromGroup.get('documentNumber')?.reset();
    if (event.value == 'Aadhar Card') {
      this.verificationFromGroup.get('documentNumber')?.addValidators(this.twelveDigitValidator)
      this.maskValue = '0000 0000 0000'
    } else {
      this.maskValue = ''
      this.verificationFromGroup.get('documentNumber')?.removeValidators(this.twelveDigitValidator)
    }
    this.verificationFromGroup.get('documentNumber')?.updateValueAndValidity()
  }

  handleError() {
    this.loadingService.hideLoading()
  }

  handleSuccess() {
    let payload = {
      paymentID: this.paymentId,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin
    }
    this.paymentService.sucessIdVerificationPayment(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.buildThirdPageData();
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: res.message
          });
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
        this.loadingService.hideLoading();
      }
    })
  }

  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
  }

  onDropdownOpen(index: number): void {
    this.dropdownOpen = true;
    this.currentIndex = index;
  }

  onFilter(event: any) {
    this.searchTerm = event.filter.trim();
  }


  @HostListener('document:click', ['$event'])
  async onOutsideClick(event: Event) {
    const targetElement = event.target as HTMLElement;

    const isInsideDropdown =
      this.newskilladdedRef?.nativeElement.contains(targetElement) ||
      !!targetElement.closest('.p-dropdown-panel');

    if (!isInsideDropdown && this.dropdownOpen && this.currentIndex !== null) {
      this.dropdownOpen = false;
      await this.onDropdownClose(this.currentIndex);
      this.currentIndex = null;
    }
  }

  onDropdownClose(index: number): void {
    const search = (this.searchTerm || '').trim();

    if (!search) return;

    const alreadyExists = this.masterData.skills?.some(
      (s: ISkill) => s.skillName.toLowerCase() === search.toLowerCase()
    );

    if (!alreadyExists) {
      const formArray = this.keySkillsFormGroup.controls.keySkillData as FormArray;

      this.newSkillUtilService.addNewSkill(search, index, formArray, this.loginData)
        .then(() => {
          this.searchTerm = '';
        })
        .catch(() => {
        });
    }
  }

  removeUploadedResume() {
    this.isUploading = false;
    this.uploadedResumeUrl = null;
    this.resumeFileName = '';
    this.lastUpdatedDate = null;
    this.professionalDetailsFormGroup.get('resume')?.setValue(null);
    let loginData = localStorage.getItem('loginData');
    if (loginData) {
      let parsed = JSON.parse(loginData);
      if (parsed.userDetail) {
        parsed.userDetail.resume = null;
      }
      localStorage.setItem('loginData', JSON.stringify(parsed));
    }
    this.resumeFileSize = null;
    this.toastService.add({
      severity: 'info',
      summary: 'Resume Removed',
      detail: 'Your uploaded resume has been removed. You can upload a new one now.',
      life: 4000,
      icon: 'pi pi-trash',
      styleClass: 'figma-info-toast'
    });
  }

  get interviewerForm() {
    return this.interviewerFormGroup;
  }

  filteredStateOptions: any[] = [];
  filteredCityOptions: any[] = [];

  onStateSearch(query: string) {
    this.filteredStateOptions = this.stateOptions.filter((option: any) =>
      option.label.toLowerCase().includes(query.toLowerCase())
    );
  }

  onCitySearch(query: string) {
    this.filteredCityOptions = this.cityOptions.filter((option: any) =>
      option.label.toLowerCase().includes(query.toLowerCase())
    );
  }


  onCitySelected(selected: any) {
    this.interviewerFormGroup.get('cityID').setValue(selected.value);
  }


  private checkLoginValid(): boolean { return true; }

  get stateLabelsForSelectedCountry(): string[] {
    return this.stateOptions.map(opt => opt.label);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['options']) {
      this.filteredStateOptions = [...this.stateOptions];
    }
  }

  setInterviewTypeOptions() {
    this.interviewTypes = (this.masterData.interviewTypes || []).filter((x: any) => x.interviewTypeName.toLowerCase() !== 'bot' && x.interviewTypeName.toLowerCase() !== 'coding test');
    this.interviewTypeOptions = (this.interviewTypes || [])
      .map(type => ({ label: type.interviewTypeName, value: type.interviewTypeName }));
  }

  get locationCountries() {
    return this.masterData?.countries || [];
  }
  
  onExperienceCountryChangees(event: any, index: number) {
    const selectedCountry = this.getCountriesForExperience().find((c: any) => c.countryID === event.value?.countryID || c.countryID === event.value || c.countryID === event);
    this.experienceFormArray.at(index).patchValue({ countryID: selectedCountry?.countryID, stateID: null, cityID: null });
  }
  getCountriesForExperience() {
    return this.masterData?.countries || [];
  }
  getStatesForExperience(i: number) {
    const countryObj = this.experienceFormArray.at(i).get('countryID')?.value;
    const countryID = countryObj?.value ?? countryObj;
    const states = (this.masterData?.states ?? []).filter((s: { countryID: number }) => s.countryID === +countryID);
    return states;
  }
  

  onExperienceCountryChange(event: any, i: number) {
    const selectedCountry = this.getCountriesForExperience().find((c: any) => c.countryID === event.value?.countryID || c.countryID === event.value || c.countryID === event);
    this.experienceFormArray.at(i).patchValue({ countryID: selectedCountry?.countryID, stateID: null, cityID: null });
  }
  onExperienceStateChange(event: any, i: number) {
    const selectedState = this.getStatesForExperience(i).find((s: any) => s.stateID === event?.stateID || s.stateID === event?.value || s.stateID === event);
    this.experienceFormArray.at(i).patchValue({ stateID: selectedState, cityID: null });
  }
  asFormControl(control: AbstractControl | null): FormControl {
    return control as FormControl;
  }
  addSkillsRow() {
    this.userSkills.push({
      skillID: null,
      years: null,
      months: null,
      yearsOfExperience: 0,
      primary: false
    });
  }

  removeSkill(skill: any) {
    this.userSkills = this.userSkills.filter(s => s !== skill);
    if (this.userSkills.length === 0) {
      this.addSkillsRow();
    }
  }

  onSkillChange(event: any, i: number) {
    if (event && event.isNew) {
      this.saveNewSkill(event.label).then((newSkill: any) => {
        this.masterData.skills.push(newSkill);
        this.userSkills[i].skillID = newSkill;
        this.syncUserSkillsToFormArray();
      });
    } else if (event && event.label && event.value) {
      this.userSkills[i].skillID = event;
      this.syncUserSkillsToFormArray();
    } else {
      const found = this.masterData.skills.find((s: any) => s.value === event);
      this.userSkills[i].skillID = found || { label: event, value: event };
      this.syncUserSkillsToFormArray();
    }
  }

  onYearsChange(event: any, i: number) {
    const value = event?.value ?? event;
    const label = event?.label ?? value?.toString();
    this.userSkills[i].years = { label, value };
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(
      this.userSkills[i].years?.value,
      this.userSkills[i].months?.value
    );
    this.syncUserSkillsToFormArray();
  }

  onMonthsChange(event: any, i: number) {
    const value = event?.value ?? event;
    const label = event?.label ?? value?.toString();
    this.userSkills[i].months = { label, value };
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(
      this.userSkills[i].years?.value,
      this.userSkills[i].months?.value
    );
    this.syncUserSkillsToFormArray();
  }

  calculateYearsOfExpInMonths(years: number = 0, months: number = 0): number {
    return (years * 12) + months;
  }

  async saveNewSkill(label: string): Promise<any> {
    // Mock save - replace with actual API call
    return Promise.resolve({ label, value: label });
  }

  addSkills() {
    let skills: any = [];
    const index = this.userSkills.findIndex(
      (skill: any) =>
        skill.skillID === this.interviewerFormGroup.controls.userSkills.value
    );
    if (index !== -1) {
      this.userSkills[index].yearsOfExperience =
        this.calculateYearsOfExpInMonths(
          this.interviewerFormGroup.controls.yearsOfExperience.value,
          this.interviewerFormGroup.controls.monthsOfExperience.value
        );
    } else {
      skills = {
        userProfileID: 0,
        skillID: this.interviewerFormGroup.controls.userSkills.value,
        yearsOfExperience: this.calculateYearsOfExpInMonths(
          this.interviewerFormGroup.controls.yearsOfExperience.value,
          this.interviewerFormGroup.controls.monthsOfExperience.value
        ),
        modifiedBy: null,
        modifiedDate: null,
        isActive: true,
      };
      this.userSkills.push(skills);
    }
    this.interviewerFormGroup.controls.userSkills.reset();
    this.interviewerFormGroup.controls.yearsOfExperience.setValue(0);
    this.interviewerFormGroup.controls.monthsOfExperience.setValue(0);
  }

  onExperienceCityChange(event: any, i: number) {
    const selectedCity = this.getCitiesForExperience(i).find((c: any) => c.cityID === event.value?.cityID || c.cityID === event.value || c.cityID === event);
    this.experienceFormArray.at(i).patchValue({ cityID: selectedCity });
  }

  onLocationChange(locationId: any, index: number) {
    if (!locationId) {
      
      this.experienceFormArray.at(index).patchValue({
        countryID: '',
        stateID: '',
        cityID: ''
      });
      return;
    }
    const selectedLocation = this.formattedCity.find(loc => loc.id === locationId);
    
    if (!selectedLocation) {

      return;
    }

    // Extract city, state, and country from the location name
    const locationParts = selectedLocation.name.split('-');
    
    if (locationParts.length >= 3) {
      const cityName = locationParts[0].trim();
      const stateName = locationParts[1].trim();
      const countryName = locationParts[2].trim();


      // Find the corresponding IDs from masterData
      const country = this.masterData?.countries?.find((c: any) => c.countryName === countryName);
      const state = this.masterData?.states?.find((s: any) => s.stateName === stateName && s.countryID === country?.countryID);
      const city = this.masterData?.cities?.find((c: any) => c.cityName === cityName && c.stateID === state?.stateID);
      
      // Update the hidden fields
      this.experienceFormArray.at(index).patchValue({
        countryID: country?.countryID || '',
        stateID: state?.stateID || '',
        cityID: city?.cityID || ''
      });
      
    } else {
    }
  }

  createxperienceFormArray() {
    const defaultCountry = this.getCountriesForExperience()[0]?.countryID ?? '';
    const defaultState = (this.masterData?.states ?? []).find(
      (s: { stateID: number; countryID: number; stateName: string; stateCode: string }) => s.countryID === defaultCountry
    )?.stateID ?? '';
    const defaultCity = (this.masterData?.cities ?? []).find(
      (c: { cityID: number; stateID: number; cityName: string }) => c.stateID === defaultState
    )?.cityID ?? '';
    const defaultEmploymentType = this.employmentType[0] || null;
    return new FormGroup({
      userProfileID: new FormControl(this.loginData.userDetail.userProfileID, { nonNullable: true }),
      userEmploymentID: new FormControl(0),
      companyName: new FormControl('', { nonNullable: true }),
      IndustryID: new FormControl(1, { nonNullable: true }),
      jobDescription: new FormControl(''),
      locationID: new FormControl('', { nonNullable: true }),
      countryID: new FormControl(defaultCountry),
      stateID: new FormControl(defaultState),
      cityID: new FormControl(defaultCity),
      startDateMonth: new FormControl(''),
      startDateYear: new FormControl(''),
      endDateMonth: new FormControl(''),
      endDateYear: new FormControl(''),
      endDate: new FormControl(''),
      jobTitle: new FormControl('', { nonNullable: true }),
      employmentType: new FormControl(defaultEmploymentType),
      startDate: new FormControl('', { nonNullable: true }),
      isWorkingCurrently: new FormControl(true),
      noticePeriod: new FormControl(''),
      media: new FormControl(''),
      isBuyoutAvailable: new FormControl(false),
      containerName: new FormControl(null)
    });
  }

  private onChange: any = () => {};
  private onTouched: any = () => {};

  writeValue(value: any): void {
    this.selectedCountryName = value;
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  selectOption(option: any) {
    this.selectedCountryName = option?.value ?? option;
    this.onChange(option?.value ?? option);
    this.onTouched();
  }

  compareById = (a: any, b: any) => a && b && a.jobTypeID === b.jobTypeID;

  async submitAllDetails() {
    
    if (this.userSkills && this.keySkillsFormGroup && this.keySkillsFormArray) {
      while (this.keySkillsFormArray.length > 0) {
        this.keySkillsFormArray.removeAt(0);
      }
      this.userSkills.forEach(skill => {
        this.keySkillsFormArray.push(new FormGroup({
          skillID: new FormControl(skill.skillID), // No Validators.required
          userSkillID: new FormControl(skill.userSkillID || 0),
          userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
          yearsOfExperience: new FormControl(skill.years?.value || 0), // No Validators.required
          monthsOfExperience: new FormControl(skill.months?.value || 0),
          isPrimary: new FormControl(skill.primary || false),
        }));
      });
    }
    
    // Ensure basic details are submitted first and userProfileID is available
    try {
      await this.submitBasicDetails();
    } catch (error) {
      console.error('Failed to submit basic details in submitAllDetails:', error);
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to submit basic details. Please try again.',
        life: 3000
      });
      return;
    }
    
    this.keySkillsFormGroup.markAllAsTouched();
    this.experienceFormGroup.markAllAsTouched();
    this.interviewPreferanceFormGroup.markAllAsTouched();
    // Do not block submission if skills are missing or invalid
    if (this.experienceFormGroup.invalid || this.interviewPreferanceFormGroup.invalid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill in all required fields before submitting.',
        life: 3000
      });
      return;
    }
    this.loadingService.showLoading();
    try {
      // Prepare skills payload
      const transformSkills = (skills: any) => {
        return skills.map((skill: any) => ({
          skillID: skill.skillID,
          userSkillID: skill.userSkillID,
          userProfileID: skill.userProfileID,
          yearsOfExperience: (skill.yearsOfExperience * 12) + (typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : 0),
          monthsOfExperience: skill.monthsOfExperience,
          isPrimary: skill.isPrimary
        }));
      };
      // Only submit skills if present
      const skillsArray = this.keySkillsFormArray.value;
      const hasSkills = skillsArray.some((skill: any) => skill.skillID);
      if (hasSkills) {
        this.keySkillsFormArray.setValue(transformSkills(this.keySkillsFormArray.value));
      }
      
      // Transform employment data to match the InterviewerEmployments model exactly
      const employmentData = this.experienceFormArray.value.map((exp: any) => ({
        UserEmploymentID: exp.userEmploymentID || 0,
        CompanyName: exp.companyName || '',
        JobTitle: exp.jobTitle || '',
        EmploymentType: typeof exp.employmentType === 'object' ? exp.employmentType.label : exp.employmentType || '',
        CityID: (() => {
          const cityValue = exp.cityID || exp.locationID || null;
          return typeof cityValue === 'object' ? cityValue.id : cityValue;
        })(),
        IsWorkingCurrently: exp.isWorkingCurrently || false,
        StartDate: exp.startDate || new Date(),
        EndDate: exp.endDate || null,
        IndustryID: exp.IndustryID || 1,
        NoticePeriod: parseInt(exp.noticePeriod) || 0,
        IsBuyoutAvailable: exp.isBuyoutAvailable || false,
        JobDescription: exp.jobDescription || '',
        Media: exp.media || '',
        UserProfileID: this.loginData?.userDetail?.userProfileID || 0,
        ContainerName: exp.containerName || null
      }));
      
      
      // Debug CityID transformation
      employmentData.forEach((emp: any, index: number) => {
        console.log(`Employment ${index} - Original cityID:`, emp.CityID);
        console.log(`Employment ${index} - CityID type:`, typeof emp.CityID);
        if (typeof emp.CityID === 'object') {
          console.log(`Employment ${index} - CityID object:`, emp.CityID);
        }
      });
      
      await Promise.all([
        lastValueFrom(this.interviewerservice.interviewerEmploymentDetailsSubmit(employmentData)),
        lastValueFrom(this.interviewerservice.interviewerPreferanceDetailsSubmit({
          interviewPreferenceType: this.interviewPreferanceFormGroup.value.interviewPreferenceType?.value || this.interviewPreferanceFormGroup.value.interviewPreferenceType,
          hourlyRate: Number(this.interviewPreferanceFormGroup.value.hourlyRate),
          currency: this.interviewPreferanceFormGroup.value.currency?.value || this.interviewPreferanceFormGroup.value.currency,
          openToWork: true,
          userProfileID: this.loginData?.userDetail?.userProfileID || 0,
          userinterviewPreferenceID: 0
        }))
      ]);
      // Skills API is optional
      if (hasSkills) {
        await lastValueFrom(this.interviewerservice.interviewerSkillsDetailsSubmit([...this.keySkillsFormArray.value]));
      }
      this.toastService.add({
        severity: 'success',
        summary: 'Details Submitted',
        detail: 'All details have been successfully submitted.',
        life: 3000
      });
      // Always navigate to interviewer dashboard after submit
      this.router.navigate(['/interviewer/dashboard']);
      return;
    } catch (err) {
      this.toastService.add({
        severity: 'error',
        summary: 'Submission Error',
        detail: 'An error occurred while submitting details. Please try again.',
        life: 3000
      });
    } finally {
      this.loadingService.hideLoading();
    }
  }

  getCitiesForExperience(i: number) {
    const stateObj = this.experienceFormArray.at(i).get('stateID')?.value;
    const stateID = stateObj?.stateID ?? stateObj?.value ?? stateObj;
    const cities = (this.masterData?.cities ?? []).filter((c: any) => c.stateID === +stateID);
    return cities;
  }

  logCities(cities: any[], i: number) {
    return '';
  }
  onExperienceWorkingToggled(index: number) {
    const exp = this.experienceFormArray.at(index);
    const isWorking = exp.get('isWorkingCurrently')?.value;
    const noticePeriodControl = exp.get('noticePeriod');
    if (!noticePeriodControl) return;
    if (isWorking) {
      noticePeriodControl.setValidators([Validators.required]);
      noticePeriodControl.enable();
    } else {
      noticePeriodControl.clearValidators();
      noticePeriodControl.setValue(null);
      noticePeriodControl.disable();
    }
    noticePeriodControl.updateValueAndValidity();
  }
  async onNextOrSubmit() {
    if (this.activeSection === 1) {
      // ...validation logic...
      const countryDetail = this.selectedCountryDetail;
      const dialCode = countryDetail?.dial_code || '';
      if ((dialCode === '+1' || dialCode === '1') && !this.isPhoneVerified) {
        this.showOtpModal = true;
        this.cdr.detectChanges();
        setTimeout(() => this.otpComponent?.sendOtpOnOpen(), 0);
        this.toastService.add({
          severity: 'warn',
          summary: 'Verification Required',
          detail: 'Please verify your phone number via OTP before proceeding.',
          life: 3000
        });
        return;
      }
      // For India, bypass OTP
      try {
        await this.submitBasicDetails();
        // Only call submitInterviewPreferance after submitBasicDetails completes successfully
        this.submitInterviewPreferance();
        this.onNext();
      } catch (error) {
        // Handle error if submitBasicDetails fails
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to submit basic details. Please try again.',
          life: 3000
        });
      }
    } else if (this.activeSection === 2) {
      this.submitEmployments();
      this.onNext();
    } else if (this.activeSection === 3) {
      this.submitSkills();
    }
  }

  // Add this method to sync userSkills to keySkillsFormArray
  syncUserSkillsToFormArray() {
    // Clear the form array
    while (this.keySkillsFormArray.length > 0) {
      this.keySkillsFormArray.removeAt(0);
    }
    // Repopulate from userSkills
    this.userSkills.forEach(skill => {
      this.keySkillsFormArray.push(new FormGroup({
        skillID: new FormControl(skill.skillID, Validators.required),
        userSkillID: new FormControl(skill.userSkillID || 0),
        userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
        yearsOfExperience: new FormControl(skill.years?.value || 0, Validators.required),
        monthsOfExperience: new FormControl(skill.months?.value || 0),
        isPrimary: new FormControl(skill.primary || false),
      }));
    });
    // Mark as touched to update validity
    this.keySkillsFormArray.markAllAsTouched();
  }

  onPrimaryChange(i: number) {
    this.syncUserSkillsToFormArray();
  }

  // Helper method to check if the current section is valid
  isCurrentSectionValid(): boolean {
    switch (this.activeSection) {
      case 1:
        const basicFormsValid = !(this.interviewerFormGroup?.invalid || this.interviewPreferanceFormGroup?.invalid);
        const hourlyRateValid = this.interviewPreferanceFormGroup?.get('hourlyRate')?.value <= 250;
        return basicFormsValid && hourlyRateValid;
      case 2:
        return !this.experienceFormGroup?.invalid;
      case 3:
        return this.userSkills && this.userSkills.length > 0;
      default:
        return true;
    }
  }
  onHourlyRateInput(event: any): void {
    const input = event.target;
    let value = input.value;
  
    // Remove non-digit characters
    value = value.replace(/\D/g, '');
  
    // Limit to 3 digits
    if (value.length > 3) {
      value = value.substring(0, 3);
    }
  
    // Allow values above 250 but show error message
    const numValue = Number(value);
  
    input.value = numValue;
    // Update the form control explicitly
    this.interviewPreferanceFormGroup.get('hourlyRate')?.setValue(numValue);
  }


  // Handle OTP dialog close/verification
  async onOtpDialogClose(verified: boolean) {
    this.otpDialogVisible = false;
    if (verified) {
      this.otpVerified = true;
      try {
        await this.submitBasicDetails();
        // Only call submitInterviewPreferance after submitBasicDetails completes successfully
        this.submitInterviewPreferance();
        this.onNext();
      } catch (error) {
        // Handle error if submitBasicDetails fails
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to submit basic details after verification. Please try again.',
          life: 3000
        });
      }
    }
  }

  async onOtpModalClosed(event: boolean) {
    this.showOtpModal = false;
    if (event) {
      this.isPhoneVerified = true;
      setTimeout(() => {
        this.toastService.add({
          severity: 'success',
          summary: 'Phone Verified Successfully',
          detail: 'Your phone number has been successfully verified!',
          life: 4000,
          styleClass: 'resume-success-toast'
        });
      }, 100);
      try {
        await this.submitBasicDetails();
        if (!this.experienceFormGroup) {
          this.buildSecondPageData();
        }
      } catch (error) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to submit basic details after verification. Please try again.',
          life: 3000
        });
      }
    } else {
      // Optionally handle failure/cancel
    }
  }

  ngAfterViewChecked() {
    if (this.showOtpModal && !this.otpModalWasShown && this.otpComponent) {
      this.otpModalWasShown = true;
      setTimeout(() => {
        this.otpComponent?.sendOtpOnOpen();
      }, 0);
    } else if (!this.showOtpModal) {
      this.otpModalWasShown = false;
    }
  }
}