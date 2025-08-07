import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MenuItem, MessageService, PrimeNGConfig } from 'primeng/api';
import { Subscription, debounceTime, lastValueFrom, filter } from 'rxjs';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { IAppState } from '../../../core/store/core.state';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { ICity, IMasterData, ISkill, IState } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { CandidateSharedService } from '../../../shared/services/candidate.service';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { ActivatedRoute, Router, NavigationEnd } from '@angular/router';
import { Menu } from 'primeng/menu';
import { QuillEditorComponent } from 'ngx-quill';
import { CandidateService } from '../candidate.service';
import { CompanyService } from '../../company/services/company.service';
import { PaymentService } from '../../company/services/payment.service';
import { PostJobService } from '../../company/job-post/post-job.service';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { NewSkillUtilService } from '../../../shared/new-skill-util.service';
import { ChangeDetectorRef } from '@angular/core';
import { CountryService } from '../../company/services/country.service';
import { Location } from '@angular/common';
import { trigger, transition, style, animate, query, stagger, state } from '@angular/animations';
import { FormBuilder } from '@angular/forms';

@Component({
  selector: 'hb-candidate-details',
  templateUrl: './candidate-details.component.html',
  styleUrl: './candidate-details.component.scss',
  styles: [
    `
    :host ::ng-deep .custom-ms
        .p-multiselect-label {
        width: 100% !important;
    }
    :host ::ng-deep .languageAutoComplete.p-autocomplete.p-inputtext,textarea{
    padding : 0px 10px !important
}
    `
  ],
  animations: [
    trigger('fadeAnimation', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-in', style({ opacity: 1 }))
      ]),
      transition(':leave', [
        animate('200ms ease-out', style({ opacity: 0 }))
      ])
    ]),
    trigger('stepAnimation', [
      state('done', style({ opacity: 1, transform: 'translateY(0)' })),
      state('active', style({ opacity: 1, transform: 'translateY(0)' })),
      state('queue', style({ opacity: 0.25, transform: 'translateY(0)' })),
      state('future', style({ opacity: 0, height: 0, margin: 0, padding: 0, overflow: 'hidden' })),
      transition('* => *', [
        animate('1200ms cubic-bezier(0.4,0,0.2,1)')
      ])
    ])
  ]
})
export class CandidateDetailsComponent implements OnInit {

  @ViewChild('mymenu') mymenu!: Menu;
  @ViewChild('imageUpload') imageUpload!: ElementRef<HTMLInputElement>;

  @ViewChild(QuillEditorComponent) editorComponent!: QuillEditorComponent;

  @ViewChild('fileUpload')
  fileUpload: ElementRef<any> = new ElementRef<any>(document.createElement('div'));
  file: any
  inputFileName: string = '';
  searchTerm: string = '';
  dropdownOpen = false;
  currentIndex: number | null = null;
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;
  isOtpSuccess: boolean = false;
  maskValue: any = ''
  isVerified: string = ''
  autoFill: boolean = false;
  filledFormPopup: boolean = false;
  isParsedResumeFlow: boolean = false;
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



  masterData: IMasterData = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();
  items: MenuItem[] | undefined;
  todayDate = new Date()
  candidateFormGroup: any
  keySkillsFormGroup: any
  experienceFormGroup: any
  educationalQualificationFormGroup: any;
  verificationFromGroup: any
  faceProgressBar = 60
  idProgressBar = 60

  isMobileValid = false
  loginData: any
  states?: IState[] = [];
  cities: any[] = [];
  filter = true
  activeSection = 1

  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ]

  languages: any[] = []


  DegreeType: any[] = [
    { name: 'Bachelor', value: 'Bachelor' },
    { name: 'Masters', value: 'Masters' },
    { name: 'PHD', value: 'PHD' },
    { name: 'Diploma', value: 'Diploma' }
  ]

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

  careerBreakType: any[] = [
    { name: 'Medical Break', value: 'Medical Break' },
    { name: 'Educational Break', value: 'Educational Break' }
  ]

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

  IdType: any[] = [
    { name: 'Driving License', value: 'Driving License' },
    { name: 'Citizenship', value: 'Citizenship' },
    { name: 'Passport', value: 'Passport' },
    { name: 'Aadhar Card', value: 'Aadhar Card' },
  ]

  permitType: any[] = [
    { name: 'Work Permit', value: 'Work Permit' },
    { name: 'Permanent Residency', value: 'Permanent Residency' },
  ]

  gradingSystemList: any[] = [
    { gradingSystemName: 'Scale 10 Grading System', gradingSystemID: 1 },
    { gradingSystemName: 'Scale 4 Grading System', gradingSystemID: 2 },
    { gradingSystemName: '% Marks of 100 Maximun', gradingSystemID: 3 },
    { gradingSystemName: 'Course Requires a Pass', gradingSystemID: 4 },
  ]

  RefrenceVerificationFromGroup: any
  locationSuggestionList: any = []
  showSuggestionDropdown = false
  routeData: any
  transactionStatus: any
  paymentId: any;
  allowForIDVerification: any;
  hideManualEntry = false;
  noticeTypeData = [
    { label: 'Weeks', value: 'weeks' },
    { label: 'Months', value: 'months' }
  ];
  isFresher: boolean = false;
  changedCountryCode: string = '';

  countries: any[] = [];
  selectedCity: any = null;
  countryName: string = "";
  lastName: string = "";

  showResumeSuccess = false;
  showBasicDetailsSuccess = false;
  showExperienceSuccess = false;
  showSkillsSuccess = false;
  showOtpVerificationSuccess = false;

  // Add dropdown options for all countries, states, and cities
  stateOptions: any[] = [];
  cityOptions: any[] = [];

  showOtpModal = false;

  selectedCountryDetail: any = null;
  isPhoneVerified: boolean = false; // <-- Add this property
  verifiedPhoneNumber: string = ''; // Track the verified phone number
  verifiedCountryDetail: any = null; // Track the verified country details

  userSkills: any[] = [];
  experienceOptions = Array.from({ length: 99 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  monthOptions = Array.from({ length: 12 }, (_, i) => ({ label: i.toString(), value: i }));

  private animationTimer: any;

  selectedCountryID: number | null = null;
  private otpModalWasShown = false;
  private _buildSecondPageDataCallCount = 0;
  private _secondPageDataBuilt = false;

  filteredSkillOptions: any[] = [];

  // Add properties to preserve form data during navigation
  private preservedFormData: any = null;
  private isRestoringFormData: boolean = false;
  private isManuallySettingSection: boolean = false;
  private phonePickerFixed: boolean = false;

  constructor(private userService: UserService,
    private commonService: CommonService,
    private candidateservice: CandidateSharedService,
    private cs: CandidateService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private primengConfig: PrimeNGConfig,
    private router: Router,
    private companyService: CompanyService,
    private route: ActivatedRoute,
    // private otpVerificationService: OtpVerificationService,
    private paymentService: PaymentService,
    private jobPostService: PostJobService ,
    private newSkillUtilService: NewSkillUtilService,
    private cd: ChangeDetectorRef,
    private store: Store<IAppState>,
    private countryService: CountryService,
    private location: Location,
    private fb: FormBuilder) {
    this.items = [{
      label: 'Upload Document',
      icon: 'pi pi-fw pi-plus',
      command: () => {
        if (this.imageUpload) {
          this.imageUpload.nativeElement.click();
          if (this.mymenu) {
            let temp: any
            this.mymenu?.toggle(temp);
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
    this.keySkillsFormGroup = this.fb.group({
      keySkillData: this.fb.array([])
    });
  }
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForCareerBreak: any[] = []
  filteredFormatedCityForJobPreferance: any[] = []
  parserDetails: any;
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
  uploadedResume: any = null;
  parsingResume: boolean = false;
  parsingStep: number = 0;
  checkmarkStep: number = 0;

  resumeParsingCompleted = false;
  isFadingOut = false;

  ngOnInit() {
    // 🔐 BAIL EARLY IF ON DASHBOARD TO BREAK INFINITE LOOP
    if (this.router.url.includes('candidate-dashboard')) {
      return;
    }
    
    // Check if we have stored data and log it for debugging
    const storedLoginData = localStorage.getItem('loginData');
    if (storedLoginData) {
      const parsedData = JSON.parse(storedLoginData);
    }

    if (!this.checkLoginValid()) return;
    this.loginData = this.userService.getLoginData();
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData;
        
      if (!this.masterData.countries || this.masterData.countries.length === 0) {
        this.commonService.getMasterData().subscribe((data: IMasterData) => {
          this.masterData = data;

            // Only build first page data if we're in section 1
            if (this.activeSection === 1) {
          this.buildFristPageData();
            } else {
            }
        });
      } else {
          // Only build first page data if we're in section 1
          if (this.activeSection === 1) {
        this.buildFristPageData();
          } else {
          }
      }
      // this.employmentTypeOptions = masterData.jobTypes?.map(jt => ({ label: jt.jobTypeName, value: jt.jobTypeID })) || [];
    });

    // Defensive: always check for valid loginData and countryID
    const progress = JSON.parse(localStorage.getItem('registrationProgress') || '{}');
    const isFromSuccessfulSubmission = sessionStorage.getItem('fromSuccessfulSubmission') === 'true';

    // Check if we should redirect to dashboard
    const shouldRedirectToDashboard = progress.section3 && 
                                   (this.loginData?.isKYC || this.loginData?.userDetail?.userProfileID) && 
                                   !isFromSuccessfulSubmission && 
                                   this.activeSection !== 3;
    
    if (shouldRedirectToDashboard) {
      this.router.navigate(['/jobseeker/candidate-dashboard']);
      return;
    }
    
    // Clear the flag if it exists
    if (isFromSuccessfulSubmission) {
      sessionStorage.removeItem('fromSuccessfulSubmission');
    }
    this.primengConfig.ripple = true;
    this.loginData = this.userService.getLoginData();
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData;
      this.languages = this.masterData.languages;
      this.industry = masterData.industries;
      (this.masterData.cities || []).forEach((cityData: any) => {
        let stateTemp: any = (this.masterData.states || []).filter((stateData: any) => stateData.stateID == cityData.stateID);
        if (!stateTemp[0]) return; // Defensive
        let counterTemp: any = (this.masterData.countries || []).filter((countryData: any) => countryData.countryID == stateTemp[0].countryID);
        if (!counterTemp[0]) return; // Defensive
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, id: cityData.cityID, city: cityData.cityName });
      });
      this.countries = this.getCountries();
      const loginCountryID = this.loginData?.user?.countryID;
      const countryList = this.masterData.countries || [];
      const userCountry = countryList.find(
        c => c && c.countryID !== undefined && String(c.countryID) === String(loginCountryID)
      );
      this.countryName = userCountry ? userCountry.countryName : '';
      this.lastName = this.loginData?.user?.lastname || '';
      this.candidateFormGroup.patchValue({
        countryName: this.countryName,
        lastName: this.lastName
      });
      if (loginCountryID) {
        this.cities = this.getCitiesForCountry(loginCountryID);
      }
      const cityID = this.candidateFormGroup?.get('cityID')?.value;
      if (cityID) {
        this.selectedCity = this.cities.find(c => c.value === cityID);
      }
      const allowedCountries = ['Canada', 'India', 'United States'];
      const allCountries = (this.masterData.countries || []);
      // Set selectedCountry from countryOptions
      if (loginCountryID) {
        this.candidateFormGroup.get('countryID').setValue(loginCountryID);
      }
      const formCountryID = this.candidateFormGroup?.get('countryID')?.value;
      if (formCountryID) {
        this.setStates(formCountryID);
        const stateID = this.candidateFormGroup?.get('stateID')?.value;
        if (stateID) {
          this.setCities(stateID);
        }
      }
    });
    this.generateYears();

    this.route.queryParamMap.subscribe((e: any) => {
      this.transactionStatus = e.params.payment_status;
      this.paymentId = e.params.paymentid;
      if (this.transactionStatus == 'success') {
        let userDetailObject = { ...this.loginData }
        userDetailObject.isPaymentDoneForIDVerification = true;
        localStorage.setItem('loginData', JSON.stringify(userDetailObject))
        this.loginData = userDetailObject;
        this.handleSuccess()
      } else if (this.transactionStatus == 'error') {
        this.handleError()
      }
    })

    this.route.params.subscribe((params: any) => {
      
      // Defensive fix: Bypass section param due to successful submission flag
      if (sessionStorage.getItem('fromSuccessfulSubmission') === 'true') {
        return;
      }
      
      // Skip processing if we're manually setting the section
      if (this.isManuallySettingSection) {  
        this.isManuallySettingSection = false;
        return;
      }
      
      // CRITICAL: If we're in section 3, don't process any route changes that would move us away
      if (this.activeSection === 3) {
        // Only update URL if it's different, but don't trigger navigation
        if (params?.id && +params.id !== 3) {
          this.location.replaceState('/jobseeker/jobseeker-registration/3');
        }
        return;
      }
      
      if (params?.id) {
        const routeSection = +params.id;
        
        // Only update activeSection if it's not already set or if it's different
        if (!this.activeSection || this.activeSection !== routeSection) {
          this.activeSection = routeSection;
        } else {
        }
        
        if (this.activeSection == 1) {
          // Only build first page data if it doesn't exist
          if (!this.candidateFormGroup) {
          this.buildFristPageData();
          }
          this.cd.detectChanges();
        } else if (this.activeSection == 2) {
          // Only build second page data if it doesn't exist
          if (!this.experienceFormGroup) {
          this.buildSecondPageData();
          }
          // Defensive: always fill parsed data if present
          if (this.isParsedResumeFlow && this.parserDetails) {
            this.setPageTwoValuesFromParser(this.parserDetails);
          }
          this.watchFormStatusForParsedFlow();
          this.cd.detectChanges();
        } else if (this.activeSection == 3) {
          // Only build third page data if it doesn't exist
          if (!this.keySkillsFormGroup) {
          this.buildThirdPageData();
          }
          this.cd.detectChanges();
          if (this.parserDetails) {
          this.setPageThreeValuesFromParser(this.parserDetails);
          }
          // CRITICAL: Don't build first page data when in section 3
        }
      } else {
        }
      // REMOVED: The problematic else block that was causing redirects back to section 1
    });

    if (this.editorComponent?.quillEditor) {
      this.editorComponent.quillEditor.format('color', '#000000');
    }

    if (this.activeSection == 2) {
    }

    this.addressDropdown();

    this.countries = this.getCountries();
    const loginCountryID = this.candidateFormGroup?.get('countryID')?.value;
    if (loginCountryID) {
      this.cities = this.getCitiesForCountry(loginCountryID);
    }
    const cityID = this.candidateFormGroup?.get('cityID')?.value;
    if (cityID) {
      this.selectedCity = this.cities.find(c => c.value === cityID);
    }

    if (this.experienceFormGroup) {
      this.experienceFormGroup.statusChanges.subscribe((status: string) => {
        if (this.experienceFormArray && this.experienceFormArray.length > 0) {
        }
      });
    }

    this.filteredSkillOptions = this.skillOptions;

    this.router.events
      .pipe(filter((event: any) => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
      });

    this.testPhoneNumberParsing();
  }


  addressDropdown() {
    this.obs = this.candidateFormGroup?.controls['address']?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        if (this.currentSelectedLocation?.name === data) {

          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        if (!this.autoFill) {
          this.serachLocations(temp)
        } else {
          this.autoFill = false;
        }
      });
  }

  currentSelectedLocation: any

  async getPlaceDetails(data: any) {
    if (!this.checkLoginValid()) return;
    this.currentSelectedLocation = data
    this.candidateFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
    this.candidateFormGroup.get('stateID')?.setValue(null)
    this.candidateFormGroup.get('cityID')?.setValue(null)
    this.candidateFormGroup.get('postalCode')?.setValue(null)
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
          if (selectedCountryTemp[0].countryID != this.loginData?.user.countryID) {

            let originalCountry = countryListTemp.filter((daat: any) => {
              return daat.countryID == this.loginData?.user.countryID
            })
            this.candidateFormGroup.get('countryID').setValue(this.loginData?.user.countryID)
            this.candidateFormGroup.get('stateID')?.setValue(null)
            this.candidateFormGroup.get('cityID')?.setValue(null)
            this.candidateFormGroup.get('postalCode')?.setValue(null)

            this.toastService.add({
              severity: 'error',
              summary: 'Location',
              detail: `Please select address inside ${originalCountry[0].countryName}`,
              life: 3000
            });
            this.candidateFormGroup.get('address')?.setValue('')
            selectedCountryTemp[0].countryID = this.loginData?.user.countryID
            return
          }
          if (selectedCountryTemp.length > 0) {
            this.candidateFormGroup.get('countryID').setValue(selectedCountryTemp[0]?.countryID)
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
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }

  obs: Subscription = new Subscription


  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false
    }, 200)
  }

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
    }, 1500); // 1.5 second delay for fade out animation
  } 

  viewResume(event?: Event): void {
    // Prevent any default behavior that might cause page refresh
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
        
    if (!this.uploadedResume) {
      this.toastService.add({
        severity: 'error',
        summary: 'Resume not available',
        detail: 'No resume has been uploaded yet.',
        life: 3000
      });
      return;
    }
    
    if (this.uploadedResume instanceof File || this.uploadedResume instanceof Blob) {
      const url = URL.createObjectURL(this.uploadedResume);
      window.open(url, '_blank');
    } else if (typeof this.uploadedResume === 'string' && this.uploadedResume.trim() !== '') {
      // Use commonService.getFiles to fetch the file as a Blob and open it
      this.commonService.getFiles(this.uploadedResume).subscribe({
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
        }
      });
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Resume not available',
        detail: 'The resume file could not be found or is invalid.',
        life: 3000
      });
    }
  }

  removeResume(): void {
    // Defensive: Only clear resume, do not trigger logout or navigation
    this.uploadedResume = null;
    this.file = null;
    this.inputFileName = '';
    
    // ✅ CRITICAL FIX: Reset phone number parsing state when resume is removed
    // This ensures that when a new resume is uploaded, the phone number parsing starts fresh
    this.parserDetails = null;
    this.isParsedResumeFlow = false;
    this.selectedCountryDetail = null;
    this.changedCountryCode = '';
    this.isPhoneCanada = false;
    this.phonePickerFixed = false;
    
    // ✅ ENHANCED: Clear phone number, state, and city from form to force complete reset
    if (this.candidateFormGroup) {
      this.candidateFormGroup.get('phoneNumber')?.setValue('');
      this.candidateFormGroup.get('stateID')?.setValue('');
      this.candidateFormGroup.get('cityID')?.setValue('');
      
      // Mark as pristine and untouched to reset validation state
      this.candidateFormGroup.get('stateID')?.markAsPristine();
      this.candidateFormGroup.get('stateID')?.markAsUntouched();
      this.candidateFormGroup.get('cityID')?.markAsPristine();
      this.candidateFormGroup.get('cityID')?.markAsUntouched();
      
      // Trigger form value changes
      this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
      this.candidateFormGroup.get('cityID')?.updateValueAndValidity();
    }
    
    // Clear cities array and reset state/city options
    this.cities = [];
    this.cityOptions = [];
    this.stateOptions = []; // Also clear state options
    this.selectedCity = null;
    
    // Force the dropdowns to reset by temporarily setting options to empty
    const originalStateOptions = [...this.stateOptions];
    const originalCityOptions = [...this.cityOptions];
    
    // Clear options temporarily to force dropdown reset
    this.stateOptions = [];
    this.cityOptions = [];
    
    // Force change detection
    this.cd.detectChanges();
    
    // Restore options after a brief delay
    setTimeout(() => {
      this.stateOptions = originalStateOptions;
      this.cityOptions = originalCityOptions;
      this.cd.detectChanges();
    }, 50);
    
    // Force the form controls to be cleared again after restoring options
    setTimeout(() => {
      this.candidateFormGroup.get('stateID')?.setValue('');
      this.candidateFormGroup.get('cityID')?.setValue('');
      this.cd.detectChanges();
    }, 100);
    
    // Try a different approach: Force the dropdowns to reset by temporarily setting to a different value
    setTimeout(() => {
      // Temporarily set to a different value to force change detection
      this.candidateFormGroup.get('stateID')?.setValue('temp');
      this.candidateFormGroup.get('cityID')?.setValue('temp');
      this.cd.detectChanges();
      
      // Then immediately clear them
      setTimeout(() => {
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.cd.detectChanges();
      }, 10);
    }, 150);
    
    // Force immediate change detection
    this.cd.detectChanges();
    
    // Force another change detection after a small delay to ensure UI updates
    setTimeout(() => {
      this.cd.detectChanges();
    }, 100);
    
    // Clear any preserved form data related to resume parsing
    if (this.preservedFormData) {
      delete this.preservedFormData.phoneNumber;
      delete this.preservedFormData.countryCode;
      delete this.preservedFormData.selectedCountryDetail;
    }
    
    // Reset parsing flags
    this.isParsing = false;
    this.parsingResume = false;
    this.resumeParsingCompleted = false;
    this.currentParsingStep = 0;
    this.checkmarkStep = 0;
    
    this.cd.detectChanges();
    
  }

  goToSection(sectionNumber: number) {
    // Preserve form data before navigation
    this.preserveFormData();
    
    this.activeSection = sectionNumber;
    // Ensure experienceFormGroup is initialized for section 2
    if (sectionNumber === 2 && !this.experienceFormGroup) {
      this.buildSecondPageData();
    }
    // Ensure keySkillsFormGroup is initialized for section 3
    if (sectionNumber === 3 && !this.keySkillsFormGroup) {
      this.buildThirdPageData();
      // Only add a skill row if there are no skills and we're not in parsed resume flow
      if (this.userSkills.length === 0 && !this.isParsedResumeFlow) {
        this.addSkillsRow();
      }
    }
    // Update the URL without reloading the component
    this.location.replaceState(`/jobseeker/jobseeker-registration/${sectionNumber}`);
  }

  isCanada = false
  isPhoneCanada = false // Track if the phone number is specifically Canadian
  buildFristPageData() {
    if (!this.checkLoginValid()) return;
    
    // CRITICAL: Don't build first page data if we're in section 3
    if (this.activeSection === 3) {
      return;
    }
    
    // Only preserve form data if we're actually in section 1
    if (this.activeSection === 1) {
    this.preserveFormData();
    }
    
    // Ensure all required controls are present and match the template
    this.candidateFormGroup = new FormGroup({
      userID: new FormControl(this.loginData?.user.userID),
      userProfileID: new FormControl(0),
      detailID: new FormControl(0),
      firstName: new FormControl(this.loginData?.user?.firstName || '', { nonNullable: true, validators: [Validators.required] }),
      lastName: new FormControl(this.loginData?.user?.lastname || '', { nonNullable: true, validators: [Validators.required] }),
      email: new FormControl(this.loginData?.user?.email || '', { nonNullable: true, validators: [Validators.required, Validators.email] }),
      phoneNumber: new FormControl(this.loginData?.user?.phoneNumber || '', { nonNullable: true, validators: [Validators.required, Validators.minLength(10), Validators.maxLength(15)] }),
      countryID: new FormControl(this.loginData?.user?.countryID || '', { validators: [Validators.required] }),
      stateID: new FormControl('', { validators: [Validators.required] }),
      cityID: new FormControl('', { validators: [Validators.required] }),
      postalCode: new FormControl('', { validators: [Validators.minLength(5), Validators.maxLength(10)] }),
      overallExperience: new FormControl(''),
    });

    // Subscribe to stateID changes to debug the issue
    this.candidateFormGroup.get('stateID')?.valueChanges.subscribe((value: any) => {
      if (value && this.masterData?.cities) {
        this.setCities(value);
      }
    });

    // Initialize educational qualification form group for section 1
    this.buildEducationalQualificationFormGroup();

    // Restore preserved data if available and we're in section 1
    if (this.preservedFormData && this.activeSection === 1) {
      // Add a small delay to ensure the form is fully initialized
      setTimeout(() => {
        this.restoreFormData();
      }, 0);
    } else if (this.activeSection === 3) {
      return; // Exit early to prevent any interference
    } else {
      // Only set default values if no preserved data
    if (this.loginData?.user) {
      const currentPhone = this.candidateFormGroup.get('phoneNumber')?.value;
      this.candidateFormGroup.patchValue({
        firstName: this.loginData.user.firstName || '',
        lastName: this.loginData.user.lastname || '',
        email: this.loginData.user.email || '',
        phoneNumber: currentPhone || this.loginData.user.phoneNumber || '',
        countryID: this.loginData.user.countryID || '',
      });
    }

    // Patch from userDetail if available
    if (this.loginData?.userDetail) {
      const detail = this.loginData.userDetail;
      this.candidateFormGroup.patchValue({
        address: detail.address,
        cityID: detail.cityID,
        stateID: detail.stateID,
        postalCode: detail.postalCode,
        summary: detail.summary,
        overallExperience: detail.overallExperience,
        isFresher: detail.isFresher
      });
    }

    // Auto-fill phone number from login data
    if (this.loginData?.user?.mobile) {
      const mobileNumber = this.loginData.user.mobile;
      const phoneData = this.parsePhoneNumber(mobileNumber);
      if (phoneData) {
        this.candidateFormGroup.patchValue({
          phoneNumber: phoneData.number
        });
        this.defaultPhoneCountryCode = phoneData.countryCode;
        if (this.masterData?.countries) {
          const country = this.masterData.countries.find((c: any) => 
            c.isdCode && `+${c.isdCode}` === phoneData.countryCode
          );
          
          if (country) {
            this.selectedCountryDetail = {
              dial_code: phoneData.countryCode,
              countryName: country.countryName,
              name: country.countryName
            };
          } else {
            this.selectedCountryDetail = {
              dial_code: phoneData.countryCode,
              countryName: 'Unknown',
              name: 'Unknown'
            };
          }
        } else {
          setTimeout(() => {
            this.retryPhoneNumberAutoFill(mobileNumber);
          }, 1000);
        }
        setTimeout(() => {
          if (phoneData.countryCode === '+1') {
            const validatedData = this.validateNumberAgainstCountries(phoneData.number);
            if (validatedData && validatedData.preferredCountry) {
              this.forceUpdatePhonePicker(phoneData.countryCode, phoneData.number, validatedData.preferredCountry);
            } else {
              this.forceUpdatePhonePicker(phoneData.countryCode, phoneData.number);
            }
          } else {
            this.forceUpdatePhonePicker(phoneData.countryCode, phoneData.number);
          }
        }, 100);
      } else {
        const numberOnly = mobileNumber.replace(/[^0-9]/g, '');
        if (numberOnly.length >= 10) {
          const validatedPhoneData = this.validateNumberAgainstCountries(numberOnly);
          if (validatedPhoneData) {
            this.candidateFormGroup.patchValue({
              phoneNumber: validatedPhoneData.number
            });
            this.defaultPhoneCountryCode = validatedPhoneData.countryCode;
            if (this.masterData?.countries) {
              const country = this.masterData.countries.find((c: any) => 
                c.isdCode && `+${c.isdCode}` === validatedPhoneData.countryCode
              );
              
              if (country) {
                this.selectedCountryDetail = {
                  dial_code: validatedPhoneData.countryCode,
                  countryName: country.countryName,
                  name: country.countryName
                };
              }
            }

            setTimeout(() => {
              this.forceUpdatePhonePicker(validatedPhoneData.countryCode, validatedPhoneData.number, validatedPhoneData.preferredCountry);
            }, 100);
          }
        }
      }
    }

    const countryID = this.candidateFormGroup.value.countryID;
    if (countryID) {
      this.setStates(countryID);
      const stateID = this.candidateFormGroup.get('stateID')?.value;
      if (stateID) {
        this.setCities(stateID);
      }
      }

      // Initialize country code for phone picker based on user's country
      if (countryID && this.masterData?.countries) {
        const userCountry = this.masterData.countries.find((c: any) => c.countryID === countryID);
        if (userCountry && userCountry.isdCode) {
          this.defaultPhoneCountryCode = `+${userCountry.isdCode}`;
          // Also initialize selectedCountryDetail for phone verification
          this.initializePhoneCountryDetail(userCountry);
        }
      }
    }
  }

  // Helper method to initialize phone country detail
  private initializePhoneCountryDetail(country: any) {
    if (country) {
      this.selectedCountryDetail = {
        dial_code: `+${country.isdCode}`,
        countryName: country.countryName,
        name: country.countryName
      };
    }
  }

  // Helper to get the educational FormArray
  get EducationalQualificationArray() {
    return this.educationalQualificationFormGroup?.get('educationalArrayData') as FormArray;
  }

  addEducationalQualification() {
    const eduGroup = this.fb.group({
      school: [''],
      degreeID: [''],
      startDateYear: [''],
      endDateYear: ['']
    });
    this.EducationalQualificationArray.push(eduGroup);
  }

  removEducationalQualificationData(index: number) {
    this.EducationalQualificationArray.removeAt(index);
  }

  buildSecondPageData() {
    // Add counter to track calls
    if (!this._buildSecondPageDataCallCount) {
      this._buildSecondPageDataCallCount = 0;
    }
    this._buildSecondPageDataCallCount++;
    
    // Prevent infinite loop - if already built, skip
    if (this._secondPageDataBuilt && this.experienceFormGroup) {
      return;
    }
    
    ///////////////////////////////////////////// Employment Form Group  //////////////////////////////////////////////////////////
    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([this.createxperienceFormArray()])
    })
    // Ensure first experience's isWorkingCurrently is true and endDate is disabled
    const firstExp = (this.experienceFormGroup.get('experienceData') as FormArray).at(0);
    if (firstExp) {
      firstExp.get('isWorkingCurrently')?.setValue(true);
      firstExp.get('endDate')?.disable();
    }
    
    // Mark as built
    this._secondPageDataBuilt = true;
  }

  buildEducationalQualificationFormGroup() {
    this.educationalQualificationFormGroup = new FormGroup({
      educationalArrayData: new FormArray([this.createEducationalQualificationArray()])
    });
  }

  buildThirdPageData() {
    this.keySkillsFormGroup = this.fb.group({
      keySkillData: this.fb.array([], [Validators.required, Validators.minLength(1)])
    });
    
    // Initialize userSkills array if empty
    if (!this.userSkills || this.userSkills.length === 0) {
      this.userSkills = [];
    }
    // Do NOT add a skill row if userSkills already has skills
    // Only add a row if there are no skills and we're not in parsed resume flow
    if (this.keySkillsFormArray.length === 0 && this.userSkills.length === 0 && !this.isParsedResumeFlow) {
      this.addSkillsRow();
    }
    this.syncUserSkillsToFormArray();
  }

  watchFormStatusForParsedFlow() {
    if (!this.isParsedResumeFlow) return;
  
    const allGroups = [
      this.candidateFormGroup,
      this.keySkillsFormGroup,
      this.experienceFormGroup,
      this.educationalQualificationFormGroup
    ];
  
    allGroups.forEach(group => {
      // Add null check before accessing statusChanges
      if (group && group.statusChanges) {
      group.statusChanges.subscribe(() => {
        this.cd.detectChanges();
      });
      }
    });
  }

  ///////////// third page group list //////////////////////////////////////////////////////////



  ///////////////////////////////////////////// Key Skill Form Group functions //////////////////////////////////////////////////////////
  // get keySkillsFormArray() {
  //   return this.keySkillsFormGroup.get('keySkillData') as FormArray
  // }

  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      userSkillID: new FormControl(0),
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
      years: new FormControl<number | null>(null, { nonNullable: true, validators: [Validators.required] }),
      months: new FormControl(0),
      primary: new FormControl(true),
    })
  }

  addKeySkill() {
    this.keySkillsFormArray.push(this.createKeySkillFormArray())
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
  }


  get experienceFormArray() {
    return this.experienceFormGroup?.get('experienceData') as FormArray
  }

  // Custom validator for noticePeriod
  noticePeriodRequiredIfWorking(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const isWorking = group.get('isWorkingCurrently')?.value;
      const noticePeriod = group.get('noticePeriod')?.value;
      if (isWorking && (!noticePeriod || noticePeriod === '')) {
        return { noticePeriodRequired: true };
      }
      return null;
    };
  }

  createxperienceFormArray(includeNoticePeriod: boolean = true) {
    const userProfileID = this.loginData?.userDetail?.userProfileID || 0;
    const group = new FormGroup({
      userProfileID: new FormControl(userProfileID),
      userEmploymentID: new FormControl(0),
      companyName: new FormControl('', Validators.required),
      industryID: new FormControl(''),
      jobDescription: new FormControl(''),
      countryID: new FormControl(''),
      stateID: new FormControl(''),
      cityID: new FormControl(''),
      locationID: new FormControl(''),
      startDateMonth: new FormControl(''),
      startDateYear: new FormControl(''),
      endDateMonth: new FormControl(''),
      endDateYear: new FormControl(''),
      endDate: new FormControl({value: '', disabled: true}), // Disable by default
      jobTitle: new FormControl('', Validators.required),
      employmentType: new FormControl(''),
      startDate: new FormControl('', Validators.required),
      isWorkingCurrently: new FormControl(true),
      noticePeriod: new FormControl('', [Validators.pattern('^[0-9]+$'), Validators.max(200)]),
      noticeType: new FormControl('days'),
      media: new FormControl(''),
      userProjects: new FormArray([])
    }, { validators: includeNoticePeriod ? this.noticePeriodRequiredIfWorking() : null });
    
    // If notice period should not be included, remove the validator
    if (!includeNoticePeriod) {
      group.get('noticePeriod')?.clearValidators();
      group.get('noticePeriod')?.updateValueAndValidity();
    }
    
    return group;
  }

  // Method to create experience form for additional entries (without notice period)
  createAdditionalExperienceFormArray() {
    return this.createxperienceFormArray(false);
  }

  addexperience() {
    this.experienceFormArray.push(this.createAdditionalExperienceFormArray())
    // Enable End Date for additional experience entries
    this.experienceFormArray.controls[this.experienceFormArray.value.length - 1].get('endDate')?.enable()
  }

  onExperienceWorkingToggled(index: number) {
    const exp = this.experienceFormArray.at(index);
    const isWorking = exp.get('isWorkingCurrently')?.value;
    const noticePeriodControl = exp.get('noticePeriod');
    const endDateControl = exp.get('endDate');
    if (isWorking) {
      noticePeriodControl?.enable();
      if (!noticePeriodControl?.value) {
        noticePeriodControl?.setValue('');
      }
      endDateControl?.disable();
    } else {
      noticePeriodControl?.setValue(null);
      noticePeriodControl?.disable();
      endDateControl?.enable();
    }
    exp.updateValueAndValidity();
    this.experienceFormGroup.updateValueAndValidity();
  }

  removexperienceData(index: any) {
    this.experienceFormArray.removeAt(index)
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


  updateCandidateDetails(): void {
    this.activeSection++;
    if (this.activeSection === 3) {
      // Only initialize if not already filled
      if (!this.keySkillsFormGroup || this.keySkillsFormArray.length === 0) {
        this.populateSkillsFromParsedData();
      }
      // Always ensure at least one empty row
      if (this.keySkillsFormArray.length === 0) {
        this.addSkillsRow();
      }
    }
  }

  populateSkillsFromParsedData(): void {
    if (!this.keySkillsFormGroup) {
      this.keySkillsFormGroup = this.fb.group({
        keySkillData: this.fb.array([])
      });
    }
    const parsedSkills = this.parserDetails?.skills || [];
    const skillControls = parsedSkills.map((skill: any) => this.fb.group({
      skillID: [skill.skillID || null],
      skillName: [skill.skillName || ''],
      years: [skill.years || 0],
      months: [skill.months || 0]
    }));
    const formArray = this.fb.array(skillControls);
    this.keySkillsFormGroup.setControl('keySkillData', formArray);
  }

  get keySkillsFormArray(): FormArray {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray;
  }

  // Utility to clean payload: remove unused fields and convert empty strings to null
  cleanPayload(obj: any): any {
    if (Array.isArray(obj)) {
      return obj
        .map(this.cleanPayload.bind(this))
        .filter(item => item !== null);
    } else if (obj && typeof obj === 'object') {
      const cleaned: any = {};
      const allowedKeys = [
        'userEmploymentID',
        'userProfileID',
        'companyName',
        'jobTitle',
        'employmentType',
        'industryID',
        'jobDescription',
        'countryID',
        'stateID',
        'cityID',
        'locationID',
        'startDate',
        'endDate',
        'startDateMonth',
        'startDateYear',
        'endDateMonth',
        'endDateYear',
        'isWorkingCurrently',
        'noticePeriod',
        'noticeType',
        'media',
        'userProjects'
      ];
  
      for (const key of Object.keys(obj)) {
        if (!allowedKeys.includes(key)) continue;
  
        let value = obj[key];
  
        // Handle empty strings
        if (typeof value === 'string' && value.trim() === '') {
          value = null;
        }
  
        // Fix: Flatten employmentType object to just value
        if (key === 'employmentType' && value !== null && typeof value === 'object') {
          value = value.value ?? null;
        }
  
        // Convert noticePeriod to number
        if (key === 'noticePeriod' && value !== null) {
          value = Number(value);
          if (isNaN(value)) value = null;
        }
  
        // Format dates
        if ((key === 'startDate' || key === 'endDate') && value) {
          const dateObj = new Date(value);
          value = isNaN(dateObj.getTime()) ? null : dateObj.toISOString();
        }
  
        cleaned[key] = value;
      }
  
      // Filter out incomplete entries
      if (
        cleaned.hasOwnProperty('companyName') &&
        (!cleaned.companyName || !cleaned.jobTitle || !cleaned.startDate)
      ) {
        return null;
      }
  
      return cleaned;
    }
  
    return obj;
  }

  cleanEducationPayload(obj: any): any {
    if (Array.isArray(obj)) {
      const result = obj
        .map(this.cleanEducationPayload.bind(this))
        .filter(item => item !== null);
      return result;
    } else if (obj && typeof obj === 'object') {
      const cleaned: any = {};
      const allowedKeys = [
        'userEducationID',
        'userProfileID',
        'school',
        'degreeID',
        'fieldOfStudy',
        'startDate',
        'endDate',
        'startDateYear',
        'endDateYear',
        'gradingSystemID',
        'grade'
      ];
  
      for (const key of Object.keys(obj)) {
        if (!allowedKeys.includes(key)) continue;
  
        let value = obj[key];
  
        // Handle empty strings
        if (typeof value === 'string' && value.trim() === '') {
          value = null;
        }
  
        // Fix: Flatten degreeID object to just value
        if (key === 'degreeID' && value !== null && typeof value === 'object') {
          value = value.value ?? null;
        }
  
        // Convert IDs to numbers
        if ((key === 'degreeID' || key === 'gradingSystemID') && value !== null) {
          value = Number(value);
          if (isNaN(value)) value = null;
        }
  
        // Format dates
        if ((key === 'startDate' || key === 'endDate' || key === 'startDateYear' || key === 'endDateYear') && value) {
          const dateObj = new Date(value);
          value = isNaN(dateObj.getTime()) ? null : dateObj.toISOString();
        }
  
        cleaned[key] = value;
      }
  
      // Filter out incomplete entries - but be less strict
      if (
        cleaned.hasOwnProperty('school') &&
        (!cleaned.school || !cleaned.degreeID)
      ) {
        return null;
      }
  
      return cleaned;
    }
  
    return obj;
  }  

  submitKycForm(formObject: any) {
    this.candidateservice.candidateKycDetailsSubmit(formObject).subscribe({
      next: (response: any) => {
        this.toastService.add({
          severity: 'success',
          summary: 'KYC verification',
          detail: response?.message,
          life: 3000
        });
        let userDetailObject = { ...this.loginData, isKYC: true };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        this.cs.initializeVariables();
        this.router.navigateByUrl('/id-verification');
        this.loadingService.hideLoading();
      },
      error: (err: any) => {
        let error: any = sessionStorage.getItem('errorMassage');
        this.toastService.add({
          severity: 'error',
          summary: 'KYC verification error',
          detail: error,
          life: 3000
        });
        this.loadingService.hideLoading();
      }
    });
  }  

  markAllAsTouched(formGroup: FormGroup | FormArray): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markAllAsTouched(control);
      } else if (control instanceof FormArray) {
        this.markAllAsTouched(control);
      }
    });
  }

  onBackClick() {
    if (this.activeSection > 1) {
      // Preserve form data before navigation
      this.preserveFormData();
      
      const previousSection = this.activeSection - 1;
      
      // If going back to section 1, check if we need to maintain US/Canada phone verification
      if (previousSection === 1) {
        // Check if this is a US/Canada number and maintain verification status
        const phoneCountry = this.selectedCountryDetail;
        const phoneCountryCode = phoneCountry?.dial_code || '';
        const phoneCountryName = phoneCountry?.countryName?.toLowerCase() || '';
        const isUsaOrCanada = phoneCountryName === 'united states' || phoneCountryName === 'canada' || phoneCountryCode === '+1';
        
        if (isUsaOrCanada && this.isPhoneVerified) {
          console.log('[onBackClick] Maintaining phone verification status for US/Canada number');
        }
      }
      
      this.goToSection(previousSection);
    }
  }

  updateMobileValue(e: any) {
        if (e.countryCode === '+1' && e.countryDetail && e.countryDetail.name === 'India') {
      e.countryCode = '+91';
      e.countryName = 'India';
    }
    
    if (!e.validNumber)
      this.isVerified = '';
    
    if (!this.isRestoringFormData && !this.preservedFormData && !this.isParsedResumeFlow) {
      this.defaultPhoneCountryCode = e.countryCode; // Update the default country code
    }
    
    this.candidateFormGroup?.get('phoneNumber')?.setValue(e.number); // <-- use phoneNumber only
    this.isMobileValid = e.validNumber;
    
    // Handle country selection from phone picker
    this.handlePhoneCountrySelection(e);
    
    // Only reset phone verification if this is a user-initiated change, not form restoration
    // Check if we're currently restoring form data
    if (!this.isRestoringFormData && !this.preservedFormData) {
      const currentPhoneNumber = e.number;
      if (this.verifiedPhoneNumber && this.verifiedPhoneNumber !== currentPhoneNumber) {
        // Phone number changed, reset verification status
        this.isPhoneVerified = false;
        this.verifiedPhoneNumber = '';
      }
      
      // OTP VERIFICATION - TEMPORARILY DISABLED
      // Reset OTP component when phone number changes
      /*
      if (this.otpComponent) {
        this.otpComponent.resetOtpState();
        
        setTimeout(() => {
          if (this.showOtpModal) {
            this.otpComponent?.sendOtpOnOpen();
          }
        }, 100);
      }
      */
    }
    
  }

  // Method to handle phone country selection from phone picker
  private handlePhoneCountrySelection(e: any) {
    // Don't process phone country selection during form data restoration
    if (this.isRestoringFormData) {
      return;
    }
    
    // If we have a verified phone number and the country code matches, preserve the original country
    if (this.isPhoneVerified && this.verifiedPhoneNumber && e.number === this.verifiedPhoneNumber) {
      // Restore the verified country details
      if (this.verifiedCountryDetail) {
        this.selectedCountryDetail = { ...this.verifiedCountryDetail };
      }
      return;
    }
    
    // Store the full country detail for OTP modal
    // Only update if we have a proper country detail object, not just a string
    if (e.countryDetail && typeof e.countryDetail === 'object') {
      this.selectedCountryDetail = e.countryDetail;
    } else if (e.countryDetail && typeof e.countryDetail === 'string') {
      // If countryDetail is just a string (like '+1'), try to find the full country object
      const countryCode = e.countryDetail.replace('+', '');
      const foundCountry = this.masterData?.countries?.find((c: any) => c.isdCode === countryCode);
      if (foundCountry) {
        this.selectedCountryDetail = {
          dial_code: `+${foundCountry.isdCode}`,
          countryName: foundCountry.countryName,
          name: foundCountry.countryName
        };
      } else {
        // Fallback to the string if we can't find the country
        this.selectedCountryDetail = e.countryDetail;
      }
    }
    
    // Update changedCountryCode to match the phone picker selection
    if (e.countryCode && e.countryCode !== this.changedCountryCode) {
      this.changedCountryCode = e.countryCode;
    }
    
    // If we have countryName from the phone picker, use it to ensure correct country identification
    if (e.countryName && this.selectedCountryDetail) {
      // Update the country name in selectedCountryDetail to match the phone picker
      this.selectedCountryDetail.countryName = e.countryName;
      this.selectedCountryDetail.name = e.countryName;
    }
    

  }

  setStates(countryId: any): void {
    
    // Store current state and city values before updating
    const currentStateID = this.candidateFormGroup.get('stateID')?.value;
    const currentCityID = this.candidateFormGroup.get('cityID')?.value;
    
    // Debug: Check if masterData.states exists and has data
    if (!this.masterData?.states || this.masterData.states.length === 0) {
      return;
    }
    
    // Only filter states for the selected country, do not auto-select
    this.states = (this.masterData?.states || [])
      .filter((s: any) => s.countryID === Number(countryId))
      .sort((a: any, b: any) => a.stateName.localeCompare(b.stateName));
    

    // Update stateOptions for dropdown
    this.stateOptions = this.states.map((s: any) => ({ label: s.stateName, value: s.stateID }));
    
    
    // Check if current state is valid for the new country
    const isCurrentStateValid = this.states.some((s: any) => s.stateID === currentStateID);
    
    if (!isCurrentStateValid) {
      // Clear state and city selection only if current state is not valid for the new country
    this.candidateFormGroup.get('stateID')?.setValue('');
    this.cities = [];
      this.candidateFormGroup.get('cityID')?.setValue('');
    } else {
      // Current state is valid, preserve it and update cities
      this.setCities(currentStateID);
      
      // Check if current city is valid for the current state
      const isCurrentCityValid = this.cities.some((c: any) => c.cityID === currentCityID);
      if (!isCurrentCityValid) {
        // Clear city only if it's not valid for the current state
    this.candidateFormGroup.get('cityID')?.setValue('');
      }
    }
  }

  setCities(stateId: any): void {
    
    // Store current city value before updating
    const currentCityID = this.candidateFormGroup.get('cityID')?.value;
    
    // Debug: Check if masterData.cities exists and has data
    if (!this.masterData?.cities || this.masterData.cities.length === 0) {
      return;
    }
    
    // Debug: Check what cities exist for this state
    const citiesForState = this.masterData.cities.filter((c: any) => c.stateID === Number(stateId));
    
    // Only filter cities for the selected state, do not auto-select
    this.cities = citiesForState
      .sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
    
    
    // Update cityOptions for dropdown
    this.cityOptions = this.cities.map((c: any) => ({ label: c.cityName, value: c.cityID }));
    
    
    // Check if current city is valid for the new state
    const isCurrentCityValid = this.cities.some((c: any) => c.cityID === currentCityID);
    
    if (!isCurrentCityValid) {
      // Clear city selection only if current city is not valid for the new state
    this.candidateFormGroup.get('cityID')?.setValue('');
    }
  }

  onCountryChange(event: any) {
    
    // Handle custom dropdown selection - event is the full option object
    const selectedCountryID = event.value || event;
    
    // The form control value is already set by formControlName binding
    // Only clear state and city when country changes if NOT during resume parsing
    // This prevents clearing user-selected state/city when resume parsing sets the country
    if (!this.isParsedResumeFlow) {
      this.candidateFormGroup.get('stateID')?.setValue('');
      this.candidateFormGroup.get('cityID')?.setValue('');
    }
    
    // Update states based on the selected country
    this.setStates(selectedCountryID);
    
    // ✅ FIXED: Force phone picker update for specific countries
    if (selectedCountryID && this.masterData?.countries) {
      const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
      
      if (selectedCountry) {
        
        // Force phone picker country code update
        if (selectedCountry.countryName === 'India') {
          this.defaultPhoneCountryCode = '+91';
          this.selectedCountryDetail = {
            dial_code: '+91',
            countryName: 'India',
            name: 'India'
          };
          // Force phone picker update
          setTimeout(() => {
            this.forceUpdatePhonePicker('+91', this.candidateFormGroup?.get('phoneNumber')?.value || '');
          }, 100);
        } else if (selectedCountry.countryName === 'United States') {
          this.defaultPhoneCountryCode = '+1';
          this.selectedCountryDetail = {
            dial_code: '+1',
            countryName: 'United States',
            name: 'United States'
          };
          setTimeout(() => {
            this.forceUpdatePhonePicker('+1', this.candidateFormGroup?.get('phoneNumber')?.value || '');
          }, 100);
        } else if (selectedCountry.countryName === 'Canada') {
          this.defaultPhoneCountryCode = '+1';
          this.selectedCountryDetail = {
            dial_code: '+1',
            countryName: 'Canada',
            name: 'Canada'
          };
          setTimeout(() => {
            this.forceUpdatePhonePicker('+1', this.candidateFormGroup?.get('phoneNumber')?.value || '');
          }, 100);
        }
      }
    }
    
    // Only update phone country code if we're not currently restoring form data
    // and if the phone picker doesn't already have a verified country selected
    if (!this.isRestoringFormData && !this.preservedFormData && selectedCountryID && this.masterData?.countries) {
      // Don't sync phone country if it's already verified with a different country
      if (!this.isPhoneVerified || !this.selectedCountryDetail) {
        this.syncPhoneCountryWithDropdown(selectedCountryID);
        
        // ✅ ENHANCED: Update phone picker based on form context for better accuracy
        setTimeout(() => {
          this.updatePhonePickerFromFormContext();
        }, 100); // Small delay to ensure form values are updated
      }
    }
  }

  // Method to sync phone country with dropdown selection
  private syncPhoneCountryWithDropdown(countryID: number) {
    const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === countryID);
    if (selectedCountry && selectedCountry.isdCode) {
      const newCountryCode = `+${selectedCountry.isdCode}`;
      
      // Special handling for +1 dial code (US and Canada)
      if (newCountryCode === '+1') {
        // Check if the phone picker already has a verified +1 country
        if (this.selectedCountryDetail && 
            this.selectedCountryDetail.dial_code === '+1' && 
            this.isPhoneVerified) {
          
          // If phone is already verified with +1, check if it's the same country
          const currentCountryName = this.getSelectedCountryName();
          if (currentCountryName.toLowerCase() === selectedCountry.countryName.toLowerCase()) {
            return;
          }
          return;
        }
      }
      
      // Only update if the phone picker doesn't already have a different country
      // or if the phone is not verified (allowing user to change country)
      if (!this.selectedCountryDetail || 
          this.selectedCountryDetail.dial_code !== newCountryCode ||
          !this.isPhoneVerified) {
        
        this.defaultPhoneCountryCode = newCountryCode;
        
        this.selectedCountryDetail = {
          dial_code: newCountryCode,
          countryName: selectedCountry.countryName,
          name: selectedCountry.countryName
        };
        
        this.isPhoneVerified = false;
      }
    }
  }

  onStateChange(option: any) {
    
    let stateId: any = null;
    
    if (option && typeof option === 'object' && option.value) {
      stateId = option.value;
    } else if (option && (typeof option === 'number' || typeof option === 'string')) {
      stateId = option;
    } else if (option === null) {
      this.candidateFormGroup.get('stateID')?.setValue(null);
      this.candidateFormGroup.get('cityID')?.setValue(null);
      this.cities = [];
      this.cityOptions = [];
      this.selectedCity = null;
      return;
    }
    
    if (stateId) {
      this.candidateFormGroup.get('stateID')?.setValue(stateId);
      this.candidateFormGroup.get('stateID')?.markAsTouched();
      this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
      this.setCities(stateId);
      setTimeout(() => {
        this.setCities(stateId);
      }, 500);
    }
  }

  clearPostalCode() {
    this.candidateFormGroup?.get('postalCode')?.setValue('')
  }

  selectedItems: any[] | undefined;

  Languageitemss: any = ["Nepali", "English", "Spanish"];

  clearValue() {
    this.Languageitemss = null;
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

  generateYears() {
    const years = [];
    for (let year = 1990; year <= 2030; year++) {
      years.push({ name: year, value: year });
    }
    this.years = years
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

    const file: any = new File([blob], 'capturedDocument.png', { type: 'image/png' });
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
      this.mymenu?.toggle(temp);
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
    this.removeImageFromdCanves()
  }

  uploadedImage: string | ArrayBuffer | null = null;
  isImageUploaded: any = null
  actualUploadedImage: any = null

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
    
    // Clean up animation timer
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
  }

  skipVerification() {
    let userDetailObject =
    {
      ...this.loginData,
      isKYC: true,
      isActualKYC: false
    }
    userDetailObject.user.isIDVerified = true;
    localStorage.setItem('loginData', JSON.stringify(userDetailObject))
    this.loginData = userDetailObject;
    this.router.navigate(['/jobseeker/candidate-dashboard'])
  }

  verifyExperience(e: any, formGrading?: any, index?: any) {

    if (e.target.value.endsWith('.0')) {
      if (formGrading) {
        this.EducationalQualificationArray.controls[index].get('grade')?.setValue(e.target.value.split('.')[0])
      }
      else {

        this.candidateFormGroup.get('overallExperience')?.setValue(e.target.value.split('.')[0])
      }
    }
    else if (e.target.value.split('.')[1]?.endsWith('0')) {
      if (formGrading) {
        this.EducationalQualificationArray.controls[index].get('grade')?.setValue(Number(e.target.value).toFixed(1))
      }
      else {
        this.candidateFormGroup.get('overallExperience')?.setValue(Number(e.target.value).toFixed(1))
      }

    }
  }

  toggleFresher(e: any) {
    this.candidateFormGroup.get('overallExperience')?.setValue(null)
    if (e.checked) {
      this.candidateFormGroup.get('overallExperience').clearValidators();
      this.candidateFormGroup.get('overallExperience').updateValueAndValidity();
    } else {
      this.candidateFormGroup.get('overallExperience').setValidators([Validators.required]);
      this.candidateFormGroup.get('overallExperience').updateValueAndValidity();
    }
  }

  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
      formControl.updateValueAndValidity();
    }, 100)
  }

  getFilteredSkills(index: number) {
    const selectedSkills = this.keySkillsFormArray?.value?.map((skill: any) => skill?.skillID);
    const currentSkillID = this.keySkillsFormArray?.at(index)?.get('skillID')?.value;
    return this.masterData?.skills?.filter(skill => !selectedSkills?.includes(skill?.skillID) || skill?.skillID === currentSkillID);
  }

  onFileChange(pFileList: any) {
    this.inputFileName = pFileList[0].name;
    this.file = pFileList[0];
  }

  loadingResume = false;

  onFileUpload() {
    if (!this.file) return;
  
    const fileSize = this.file?.size;
    const mime = this.file?.type;
  
    // File size validation
    if (fileSize > 5 * 1024 * 1024) {
      this.toastService.add({ summary: 'Error', severity: 'error', detail: 'Resume file size should be less than 5MB.' });
      this.isParsing = false; // Stop animation if validation fails
      return;
    }
  
    // File type validation
    if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)) {
      this.toastService.add({ summary: 'Error', severity: 'error', detail: 'Only PDF, DOC, and DOCX files are allowed.' });
      this.isParsing = false; // Stop animation if validation fails
      return;
    }
  
    this.loadingResume = true;
    this.isParsedResumeFlow = true;
    // Don't restart animation - it's already running from onFileSelected
    this.currentParsingStep = 0;
  
    this.candidateservice.parseResume(this.file).subscribe({
        next: (res: any) => {
          this.parserDetails = res;
          this.loginData.userDetail = this.loginData.userDetail || {};
          this.loginData.userDetail.userProfileID = 0;
  
          // Initialize form groups first
          this.buildSecondPageData(); // This now includes educationalQualificationFormGroup initialization
          this.buildThirdPageData(); // Initialize keySkillsFormGroup
  
          this.setPageOneValuesFromParser(this.parserDetails);
          this.setPageTwoValuesFromParser(this.parserDetails);
          this.setPageThreeValuesFromParser(this.parserDetails); // Add this line to populate skills
          this.clearValidatorsForResumeParser();
          this.hideManualEntry = true;
  
          // Mark parsing as completed - this will trigger animation completion
          this.resumeParsingCompleted = true;
          this.filledFormPopup = true;
  
          // Call endParsingAnimation to show success toast after animation completes
          this.endParsingAnimation();
          this.loadingResume = false;
      },
      error: () => {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: this.userService.getErrorMassage() });
        this.loadingResume = false;
        this.isParsing = false;
        // Clear any existing timer on error
        if (this.animationTimer) {
          clearInterval(this.animationTimer);
        }
      }
    });
  }

  closeResumeSuccess() {
    this.showResumeSuccess = false;
  }

  closeBasicDetailsSuccess() {
    this.showBasicDetailsSuccess = false;
  }

  closeExperienceSuccess() {
    this.showExperienceSuccess = false;
  }

  closeSkillsSuccess() {
    this.showSkillsSuccess = false;
  }

  closeOtpVerificationSuccess() {
    this.showOtpVerificationSuccess = false;
  }

  fillAllPagesFromParser() {
    this.setPageOneValuesFromParser(this.parserDetails);
    this.setPageTwoValuesFromParser(this.parserDetails);
    this.setPageThreeValuesFromParser(this.parserDetails);
    
    this.ensureExperienceParsing();
    
    // ✅ ENHANCED: Ensure phone picker is properly updated after all parsing is complete
    setTimeout(() => {
      this.cd.detectChanges();
      
      // Reset the parsing flag after all parsing is complete
      this.isParsedResumeFlow = false;
      
      // ✅ NEW: Mark resume parsing as completed to end the animation
      this.resumeParsingCompleted = true;
    }, 500);
    }
  
  private ensureExperienceParsing() {
    if (!this.experienceFormGroup) {
      this.buildSecondPageData();
    }
    
    const expArray = this.experienceFormGroup?.get('experienceData') as FormArray;
    if (!expArray) {
      return;
    }
    
    // If no experience entries exist, create at least one empty entry
    if (expArray.length === 0) {
      const emptyExpForm = this.createxperienceFormArray(true);
      expArray.push(emptyExpForm);
    }
  }
  
  public forceExperienceParsing() {
    if (!this.parserDetails) {
      this.toastService.add({
        severity: 'warn',
        summary: 'No Resume Data',
        detail: 'No resume data available for experience parsing.',
        life: 3000
      });
      return;
    }
    
    // Force re-parse experience from resume
    this.setPageTwoValuesFromParser(this.parserDetails);
    this.ensureExperienceParsing();
    
    this.toastService.add({
      severity: 'success',
      summary: 'Experience Parsed',
      detail: 'Experience has been parsed from resume successfully.',
      life: 3000
    });
  }
  
  // ✅ NEW: Method to check if experience parsing is working correctly
  public debugExperienceParsing() {
    
    if (this.experienceFormGroup) {
      const expArray = this.experienceFormGroup.get('experienceData') as FormArray;
    }
  }

  setPageOneValuesFromParser(parsedResume: any) {
    const basic = this.parserDetails?.basicDetails;
    if (!basic) return;
    
    // Ensure educational qualification form group is initialized
    if (!this.educationalQualificationFormGroup) {
      this.buildEducationalQualificationFormGroup();
    }
    
    // 1. Country parsing and mapping
    const countryName = basic.countryName?.toLowerCase() || '';
    const country = this.masterData?.countries?.find((x: any) => x.countryName?.toLowerCase() === countryName);
    const countryID = country?.countryID ?? null;
    if (countryID) {
      this.selectedCountryID = countryID;
    }
    // 2. Avoid overwriting disabled fields if already filled
    if (!this.candidateFormGroup.get('firstName')?.value) {
      this.candidateFormGroup.get('firstName')?.setValue(basic.firstName ?? '');
    }
    if (!this.candidateFormGroup.get('lastName')?.value) {
      this.candidateFormGroup.get('lastName')?.setValue(basic.lastName ?? '');
    }
    if (!this.candidateFormGroup.get('email')?.value) {
      this.candidateFormGroup.get('email')?.setValue(basic.email ?? '');
    }
    // Always set countryID before phone number for correct validation
    if (countryID) {
      this.candidateFormGroup.get('countryID')?.setValue(countryID);
      // Trigger state and city updates for the new country
      this.setStates(countryID);
      
    }
    
      // Parse phone number from Mobile field with enhanced logic
  if (basic.Mobile) {
    const phoneNumber = basic.Mobile;
    
    this.isParsedResumeFlow = true;
      
      // Use the enhanced parsePhoneNumber method for consistent parsing
      const phoneData = this.parsePhoneNumber(phoneNumber);
      if (phoneData) {
        
        // ✅ ENHANCED: Always use validation logic for all country codes, not just +1
        const validatedData = this.validateNumberAgainstCountries(phoneData.number);
        if (validatedData) {
          
          this.candidateFormGroup.get('phoneNumber')?.setValue(validatedData.number);
          
          // Update the changed country code to force the phone picker to update
          this.changedCountryCode = validatedData.countryCode;
          
          // Update the selected country detail with the correct country
          if (this.masterData?.countries) {
            let country;
            
            // If we have a preferred country, try to find it first
            if (validatedData.preferredCountry) {
              country = this.masterData.countries.find((c: any) => 
                c.isdCode && `+${c.isdCode}` === validatedData.countryCode && 
                c.countryName === validatedData.preferredCountry
              );
            }
            
            // If preferred country not found, fall back to any country with matching ISD code
            if (!country) {
              country = this.masterData.countries.find((c: any) => 
                c.isdCode && `+${c.isdCode}` === validatedData.countryCode
              );
            }
            
            if (country) {
              this.selectedCountryDetail = {
                dial_code: validatedData.countryCode,
                countryName: country.countryName,
                name: country.countryName
              };
              
              // Set the isPhoneCanada flag based on the preferred country
              this.isPhoneCanada = validatedData.preferredCountry?.toLowerCase() === 'canada';
            }
          }
          
          // Force change detection
          this.cd.detectChanges();
          
          // ✅ ENHANCED: Use a more robust approach to update phone picker
          this.updatePhonePickerWithCountryCode(
            validatedData.countryCode, 
            validatedData.number, 
            validatedData.preferredCountry
          );
        } else {
          // Fallback to original parsed data
          this.updatePhonePickerWithCountryCode(phoneData.countryCode, phoneData.number);
        }
      } else {
        // If parsing fails, try to extract just the number and validate
        const numberOnly = phoneNumber.replace(/[^0-9]/g, '');
        
        if (numberOnly.length >= 10) {
          const validatedPhoneData = this.validateNumberAgainstCountries(numberOnly);
          if (validatedPhoneData) {
        
        // Set the phone number in the form
            this.candidateFormGroup.get('phoneNumber')?.setValue(validatedPhoneData.number);
            
            // Update the changed country code
            this.changedCountryCode = validatedPhoneData.countryCode;
            
            // Set the phone country code
            this.defaultPhoneCountryCode = validatedPhoneData.countryCode;
            
            // Force update the phone picker
            this.updatePhonePickerWithCountryCode(validatedPhoneData.countryCode, validatedPhoneData.number, validatedPhoneData.preferredCountry);
      } else {
            // Try to parse the original number again with different patterns
            const originalPhoneData = this.parsePhoneNumber(phoneNumber);
            if (originalPhoneData) {
              this.candidateFormGroup.get('phoneNumber')?.setValue(originalPhoneData.number);
              this.changedCountryCode = originalPhoneData.countryCode;
              
              this.updatePhonePickerWithCountryCode(originalPhoneData.countryCode, originalPhoneData.number);
            } else {
              // Final fallback: use the number as is without country code
              this.candidateFormGroup.get('phoneNumber')?.setValue(numberOnly);
              
              // Reset the parsing flag
              setTimeout(() => {
                this.isParsedResumeFlow = false;
              }, 300);
            }
          }
        } else {
          this.candidateFormGroup.get('phoneNumber')?.setValue(numberOnly);
          
          // Reset the parsing flag
          setTimeout(() => {
            this.isParsedResumeFlow = false;
          }, 300);
        }
      }
    } else if (basic.phoneNumber) {
      // Fallback to phoneNumber field if Mobile is not available
      const phoneData = this.parsePhoneNumber(String(basic.phoneNumber));
      if (phoneData) {
        this.candidateFormGroup.get('phoneNumber')?.setValue(phoneData.number);
        this.defaultPhoneCountryCode = phoneData.countryCode;
        
        // Apply the same enhanced logic for fallback
        if (phoneData.countryCode === '+1') {
          const validatedData = this.validateNumberAgainstCountries(phoneData.number);
          if (validatedData && validatedData.preferredCountry) {
            setTimeout(() => {
              this.forceUpdatePhonePicker(phoneData.countryCode, phoneData.number, validatedData.preferredCountry);
            }, 100);
          } else {
            setTimeout(() => {
              this.forceUpdatePhonePicker(phoneData.countryCode, phoneData.number);
            }, 100);
          }
        }
      } else {
      this.candidateFormGroup.get('phoneNumber')?.setValue(String(basic.phoneNumber));
    }
    }
    
    let stateID: any;
    let cityID: any;
    // Parse overallExperience from string like '15+ years' or use as number
    let overallExp = '';
    if (typeof basic.overallExperience === 'string') {
      const match = basic.overallExperience.match(/(\d+)(\.\d+)?/);
      if (match) {
        overallExp = match[0]; // always a string
      }
    } else if (typeof basic.overallExperience === 'number') {
      overallExp = basic.overallExperience.toString();
    }
      this.candidateFormGroup.patchValue({
      overallExperience: overallExp,
        isFresher: basic.isFresher ?? false,
        address: basic.streetAddress ?? '',
        postalCode: basic.postalCode ?? '',
        stateID: stateID ? String(stateID) : null,
      cityID: cityID ? String(cityID) : null
    });
    this.selectedCountryID = countryID;
    
    
    // Only mark fields as touched if we successfully found and set the values
    if (stateID) {
      this.candidateFormGroup.get('stateID')?.markAsTouched();
      this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
    } else {
      // If state not found, ensure it's not marked as touched to avoid error styling
      this.candidateFormGroup.get('stateID')?.markAsUntouched();
    }
    
    if (cityID) {
      this.candidateFormGroup.get('cityID')?.markAsTouched();
      this.candidateFormGroup.get('cityID')?.updateValueAndValidity();
    } else {
      // If city not found, ensure it's not marked as touched to avoid error styling
      this.candidateFormGroup.get('cityID')?.markAsUntouched();
    }
    
    // Force form validation update to ensure Next button is enabled
    this.candidateFormGroup.updateValueAndValidity();
    

    
    // Ensure UI is properly updated after clearing state/city
    setTimeout(() => {
      this.cd.detectChanges();
    }, 0);
    // 4. Update Skills Page from Parsed Resume
    if (this.parserDetails?.skills) {
      const matchedSkills = (this.parserDetails.skills || []).map((skill: any) => {
        const skillNameLower = (skill.skill ?? '').toLowerCase().trim();
        // Try to find a match in masterData.skills
        const matchedSkill = (this.masterData.skills || []).find(
          (s: any) => s.skillName.toLowerCase().trim() === skillNameLower
        );
        if (matchedSkill) {
          return {
            skillID: String(matchedSkill.skillID),
            years: Math.floor(skill.yearsOfExperience || 0),
            months: Math.round(((skill.yearsOfExperience || 0) % 1) * 12),
            primary: false
          };
        } else {
          // Handle unmatched skills: keep skillName for display, flag as unmatched
          return {
            skillID: '',
            skillName: skill.skill,
            years: Math.floor(skill.yearsOfExperience || 0),
            months: Math.round(((skill.yearsOfExperience || 0) % 1) * 12),
            primary: false,
            unmatched: true
          };
        }
      }).filter((x: any) => !!x);
      this.userSkills = matchedSkills.map((skill: any) => ({
        skillID: skill.skillID,
        skillName: skill.skillName,
        years: skill.years,
        months: skill.months,
        primary: skill.primary,
        unmatched: skill.unmatched
      }));
    }
    // When parsing education, set startDateYear and endDateYear only
    if (parsedResume.education && Array.isArray(parsedResume.education)) {
      const eduArray = parsedResume.education.map((edu: any) => {
        let startYearDate = null;
        let endYearDate = null;
        
        // Use startDateYear and endDateYear directly if available
        if (edu.startDateYear) {
          startYearDate = new Date(parseInt(edu.startDateYear), 0, 1); // Create Date object for year
        } else if (edu.startDate) {
          const match = edu.startDate.match(/\d{4}/);
          if (match) {
            startYearDate = new Date(parseInt(match[0]), 0, 1);
          }
        }
        
        if (edu.endDateYear) {
          endYearDate = new Date(parseInt(edu.endDateYear), 0, 1); // Create Date object for year
        } else if (edu.endDate) {
          const match = edu.endDate.match(/\d{4}/);
          if (match) {
            endYearDate = new Date(parseInt(match[0]), 0, 1);
        }
        }
        
        return {
          school: edu.institute || edu.school || '',
          degreeID: edu.degreeID || '',
          startDateYear: startYearDate,
          endDateYear: endYearDate
        };
      });
      // Set the form array
      const eduFormArray = this.fb.array(eduArray.map((e: any) => this.fb.group(e)));
      this.educationalQualificationFormGroup.setControl('educationalArrayData', eduFormArray);
    }
  }

  setPageTwoValuesFromParser(parsedResume: any) {
    
    // ✅ ENHANCED: Always ensure experience parsing runs
    const experienceData: any[] = this.parserDetails?.experience || [];
    
    // Ensure experienceFormGroup is initialized
    if (!this.experienceFormGroup) {
      this.buildSecondPageData();
    }
    
    const cityMap = new Map<string, any>();
    (this.masterData?.cities || []).forEach((c: any) => {
      const key = c.cityName.toLowerCase();
      cityMap.set(key, c.cityID);
    });
    
    const expArray = this.experienceFormGroup.get('experienceData') as FormArray;
    if (!expArray) {
      console.error('[setPageTwoValuesFromParser] Experience form array not found!');
      return;
    }
    
    // Clear existing experience entries
    expArray.clear();
    console.log('[setPageTwoValuesFromParser] Cleared existing experience entries');
    
    // ✅ ENHANCED: Always process experience data, even if empty
    if (experienceData.length === 0) {
      console.log('[setPageTwoValuesFromParser] No experience data found in resume, creating empty experience entry');
      // Create at least one empty experience entry if no data is found
      const emptyExpForm = this.createxperienceFormArray(true);
      expArray.push(emptyExpForm);
    } else {
            console.log('[setPageTwoValuesFromParser] Processing', experienceData.length, 'experience entries');
      for (const [i, exp] of experienceData.entries()) {
        console.log('[setPageTwoValuesFromParser] Processing experience entry', i + 1, ':', exp);
        
        // Use different form creation method based on whether it's the first experience or additional ones
        const expForm = i === 0 ? this.createxperienceFormArray(true) : this.createAdditionalExperienceFormArray();
        const cityID = exp?.city ? cityMap.get(exp.city.toLowerCase()) : null;
        let industryID = null;
        if (exp?.industry) {
          const industryName = exp.industry.toLowerCase().trim();
          const matchedIndustry = (this.masterData?.industries || []).find(
            (ind: any) => ind.industryName.toLowerCase().trim() === industryName
          );
          industryID = matchedIndustry?.industryID ?? null;
        }
        if (exp.noticePeriod && i === 0) {
          const [period, type] = exp.noticePeriod.split(' ');
          expForm.get('endDate')?.disable();
          expForm.patchValue({
            noticePeriod: period || '',
            noticeType: type?.toLowerCase() || ''
          });
        }
        let startDateMonth = '';
        let startDateYear = '';
        let endDateMonth = '';
        let endDateYear = '';
        if (exp?.startDate) {
          const start = new Date(exp.startDate);
          startDateMonth = (start.getMonth() + 1).toString();
          startDateYear = start.getFullYear().toString();
        }
        if (exp?.endDate) {
          const end = new Date(exp.endDate);
          endDateMonth = (end.getMonth() + 1).toString();
          endDateYear = end.getFullYear().toString();
        }
        // ✅ ENHANCED: Improved date validation for parsed resume data
        let validStartDate = '';
        
        // Validate and format start date
        if (exp?.startDate) {
          const startDate = new Date(exp.startDate);
          if (!isNaN(startDate.getTime()) && startDate.getTime() > 0) {
            validStartDate = startDate.toISOString().split('T')[0];
          }
        }
        
        expForm.patchValue({
          companyName: exp?.companyName ?? '',
          jobDescription: exp?.jobDescription ?? '',
          jobTitle: exp?.jobTitle ?? '',
          isWorkingCurrently: exp?.isWorkingCurrently ?? false,
          cityID: cityID ? String(cityID) : null,
          startDate: validStartDate,
          endDate: exp?.endDate && !isNaN(Date.parse(exp.endDate)) ? new Date(exp.endDate).toISOString().split('T')[0] : '',
          employmentType: exp?.employmentType ?? '',
          industryID: typeof industryID === 'number' ? String(industryID) : '',
          startDateMonth,
          startDateYear,
          endDateMonth,
          endDateYear,
        });
        // Enable/disable endDate based on isWorkingCurrently
        if (expForm.get('isWorkingCurrently')?.value) {
          expForm.get('endDate')?.disable();
        } else {
          expForm.get('endDate')?.enable();
        }
        
        // For additional experience entries (not the first one), always enable End Date
        if (i > 0) {
          expForm.get('endDate')?.enable();
        }
        const projArray = expForm.get('userProjects') as FormArray;
        projArray.clear();
        for (const proj of exp?.userProjects || []) {
          // Defensive: ensure skills is always an array
          let skills: any[] = [];
          if (Array.isArray(proj.skills)) {
            skills = proj.skills.filter((s: any) => !!s);
          } else if (typeof proj.skills === 'string' && proj.skills.trim() !== '') {
            skills = proj.skills.split(',').map((s: string) => s.trim()).filter((s: string) => !!s);
          }
        }
        expArray.push(expForm);
        console.log('[setPageTwoValuesFromParser] Added experience entry', i + 1, 'to form array');
      }
    }
    
    console.log('[setPageTwoValuesFromParser] Experience parsing completed. Total entries:', expArray.length);

    // --- Education parsing logic: update educationalQualificationFormGroup ---
    console.log('[setPageTwoValuesFromParser] Starting education parsing');
    const educationData: any[] = this.parserDetails?.education || [];
    console.log('[setPageTwoValuesFromParser] Education data from parser:', educationData);
    
    // Create degree mapping for quick lookup
    const degreeMap = new Map<string, any>();
    (this.masterData?.degrees || []).forEach((d: any) => {
      const key = d.degreeName.toLowerCase().replace(/['']/g, '');
      degreeMap.set(key, d);
    });
    
    // Ensure educationalQualificationFormGroup is initialized
    if (!this.educationalQualificationFormGroup) {
      this.buildEducationalQualificationFormGroup();
    }
    
    // Get the education form array
    const eduArray = this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray;
    if (eduArray) {
      eduArray.clear();
      console.log('[setPageTwoValuesFromParser] Cleared existing education entries');
    } else {
      console.warn('[setPageTwoValuesFromParser] educationalArrayData FormArray is null, skipping education parsing');
      return;
    }
    
    // Process each education entry from the parser
    for (const edu of educationData) {
      console.log('[setPageTwoValuesFromParser] Processing education entry:', edu);
      
      const eduForm = this.createEducationalQualificationArray();
      
      // Match degree from parser
      const parsedDegreeName = (edu?.degree || '').toLowerCase().trim();
      const matchedDegree = degreeMap.get(parsedDegreeName);
      
      console.log('[setPageTwoValuesFromParser] Degree matching:', {
        parsed: parsedDegreeName,
        matched: matchedDegree?.degreeName || 'No match found'
      });

      // Parse start date
      let startYearDate = null;
      if (edu?.startDate) {
        const match = String(edu.startDate).match(/\d{4}/);
        if (match) {
          startYearDate = new Date(parseInt(match[0]), 0, 1);
          console.log('[setPageTwoValuesFromParser] Parsed start date:', startYearDate);
        }
      }
  
      // Parse end date
      let endYearDate = null;
      if (edu?.endDate) {
        const match = String(edu.endDate).match(/\d{4}/);
        if (match) {
          endYearDate = new Date(parseInt(match[0]), 0, 1);
          console.log('[setPageTwoValuesFromParser] Parsed end date:', endYearDate);
        }
      }
  
      // Set form values
      eduForm.patchValue({
        school: edu?.institute ?? edu?.school ?? '',
        degreeID: matchedDegree?.degreeID ?? null,
        startDateYear: startYearDate,
        endDateYear: endYearDate,
      });
      
      console.log('[setPageTwoValuesFromParser] Set education form values:', {
        school: edu?.institute ?? edu?.school ?? '',
        degreeID: matchedDegree?.degreeID ?? null,
        startDateYear: startYearDate,
        endDateYear: endYearDate
      });
      
      eduArray.push(eduForm);
    }
    
    console.log('[setPageTwoValuesFromParser] Education parsing completed. Total entries:', eduArray.length);
    this.cd.detectChanges();
  }

  setPageThreeValuesFromParser(parsedResume: any) {
    const skills = this.parserDetails?.skills || [];
    
    console.log('Parsed skills from resume:', skills);
    console.log('Master data skills available:', this.masterData?.skills?.length || 0);
    
    // Check if master data is available
    if (!this.masterData?.skills || this.masterData.skills.length === 0) {
      // Wait for master data to be loaded
      setTimeout(() => {
        this.setPageThreeValuesFromParser(parsedResume);
      }, 1000);
      return;
    }
    
    // Clear existing userSkills array
    this.userSkills = [];
    
    // Create a more flexible map for skill matching
    const skillMap = new Map();
    const masterSkills = this.masterData?.skills || [];
    
    // Create multiple variations for each skill for better matching
    masterSkills.forEach((skill: any) => {
      const skillName = skill.skillName.toLowerCase().trim();
      skillMap.set(skillName, skill.skillID);
      
      // Also add variations (remove special characters, split by spaces, etc.)
      const cleanName = skillName.replace(/[^a-z0-9\s]/g, ' ').trim();
      skillMap.set(cleanName, skill.skillID);
      
      // Add individual words
      const words = skillName.split(/\s+/);
      words.forEach((word: string) => {
        if (word.length > 2) { // Only add words with more than 2 characters
          skillMap.set(word, skill.skillID);
        }
      });
    });
    
    console.log('Skill map created with', skillMap.size, 'entries');
    
    const uniqueIDs = new Set<number>();
    const addedSkills: any[] = [];
    
    for (const skillObj of skills) {
      const parsedSkillName = (skillObj.skill ?? '').toLowerCase().trim();
      console.log('Processing parsed skill:', parsedSkillName);
      
      // Try multiple matching strategies
      let skillID: number | null = null;
      let matchedSkillName = '';
      
      // Strategy 1: Exact match
      skillID = skillMap.get(parsedSkillName);
      if (skillID) {
        matchedSkillName = parsedSkillName;
        console.log('Exact match found for:', parsedSkillName);
      }
      
      // Strategy 2: Clean match (remove special characters)
      if (!skillID) {
        const cleanParsedName = parsedSkillName.replace(/[^a-z0-9\s]/g, ' ').trim();
        skillID = skillMap.get(cleanParsedName);
        if (skillID) {
          matchedSkillName = cleanParsedName;
          console.log('Clean match found for:', cleanParsedName);
        }
      }
      
      // Strategy 3: Partial match (check if parsed skill contains any master skill)
      if (!skillID) {
        for (const [mapSkillName, mapSkillID] of skillMap.entries()) {
          if (parsedSkillName.includes(mapSkillName) || mapSkillName.includes(parsedSkillName)) {
            skillID = mapSkillID;
            matchedSkillName = mapSkillName;
            console.log('Partial match found:', parsedSkillName, '->', mapSkillName);
            break;
          }
        }
      }
      
      // Strategy 4: Word-based matching
      if (!skillID) {
        const parsedWords = parsedSkillName.split(/\s+/);
        for (const word of parsedWords) {
          if (word.length > 2 && skillMap.has(word)) {
            skillID = skillMap.get(word);
            matchedSkillName = word;
            console.log('Word match found:', word);
            break;
          }
        }
      }
      
      if (!skillID || uniqueIDs.has(skillID)) {
        console.log('Skipping skill:', parsedSkillName, '- no match or duplicate');
        continue;
      }
      
      uniqueIDs.add(skillID);
      
      // Parse experience from the skill object
      const expStr = skillObj.yearsOfExperience?.toString() ?? '0';
      const [yPart, mPart] = expStr.split('.');
      const years = parseInt(yPart, 10) || 0;
      const months = mPart ? parseInt(mPart.charAt(0), 10) : 0;
      
      // Find the skill object from master data to get the proper format
      const skillFromMaster = this.masterData?.skills?.find((s: any) => s.skillID === skillID);
      
      if (skillFromMaster) {
        // Add to userSkills array with proper format
        this.userSkills.push({
          skillID: { label: skillFromMaster.skillName, value: skillFromMaster.skillID },
          years: years,
          months: months,
          yearsOfExperience: (years * 12) + months,
          primary: true
        });
        
        addedSkills.push({ original: parsedSkillName, matched: skillFromMaster.skillName, skillID });
      }
    }
    
    console.log('Added skills to userSkills:', addedSkills);
    console.log('Final userSkills length:', this.userSkills.length);
    console.log('Final userSkills value:', this.userSkills);
    
    // Ensure at least one skill row exists
    if (this.userSkills.length === 0) {
      this.addSkillsRow();
    }
    
    // Update filtered skill options to include master data skills
    this.updateFilteredSkillOptions();
    
    // Sync userSkills to form array
    this.syncUserSkillsToFormArray();
    
    // Force change detection
    this.cd.detectChanges();
  }

  // Debug method to test skills parsing
  public debugSkillsParsing() {
    console.log('=== DEBUG SKILLS PARSING ===');
    console.log('Parser details:', this.parserDetails);
    console.log('Master data skills:', this.masterData?.skills);
    console.log('Key skills form group:', this.keySkillsFormGroup);
    console.log('Key skills array:', this.keySkillArray);
    console.log('Key skills array value:', this.keySkillArray?.value);
    
    if (this.parserDetails?.skills) {
      this.setPageThreeValuesFromParser(this.parserDetails);
    } else {
      console.log('No parser details available');
    }
  }

  private updateFilteredSkillOptions() {
    // Initialize with master data skills
    this.filteredSkillOptions = (this.masterData?.skills || []).map((skill: any) => ({
      label: skill.skillName,
      value: skill.skillID,
      isCustom: false
    }));
  }

  accept: any;
  removeFile() {
    this.inputFileName = '';
    this.file = null;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input?.files && input.files.length > 0) {
      this.file = input.files[0];
      this.uploadedResume = this.file;
      
      // Prevent multiple animations from running
      if (this.isParsing) {
        // Reset the input to prevent multiple triggers
        input.value = '';
        return;
      }
      
      // ✅ CRITICAL FIX: Reset phone number parsing state for new resume upload
      // This ensures that each new resume upload starts with a clean slate
      this.parserDetails = null;
      this.isParsedResumeFlow = false;
      this.selectedCountryDetail = null;
      this.changedCountryCode = '';
      this.isPhoneCanada = false;
      this.phonePickerFixed = false;
      
      // ✅ ENHANCED: Clear phone number, state, and city from form to force complete reset
      if (this.candidateFormGroup) {
        this.candidateFormGroup.get('phoneNumber')?.setValue('');
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        
        // Mark as pristine and untouched to reset validation state
        this.candidateFormGroup.get('stateID')?.markAsPristine();
        this.candidateFormGroup.get('stateID')?.markAsUntouched();
        this.candidateFormGroup.get('cityID')?.markAsPristine();
        this.candidateFormGroup.get('cityID')?.markAsUntouched();
        
        // Trigger form value changes
        this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
        this.candidateFormGroup.get('cityID')?.updateValueAndValidity();
      }
      
      // Clear cities array and reset state/city options
      this.cities = [];
      this.cityOptions = [];
      this.stateOptions = []; // Also clear state options
      this.selectedCity = null;
      
      // Force the dropdowns to reset by temporarily setting options to empty
      const originalStateOptions = [...this.stateOptions];
      const originalCityOptions = [...this.cityOptions];
      
      // Clear options temporarily to force dropdown reset
      this.stateOptions = [];
      this.cityOptions = [];
      
      // Force change detection
      this.cd.detectChanges();
      
      // Restore options after a brief delay
      setTimeout(() => {
        this.stateOptions = originalStateOptions;
        this.cityOptions = originalCityOptions;
        this.cd.detectChanges();
        console.log('[onFileSelected] Restored state/city options after clearing');
      }, 50);
      
      // Force the form controls to be cleared again after restoring options
      setTimeout(() => {
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.cd.detectChanges();
        console.log('[onFileSelected] Re-cleared form controls after restoring options');
      }, 100);
      
      // Try a different approach: Force the dropdowns to reset by temporarily setting to a different value
      setTimeout(() => {
        // Temporarily set to a different value to force change detection
        this.candidateFormGroup.get('stateID')?.setValue('temp');
        this.candidateFormGroup.get('cityID')?.setValue('temp');
        this.cd.detectChanges();
        
        // Then immediately clear them
        setTimeout(() => {
          this.candidateFormGroup.get('stateID')?.setValue('');
          this.candidateFormGroup.get('cityID')?.setValue('');
          this.cd.detectChanges();
          console.log('[onFileSelected] Force reset by temp value then clear');
        }, 10);
      }, 150);
      
      // Additional approach: Force a complete form reset
      setTimeout(() => {
        // Force the form to recognize the changes
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.cd.detectChanges();
        console.log('[onFileSelected] Final form reset after restoring options');
      }, 100);
      
      // Try a more aggressive approach: Force the dropdowns to reset completely
      setTimeout(() => {
        // Clear form controls again
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        
        // Force change detection multiple times
        this.cd.detectChanges();
        setTimeout(() => this.cd.detectChanges(), 10);
        setTimeout(() => this.cd.detectChanges(), 20);
        
        console.log('[onFileSelected] Aggressive form reset completed');
      }, 150);
      
      // Force immediate change detection
      this.cd.detectChanges();
      
      // Force another change detection after a small delay to ensure UI updates
      setTimeout(() => {
        this.cd.detectChanges();
        console.log('[onFileSelected] Second change detection after clearing state/city');
      }, 100);
      
      // Force change detection to ensure UI updates
      this.cd.detectChanges();
      
      // Debug: Log the clearing operation
      console.log('[onFileSelected] Cleared state and city fields:', {
        stateID: this.candidateFormGroup?.get('stateID')?.value,
        cityID: this.candidateFormGroup?.get('cityID')?.value,
        stateOptionsLength: this.stateOptions.length,
        cityOptionsLength: this.cityOptions.length,
        selectedStateOption: this.selectedStateOption,
        selectedCityOption: this.selectedCityOption
      });
      
      // Add a small delay to ensure the clearing is properly applied
      setTimeout(() => {
        this.cd.detectChanges();
        console.log('[onFileSelected] After delay - state and city fields:', {
          stateID: this.candidateFormGroup?.get('stateID')?.value,
          cityID: this.candidateFormGroup?.get('cityID')?.value,
          selectedStateOption: this.selectedStateOption,
          selectedCityOption: this.selectedCityOption
        });
      }, 100);
      
      // ✅ ENHANCED: Force change detection to ensure UI updates
      this.cd.detectChanges();
      
      console.log('[onFileSelected] Phone number, state, and city parsing state reset for new resume upload');
      
      // Start the parsing animation immediately
      this.startParsingAnimation();
      
      // Start the actual file upload process immediately (don't wait for animation)
      this.onFileUpload();
    }
  }
  
  simulateParsingSteps(callback: () => void): void {
    const stepDuration = 1200; // ms per step
    const stepCount = this.parsingSteps.length;
  
    const interval = setInterval(() => {
      this.currentParsingStep++;
      if (this.currentParsingStep >= stepCount) {
        clearInterval(interval);
        callback();
      }
    }, stepDuration);
  }

  handleSuccess() {
    this.loadingService.hideLoading();
}

  handleError() {
    // Placeholder: implement as needed
    this.loadingService.hideLoading();
  }

  clearValidatorsForResumeParser() {
    // Placeholder: implement as needed
  }

  onMobileVerified(status: boolean): void {
    this.isPhoneVerified = status;
    if (status) {
      // Store the current phone number as verified
      const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
      this.verifiedPhoneNumber = currentPhoneNumber;
      console.log('[onMobileVerified] Phone verified, stored number:', this.verifiedPhoneNumber);
    } else {
      // Clear verified phone number if verification failed
      this.verifiedPhoneNumber = '';
    }
  }

  isBasicDetailsInvalid(): boolean {
    // Debug form validation state
    console.log('[isBasicDetailsInvalid] Form validation check:', {
      formValid: this.candidateFormGroup.valid,
      formErrors: this.getFormErrors(this.candidateFormGroup),
      stateID: this.candidateFormGroup.get('stateID')?.value,
      cityID: this.candidateFormGroup.get('cityID')?.value,
      firstName: this.candidateFormGroup.get('firstName')?.value,
      lastName: this.candidateFormGroup.get('lastName')?.value,
      email: this.candidateFormGroup.get('email')?.value,
      phoneNumber: this.candidateFormGroup.get('phoneNumber')?.value,
      countryID: this.candidateFormGroup.get('countryID')?.value
    });
    return !this.candidateFormGroup.valid;
  }

  onNext() {
    console.log('[onNext] Called with activeSection:', this.activeSection);
    if (this.activeSection === 1) {
      console.log('[onNext] Section 1: Start');
      
      // Force validation on all form controls
      this.markAllAsTouched(this.candidateFormGroup);
      
      // Validate only required fields for section 1 (First Name, Last Name, Email, Phone Number, Country, State, City)
      const requiredFields = [
        'firstName', 'lastName', 'email', 'phoneNumber', 'countryID', 'stateID', 'cityID'
      ];
      const validation = this.validateRequiredFields(this.candidateFormGroup, requiredFields);
      if (!validation.isValid) {
        console.log('[onNext] Section 1: Validation failed', {
          formValue: this.candidateFormGroup.value,
          missingFields: validation.missingFields,
          formErrors: this.getFormErrors(this.candidateFormGroup)
        });
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please fill all required fields before proceeding.',
          life: 4000
        });
        return;
      }

      // Check if phone verification is required (for US/Canada)
      // Use selectedCountryDetail which contains the phone country info
      const phoneCountry = this.selectedCountryDetail;
      const phoneCountryCode = phoneCountry?.dial_code || '';
      const phoneCountryName = phoneCountry?.countryName?.toLowerCase() || '';
      const isUsaOrCanada = phoneCountryName === 'united states' || phoneCountryName === 'canada' || phoneCountryCode === '+1';
      
      console.log('[onNext] Phone verification check:', {
        phoneCountry,
        phoneCountryCode,
        phoneCountryName,
        isUsaOrCanada,
        isPhoneVerified: this.isPhoneVerified,
        selectedCountryDetail: this.selectedCountryDetail,
        changedCountryCode: this.changedCountryCode,
        defaultPhoneCountryCode: this.defaultPhoneCountryCode
      });
      
      if (isUsaOrCanada) {
        const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
        const phoneNumberChanged = this.verifiedPhoneNumber && this.verifiedPhoneNumber !== currentPhoneNumber;
        
        console.log('[onNext] Phone verification check:', {
          currentPhoneNumber,
          verifiedPhoneNumber: this.verifiedPhoneNumber,
          phoneNumberChanged,
          isPhoneVerified: this.isPhoneVerified
        });
        
        if (!this.isPhoneVerified || phoneNumberChanged) {
          console.log('[onNext] Showing OTP modal for US/Canada number - verification required');
          
          // Get the current phone number and country code from the form
          const currentPhoneNumber = this.candidateFormGroup.get('phoneNumber')?.value;
          const currentCountryCode = this.changedCountryCode || this.defaultPhoneCountryCode;
          
          console.log('[onNext] Current phone data for OTP:', {
            phoneNumber: currentPhoneNumber,
            countryCode: currentCountryCode,
            selectedCountryDetail: this.selectedCountryDetail
          });
          
          // OTP VERIFICATION - TEMPORARILY DISABLED
          // Since OTP is disabled, always proceed without verification
        } else {
          console.log('[onNext] Phone already verified for US/Canada, proceeding');
        }
      } else {
        console.log('[onNext] Not US/Canada number, proceeding');
      }

      // Handle education form validation and submission
      if (this.educationalQualificationFormGroup) {
        this.markAllAsTouched(this.educationalQualificationFormGroup);
        
        // Clean and prepare education data
        const educationArray = this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray;
        const cleanedEducation = (educationArray?.value || [])
          .filter((edu: any) => edu !== null && edu !== undefined) // Filter out null/undefined entries
          .map((edu: any) => {
            const cleanedEdu = this.cleanEducationPayload(edu);
            // Skip if cleanEducationPayload returns null/undefined
            if (!cleanedEdu) {
              return null;
            }
            return {
              school: cleanedEdu.school || '',
              degreeID: (cleanedEdu.degreeID && typeof cleanedEdu.degreeID === 'object') ? cleanedEdu.degreeID.value : cleanedEdu.degreeID,
              startDateYear: cleanedEdu.startDateYear,
              endDateYear: cleanedEdu.endDateYear,
              userID: Number(this.loginData?.user?.userID) || 0
            };
          })
          .filter((edu: any) => edu !== null && (edu.school || edu.degreeID)); // Only include if school or degree is filled
        
        // Prepare the payload for both basic details and education
        const basicDetailsPayload = {
          userID: this.candidateFormGroup.get('userID')?.value,
          firstName: this.candidateFormGroup.get('firstName')?.value,
          lastName: this.candidateFormGroup.get('lastName')?.value,
          email: this.candidateFormGroup.get('email')?.value,
          phoneNumber: this.candidateFormGroup.get('phoneNumber')?.value,
          countryID: this.candidateFormGroup.get('countryID')?.value,
          stateID: this.candidateFormGroup.get('stateID')?.value,
          cityID: this.candidateFormGroup.get('cityID')?.value,
          postalCode: this.candidateFormGroup.get('postalCode')?.value,
          overallExperience: this.candidateFormGroup.get('overallExperience')?.value,
          isKYC: true
        };

        const educationPayload = {
          candidateDetailsDTO: {
            userSkills: [],
            userEmployments: [],
            userEducation: cleanedEducation,
            userWorkPermits: [],
            userQualifications: [],
            userCareerBreaks: [],
            userJobPreferences: null,
            userDetailID: 0,
            userID: Number(this.loginData?.user?.userID),
            overalLExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
            createdBy: this.loginData?.user?.email || '',
            createdDate: new Date().toISOString(),
            isKYC: true
          }
        };

        console.log('[onNext] Section 1: Submitting basic details and education', {
          basicDetailsPayload,
          educationPayload
        });

        // Submit basic details first
        this.candidateservice.candidateProfileCreation(basicDetailsPayload).subscribe({
          next: (res) => {
            console.log('[onNext] Section 1: Basic details API success', res);
            
            // ✅ ENHANCED: Success toast for basic details
            this.showBasicDetailsSuccess = true;
            setTimeout(() => {
              this.showBasicDetailsSuccess = false;
            }, 5000);
            
            // Submit education details
            if (cleanedEducation.length > 0) {
              this.candidateservice.candidateProfileAdditionalDetails(educationPayload).subscribe({
                next: (eduRes) => {
                  console.log('[onNext] Section 1: Education API success', eduRes);
                  
                  // Update loginData.userEducation and save to localStorage (similar to submitExperience)
                  let educationDataToStore = cleanedEducation;
                  
                  // Use API response data if available (contains proper structure with IDs)
                  if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                    educationDataToStore = eduRes.data.userEducation;
                    console.log('[onNext] Using education data from API response');
                  } else {
                    console.log('[onNext] Using education data from form data');
                  }
                  
                  // Update loginData and save to localStorage
                  if (educationDataToStore && educationDataToStore.length > 0) {
                    const userDetailObject = {
                      ...this.loginData,
                      userEducation: [...educationDataToStore]
                    };
                    localStorage.setItem('loginData', JSON.stringify(userDetailObject));
                    this.loginData = userDetailObject;
                    console.log('[onNext] Education data saved to localStorage successfully');
                  }
                  
                  // Also use the existing ensureDataPersistence method for backward compatibility
                  if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                    const success = this.ensureDataPersistence('userEducation', eduRes.data.userEducation);
                    if (success) {
                      console.log('[onNext] Education data stored successfully from API response');
                    } else {
                      console.error('[onNext] Failed to store education data from API response');
                    }
                  } else if (cleanedEducation && cleanedEducation.length > 0) {
                    // Fallback to form data if API response doesn't contain userEducation
                    const success = this.ensureDataPersistence('userEducation', cleanedEducation);
                    if (success) {
                      console.log('[onNext] Education data stored successfully from form data');
                    } else {
                      console.error('[onNext] Failed to store education data from form data');
                    }
                  }
                this.goToSection(2);
      if (!this.experienceFormGroup) {
        this.buildSecondPageData();
                  }
                },
                error: (eduErr) => {
                  console.error('[onNext] Section 1: Education API error', eduErr);
                  this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save education details.' });
                }
              });
            } else {
              // No education data, proceed to next section
              // ✅ ENHANCED: Success toast for basic details (no education)
              this.showBasicDetailsSuccess = true;
              setTimeout(() => {
                this.showBasicDetailsSuccess = false;
              }, 5000);
              
              this.goToSection(2);
              if (!this.experienceFormGroup) {
                this.buildSecondPageData();
              }
            }
          },
          error: (err) => {
            console.error('[onNext] Section 1: Basic details API error', err);
            this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save basic details.' });
          }
        });
      } else {
        // Fallback if education form is not initialized
        this.goToSection(2);
        if (!this.experienceFormGroup) {
          this.buildSecondPageData();
        }
      }
      return;
    } else if (this.activeSection === 2) {
      console.log('[onNext] Section 2: Start');
      
      // Force validation on all form controls
      this.markAllAsTouched(this.experienceFormGroup);
      
      // Validate required fields for experience form
      const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
      let isValid = true;
      let missingFields: string[] = [];
      
      for (let i = 0; i < experienceArray.length; i++) {
        const expGroup = experienceArray.at(i) as FormGroup;
        
        // Check required fields for each experience entry
        const companyNameControl = expGroup.get('companyName');
        const jobTitleControl = expGroup.get('jobTitle');
        const startDateControl = expGroup.get('startDate');
        const isWorkingCurrently = expGroup.get('isWorkingCurrently')?.value;
        const noticePeriodControl = expGroup.get('noticePeriod');
        
        // Validate required fields for all experience entries
        if (!companyNameControl?.value || companyNameControl?.value?.trim() === '') {
          isValid = false;
          missingFields.push(`Company Name for Experience ${i + 1}`);
        }
        
        if (!jobTitleControl?.value || jobTitleControl?.value?.trim() === '') {
          isValid = false;
          missingFields.push(`Job Title for Experience ${i + 1}`);
        }
        
        // ✅ ENHANCED: Improved start date validation to handle different date formats
        const startDateValue = startDateControl?.value;
        let isStartDateValid = false;
        
        if (startDateValue) {
          // Check if it's a valid date string (YYYY-MM-DD format)
          if (typeof startDateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(startDateValue)) {
            const date = new Date(startDateValue);
            isStartDateValid = !isNaN(date.getTime()) && date.getTime() > 0;
          }
          // Check if it's a Date object
          else if (startDateValue instanceof Date) {
            isStartDateValid = !isNaN(startDateValue.getTime()) && startDateValue.getTime() > 0;
          }
          // Check if it's a valid date string in other formats
          else if (typeof startDateValue === 'string') {
            const parsedDate = new Date(startDateValue);
            isStartDateValid = !isNaN(parsedDate.getTime()) && parsedDate.getTime() > 0;
          }
        }
        
        if (!isStartDateValid) {
          isValid = false;
          missingFields.push(`Start Date for Experience ${i + 1} (must be selected from calendar)`);
        }
        
        // Validate notice period for first experience if currently working
        if (i === 0 && isWorkingCurrently && (!noticePeriodControl?.value || noticePeriodControl?.value === '')) {
          isValid = false;
          missingFields.push(`Notice Period for Experience ${i + 1} (required when currently working)`);
        }
      }
      
      if (!isValid) {
        console.log('[onNext] Section 2: Validation failed', {
          missingFields,
          formValue: experienceArray.value
        });
        
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: `Please fill all required fields: ${missingFields.join(', ')}`,
          life: 4000
        });
        return;
      }
      const todayIso = new Date().toISOString();
      const cleanedEmployments = experienceArray.value
        .map((exp: any) => {
          let noticePeriodNum = exp.noticePeriod;
          if (typeof noticePeriodNum === 'string') {
            noticePeriodNum = parseInt(noticePeriodNum, 10);
            if (isNaN(noticePeriodNum)) noticePeriodNum = null;
          }
          const cleanedExp = this.cleanEmploymentPayload(exp);
          // Only include required fields in the payload (including userProfileID and employmentType, but not userProjects)
          return {
            companyName: cleanedExp.companyName,
            jobTitle: cleanedExp.jobTitle,
            employmentType: (cleanedExp.employmentType && typeof cleanedExp.employmentType === 'object') ? cleanedExp.employmentType.value : cleanedExp.employmentType,
            countryID: (cleanedExp.countryID && typeof cleanedExp.countryID === 'object') ? cleanedExp.countryID.value : cleanedExp.countryID,
            stateID: (cleanedExp.stateID && typeof cleanedExp.stateID === 'object') ? cleanedExp.stateID.value : cleanedExp.stateID,
            cityID: (cleanedExp.cityID && typeof cleanedExp.cityID === 'object') ? cleanedExp.cityID.value : cleanedExp.cityID,
            startDate: cleanedExp.startDate || todayIso,
            endDate: cleanedExp.endDate || null,
            noticePeriod: noticePeriodNum,
            noticeType: 'days',
            userProfileID: this.loginData?.userDetail?.userProfileID || 0
          };
        })
        .filter((exp: any) => exp.companyName && exp.jobTitle);
      const userEmploymentPayload = { 
        userEmployments: cleanedEmployments,
        isKYC: true // Set KYC to true for all sections
      };
      console.log('[onNext] Section 2: API payload', userEmploymentPayload);
      if (userEmploymentPayload.userEmployments.length > 0) {
        this.candidateservice.candidateProfileAdditionalDetails(userEmploymentPayload).subscribe({
          next: (res) => {
            console.log('[onNext] Section 2: API success', res);
            this.goToSection(3);
          },
          error: (err) => {
            console.error('[onNext] Section 2: API error', err);
            this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save experience details.' });
          }
        });
      } else {
        // No valid employments, skip API call and proceed
        this.goToSection(3);
      }
    }
  }

  onOtpVerified(event: boolean) {
    console.log('[onOtpVerified] OTP verification result:', event);
    
    if (event === true) {
      // OTP verification was successful
      console.log('[onOtpVerified] OTP verification successful');
      this.isPhoneVerified = true;
      this.verifiedPhoneNumber = this.candidateFormGroup.get('phoneNumber')?.value;
      this.verifiedCountryDetail = this.selectedCountryDetail;
      
      // Close the modal
      this.showOtpModal = false;
      
      // Apply US/Canada validation logic before proceeding
      // Check if phone verification is required (for US/Canada) - same logic as onNext()
      const phoneCountry = this.selectedCountryDetail;
      const phoneCountryCode = phoneCountry?.dial_code || '';
      const phoneCountryName = phoneCountry?.countryName?.toLowerCase() || '';
      const isUsaOrCanada = phoneCountryName === 'united states' || phoneCountryName === 'canada' || phoneCountryCode === '+1';
      
      console.log('[onOtpVerified] Phone verification check:', {
        phoneCountry,
        phoneCountryCode,
        phoneCountryName,
        isUsaOrCanada,
        isPhoneVerified: this.isPhoneVerified,
        selectedCountryDetail: this.selectedCountryDetail,
        changedCountryCode: this.changedCountryCode,
        defaultPhoneCountryCode: this.defaultPhoneCountryCode
      });
      
      if (isUsaOrCanada) {
        const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
        const phoneNumberChanged = this.verifiedPhoneNumber && this.verifiedPhoneNumber !== currentPhoneNumber;
        
        console.log('[onOtpVerified] Phone verification check:', {
          currentPhoneNumber,
          verifiedPhoneNumber: this.verifiedPhoneNumber,
          phoneNumberChanged,
          isPhoneVerified: this.isPhoneVerified
        });
        
        if (!this.isPhoneVerified || phoneNumberChanged) {
          console.log('[onOtpVerified] Phone verification still required for US/Canada number');
          this.toastService.add({
            severity: 'warn',
            summary: 'Verification Required',
            detail: 'Phone verification is still required for US/Canada numbers.',
            life: 3000
          });
          return;
        } else {
          console.log('[onOtpVerified] Phone already verified for US/Canada, proceeding');
        }
      } else {
        console.log('[onOtpVerified] Not US/Canada number, proceeding');
      }
      
      // ✅ ENHANCED: Custom OTP verification success toast
      this.showOtpVerificationSuccess = true;
      setTimeout(() => {
        this.showOtpVerificationSuccess = false;
      }, 5000);
      
      // Call the onOtpVerifiedSuccess method to handle the same flow as onNext()
      this.onOtpVerifiedSuccess(this.parserDetails);
    } else {
      // OTP verification failed or was cancelled
      console.log('[onOtpVerified] OTP verification failed or cancelled');
      this.showOtpModal = false;
    }
  }

  onOtpModalClosed(event: boolean) {
    this.showOtpModal = false;
  
    if (event) {
      this.isPhoneVerified = true;
      // Store the current phone number as verified
      const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
      this.verifiedPhoneNumber = currentPhoneNumber;
      
      // Store the verified country details to prevent changes
      this.verifiedCountryDetail = { ...this.selectedCountryDetail };
      
      console.log('[onOtpModalClosed] Phone verified, stored number:', this.verifiedPhoneNumber);
      console.log('[onOtpModalClosed] Verified country details:', this.verifiedCountryDetail);
  
      // ✅ ENHANCED: Custom OTP verification success toast
      this.showOtpVerificationSuccess = true;
      setTimeout(() => {
        this.showOtpVerificationSuccess = false;
      }, 5000);
  
      // Check if this is US/Canada number and show flag popup
      const selectedCountry = this.selectedCountryDetail;
      const countryCode = selectedCountry?.dial_code || '';
      const countryName = selectedCountry?.countryName?.toLowerCase() || selectedCountry?.name?.toLowerCase() || '';
      const isUsaOrCanada = countryName === 'united states' || countryName === 'canada' || countryCode === '+1';
      
      if (isUsaOrCanada) {
        // Show flag popup for US/Canada numbers after verification
        this.toastService.add({
          severity: 'info',
          summary: 'Verification Complete',
          detail: 'Your phone number has been verified. You can now proceed with your profile creation.',
          life: 5000,
          styleClass: 'resume-success-toast'
        });
      }
  
      // Use unified approach - proceed to next section
      this.goToSection(2);
  
      if (!this.experienceFormGroup) {
      this.buildSecondPageData();
      }
  
      if (this.isParsedResumeFlow && this.parserDetails) {
        this.setPageTwoValuesFromParser(this.parserDetails);
      }
    } else {
      console.log('[onOtpModalClosed] OTP verification failed or cancelled');
    }
  }
  

  getCountries() {
    const countryList = this.countryService.GetCountryList();
    const allowedCountries = ['Canada', 'India', 'United States'];
    return (countryList || [])
      .filter((c: any) => allowedCountries.includes(c.Name || c.name || c.countryName))
      .map((c: any) => ({
        label: c.Name || c.name || c.countryName || '',
        value: c.CountryID || c.countryID || '',
        dial_code: c.dial_code || c.dialCode || '',
        ...c
      }))
      .filter((c: any) => c.value); // Only keep countries with a valid value
  }

  onCountrySelected(selected: any) {
    this.candidateFormGroup.get('countryID').setValue(selected.value);
    this.candidateFormGroup.get('countryName').setValue(selected.label);
    this.cities = this.getCitiesForCountry(selected.value);
    this.selectedCity = null;
    this.candidateFormGroup.get('cityID').setValue(null);
  }

  getCitiesForCountry(countryID: any) {
    return (this.masterData.cities || [])
      .filter((city: any) => city.countryID === countryID)
      .map((city: any) => ({
        label: city.cityName,
        value: city.cityID,
        ...city
      }));
  }

  onCitySelected(selected: any) {
    this.selectedCity = selected;
    this.candidateFormGroup.get('cityID').setValue(selected.value);
  }

  asFormControl(ctrl: AbstractControl | null): FormControl {
    return ctrl as FormControl;
  }

  showCheckmark = false;

  animateStepCompletion() {
    this.showCheckmark = true;
    setTimeout(() => {
      this.showCheckmark = false;
      this.currentParsingStep++;
    }, 2000);
  }

  // Helper to create a single educational qualification FormGroup
  createEducationalQualificationArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || null),
      userEducationID: new FormControl(0),
      school: new FormControl(''),
      degreeID: new FormControl(null),
      fieldOfStudy: new FormControl(''),
      startDateYear: new FormControl<Date | null>(null),
      endDateYear: new FormControl<Date | null>(null)
    });
  }

  // Add search logic for state and city dropdowns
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

  onCityChange(option: any) {
    console.log('[onCityChange] City changed:', option);
    if (option && option.value) {
      this.candidateFormGroup.get('cityID').setValue(option.value);
      this.candidateFormGroup.get('cityID').markAsTouched();
      this.candidateFormGroup.get('cityID').updateValueAndValidity();
    } else if (option === null) {
      // Handle clear event
      this.candidateFormGroup.get('cityID').setValue(null);
      this.selectedCity = null;
    }
  }

  // Debug method to manually check city data
  debugCityData() {
    console.log('[debugCityData] Current stateID:', this.candidateFormGroup.get('stateID')?.value);
    console.log('[debugCityData] masterData.cities:', this.masterData?.cities);
    console.log('[debugCityData] cityOptions:', this.cityOptions);
    console.log('[debugCityData] cities array:', this.cities);
    
    const currentStateID = this.candidateFormGroup.get('stateID')?.value;
    if (currentStateID && this.masterData?.cities) {
      const citiesForState = this.masterData.cities.filter((c: any) => c.stateID === Number(currentStateID));
      console.log('[debugCityData] Cities for current state:', citiesForState);
    }
    
    // Try to find Assam state and its cities
    if (this.masterData?.states && this.masterData?.cities) {
      const assamState = this.masterData.states.find((s: any) => s.stateName === 'Assam');
      if (assamState) {
        console.log('[debugCityData] Found Assam state:', assamState);
        const assamCities = this.masterData.cities.filter((c: any) => c.stateID === assamState.stateID);
        console.log('[debugCityData] Cities for Assam:', assamCities);
        
        // Manually set cities for Assam
        this.cities = assamCities.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
        this.cityOptions = this.cities.map((c: any) => ({ label: c.cityName, value: c.cityID }));
        console.log('[debugCityData] Manually set cityOptions for Assam:', this.cityOptions);
      } else {
        console.log('[debugCityData] Assam state not found in master data');
      }
    }
  }

  // Method to manually load cities for Assam
  loadAssamCities() {
    if (this.masterData?.states && this.masterData?.cities) {
      const assamState = this.masterData.states.find((s: any) => s.stateName === 'Assam');
      if (assamState) {
        console.log('[loadAssamCities] Found Assam state:', assamState);
        const assamCities = this.masterData.cities.filter((c: any) => c.stateID === assamState.stateID);
        console.log('[loadAssamCities] Cities for Assam:', assamCities);
        
        // Set the state ID and cities
        this.candidateFormGroup.get('stateID')?.setValue(assamState.stateID);
        this.cities = assamCities.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
        this.cityOptions = this.cities.map((c: any) => ({ label: c.cityName, value: c.cityID }));
        console.log('[loadAssamCities] Set cityOptions for Assam:', this.cityOptions);
      } else {
        console.log('[loadAssamCities] Assam state not found in master data');
      }
    }
  }

  // Helper to check login validity
  private checkLoginValid(): boolean {
    this.loginData = this.userService.getLoginData();
    if (!this.loginData || typeof this.loginData !== 'object' || !this.loginData.user) {
      this.toastService.add({
        severity: 'error',
        summary: 'Session Expired',
        detail: 'Please login again.',
        life: 3000
      });
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  // Getter for selected state option for the dropdown
  get selectedStateOption() {
    const stateID = this.candidateFormGroup?.get('stateID')?.value;
    // Return null if the form control value is null, undefined, or empty string
    if (stateID === null || stateID === undefined || stateID === '' || stateID === 0) {
      return null;
    }
    return this.stateOptions.find(opt => opt.value === stateID) || null;
  }

  // Getter for selected city option for the dropdown
  get selectedCityOption() {
    const cityID = this.candidateFormGroup?.get('cityID')?.value;
    // Return null if the form control value is null, undefined, or empty string
    if (cityID === null || cityID === undefined || cityID === '' || cityID === 0) {
      return null;
    }
    return this.cityOptions.find(opt => opt.value === cityID) || null;
  }

  get countryOptions() {
    const allowedCountries = ['Canada', 'India', 'United States'];
    return (this.masterData.countries || [])
      .filter((c: any) => allowedCountries.includes(c.countryName))
      .sort((a: any, b: any) => a.countryName.localeCompare(b.countryName))
      .map((c: any) => ({ label: c.countryName, value: c.countryID, ...c }));
  }

  get selectedCountry() {
    const countryID = this.candidateFormGroup?.get('countryID')?.value;
    return this.countryOptions.find(c => c.value === countryID) || null;
  }

  objectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }

  getOtpCountryCode() {
    // Prefer the dial_code from the selected country detail, fallback to selectedCountry
    const code = this.selectedCountryDetail?.dial_code || this.selectedCountry?.dial_code || '';
    return code.startsWith('+') ? code.substring(1) : code;
  }

  getOtpCountryName() {
    // ✅ PRIORITY 1: Use selectedCountryDetail (from phone picker) - this is the most accurate
    if (this.selectedCountryDetail?.countryName) {
      console.log('[getOtpCountryName] Using selectedCountryDetail.countryName:', this.selectedCountryDetail.countryName);
      return this.selectedCountryDetail.countryName;
    }
    
    // ✅ PRIORITY 2: Use selectedCountryDetail.name (string format)
    if (this.selectedCountryDetail?.name && typeof this.selectedCountryDetail.name === 'string') {
      console.log('[getOtpCountryName] Using selectedCountryDetail.name (string):', this.selectedCountryDetail.name);
      return this.selectedCountryDetail.name;
    }
    
    // ✅ PRIORITY 3: Use selectedCountryDetail.name (object format)
    if (this.selectedCountryDetail?.name && typeof this.selectedCountryDetail.name === 'object') {
      const name = this.selectedCountryDetail.name.common || this.selectedCountryDetail.name.official || '';
      if (name) {
        console.log('[getOtpCountryName] Using selectedCountryDetail.name (object):', name);
        return name;
      }
    }
    
    // ✅ PRIORITY 4: Use selectedCountry (from dropdown) - but only if it matches the phone country code
    const phoneCountryCode = this.getOtpCountryCode();
    if (this.selectedCountry?.label && this.selectedCountry?.dial_code) {
      const dropdownCountryCode = this.selectedCountry.dial_code.replace('+', '');
      if (dropdownCountryCode === phoneCountryCode) {
        console.log('[getOtpCountryName] Using selectedCountry.label (matches phone code):', this.selectedCountry.label);
        return this.selectedCountry.label;
      }
    }
    
    // ✅ PRIORITY 5: Find by dial_code in masterData - this should be the most reliable fallback
    if (phoneCountryCode) {
      const foundCountry = (this.masterData.countries || []).find((c: any) => {
        const countryCode = (c.isdCode || '').toString();
        return countryCode === phoneCountryCode;
      });
      
      if (foundCountry?.countryName) {
        console.log('[getOtpCountryName] Using masterData lookup by dial_code:', foundCountry.countryName);
        return foundCountry.countryName;
      }
    }
    
    // ✅ PRIORITY 6: Final fallback to selectedCountry (from dropdown) regardless of code match
    if (this.selectedCountry?.label) {
      console.log('[getOtpCountryName] Using selectedCountry.label (fallback):', this.selectedCountry.label);
      return this.selectedCountry.label;
    }
    
    if (this.selectedCountry?.countryName) {
      console.log('[getOtpCountryName] Using selectedCountry.countryName (fallback):', this.selectedCountry.countryName);
      return this.selectedCountry.countryName;
    }
    
    console.log('[getOtpCountryName] No country name found, returning empty string');
    return '';
  }

  getStatesForExperience(i: number) {
    const countryObj = this.experienceFormArray.at(i).get('countryID')?.value;
    const countryID = countryObj?.value ?? countryObj;
    const states = (this.masterData?.states ?? []).filter((s: { countryID: number }) => s.countryID === +countryID);
    return states;
  }

  getCitiesForExperience(i: number) {
    const stateObj = this.experienceFormArray.at(i).get('stateID')?.value;
    const stateID = stateObj?.stateID ?? stateObj?.value ?? stateObj;
    const cities = (this.masterData?.cities ?? []).filter((c: any) => c.stateID === +stateID);
    return cities;
  }

  onExperienceCountryChange(event: any, i: number) {
    const exp = this.experienceFormArray.at(i);
    if (event && event.value) {
      exp.get('stateID')?.setValue('');
      exp.get('cityID')?.setValue('');
    } else if (event === null) {
      // Handle clear event
      exp.get('countryID')?.setValue(null);
      exp.get('stateID')?.setValue(null);
      exp.get('cityID')?.setValue(null);
    }
  }

  onExperienceStateChange(event: any, i: number) {
    const exp = this.experienceFormArray.at(i);
    if (event && event.value) {
      exp.get('cityID')?.setValue('');
    } else if (event === null) {
      // Handle clear event
      exp.get('stateID')?.setValue(null);
      exp.get('cityID')?.setValue(null);
    }
  }

  onExperienceCityChange(event: any, i: number) {
    const exp = this.experienceFormArray.at(i);
    if (event && event.value) {
      exp.get('cityID')?.setValue(event.value);
    } else if (event === null) {
      // Handle clear event
      exp.get('cityID')?.setValue(null);
    }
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
      // Handle cases where location format is different
      console.warn('Location format not as expected:', selectedLocation.name);
    }
  }

  // removeSkill(skill: any) {
  //   this.userSkills = this.userSkills.filter(s => s !== skill);
  //   if (this.userSkills.length === 0) {
  //     this.addSkillsRow();
  //   }
  // }

  onSkillChange(event: any, i: number) {
    console.log('[onSkillChange] Event:', event, 'Index:', i);
    
    if (event && event.isNew) {
      // Handle new skill creation
      this.addNewSkill(event.label, i).then(() => {
        this.syncUserSkillsToFormArray();
      });
    } else if (event && event.label && event.value) {
      // Handle selection from formatted skillOptions
      this.userSkills[i].skillID = event;
      console.log('[onSkillChange] Updated skillID to:', event);
    } else if (event && typeof event === 'object' && event.value) {
      // Handle direct object selection
      this.userSkills[i].skillID = event;
      console.log('[onSkillChange] Updated skillID to object:', event);
    } else {
      // Handle direct value selection (string/number)
      const found = this.masterData.skills.find((s: any) => s.skillID === event);
      if (found) {
        this.userSkills[i].skillID = { label: found.skillName, value: found.skillID };
        console.log('[onSkillChange] Found skill in master data:', found);
      } else {
        this.userSkills[i].skillID = { label: event, value: event };
        console.log('[onSkillChange] Created new skill object:', this.userSkills[i].skillID);
      }
    }
    
    // Sync the form array after any change
    this.syncUserSkillsToFormArray();
  }

  onYearsChange(event: any, i: number) {
    const value = parseInt((event.target as HTMLInputElement)?.value || '0', 10);
    this.userSkills[i].years = value;
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(value, this.userSkills[i].months || 0);
    this.syncUserSkillsToFormArray();
  }

  onMonthsChange(event: any, i: number) {
    const value = parseInt((event.target as HTMLInputElement)?.value || '0', 10);
    this.userSkills[i].months = value;
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(this.userSkills[i].years || 0, value);
    this.syncUserSkillsToFormArray();
  }

  calculateYearsOfExpInMonths(years: any, months: any) {
    if (years === undefined) {
      return '';
    }
    return (years * 12) + (months || 0);
  }

  get skillOptions() {
    return (this.masterData.skills || []).map(skill => ({
      label: skill.skillName,
      value: String(skill.skillID)
    }));
  }

  // Helper to parse 'YYYY-MM-DD' to Date object
  parseDateString(dateStr: string): Date | null {
    if (!dateStr) return null;
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  ngAfterViewChecked() {
    // OTP VERIFICATION - TEMPORARILY DISABLED
    // OTP modal logic has been disabled
    /*
    if (this.showOtpModal && !this.otpModalWasShown && this.otpComponent) {
      this.otpModalWasShown = true;
      setTimeout(() => {
        this.otpComponent?.sendOtpOnOpen();
      }, 0);
    } else if (!this.showOtpModal) {
      this.otpModalWasShown = false;
    }
    */
    
    if (this.masterData?.countries && this.candidateFormGroup && !this.isRestoringFormData) {
      if (!this.phonePickerFixed) {
        this.phonePickerFixed = true;
        setTimeout(() => {
          this.forceFixPhonePicker();
        }, 500);
      }
    }
  }

  private markFormGroupTouched(formGroup: FormGroup | FormArray): void {
    Object.values(formGroup.controls).forEach(control => {
      if (control instanceof FormGroup || control instanceof FormArray) {
        this.markFormGroupTouched(control);
      } else {
        control.markAsTouched();
        control.updateValueAndValidity();
      }
    });
  }

  removeLastEducationalEntry(): void {
    const eduArray = this.candidateFormGroup.get('educationalArrayData') as FormArray;
    if (eduArray.length > 1) {
      eduArray.removeAt(eduArray.length - 1);
    }
  }
  
  getSkillOptionsForRow(skill: any, currentIndex?: number) {
    if (skill.unmatched && skill.skillName) {
      return [
        { label: skill.skillName, value: '', disabled: true },
        ...this.skillOptions
      ];
    }
    
    // Get all currently selected skill IDs (excluding the current row if editing)
    const selectedSkills = this.keySkillArray.value
      .map((s: any, index: number) => {
        // Skip the current row to allow editing
        if (currentIndex !== undefined && index === currentIndex) return null;
        
        if (s && s.skillID) {
          if (typeof s.skillID === 'object' && s.skillID !== null) {
            return s.skillID.value;
          } else if (typeof s.skillID === 'string' || typeof s.skillID === 'number') {
            return s.skillID;
          }
        }
        return null;
      })
      .filter((id: any) => id && id.toString().trim() !== '');

    // Filter out already selected skills from the options
    return this.skillOptions.filter((option: any) => {
      if (option.custom) return true; // Always show custom options
      return !selectedSkills.includes(option.value);
    });
  }

  constructBasicCandidatePayload(parsedResume: any) {
    return {
      userID: this.loginData.userID,
      userProfileID: this.loginData.userDetail.userProfileID,
      firstName: parsedResume.FirstName,
      lastName: parsedResume.LastName,
      email: parsedResume.email,
      phoneNumber: parsedResume.Mobile,
      countryID: 101,
      stateID: parsedResume.stateID || 0,
      cityID: parsedResume.cityID || 0,
      postalCode: parsedResume.postalCode || '',
      address: parsedResume.streetAddress || '',
      overallExperience: parsedResume.overallExperience,
      isFresher: parsedResume.isFresher || false,
      professionalSummary: parsedResume.professionalSummary || '',
      createdBy: this.loginData.email
    };
  }

  constructCandidateDetailsPayload(parsedResume: any) {
    return {
      userSkills: parsedResume.skills?.map((s: any) => ({
        skillID: s.skillID,
        userSkillID: 0,
        userProfileID: this.loginData.userDetail.userProfileID,
        yearsOfExperience: s.yearsOfExperience * 12,
        isPrimary: true
      })),
      userEmployments: parsedResume.experience,
      userEducation: parsedResume.education
    };
  }

  onOtpVerifiedSuccess(parsedResume: any) {
    console.log('[onOtpVerifiedSuccess] Called after OTP verification');
    
    // Handle education form validation and submission for US/Canada OTP verification
    if (this.educationalQualificationFormGroup) {
      this.markAllAsTouched(this.educationalQualificationFormGroup);
      
      // Clean and prepare education data - using same logic as onNext()
      const educationArray = this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray;
      const cleanedEducation = educationArray.value
        .map((edu: any) => {
          const cleanedEdu = this.cleanEducationPayload(edu);
          return {
            school: cleanedEdu.school,
            degreeID: (cleanedEdu.degreeID && typeof cleanedEdu.degreeID === 'object') ? cleanedEdu.degreeID.value : cleanedEdu.degreeID,
            startDateYear: cleanedEdu.startDateYear,
            endDateYear: cleanedEdu.endDateYear,
            userID: Number(this.loginData?.user?.userID) || 0
          };
        })
        .filter((edu: any) => edu.school || edu.degreeID); // Only include if school or degree is filled
      
      // Prepare the payload for both basic details and education - using same logic as onNext()
      const basicDetailsPayload = {
        userID: this.candidateFormGroup.get('userID')?.value,
        firstName: this.candidateFormGroup.get('firstName')?.value,
        lastName: this.candidateFormGroup.get('lastName')?.value,
        email: this.candidateFormGroup.get('email')?.value,
        phoneNumber: this.candidateFormGroup.get('phoneNumber')?.value,
        countryID: this.candidateFormGroup.get('countryID')?.value,
        stateID: this.candidateFormGroup.get('stateID')?.value,
        cityID: this.candidateFormGroup.get('cityID')?.value,
        postalCode: this.candidateFormGroup.get('postalCode')?.value,
        overallExperience: this.candidateFormGroup.get('overallExperience')?.value,
        isKYC: true
      };

      const educationPayload = {
        candidateDetailsDTO: {
          userSkills: [],
          userEmployments: [],
          userEducation: cleanedEducation,
          userWorkPermits: [],
          userQualifications: [],
          userCareerBreaks: [],
          userJobPreferences: null,
          userDetailID: 0,
          userID: Number(this.loginData?.user?.userID),
          overalLExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
          createdBy: this.loginData?.user?.email || '',
          createdDate: new Date().toISOString(),
          isKYC: true
        }
      };

      console.log('[onOtpVerifiedSuccess] Submitting basic details and education after OTP verification', {
        basicDetailsPayload,
        educationPayload
      });

      // Submit basic details first - using same logic as onNext()
      this.candidateservice.candidateProfileCreation(basicDetailsPayload).subscribe({
        next: (res) => {
          console.log('[onOtpVerifiedSuccess] Basic details API success', res);
          
          // Submit education details - using same logic as onNext()
          if (cleanedEducation.length > 0) {
            this.candidateservice.candidateProfileAdditionalDetails(educationPayload).subscribe({
              next: (eduRes) => {
                console.log('[onOtpVerifiedSuccess] Education API success', eduRes);
                
                // Update loginData.userEducation and save to localStorage (similar to submitExperience)
                let educationDataToStore = cleanedEducation;
                
                // Use API response data if available (contains proper structure with IDs)
                if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                  educationDataToStore = eduRes.data.userEducation;
                  console.log('[onOtpVerifiedSuccess] Using education data from API response');
                } else {
                  console.log('[onOtpVerifiedSuccess] Using education data from form data');
                }
                
                // Update loginData and save to localStorage
                if (educationDataToStore && educationDataToStore.length > 0) {
                  const userDetailObject = {
                    ...this.loginData,
                    userEducation: [...educationDataToStore]
                  };
                  localStorage.setItem('loginData', JSON.stringify(userDetailObject));
                  this.loginData = userDetailObject;
                  console.log('[onOtpVerifiedSuccess] Education data saved to localStorage successfully');
                }
                
                // Also use the existing ensureDataPersistence method for backward compatibility
                if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                  const success = this.ensureDataPersistence('userEducation', eduRes.data.userEducation);
                  if (success) {
                    console.log('[onOtpVerifiedSuccess] Education data stored successfully from API response');
                  } else {
                    console.error('[onOtpVerifiedSuccess] Failed to store education data from API response');
                  }
                } else if (cleanedEducation && cleanedEducation.length > 0) {
                  // Fallback to form data if API response doesn't contain userEducation
                  const success = this.ensureDataPersistence('userEducation', cleanedEducation);
                  if (success) {
                    console.log('[onOtpVerifiedSuccess] Education data stored successfully from form data');
                  } else {
                    console.error('[onOtpVerifiedSuccess] Failed to store education data from form data');
                  }
                }
                
                // Navigate to section 2 - using same logic as onNext()
    this.goToSection(2);
                if (!this.experienceFormGroup) {
                  this.buildSecondPageData();
                }
                
                if (this.isParsedResumeFlow && this.parserDetails) {
                  this.setPageTwoValuesFromParser(this.parserDetails);
                }
                
                this.toastService.add({ 
                  severity: 'success', 
                  summary: 'Success', 
                  detail: 'Phone verification successful. You can now proceed with your profile creation.' 
                });
              },
              error: (eduErr) => {
                console.error('[onOtpVerifiedSuccess] Education API error', eduErr);
                this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save education details.' });
              }
            });
          } else {
            // No education data, proceed to next section - using same logic as onNext()
            this.goToSection(2);
    if (!this.experienceFormGroup) {
      this.buildSecondPageData();
    }
    
    if (this.isParsedResumeFlow && this.parserDetails) {
      this.setPageTwoValuesFromParser(this.parserDetails);
    }
    
    this.toastService.add({ 
      severity: 'success', 
      summary: 'Success', 
      detail: 'Phone verification successful. You can now proceed with your profile creation.' 
    });
  }
        },
        error: (err) => {
          console.error('[onOtpVerifiedSuccess] Basic details API error', err);
          this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save basic details.' });
        }
      });
    } else {
      // Fallback if education form is not initialized
      this.goToSection(2);
      
      if (!this.experienceFormGroup) {
        this.buildSecondPageData();
      }
      
      if (this.isParsedResumeFlow && this.parserDetails) {
        this.setPageTwoValuesFromParser(this.parserDetails);
      }
      
      this.toastService.add({ 
        severity: 'success', 
        summary: 'Success', 
        detail: 'Phone verification successful. You can now proceed with your profile creation.' 
      });
    }
  }


  
  submitExperience(): void {
    console.log('[submitExperience] Section 2: Start, activeSection:', this.activeSection);
    
    // Force validation on all form controls
    this.markAllAsTouched(this.experienceFormGroup);
    
    // Validate required fields for experience form
    const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
    let isValid = true;
    for (let i = 0; i < experienceArray.length; i++) {
      const expGroup = experienceArray.at(i) as FormGroup;
      // Check required fields for each experience entry
      const companyNameControl = expGroup.get('companyName');
      const jobTitleControl = expGroup.get('jobTitle');
      const startDateControl = expGroup.get('startDate');
      const isWorkingCurrently = expGroup.get('isWorkingCurrently')?.value;
      const noticePeriodControl = expGroup.get('noticePeriod');
      if (!companyNameControl?.value || companyNameControl.value.trim() === '') {
        isValid = false;
        companyNameControl?.setErrors({ required: true });
      }
      if (!jobTitleControl?.value || jobTitleControl.value.trim() === '') {
        isValid = false;
        jobTitleControl?.setErrors({ required: true });
      }
      if (!startDateControl?.value) {
        isValid = false;
        startDateControl?.setErrors({ required: true });
      }
      if (i === 0 && isWorkingCurrently && (!noticePeriodControl?.value || noticePeriodControl.value === '')) {
        isValid = false;
        noticePeriodControl?.setErrors({ required: true });
      }
    }
    if (!isValid) {
      this.toastService.add({ severity: 'error', summary: 'Please fill all required fields in Experience section.' });
      return;
    }

  const experienceFormValue = this.experienceFormGroup.value;
  const cleanedExperiencePayload = this.cleanPayload(experienceFormValue.experienceData);

  // Set userID for each employment record (similar to create API)
  const userID = Number(this.loginData?.user?.userID);
  cleanedExperiencePayload.forEach((employment: any) => {
    if (employment) {
      employment.userID = userID;
    }
  });

  const finalPayload = {
    candidateDetailsDTO: {
      userSkills: [], // Will be handled separately
      userEmployments: cleanedExperiencePayload,
      userEducation: [], // Education is now handled in section 1
      userWorkPermits: [],
      userQualifications: [],
      userCareerBreaks: [],
      userJobPreferences: null,
      userDetailID: 0,
      userID: userID,
      overalLExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
      createdBy: this.loginData?.user?.email || '',
      createdDate: new Date().toISOString(),
      isKYC: true // Force isKYC to true for experience submission
    }
  };

  console.log('Final Payload to Submit (Experience only):', JSON.stringify(finalPayload, null, 2));

  this.candidateservice.candidateProfileAdditionalDetails(finalPayload).subscribe({
    next: (response) => {
      console.log('Experience and Education submission successful:', response);
      
      // Update loginData.userEmployments and save to localStorage (similar to interviewer-details)
      let employmentDataToStore = cleanedExperiencePayload;
      
      // Use API response data if available (contains proper structure with IDs)
      if (response?.data?.userEmployments && response.data.userEmployments.length > 0) {
        employmentDataToStore = response.data.userEmployments;
        console.log('[submitExperience] Using employment data from API response');
      } else {
        console.log('[submitExperience] Using employment data from form data');
      }
      
      // Update loginData and save to localStorage
      if (employmentDataToStore && employmentDataToStore.length > 0) {
        const userDetailObject = {
          ...this.loginData,
          userEmployments: [...employmentDataToStore]
        };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        console.log('[submitExperience] Employment data saved to localStorage successfully');
      }
      
      // Also use the existing ensureDataPersistence method for backward compatibility
      if (response?.data?.userEmployments && response.data.userEmployments.length > 0) {
        const success = this.ensureDataPersistence('userEmployments', response.data.userEmployments);
        if (success) {
          console.log('[submitExperience] Employment data stored successfully from API response');
        } else {
          console.error('[submitExperience] Failed to store employment data from API response');
        }
      } else if (cleanedExperiencePayload && cleanedExperiencePayload.length > 0) {
        // Fallback to form data if API response doesn't contain userEmployments
        const success = this.ensureDataPersistence('userEmployments', cleanedExperiencePayload);
        if (success) {
          console.log('[submitExperience] Employment data stored successfully from form data');
        } else {
          console.error('[submitExperience] Failed to store employment data from form data');
        }
      }
      
      // ✅ ENHANCED: Success toast for experience
      this.showExperienceSuccess = true;
      setTimeout(() => {
        this.showExperienceSuccess = false;
      }, 5000);
      
      // Navigate to section 3 (Skills) after successful submission
      setTimeout(() => {
        console.log('[submitExperience] Starting navigation to section 3');
        console.log('[submitExperience] Current activeSection before navigation:', this.activeSection);
        
        // Clear preserved form data to prevent interference
        this.clearPreservedFormData();
        
        // Set activeSection to 3 BEFORE navigation
        this.activeSection = 3;
        console.log('[submitExperience] Set activeSection to:', this.activeSection);
        
        // Build third page data
        this.buildThirdPageData();
        console.log('[submitExperience] Built third page data');
        
        // Set activeSection to 3 and update URL without triggering route changes
        this.isManuallySettingSection = true;
        this.activeSection = 3;
        this.location.replaceState('/jobseeker/jobseeker-registration/3');
        console.log('[submitExperience] Set activeSection to 3 and updated URL');
        
        // Build third page data if needed
        if (!this.keySkillsFormGroup) {
          this.buildThirdPageData();
          console.log('[submitExperience] Built third page data');
        }
      }, 1000); // Small delay to show the success message
    },
    error: (err) => {
      console.error('submitExperience ERROR', err);
      this.toastService.add({
        severity: 'error',
        summary: 'Submission Failed',
        detail: 'Failed to save experience and education details.',
        life: 3000
      });
    }
  });
}

  submitSkills() {
    console.log('[submitSkills] Called with activeSection:', this.activeSection);
    console.log('[submitSkills] candidateFormGroup valid:', this.candidateFormGroup?.valid);
    console.log('[submitSkills] candidateFormGroup value:', this.candidateFormGroup?.value);
    
    // CRITICAL FIX: Only validate and submit if we're actually in section 3
    if (this.activeSection !== 3) {
      console.log('[submitSkills] Not in section 3, skipping validation and submission. Current section:', this.activeSection);
      return;
    }
    
    // Validate all required fields across all sections
    const section1Fields = [
      'firstName', 'lastName', 'email', 'phoneNumber', 'countryID', 'stateID', 'cityID'
    ];
    // postalCode is optional, so we don't include it in required validation
    
    // Debug each field
    section1Fields.forEach(field => {
      const control = this.candidateFormGroup?.get(field);
      console.log(`[submitSkills] Field ${field}:`, {
        value: control?.value,
        valid: control?.valid,
        touched: control?.touched,
        dirty: control?.dirty
      });
    });
    
    const validationResult = this.validateRequiredFields(this.candidateFormGroup, section1Fields);
    if (!validationResult.isValid) {
      console.log('[submitSkills] Basic details validation failed. Missing fields:', validationResult.missingFields);
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: `Please fill the following required fields: ${validationResult.missingFields.join(', ')}`,
        life: 4000
      });
      this.activeSection = 1;
      this.router.navigate([`/jobseeker/jobseeker-registration/1`]);
      return;
    }
    // Validate experience section
    this.markFormGroupTouched(this.experienceFormGroup);
    
    // Explicitly mark Start Date fields as touched since they use custom calendar component
    const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
    experienceArray.controls.forEach((ctrl: AbstractControl) => {
      const exp = ctrl as FormGroup;
      const startDateControl = exp.get('startDate');
      if (startDateControl) {
        startDateControl.markAsTouched();
        startDateControl.updateValueAndValidity();
      }
    });
    
    if (!this.experienceFormGroup.valid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields in Experience before submitting.',
        life: 4000
      });
      this.activeSection = 2;
      this.router.navigate([`/jobseeker/jobseeker-registration/2`]);
      return;
    }
    // Validate skills section (already handled by isSkillFormValid)
    if (!this.isSkillFormValid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields in Skills before submitting.',
        life: 4000
      });
      return;
    }
    // Build and submit the full payload using UserProfileDTO structure
    
    // Validate that we have a valid userID
    const userID = this.loginData?.user?.userID;
    if (!userID) {
      this.toastService.add({
        severity: 'error',
        summary: 'User Error',
        detail: 'User information not found. Please log in again.',
        life: 5000
      });
      console.error('No userID found in loginData:', this.loginData);
      return;
    }
    
    // Log the complete loginData for debugging
    console.log('Complete loginData:', this.loginData);
    console.log('User object:', this.loginData?.user);
    console.log('UserDetail object:', this.loginData?.userDetail);
    const transformSkills = (skills: any) => {
      // Filter out skills with empty skillID and remove duplicates
      const uniqueSkills = new Map();
      
      skills.forEach((skill: any) => {
        // Safely extract skillID, handling null/undefined values
        let skillID = null;
        if (skill && skill.skillID) {
          if (typeof skill.skillID === 'object' && skill.skillID !== null) {
            skillID = skill.skillID.value;
          } else if (typeof skill.skillID === 'string' || typeof skill.skillID === 'number') {
            skillID = skill.skillID;
          }
        }
        
        // Only add skills with valid skillID
        if (skillID && skillID.toString().trim() !== '') {
          // Use skillID as key to ensure uniqueness
          uniqueSkills.set(skillID.toString(), skill);
        }
      });
      
      // Transform unique skills
      return Array.from(uniqueSkills.values()).map((skill: any) => {
        // Safely extract skillID again for the final transformation
        let finalSkillID = null;
        if (skill && skill.skillID) {
          if (typeof skill.skillID === 'object' && skill.skillID !== null) {
            finalSkillID = skill.skillID.value;
          } else if (typeof skill.skillID === 'string' || typeof skill.skillID === 'number') {
            finalSkillID = skill.skillID;
          }
        }
        
        return {
          skillID: finalSkillID,
          userSkillID: skill.userSkillID || 0,
          userID: Number(this.loginData?.user?.userID),
          yearsOfExperience: (skill.years || 0) * 12 + (skill.months || 0),
          isPrimary: !!skill.primary
        };
      });
    };
    const skillsPayload = {
      candidateProfileDTO: {
        userSkills: transformSkills(this.userSkills),
        userJobPreferences: null
      },
      isKYC: true // Force isKYC to true for skills submission
    };
    
    // Log the payload for debugging
    console.log('Submitting Skills with payload:', skillsPayload);
    console.log('About to call candidateProfileAdditionalDetails API for skills...');
    
    this.candidateservice.candidateProfileAdditionalDetails(skillsPayload).subscribe({
      next: (response) => {
        console.log('Skills submission successful:', response);
        console.log('Response data:', response.data);
        
        // Update loginData.userSkills and save to localStorage (similar to submitExperience)
        let skillsDataToStore = transformSkills(this.userSkills);
        
        // Use API response data if available (contains proper structure with IDs)
        if (response?.data?.userSkills && response.data.userSkills.length > 0) {
          skillsDataToStore = response.data.userSkills;
          console.log('[submitSkills] Using skills data from API response');
        } else {
          console.log('[submitSkills] Using skills data from form data');
        }
        
        // Update loginData and save to localStorage
        if (skillsDataToStore && skillsDataToStore.length > 0) {
          const userDetailObject = {
            ...this.loginData,
            userSkills: [...skillsDataToStore]
          };
          localStorage.setItem('loginData', JSON.stringify(userDetailObject));
          this.loginData = userDetailObject;
          console.log('[submitSkills] Skills data saved to localStorage successfully');
        }
        
        // Also use the existing ensureDataPersistence method for backward compatibility
        if (response?.data?.userSkills && response.data.userSkills.length > 0) {
          const success = this.ensureDataPersistence('userSkills', response.data.userSkills);
          if (success) {
            console.log('[submitSkills] Skills data stored successfully from API response');
          } else {
            console.error('[submitSkills] Failed to store skills data from API response');
          }
        } else {
          // Fallback to form data if API response doesn't contain userSkills
          const skillsData = transformSkills(this.keySkillArray.value);
          if (skillsData && skillsData.length > 0) {
            const success = this.ensureDataPersistence('userSkills', skillsData);
            if (success) {
              console.log('[submitSkills] Skills data stored successfully from form data');
            } else {
              console.error('[submitSkills] Failed to store skills data from form data');
            }
          }
        }
        
        // ✅ ENHANCED: Success toast for skills and profile completion
        this.showSkillsSuccess = true;
        setTimeout(() => {
          this.showSkillsSuccess = false;
        }, 5000);
        
              // CRITICAL: Clear any preserved form data before navigation to prevent interference
              this.clearPreservedFormData();
              
        // Navigate to dashboard immediately after successful skills submission
                console.log('[submitSkills] Navigating to dashboard...');

        // Clear local form data
              this.clearPreservedFormData();
              
        // ✅ Final Redirect (Hard redirect to break Angular routing)
        const loginDataRaw = localStorage.getItem('loginData');
        const loginData = loginDataRaw ? JSON.parse(loginDataRaw) : null;
        
        // ✅ CRITICAL FIX: Always set isKYC to true after successful skills submission
        if (loginData) {
          loginData.isKYC = true;
          localStorage.setItem('loginData', JSON.stringify(loginData));
          console.log('[submitSkills] Set isKYC to true in localStorage');
        }

        // Use hard redirect to break component lifecycle
              window.location.href = '/jobseeker/candidate-dashboard';
      },
      error: (error) => {
        console.error('Skills submission failed:', error);
        
        this.toastService.add({
          severity: 'error',
          summary: 'Skills Submission Failed',
          detail: 'Failed to save skills. Please try again.',
          life: 4000
        });
      }
    });
  }

  getDegreeIdFromValue(degree: any): number | null {
    if (!degree) return null;
    if (typeof degree === 'number') return degree;

    const found = this.masterData.degrees?.find((d: any) =>
      d.degreeName?.toLowerCase() === String(degree).toLowerCase() ||
      d.degreeID?.toString() === String(degree)
    );
    return found ? found.degreeID : null;
  }

  get keySkillArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray;
  }

  createKeySkillFormGroup() {
    return this.fb.group({
      skillID: [null, Validators.required],
      years: [null, [Validators.required, Validators.min(0)]],
      months: [null, [Validators.required, Validators.min(0), Validators.max(11)]],
      primary: [false]
    });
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

  onPostalCodeInput(event: any) {
    const countryID = this.candidateFormGroup?.get('countryID')?.value;
    let value = event.target.value;
    if (countryID === 101 || countryID === 231) {
      // India or US: only numbers, max 10 digits
      value = value.replace(/[^0-9]/g, '').slice(0, 10);
    } else if (countryID === 39) {
      // Canada: alphanumeric, max 10 chars
      value = value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
    } else {
      // Others: alphanumeric, max 10 chars
      value = value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
    }
    event.target.value = value;
    this.candidateFormGroup.get('postalCode')?.setValue(value, { emitEvent: false });
  }

  onNoticePeriodInput(event: any, exp: AbstractControl) {
    let value = event.target.value;
    if (value.length > 3) {
      value = value.slice(0, 3);
      event.target.value = value;
    }
    exp.get('noticePeriod')?.setValue(value, { emitEvent: false });
  }

  get isSkillFormValid() {
    console.log('[isSkillFormValid] userSkills data:', this.userSkills);
    
    // ✅ FIXED: Only validate if user has actually started filling the form
    // Don't show validation errors immediately when page loads
    const hasUserStartedFilling = this.userSkills.some((s: any) => 
      s && (s.skillID !== null || s.years !== null || s.months !== null)
    );
    
    if (!hasUserStartedFilling) {
      console.log('[isSkillFormValid] User hasn\'t started filling skills yet');
      return true; // Don't block submission if user hasn't started
    }
    
    // Check if at least one skill has skillID and years
    const hasValidSkills = this.userSkills.some((s: any) => s && s.skillID && s.years !== null && s.years !== undefined && s.years !== '');
    console.log('[isSkillFormValid] Has valid skills:', hasValidSkills);
    
    if (!hasValidSkills) {
      console.log('[isSkillFormValid] No valid skills found');
      return false;
    }
    
    // Check for duplicate skills
    const skillIDs = this.userSkills
      .map((skill: any) => {
        if (skill && skill.skillID) {
          if (typeof skill.skillID === 'object' && skill.skillID !== null) {
            return skill.skillID.value;
          } else if (typeof skill.skillID === 'string' || typeof skill.skillID === 'number') {
            return skill.skillID;
          }
        }
        return null;
      })
      .filter((id: any) => id && id.toString().trim() !== '');
    
    // Check for duplicates
    const uniqueSkillIDs = new Set(skillIDs);
    const hasDuplicates = skillIDs.length !== uniqueSkillIDs.size;
    console.log('[isSkillFormValid] Has duplicates:', hasDuplicates);
    
    const result = !hasDuplicates;
    console.log('[isSkillFormValid] Final result:', result);
    return result;
  }

  // New method to check if experience form is valid
  get isExperienceFormValid(): boolean {
    if (!this.experienceFormGroup) {
      console.log('[isExperienceFormValid] No experience form group');
      return false; // If form doesn't exist, consider it invalid
    }

    const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
    if (!experienceArray || experienceArray.length === 0) {
      console.log('[isExperienceFormValid] No experience entries');
      return false; // If no experience entries, consider it invalid - user must have at least one experience
    }

    console.log('[isExperienceFormValid] Checking', experienceArray.length, 'experience entries');

    for (let i = 0; i < experienceArray.length; i++) {
      const expGroup = experienceArray.at(i) as FormGroup;
      
      // Check required fields for each experience entry
      const companyName = expGroup.get('companyName')?.value;
      const jobTitle = expGroup.get('jobTitle')?.value;
      const startDate = expGroup.get('startDate')?.value;
      const isWorkingCurrently = expGroup.get('isWorkingCurrently')?.value;
      const noticePeriod = expGroup.get('noticePeriod')?.value;
      
      console.log(`[isExperienceFormValid] Experience ${i + 1}:`, {
        companyName,
        jobTitle,
        startDate,
        isWorkingCurrently,
        noticePeriod
      });
      
      // Validate required fields for all experience entries
      if (!companyName || companyName.trim() === '') {
        console.log(`[isExperienceFormValid] Experience ${i + 1}: Company name missing`);
        return false;
      }
      
      if (!jobTitle || jobTitle.trim() === '') {
        console.log(`[isExperienceFormValid] Experience ${i + 1}: Job title missing`);
        return false;
      }
      
      // ✅ ENHANCED: Strict validation for start date - must be filled for ALL experience entries
      if (!startDate || startDate === '' || startDate === null || startDate === undefined) {
        console.log(`[isExperienceFormValid] Experience ${i + 1}: Start date missing or invalid`);
        return false;
      }
      
      // Validate notice period for first experience if currently working
      if (i === 0 && isWorkingCurrently && (!noticePeriod || noticePeriod === '')) {
        console.log(`[isExperienceFormValid] Experience ${i + 1}: Notice period missing for currently working`);
        return false;
      }
    }
    
    console.log('[isExperienceFormValid] All validations passed');
    return true;
  }

  onSkillYearsInput(event: any, i: number) {
    let value = event.target.value.replace(/[^0-9]/g, '');
    if (value.length > 2) value = value.slice(0, 2);
    let num = parseInt(value, 10);
    if (isNaN(num)) {
      num = 0;
    } else if (num > 99) {
      num = 99;
    }
    event.target.value = num === 0 ? '' : num;
    this.keySkillArray.at(i).get('years')?.setValue(num, { emitEvent: false });
  }

  onSkillMonthsInput(event: any, i: number) {
    let value = event.target.value.replace(/[^0-9]/g, '');
    if (value.length > 2) value = value.slice(0, 2);
    let num = parseInt(value, 10);
    if (isNaN(num)) {
      num = 0;
    } else if (num > 11) {
      num = 11;
    }
    event.target.value = num === 0 ? '' : num;
    this.keySkillArray.at(i).get('months')?.setValue(num, { emitEvent: false });
  }

  onOverallExperienceInput(event: any) {
    let value = event.target.value.replace(/[^0-9]/g, '');
    if (value.length > 2) value = value.slice(0, 2);
    let num = parseInt(value, 10);
    if (isNaN(num)) {
      num = 0;
    } else if (num > 50) {
      num = 50;
    }
    event.target.value = num === 0 ? '' : num;
    this.candidateFormGroup.get('overallExperience')?.setValue(num, { emitEvent: false });
  }

  // Parse phone number to extract country code and number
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

  // Validate phone number against all available countries to find the correct country code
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
      { countryCode: '+44', pattern: /^[1-9]\d{9,10}$/, countries: ['United Kingdom'] }, // UK: 10-11 digits, starts with 1-9
      { countryCode: '+61', pattern: /^[2-9]\d{8}$/, countries: ['Australia'] }, // Australia: 9 digits, starts with 2-9
      { countryCode: '+49', pattern: /^[1-9]\d{10,11}$/, countries: ['Germany'] }, // Germany: 11-12 digits, starts with 1-9
      { countryCode: '+86', pattern: /^[1-9]\d{10}$/, countries: ['China'] }, // China: 11 digits, starts with 1-9
      { countryCode: '+81', pattern: /^[1-9]\d{9}$/, countries: ['Japan'] }, // Japan: 10 digits, starts with 1-9
      { countryCode: '+82', pattern: /^[1-9]\d{9}$/, countries: ['South Korea'] }, // South Korea: 10 digits, starts with 1-9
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
          
          // ✅ ENHANCED: Check for specific area codes that are more likely to be Canadian
          const canadianSpecificAreaCodes = [
            '204', '226', '236', '249', '250', '289', '306', '343', '354', '365',
            '403', '416', '418', '431', '437', '438', '450', '506', '514', '519',
            '548', '579', '581', '587', '604', '613', '639', '647', '705', '709',
            '778', '780', '782', '807', '819', '825', '867', '873', '902', '905'
          ];
          
          if (canadianSpecificAreaCodes.includes(areaCode)) {
            console.log('[validateNumberAgainstCountries] Canadian-specific area code detected:', areaCode);
            return { 
              countryCode: '+1', 
              number: phoneNumber,
              preferredCountry: 'Canada'
            };
          }
          
          // ✅ ENHANCED: Improved area code validation with explicit US area code detection
          if (canadianAreaCodes.includes(areaCode)) {
            console.log('[validateNumberAgainstCountries] Canadian area code detected:', areaCode);
            return { 
              countryCode: '+1', 
              number: phoneNumber,
              preferredCountry: 'Canada'
            };
          } else if (usAreaCodes.includes(areaCode)) {
            console.log('[validateNumberAgainstCountries] US area code detected:', areaCode);
            return { 
              countryCode: '+1', 
              number: phoneNumber,
              preferredCountry: 'United States'
            };
          } else {
            // Fallback: Default to US for +1 numbers that don't match known area codes
            console.log('[validateNumberAgainstCountries] Unknown area code, defaulting to US:', areaCode);
            return { 
              countryCode: '+1', 
              number: phoneNumber,
              preferredCountry: 'United States'
            };
          }
        }
        
        // For India, return immediately
        if (rule.countryCode === '+91') {
          console.log('[validateNumberAgainstCountries] Indian number confirmed');
          return { 
            countryCode: '+91', 
            number: phoneNumber,
            preferredCountry: 'India'
          };
        }
        
        return { countryCode: rule.countryCode, number: phoneNumber };
      }
    }
    
    // If no specific validation rule matches, try to find by country ISD code
    for (const country of this.masterData.countries) {
      if (country.isdCode) {
        const countryCode = `+${country.isdCode}`;
        // Basic validation based on country code
        if (this.isValidPhoneNumberForCountry(phoneNumber, countryCode)) {
          console.log('[validateNumberAgainstCountries] Found valid country by ISD code:', {
            countryCode: countryCode,
            countryName: country.countryName,
            phoneNumber: phoneNumber
          });
          return { countryCode: countryCode, number: phoneNumber };
        }
      }
    }
    
    console.log('[validateNumberAgainstCountries] No valid country found for number:', phoneNumber);
    // Don't default to any specific country if no validation passes
    // Let the phone picker handle it based on the number format
    return null;
  }

  // Basic phone number validation for a specific country
  private isValidPhoneNumberForCountry(phoneNumber: string, countryCode: string): boolean {
    console.log('[isValidPhoneNumberForCountry] Validating:', { phoneNumber, countryCode });
    
    switch (countryCode) {
      case '+1': // US/Canada
        const isValidUS = /^[2-9]\d{9}$/.test(phoneNumber); // 10 digits, starts with 2-9
        console.log('[isValidPhoneNumberForCountry] US/Canada validation result:', isValidUS);
        return isValidUS;
      case '+91': // India
        const isValidIndia = /^[6-9]\d{9}$/.test(phoneNumber); // 10 digits, starts with 6-9
        console.log('[isValidPhoneNumberForCountry] India validation result:', isValidIndia, 'for number:', phoneNumber);
        return isValidIndia;
      case '+44': // UK
        const isValidUK = /^[1-9]\d{9,10}$/.test(phoneNumber); // 10-11 digits, starts with 1-9
        console.log('[isValidPhoneNumberForCountry] UK validation result:', isValidUK);
        return isValidUK;
      case '+61': // Australia
        const isValidAU = /^[2-9]\d{8}$/.test(phoneNumber); // 9 digits, starts with 2-9
        console.log('[isValidPhoneNumberForCountry] Australia validation result:', isValidAU);
        return isValidAU;
      case '+49': // Germany
        const isValidDE = /^[1-9]\d{10,11}$/.test(phoneNumber); // 11-12 digits, starts with 1-9
        console.log('[isValidPhoneNumberForCountry] Germany validation result:', isValidDE);
        return isValidDE;
      default:
        // For other countries, basic validation: 7-15 digits
        const isValidDefault = /^\d{7,15}$/.test(phoneNumber);
        console.log('[isValidPhoneNumberForCountry] Default validation result:', isValidDefault);
        return isValidDefault;
    }
  }

  // ✅ NEW: Update phone picker based on form state/country changes
  public updatePhonePickerFromFormContext() {
    const selectedCountryID = this.candidateFormGroup?.get('countryID')?.value;
    const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
    
    if (!selectedCountryID || !currentPhoneNumber) return;
    
    console.log('[updatePhonePickerFromFormContext] Updating phone picker based on form context');
    
    const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
    if (!selectedCountry) return;
    
    // Parse the current phone number to get the actual number without country code
    const parsedPhone = this.parsePhoneNumber(currentPhoneNumber);
    if (!parsedPhone) return;
    
    // Determine the correct country code based on form context
    let correctCountryCode = '+1'; // Default
    let correctCountryName = 'United States'; // Default
    
    if (selectedCountry.countryName === 'Canada') {
      correctCountryCode = '+1';
      correctCountryName = 'Canada';
    } else if (selectedCountry.countryName === 'United States') {
      correctCountryCode = '+1';
      correctCountryName = 'United States';
    } else if (selectedCountry.countryName === 'India') {
      correctCountryCode = '+91';
      correctCountryName = 'India';
    }
    
    // Find the country detail for the phone picker
    const countryDetail = this.masterData.countries.find((c: any) => 
      c.countryName === correctCountryName && c.isdCode
    );
    
    if (countryDetail) {
      console.log('[updatePhonePickerFromFormContext] Updating phone picker:', {
        countryName: correctCountryName,
        countryCode: correctCountryCode,
        phoneNumber: parsedPhone.number
      });
      
      // Update the phone picker with the correct country
      this.forceUpdatePhonePicker(correctCountryCode, parsedPhone.number, correctCountryName);
    }
  }

  // ✅ NEW: Force fix phone picker for current issue
  public forceFixPhonePicker() {
    console.log('[forceFixPhonePicker] Forcing phone picker fix for current issue');
    
    const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
    const selectedCountryID = this.candidateFormGroup?.get('countryID')?.value;
    
    if (!currentPhoneNumber) {
      console.log('[forceFixPhonePicker] No phone number found');
      return;
    }
    
    console.log('[forceFixPhonePicker] Current phone number:', currentPhoneNumber);
    console.log('[forceFixPhonePicker] Selected country ID:', selectedCountryID);
    
    // If we have a country selected, use it to determine the correct phone country
    if (selectedCountryID) {
      const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
      if (selectedCountry) {
        console.log('[forceFixPhonePicker] Selected country:', selectedCountry.countryName);
        
        // For US numbers, force the phone picker to use US context
        if (selectedCountry.countryName === 'United States') {
          console.log('[forceFixPhonePicker] Forcing US context for phone picker');
          
          // Update the default phone country code to force US
          this.defaultPhoneCountryCode = '+1';
          
          // Update the selected country detail to US
          this.selectedCountryDetail = {
            dial_code: '+1',
            countryName: 'United States',
            name: 'United States',
            cca2: 'US' // This is important for the phone picker validation
          };
          
          // Force change detection
          this.cd.detectChanges();
          
          console.log('[forceFixPhonePicker] Phone picker updated to US context');
          return;
        }
      }
    }
    
    // If no country selected, try to parse the phone number and determine context
    const parsedPhone = this.parsePhoneNumber(currentPhoneNumber);
    if (parsedPhone) {
      console.log('[forceFixPhonePicker] Parsed phone:', parsedPhone);
      
      // For +1 numbers, check if it's a US area code
      if (parsedPhone.countryCode === '+1') {
        const areaCode = parsedPhone.number.substring(0, 3);
        console.log('[forceFixPhonePicker] Area code:', areaCode);
        
        // Canadian area codes
        const canadianAreaCodes = [
          '204', '226', '236', '249', '250', '289', '306', '343', '354', '365',
          '403', '416', '418', '431', '437', '438', '450', '506', '514', '519',
          '548', '579', '581', '587', '604', '613', '639', '647', '705', '709',
          '778', '780', '782', '807', '819', '825', '867', '873', '902', '905'
        ];
        
        if (!canadianAreaCodes.includes(areaCode)) {
          console.log('[forceFixPhonePicker] Area code not Canadian, forcing US context');
          
          // Force US context
          this.defaultPhoneCountryCode = '+1';
          this.selectedCountryDetail = {
            dial_code: '+1',
            countryName: 'United States',
            name: 'United States',
            cca2: 'US'
          };
          
          // Force change detection
          this.cd.detectChanges();
          
          console.log('[forceFixPhonePicker] Phone picker forced to US context');
        }
      }
    }
  }

  // ✅ NEW: Test method to manually trigger phone picker fix (for debugging)
  public testPhonePickerFix() {
    console.log('[testPhonePickerFix] Manual test of phone picker fix');
    this.forceFixPhonePicker();
    
    // Show a toast message to confirm the fix was applied
    this.toastService.add({
      severity: 'info',
      summary: 'Phone Picker Fix',
      detail: 'Phone picker context has been updated. Please check if the validation error is resolved.',
      life: 3000
    });
  }

  // Test method to verify phone number parsing (for debugging)
  private testPhoneNumberParsing() {
    const testNumbers = [
      "+1-3307483108",
      "+91-9407454442", 
      "+1 3307483108",
      "+91 9407454442",
      "+13307483108",
      "+919407454442",
      "3307483108", // Number without country code - should validate against all countries
      "9407454442"  // Indian number without country code
    ];
    
    console.log('[testPhoneNumberParsing] Testing phone number parsing:');
    testNumbers.forEach(number => {
      const result = this.parsePhoneNumber(number);
      console.log(`[testPhoneNumberParsing] "${number}" ->`, result);
    });

    // Test validation against countries
    console.log('[testPhoneNumberParsing] Testing validation against countries:');
    const numbersToValidate = ["3307483108", "9407454442", "1234567890"];
    numbersToValidate.forEach(number => {
      const result = this.validateNumberAgainstCountries(number);
      console.log(`[testPhoneNumberParsing] Validation for "${number}" ->`, result);
    });
  }

  // Retry phone number auto-fill when master data becomes available
  private retryPhoneNumberAutoFill(mobileNumber: string) {
    console.log('[retryPhoneNumberAutoFill] Retrying phone auto-fill with master data available');
    
    if (!this.masterData?.countries) {
      console.log('[retryPhoneNumberAutoFill] Master data still not available, will retry again');
      setTimeout(() => {
        this.retryPhoneNumberAutoFill(mobileNumber);
      }, 1000);
      return;
    }
    
    const phoneData = this.parsePhoneNumber(mobileNumber);
    if (phoneData) {
      // Set the country code for phone picker
      this.defaultPhoneCountryCode = phoneData.countryCode;
      
      // Find and set the country details for phone picker
      const country = this.masterData.countries.find((c: any) => 
        c.isdCode && `+${c.isdCode}` === phoneData.countryCode
      );
      
      if (country) {
        this.selectedCountryDetail = {
          dial_code: phoneData.countryCode,
          countryName: country.countryName,
          name: country.countryName
        };
        console.log('[retryPhoneNumberAutoFill] Set phone country details:', this.selectedCountryDetail);
      }
      
      console.log('[retryPhoneNumberAutoFill] Phone auto-fill completed:', {
        number: phoneData.number,
        countryCode: phoneData.countryCode,
        selectedCountryDetail: this.selectedCountryDetail
      });
    }
  }

  // Public method to manually trigger phone number auto-fill (for testing)
  public triggerPhoneNumberAutoFill() {
    console.log('[triggerPhoneNumberAutoFill] Manually triggering phone auto-fill');
    console.log('[triggerPhoneNumberAutoFill] Login data:', this.loginData);
    console.log('[triggerPhoneNumberAutoFill] Master data available:', !!this.masterData?.countries);
    
    if (this.loginData?.user?.mobile) {
      const mobileNumber = this.loginData.user.mobile;
      console.log('[triggerPhoneNumberAutoFill] Mobile number from login data:', mobileNumber);
      
      // Test parsing
      const phoneData = this.parsePhoneNumber(mobileNumber);
      console.log('[triggerPhoneNumberAutoFill] Parsed phone data:', phoneData);
      
      if (phoneData) {
        // Set the phone number in the form
        this.candidateFormGroup.patchValue({
          phoneNumber: phoneData.number
        });
        
        // Set the country code for phone picker
        this.defaultPhoneCountryCode = phoneData.countryCode;
        
        // Find and set the country details for phone picker
        if (this.masterData?.countries) {
          let country;
          
          // For +1 numbers, we need to validate to get the preferred country
          if (phoneData.countryCode === '+1') {
            const validatedData = this.validateNumberAgainstCountries(phoneData.number);
            if (validatedData && validatedData.preferredCountry) {
              country = this.masterData.countries.find((c: any) => 
                c.isdCode && `+${c.isdCode}` === phoneData.countryCode && c.countryName === validatedData.preferredCountry
              );
              console.log('[triggerPhoneNumberAutoFill] Looking for preferred country:', validatedData.preferredCountry, 'Found:', !!country);
            }
          }
          
          // If preferred country not found, fall back to any country with matching ISD code
          if (!country) {
            country = this.masterData.countries.find((c: any) => 
              c.isdCode && `+${c.isdCode}` === phoneData.countryCode
            );
          }
          
          if (country) {
            this.selectedCountryDetail = {
              dial_code: phoneData.countryCode,
              countryName: country.countryName,
              name: country.countryName
            };
            console.log('[triggerPhoneNumberAutoFill] Set phone country details:', this.selectedCountryDetail);
          }
        }
        
        console.log('[triggerPhoneNumberAutoFill] Phone auto-fill completed successfully');
      } else {
        console.log('[triggerPhoneNumberAutoFill] Failed to parse phone number');
      }
    } else {
      console.log('[triggerPhoneNumberAutoFill] No mobile number found in login data');
    }
  }

  // Comprehensive location parsing from entire resume
  private parseLocationFromResume(parsedResume: any): { stateFound: boolean; stateName: string; cityFound: boolean; cityName: string } {
    console.log('[parseLocationFromResume] Starting comprehensive location search');
    
    const result = {
      stateFound: false,
      stateName: '',
      cityFound: false,
      cityName: ''
    };
    
    // 1. Check basic details first
    const basic = parsedResume.basic || {};
    if (basic.stateName && basic.stateName.trim()) {
      result.stateFound = true;
      result.stateName = basic.stateName.trim();
      console.log('[parseLocationFromResume] Found state in basic details:', result.stateName);
    }
    
    if (basic.cityName && basic.cityName.trim()) {
      result.cityFound = true;
      result.cityName = basic.cityName.trim();
      console.log('[parseLocationFromResume] Found city in basic details:', result.cityName);
    }
    
    // 2. Check experience section for location information
    const experienceData = parsedResume.experience || [];
    for (const exp of experienceData) {
      // Check for location in experience entries
      if (exp.location && exp.location.trim() && !result.stateFound) {
        const locationParts = exp.location.split(',').map((part: string) => part.trim());
        
        // Look for state in location parts
        for (const part of locationParts) {
          if (this.isValidStateName(part)) {
            result.stateFound = true;
            result.stateName = part;
            console.log('[parseLocationFromResume] Found state in experience location:', result.stateName);
            break;
          }
        }
        
        // Look for city in location parts
        for (const part of locationParts) {
          if (this.isValidCityName(part) && !result.cityFound) {
            result.cityFound = true;
            result.cityName = part;
            console.log('[parseLocationFromResume] Found city in experience location:', result.cityName);
            break;
          }
        }
      }
      
      // Check for city field in experience
      if (exp.city && exp.city.trim() && !result.cityFound) {
        result.cityFound = true;
        result.cityName = exp.city.trim();
        console.log('[parseLocationFromResume] Found city in experience city field:', result.cityName);
      }
    }
    
    // 3. Check education section for location information
    const educationData = parsedResume.education || [];
    for (const edu of educationData) {
      if (edu.location && edu.location.trim() && !result.stateFound) {
        const locationParts = edu.location.split(',').map((part: string) => part.trim());
        
        for (const part of locationParts) {
          if (this.isValidStateName(part)) {
            result.stateFound = true;
            result.stateName = part;
            console.log('[parseLocationFromResume] Found state in education location:', result.stateName);
            break;
          }
        }
      }
    }
    
    // 4. Check address field for location information
    if (basic.streetAddress && basic.streetAddress.trim() && !result.stateFound) {
      const addressParts = basic.streetAddress.split(',').map((part: string) => part.trim());
      
      for (const part of addressParts) {
        if (this.isValidStateName(part)) {
          result.stateFound = true;
          result.stateName = part;
          console.log('[parseLocationFromResume] Found state in address:', result.stateName);
          break;
        }
      }
    }
    
    console.log('[parseLocationFromResume] Final result:', result);
    return result;
  }
  
  // Helper method to validate if a string looks like a state name
  private isValidStateName(name: string): boolean {
    if (!name || name.length < 2) return false;
    
    // Check if it's in our master data states
    if (this.masterData?.states) {
      const found = this.masterData.states.find((state: any) => 
        state.stateName.toLowerCase().includes(name.toLowerCase()) ||
        name.toLowerCase().includes(state.stateName.toLowerCase())
      );
      return !!found;
    }
    
    // Basic validation: state names are usually 2-20 characters and contain letters
    return /^[a-zA-Z\s]{2,20}$/.test(name);
  }
  
  // Helper method to validate if a string looks like a city name
  private isValidCityName(name: string): boolean {
    if (!name || name.length < 2) return false;
    
    // Check if it's in our master data cities
    if (this.masterData?.cities) {
      const found = this.masterData.cities.find((city: any) => 
        city.cityName.toLowerCase().includes(name.toLowerCase()) ||
        name.toLowerCase().includes(city.cityName.toLowerCase())
      );
      return !!found;
    }
    
    // Basic validation: city names are usually 2-30 characters and contain letters
    return /^[a-zA-Z\s]{2,30}$/.test(name);
  }

  // ✅ NEW: Robust method to update phone picker with country code
  private updatePhonePickerWithCountryCode(countryCode: string, phoneNumber: string, preferredCountry?: string) {
    console.log('[updatePhonePickerWithCountryCode] Updating phone picker:', { countryCode, phoneNumber, preferredCountry });
    
    // Step 1: Clear the phone number to prevent flickering
    this.candidateFormGroup.get('phoneNumber')?.setValue('');
    
    // Step 2: Set the country code first
    this.changedCountryCode = countryCode;
    this.defaultPhoneCountryCode = countryCode;
    
    // Step 3: Find and set the country detail
    if (this.masterData?.countries) {
      let country;
      
      if (preferredCountry) {
        country = this.masterData.countries.find((c: any) => 
          c.isdCode && `+${c.isdCode}` === countryCode && c.countryName === preferredCountry
        );
      }
      
      if (!country) {
        country = this.masterData.countries.find((c: any) => 
          c.isdCode && `+${c.isdCode}` === countryCode
        );
      }
      
      if (country) {
        this.selectedCountryDetail = {
          dial_code: countryCode,
          countryName: country.countryName,
          name: country.countryName
        };
        this.isPhoneCanada = preferredCountry?.toLowerCase() === 'canada';
        
        console.log('[updatePhonePickerWithCountryCode] Set country detail:', this.selectedCountryDetail);
      }
    }
    
    // Step 4: Force change detection
    this.cd.detectChanges();
    
    // Step 5: Set phone number after country code is established
    setTimeout(() => {
      this.candidateFormGroup.get('phoneNumber')?.setValue(phoneNumber);
      this.cd.detectChanges();
      console.log('[updatePhonePickerWithCountryCode] Phone number set:', phoneNumber);
      
      // Step 6: Reset the parsing flag
      setTimeout(() => {
        this.isParsedResumeFlow = false;
        console.log('[updatePhonePickerWithCountryCode] Reset isParsedResumeFlow flag');
      }, 300);
    }, 150);
  }

  // Force update the phone picker with correct country code and number
  private forceUpdatePhonePicker(countryCode: string, phoneNumber: string, preferredCountry?: string) {
    console.log('[forceUpdatePhonePicker] Forcing update with:', { countryCode, phoneNumber, preferredCountry });
    
    // ✅ ENHANCED: Clear the phone number first to prevent flickering
    this.candidateFormGroup.get('phoneNumber')?.setValue('');
    
    // Update the changed country code to force the phone picker to update
    this.changedCountryCode = countryCode;
    
    this.defaultPhoneCountryCode = countryCode;
    
    // Update the selected country detail
    if (this.masterData?.countries) {
      let country;
      
      // If we have a preferred country, try to find it first
      if (preferredCountry) {
        country = this.masterData.countries.find((c: any) => 
          c.isdCode && `+${c.isdCode}` === countryCode && c.countryName === preferredCountry
        );
        console.log('[forceUpdatePhonePicker] Looking for preferred country:', preferredCountry, 'Found:', !!country);
      }
      
      // If preferred country not found, fall back to any country with matching ISD code
      if (!country) {
        country = this.masterData.countries.find((c: any) => 
          c.isdCode && `+${c.isdCode}` === countryCode
        );
      }
      
      if (country) {
        this.selectedCountryDetail = {
          dial_code: countryCode,
          countryName: country.countryName,
          name: country.countryName
        };
        console.log('[forceUpdatePhonePicker] Updated selectedCountryDetail:', this.selectedCountryDetail);
      }
    }
    
    // ✅ ENHANCED: Force change detection multiple times to ensure the phone picker updates
    this.cd.detectChanges();
    
    // ✅ ENHANCED: Set the phone number after a delay to ensure country code is updated first
    setTimeout(() => {
      this.candidateFormGroup.get('phoneNumber')?.setValue(phoneNumber);
      this.cd.detectChanges();
      console.log('[forceUpdatePhonePicker] Phone number set after country code update:', phoneNumber);
    }, 100);
    
    // Add a longer delay to ensure the phone picker has time to process the changes
    setTimeout(() => {
      this.cd.detectChanges();
      console.log('[forceUpdatePhonePicker] Final change detection completed');
    }, 200);
    
    // Force the phone picker to re-initialize with the correct country
    setTimeout(() => {
      // Trigger the phone picker's ngOnChanges to force a re-initialization
      this.cd.detectChanges();
      console.log('[forceUpdatePhonePicker] Phone picker re-initialization triggered');
    }, 300);
    
    console.log('[forceUpdatePhonePicker] Phone picker update completed');
  }

  // Add a robust logout/session clear and go home method
  logoutAndGoHome() {
    // Clear all local/session storage and reset state
    try {
      localStorage.removeItem('loginData');
      localStorage.removeItem('registrationProgress');
      sessionStorage.clear();
      // Optionally clear any other app-specific state here
    } catch (e) {
      // Ignore errors
    }
    // Optionally reset component state
    this.loginData = null;
    this.masterData = getDefaultMasterData();
    this.candidateFormGroup?.reset();
    this.keySkillsFormGroup?.reset();
    this.experienceFormGroup?.reset();
    this.educationalQualificationFormGroup?.reset();
    // Navigate to home
    this.router.navigate(['/']);
  }

  onSkillSearch(event: any) {
    const searchTerm = (event && event.query) ? event.query.toLowerCase() : '';
    this.filteredSkillOptions = this.skillOptions.filter(
      skill => skill.label.toLowerCase().includes(searchTerm)
    );
    // Optionally, if no match, allow custom skill addition
    if (this.filteredSkillOptions.length === 0 && searchTerm.trim() !== '') {
      this.filteredSkillOptions = [{ label: `Add "${searchTerm}" as new skill`, value: null, custom: true }];
    }
  }

  onSkillDropdownSelect(option: any, i: number) {
    const skillControl = this.keySkillArray?.at(i);
    if (!skillControl) return;
    
    // Get the selected skill ID
    const selectedSkillID = typeof option === 'object' ? option.value : option;
    
    // Check for duplicate skills (skip current row)
    const currentSkills = this.keySkillArray.value;
    const isDuplicate = currentSkills.some((skill: any, index: number) => {
      if (index === i) return false; // Skip current row
      
      // Handle different skill ID formats
      let existingSkillID;
      if (typeof skill.skillID === 'object' && skill.skillID !== null) {
        existingSkillID = skill.skillID.value;
      } else if (typeof skill.skillID === 'string' || typeof skill.skillID === 'number') {
        existingSkillID = skill.skillID;
      } else {
        return false; // No skill ID to compare
      }
      
      // Compare skill IDs
      return existingSkillID.toString() === selectedSkillID.toString();
    });
    
    if (isDuplicate) {
      console.log('Duplicate skill detected:', selectedSkillID);
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skill',
        detail: 'This skill has already been added. Please select a different skill.',
        life: 3000
      });
      // Clear the current selection
      skillControl.get('skillID')?.setValue(null);
      return;
    }
    
    console.log('Setting skill:', option, 'at index:', i);
    
    if (option.custom) {
      // For custom skill, create a full object with label and value
      const customLabel = option.label.replace('Add "', '').replace('" as new skill', '');
      const customSkill = { label: customLabel, value: customLabel, custom: true };
      skillControl.get('skillID')?.setValue(customSkill);
    } else {
      // Set the full option object, not just the value
      skillControl.get('skillID')?.setValue(option);
    }
  }

  async addNewSkill(skillName: string, index: number): Promise<void> {
    try {
      console.log('[addNewSkill] Adding new skill:', skillName, 'at index:', index);
      
      const newSkill = await this.newSkillUtilService.addSkillAndUpdateMasterData(skillName, this.loginData);
      if (newSkill) {
        console.log('[addNewSkill] New skill created:', newSkill);
        
        // Update the userSkills array with the new skill
        if (this.userSkills[index]) {
          this.userSkills[index].skillID = { label: newSkill.skillName, value: newSkill.skillID };
          console.log('[addNewSkill] Updated userSkills array:', this.userSkills[index]);
        }
        
        // Also update the form control for consistency
        const skillControl = this.keySkillArray?.at(index);
        if (skillControl) {
          skillControl.get('skillID')?.setValue({ label: newSkill.skillName, value: newSkill.skillID });
        }
        
        // Update the filtered options to include the new skill
        this.updateFilteredSkillOptions();
        
        // Force change detection
        this.cd.detectChanges();
        
        console.log('[addNewSkill] Skill added successfully');
      }
    } catch (error) {
      console.error('Failed to add new skill:', error);
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to add new skill. Please try again.',
      });
    }
  }

  // Helper: Validate required fields for a given form group and field list
  // Helper method to get form errors for debugging
  getFormErrors(formGroup: FormGroup): any {
    const errors: any = {};
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      if (control && control.errors) {
        errors[key] = control.errors;
      }
    });
    return errors;
  }

  validateRequiredFields(formGroup: FormGroup, requiredFields: string[]): { isValid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];
    
    // Mark all controls as touched to trigger validation display
    this.markAllAsTouched(formGroup);
    
    requiredFields.forEach(field => {
      const control = formGroup.get(field);
      if (!control) {
        missingFields.push(field);
        return;
      }
      
      // Debug logging for phone number
      if (field === 'phoneNumber') {
        console.log('[validateRequiredFields] Phone number validation:', {
          value: control.value,
          valid: control.valid,
          invalid: control.invalid,
          errors: control.errors,
          touched: control.touched,
          dirty: control.dirty
        });
      }
      
      // Check if control is invalid (this includes required validation)
      if (control.invalid) {
        missingFields.push(field);
      }
      
      // Also check for empty values as a fallback
      const value = control.value;
      if (value === null || value === undefined || value === '' || 
          (Array.isArray(value) && value.length === 0) ||
          (typeof value === 'object' && Object.keys(value).length === 0)) {
        if (!missingFields.includes(field)) {
          missingFields.push(field);
        }
      }
    });
    
    console.log('[validateRequiredFields] Validation result:', {
      isValid: missingFields.length === 0,
      missingFields: missingFields
    });
    
    return {
      isValid: missingFields.length === 0,
      missingFields: missingFields
    };
  }

  // Utility: Remove null/empty string fields from an object
  private cleanEmploymentPayload(employment: any): any {
    const cleaned: any = {};
    Object.keys(employment).forEach(key => {
      const value = employment[key];
      if (
        value !== null &&
        value !== undefined &&
        !(typeof value === 'string' && value.trim() === '')
      ) {
        cleaned[key] = value;
      }
    });
    return cleaned;
  }

  get degreeOptions() {
    return (this.masterData.degrees || []).map(d => ({ label: d.degreeName, value: d.degreeID }));
  }

  get EducationalQualificationFormGroups(): FormGroup[] {
    return this.EducationalQualificationArray?.controls as FormGroup[] || [];
  }

  get employmentTypeOptions() {
    return (this.masterData.jobTypes || []).map(jt => ({ label: jt.jobTypeName, value: jt.jobTypeID }));
  }

  get defaultPhoneCountryCode(): string {
    // Use a stable value to prevent ExpressionChangedAfterItHasBeenCheckedError
    // If changedCountryCode is set and not empty, use it
    if (this.changedCountryCode && this.changedCountryCode !== '') {
      return this.changedCountryCode;
    }
    
    // If we have a selectedCountryDetail with dial_code, use it
    if (this.selectedCountryDetail && this.selectedCountryDetail.dial_code) {
      return this.selectedCountryDetail.dial_code;
    }
    
    // Check if we have a parsed phone number with country code
    if (this.loginData?.user?.mobile) {
      const phoneData = this.parsePhoneNumber(this.loginData.user.mobile);
      if (phoneData && phoneData.countryCode) {
        return phoneData.countryCode;
      }
    }
    
    // Fallback to user's country or default
    if (this.loginData?.user?.countryID && this.masterData?.countries) {
      const userCountry = this.masterData.countries.find((c: any) => c.countryID === this.loginData.user.countryID);
      if (userCountry && userCountry.isdCode) {
        return `+${userCountry.isdCode}`;
      }
    }
    
    // Final fallback
    return '+91';
  }

  set defaultPhoneCountryCode(value: string) {
    this.changedCountryCode = value;
  }

  // Method to preserve current form data
  private preserveFormData() {
    if (this.candidateFormGroup) {
      console.log('[preserveFormData] Preserving form data. Current state:', {
        stateID: this.candidateFormGroup.get('stateID')?.value,
        cityID: this.candidateFormGroup.get('cityID')?.value,
        stateOptions: this.stateOptions.length,
        cityOptions: this.cityOptions.length,
        selectedStateOption: this.selectedStateOption,
        selectedCityOption: this.selectedCityOption,
        changedCountryCode: this.changedCountryCode,
        selectedCountryDetail: this.selectedCountryDetail,
        isPhoneVerified: this.isPhoneVerified,
        phoneNumber: this.candidateFormGroup.get('phoneNumber')?.value
      });
      
      this.preservedFormData = {
        ...this.candidateFormGroup.value,
        states: this.states,
        cities: this.cities,
        stateOptions: this.stateOptions,
        cityOptions: this.cityOptions,
        // Preserve phone country information
        changedCountryCode: this.changedCountryCode,
        selectedCountryDetail: this.selectedCountryDetail,
        isPhoneVerified: this.isPhoneVerified,
        verifiedPhoneNumber: this.verifiedPhoneNumber,
        verifiedCountryDetail: this.verifiedCountryDetail
      };
      
      console.log('[preserveFormData] Form data preserved:', {
        ...this.preservedFormData,
        selectedCountryDetail: this.preservedFormData.selectedCountryDetail
      });
    }
  }

  // Method to restore preserved form data
  private restoreFormData() {
    if (this.preservedFormData && this.candidateFormGroup && this.activeSection === 1) {
      console.log('[restoreFormData] Restoring form data for section 1:', this.preservedFormData);
      
      // Set flag to prevent interference during restoration
      this.isRestoringFormData = true;
      
      // Restore states and cities first
      this.states = this.preservedFormData.states || [];
      this.cities = this.preservedFormData.cities || [];
      this.stateOptions = this.preservedFormData.stateOptions || [];
      this.cityOptions = this.preservedFormData.cityOptions || [];
      
      // Restore phone country information BEFORE form values
      if (this.preservedFormData.changedCountryCode) {
        this.changedCountryCode = this.preservedFormData.changedCountryCode;
        console.log('[restoreFormData] Restored changedCountryCode:', this.changedCountryCode);
      }
      if (this.preservedFormData.selectedCountryDetail) {
        this.selectedCountryDetail = this.preservedFormData.selectedCountryDetail;
        console.log('[restoreFormData] Restored selectedCountryDetail:', this.selectedCountryDetail);
      }
      if (this.preservedFormData.isPhoneVerified !== undefined) {
        this.isPhoneVerified = this.preservedFormData.isPhoneVerified;
        console.log('[restoreFormData] Restored isPhoneVerified:', this.isPhoneVerified);
      }
      if (this.preservedFormData.verifiedPhoneNumber) {
        this.verifiedPhoneNumber = this.preservedFormData.verifiedPhoneNumber;
        console.log('[restoreFormData] Restored verifiedPhoneNumber:', this.verifiedPhoneNumber);
      }
      if (this.preservedFormData.verifiedCountryDetail) {
        this.verifiedCountryDetail = this.preservedFormData.verifiedCountryDetail;
        console.log('[restoreFormData] Restored verifiedCountryDetail:', this.verifiedCountryDetail);
      }
      
      // Trigger change detection to update the options arrays
      this.cd.detectChanges();
      
      // Now restore form values after options are populated
      this.candidateFormGroup.patchValue(this.preservedFormData);
      
      // Ensure form controls are properly set with the restored values
      if (this.preservedFormData.stateID) {
        this.candidateFormGroup.get('stateID')?.setValue(this.preservedFormData.stateID);
      }
      if (this.preservedFormData.cityID) {
        this.candidateFormGroup.get('cityID')?.setValue(this.preservedFormData.cityID);
      }
      
      // Initialize phone picker with restored country information
      this.initializePhonePickerWithRestoredData();
      
      // Auto-fill phone number if not already set and available in login data
      if (!this.candidateFormGroup.get('phoneNumber')?.value && this.loginData?.user?.mobile) {
        const mobileNumber = this.loginData.user.mobile;
        console.log('[restoreFormData] Auto-filling phone from login data during restoration:', mobileNumber);
        
        const phoneData = this.parsePhoneNumber(mobileNumber);
        if (phoneData) {
          this.candidateFormGroup.patchValue({
            phoneNumber: phoneData.number
          });
          
          // Update phone country code if not already set
          if (!this.changedCountryCode) {
            this.defaultPhoneCountryCode = phoneData.countryCode;
          }
          
          console.log('[restoreFormData] Phone auto-filled during restoration:', {
            number: phoneData.number,
            countryCode: phoneData.countryCode
          });
        }
      }
      
      // Trigger another change detection to ensure dropdowns update
      this.cd.detectChanges();
      
      console.log('[restoreFormData] Form data restored. Current state:', {
        stateID: this.candidateFormGroup.get('stateID')?.value,
        cityID: this.candidateFormGroup.get('cityID')?.value,
        stateOptions: this.stateOptions.length,
        cityOptions: this.cityOptions.length,
        selectedStateOption: this.selectedStateOption,
        selectedCityOption: this.selectedCityOption,
        changedCountryCode: this.changedCountryCode,
        selectedCountryDetail: this.selectedCountryDetail,
        isPhoneVerified: this.isPhoneVerified,
        countryID: this.candidateFormGroup.get('countryID')?.value
      });
      
      // Clear preserved data after restoration
      this.preservedFormData = null;
      
      // Reset the restoration flag after a short delay to allow all updates to complete
      setTimeout(() => {
        this.isRestoringFormData = false;
        console.log('[restoreFormData] Restoration completed, flag reset');
      }, 100);
    }
  }

  // Method to initialize phone picker with restored country data
  private initializePhonePickerWithRestoredData() {
    if (this.selectedCountryDetail && this.selectedCountryDetail.dial_code) {
      // Ensure the phone picker gets the correct country code
      const countryCode = this.selectedCountryDetail.dial_code;
      if (countryCode !== this.changedCountryCode) {
        this.changedCountryCode = countryCode;
        console.log('[initializePhonePickerWithRestoredData] Set changedCountryCode to:', countryCode);
      }
      
      // Don't update defaultPhoneCountryCode here as it can cause ExpressionChangedAfterItHasBeenCheckedError
      // The getter will automatically return the correct value based on changedCountryCode
      
      console.log('[initializePhonePickerWithRestoredData] Phone picker initialized with country:', {
        dial_code: this.selectedCountryDetail.dial_code,
        countryName: this.getSelectedCountryName(),
        selectedCountryDetail: this.selectedCountryDetail
      });
    }
  }

  // Method to clear preserved form data
  private clearPreservedFormData() {
    this.preservedFormData = null;
  }

  // Helper method to ensure data persistence
  private ensureDataPersistence(dataType: string, data: any) {
    try {
      // Get current loginData from localStorage
      const currentLoginData = localStorage.getItem('loginData');
      const updatedLoginData = currentLoginData ? JSON.parse(currentLoginData) : this.loginData;
      
      // Initialize userDetail if it doesn't exist
      if (!updatedLoginData.userDetail) {
        updatedLoginData.userDetail = {};
      }
      
      // Store the data based on type
      switch (dataType) {
        case 'userEducations':
          updatedLoginData.userEducations = data;
          break;
        case 'userEducation':
          updatedLoginData.userEducation = data;
          break;
        case 'userEmployments':
          updatedLoginData.userEmployments = data;
          break;
        case 'userSkills':
          updatedLoginData.userSkills = data;
          break;
      }
      
      // Update both local variable and localStorage
      this.loginData = updatedLoginData;
      localStorage.setItem('loginData', JSON.stringify(updatedLoginData));
      
      console.log(`[ensureDataPersistence] ${dataType} data stored successfully:`, data);
      console.log(`[ensureDataPersistence] Full loginData after ${dataType} storage:`, updatedLoginData);
      
      return true;
    } catch (error) {
      console.error(`[ensureDataPersistence] Error storing ${dataType} data:`, error);
      return false;
    }
  }

  // Methods for skills display (similar to view-applied-candidate-details)
  getSkillsDisplay(skills: any[]): string {
    if (!skills || !Array.isArray(skills)) return '';
    const isExpanded = this.expandedSkills.has('parsed');
    const skillsToShow = isExpanded ? skills : skills.slice(0, 7);
    return skillsToShow.map((s: any) => s.skill).join(', ');
  }

  isSkillsExpanded(): boolean {
    return this.expandedSkills.has('parsed');
  }

  toggleSkillsExpand(): void {
    if (this.expandedSkills.has('parsed')) {
      this.expandedSkills.delete('parsed');
    } else {
      this.expandedSkills.add('parsed');
    }
  }

  // Track expanded skills state
  private expandedSkills = new Set<string>();

  // Method to get the selected country name for the phone picker
  getSelectedCountryName(): string {
    if (this.selectedCountryDetail && this.selectedCountryDetail.name) {
      if (typeof this.selectedCountryDetail.name === 'string') {
        return this.selectedCountryDetail.name;
      } else if (typeof this.selectedCountryDetail.name === 'object') {
        return this.selectedCountryDetail.name.common || this.selectedCountryDetail.name.official || '';
      }
    }
    return '';
  }

  // ✅ NEW: Method to get current phone number for OTP
  getCurrentPhoneNumberForOtp(): string {
    const phoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
    return phoneNumber || '';
  }

  // ✅ NEW: Method to get current country code for OTP
  getCurrentCountryCodeForOtp(): string {
    // Use the current phone picker country code if available
    if (this.defaultPhoneCountryCode) {
      return this.defaultPhoneCountryCode;
    }
    
    // Fallback to selected country detail
    if (this.selectedCountryDetail?.dial_code) {
      return this.selectedCountryDetail.dial_code;
    }
    
    // Final fallback
    return '+91';
  }

  // Method to check if the current country is Canada
  isCurrentCountryCanada(): boolean {
    // Use the phone-specific Canada flag if available
    if (this.isPhoneCanada !== undefined) {
      return this.isPhoneCanada;
    }
    
    // Check if we have a preferred country from phone parsing
    if (this.selectedCountryDetail?.name) {
      return this.selectedCountryDetail.name.toLowerCase() === 'canada';
    }
    
    // Fallback to checking the country name
    const countryName = this.getSelectedCountryName();
    return countryName.toLowerCase() === 'canada';
  }

  // Helper method to sync userSkills array to form array
  syncUserSkillsToFormArray() {
    if (!this.keySkillsFormGroup) return;
    
    const formArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    if (!formArray) return;
    
    // Clear existing form array
    while (formArray.length > 0) {
      formArray.removeAt(0);
    }
    
    // Add form groups for each skill in userSkills
    this.userSkills.forEach((skill: any) => {
      const formGroup = this.createKeySkillFormGroup();
      formGroup.patchValue({
        skillID: skill.skillID,
        years: skill.years,
        months: skill.months,
        primary: skill.primary
      });
      formArray.push(formGroup);
    });
  }

  // Helper method to ensure form array is properly initialized
  private ensureFormArrayInitialized() {
    if (!this.keySkillsFormGroup) {
      this.keySkillsFormGroup = this.fb.group({
        keySkillData: this.fb.array([])
      });
    }
    
    const formArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    if (!formArray) {
      this.keySkillsFormGroup.setControl('keySkillData', this.fb.array([]));
    }
  }

  onPrimaryChange(i: number) {
    this.syncUserSkillsToFormArray();
  }

  // ✅ NEW: Method to check if uploaded file is PDF
  isPdfFile(): boolean {
    if (!this.uploadedResume) return false;
    
    const fileName = this.uploadedResume.name || '';
    const fileType = this.uploadedResume.type || '';
    
    return fileName.toLowerCase().endsWith('.pdf') || fileType === 'application/pdf';
  }

  // ✅ NEW: Debug method to test phone number validation
  testPhoneNumberValidation(phoneNumber: string = '9700268509'): void {
    console.log('[testPhoneNumberValidation] Testing phone number:', phoneNumber);
    
    // Test the validation directly
    const result = this.validateNumberAgainstCountries(phoneNumber);
    console.log('[testPhoneNumberValidation] Validation result:', result);
    
    // Test the parsePhoneNumber method
    const parsed = this.parsePhoneNumber(phoneNumber);
    console.log('[testPhoneNumberValidation] Parse result:', parsed);
    
    // Test the Indian pattern specifically
    const indianPattern = /^[6-9]\d{9}$/;
    const isIndian = indianPattern.test(phoneNumber);
    console.log('[testPhoneNumberValidation] Indian pattern test:', {
      pattern: indianPattern.toString(),
      phoneNumber: phoneNumber,
      result: isIndian
    });
  }
}

