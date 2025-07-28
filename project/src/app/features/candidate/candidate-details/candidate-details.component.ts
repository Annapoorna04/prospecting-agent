import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MenuItem, MessageService, PrimeNGConfig } from 'primeng/api';
import { Subscription, debounceTime, lastValueFrom } from 'rxjs';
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
import { ActivatedRoute, Router } from '@angular/router';
import { Menu } from 'primeng/menu';
import { QuillEditorComponent } from 'ngx-quill';
import { CandidateService } from '../candidate.service';
import { CompanyService } from '../../company/services/company.service';
import { OtpVerificationService } from '../../../shared/components/otp-verification/otp-verification.service';
import { PaymentService } from '../../company/services/payment.service';
import { PostJobService } from '../../company/job-post/post-job.service';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { NewSkillUtilService } from '../../../shared/new-skill-util.service';
import { ChangeDetectorRef } from '@angular/core';
import { CountryService } from '../../company/services/country.service';
import { Location } from '@angular/common';
import { trigger, transition, style, animate, query, stagger, state } from '@angular/animations';
import { FormBuilder } from '@angular/forms';
import { OtpVerificationComponent } from '../../../shared/components/otp-verification/otp-verification.component';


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

  // addSkillsRow() {
  //   // Add to userSkills for legacy/compatibility
  //   this.userSkills.push({
  //     skillID: '',
  //     years: '',
  //     months: '',
  //     yearsOfExperience: 0,
  //     primary: false
  //   });
  //   // Also add a new FormGroup to the keySkillsFormArray for reactive form validation
  //   if (this.keySkillsFormGroup && this.keySkillsFormArray) {
  //     this.keySkillsFormArray.push(this.createKeySkillFormArray());
  //   }
  // }
  private animationTimer: any;

  selectedCountryID: number | null = null;

  @ViewChild(OtpVerificationComponent) otpComponent?: OtpVerificationComponent;
  private otpModalWasShown = false;
  private _buildSecondPageDataCallCount = 0;
  private _secondPageDataBuilt = false;

  filteredSkillOptions: any[] = [];

  // Add properties to preserve form data during navigation
  private preservedFormData: any = null;
  private isRestoringFormData: boolean = false;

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
    private otpVerificationService: OtpVerificationService,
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
  checkmarkStep: number = 0; // Track which steps should show checkmarks

  // Remove duplicate declaration and use only one
  resumeParsingCompleted = false;
  isFadingOut = false;
  // private animationTimer: any;

  ngOnInit() {
    if (!this.checkLoginValid()) return;
    this.loginData = this.userService.getLoginData();
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData;
      if (!this.masterData.countries || this.masterData.countries.length === 0) {
        this.commonService.getMasterData().subscribe((data: IMasterData) => {
          this.masterData = data;
          this.buildFristPageData();
        });
      } else {
        this.buildFristPageData();
      }
      // this.employmentTypeOptions = masterData.jobTypes?.map(jt => ({ label: jt.jobTypeName, value: jt.jobTypeID })) || [];
    });

    // Defensive: always check for valid loginData and countryID
    const progress = JSON.parse(localStorage.getItem('registrationProgress') || '{}');

    if (progress.section3 && this.loginData?.isKYC) {
      this.router.navigate(['/jobseeker/candidate-dashboard']);
      return;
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
      console.log('Countries:', this.countries);
      const loginCountryID = this.loginData?.user?.countryID;
      const countryList = this.masterData.countries || [];
      console.log('loginCountryID:', loginCountryID);
      console.log('countryList:', countryList);
      const userCountry = countryList.find(
        c => c && c.countryID !== undefined && String(c.countryID) === String(loginCountryID)
      );
      console.log('userCountry:', userCountry);
      this.countryName = userCountry ? userCountry.countryName : '';
      this.lastName = this.loginData?.user?.lastname || '';
      this.candidateFormGroup.patchValue({
        countryName: this.countryName,
        lastName: this.lastName
      });
      if (loginCountryID) {
        this.cities = this.getCitiesForCountry(loginCountryID);
        console.log('Cities for country', loginCountryID, ':', this.cities);
      }
      const cityID = this.candidateFormGroup?.get('cityID')?.value;
      if (cityID) {
        this.selectedCity = this.cities.find(c => c.value === cityID);
      }
      const allowedCountries = ['Canada', 'India', 'United States'];
      const allCountries = (this.masterData.countries || []);
      console.log('Loaded countries:', allCountries.map((c: any) => c.countryName));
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
      if (params?.id) {
        this.activeSection = +params.id;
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
        }
      } else {
        this.activeSection = 1;
        if (!this.candidateFormGroup) {
        this.buildFristPageData();
        }
        this.router.navigate(['/jobseeker/jobseeker-registration/1']);
        this.cd.detectChanges();
      }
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

    // Initialize at least one skill row
    // if (this.userSkills.length === 0) {
    //   this.addSkillsRow();
    // }

    // Add debug logging for experience form status
    if (this.experienceFormGroup) {
      this.experienceFormGroup.statusChanges.subscribe((status: string) => {
        console.log('Experience form status:', status);
        console.log('Experience Form Valid:', this.experienceFormGroup.valid);
        if (this.experienceFormArray && this.experienceFormArray.length > 0) {
          console.log('First experience group:', this.experienceFormArray.at(0).value);
          console.log('First experience group valid:', this.experienceFormArray.at(0).valid);
        }
      });
    }

    this.filteredSkillOptions = this.skillOptions;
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
    // Clear any existing timer first
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
    
    this.visibleParsingSteps = [];
    this.currentParsingStep = 0;
    this.isParsing = true;
    this.resumeParsingCompleted = false;

    const totalSteps = this.parsingSteps.length;
    let currentStep = 0;

    // Initialize with only the first step active
    this.visibleParsingSteps = [
      {
        ...this.parsingSteps[0],
        status: 'active'
      }
    ];

    this.animationTimer = setInterval(() => {
      // Only proceed if parsing is not completed
      if (this.resumeParsingCompleted) {
        clearInterval(this.animationTimer);
        // Mark the current step as done before showing completion
        if (this.visibleParsingSteps[currentStep]) {
          this.visibleParsingSteps[currentStep].status = 'done';
        }
        setTimeout(() => {
          this.isParsing = false;
          this.visibleParsingSteps = [];
        }, 1000);
        return;
      }

      // Progressive animation: move through steps one by one
      if (currentStep < totalSteps - 1) {
        // Mark current step as done
        if (this.visibleParsingSteps[currentStep]) {
          this.visibleParsingSteps[currentStep].status = 'done';
        }
        
        // Move to next step
        currentStep++;
        
        // Add new step to visible list
        this.visibleParsingSteps.push({
          ...this.parsingSteps[currentStep],
          status: 'active'
        });
        
        // Keep only the last 3 steps visible for better UX
        if (this.visibleParsingSteps.length > 3) {
          this.visibleParsingSteps.shift();
        }
        
        // Update statuses for proper fade effects
        if (this.visibleParsingSteps.length >= 3) {
          // First step becomes done (fade out)
          this.visibleParsingSteps[0].status = 'done';
          // Second step becomes active (main highlight)
          this.visibleParsingSteps[1].status = 'active';
          // Third step becomes fade-in
          this.visibleParsingSteps[2].status = 'fade-in';
        } else if (this.visibleParsingSteps.length === 2) {
          // First step becomes done (fade out)
          this.visibleParsingSteps[0].status = 'done';
          // Second step becomes active (main highlight)
          this.visibleParsingSteps[1].status = 'active';
        }
        
        // Force change detection to ensure UI updates
        this.cd.detectChanges();
        
        // Debug logging
        console.log('Step progression:', {
          currentStep,
          totalSteps,
          visibleSteps: this.visibleParsingSteps.map(s => ({ text: s.text, status: s.status }))
        });
      } else {
        // On the last step, keep it active until parsing completes
        // Don't mark as done until parsing actually completes
        if (this.visibleParsingSteps[currentStep]) {
          this.visibleParsingSteps[currentStep].status = 'active';
        }
      }
    }, 3000); // 3 seconds per step to prevent getting stuck
  }

  endParsingAnimation(): void {
    // Clear any existing timer
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
    
    // Mark the current step as done
    if (this.visibleParsingSteps.length > 0) {
      const lastStep = this.visibleParsingSteps[this.visibleParsingSteps.length - 1];
      if (lastStep) {
        lastStep.status = 'done';
      }
    }
    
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
    
    // Add logging for debugging
    console.log('viewResume called. uploadedResume:', this.uploadedResume);
    console.log('Type of uploadedResume:', typeof this.uploadedResume);
    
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
      console.log('Opening File/Blob resume at URL:', url);
      window.open(url, '_blank');
    } else if (typeof this.uploadedResume === 'string' && this.uploadedResume.trim() !== '') {
      // Use commonService.getFiles to fetch the file as a Blob and open it
      this.commonService.getFiles(this.uploadedResume).subscribe({
        next: (res: Blob) => {
          const url = URL.createObjectURL(res);
          console.log('Opening resume Blob from service at URL:', url);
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
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Resume not available',
        detail: 'The resume file could not be found or is invalid.',
        life: 3000
      });
      console.warn('Resume not available or invalid:', this.uploadedResume);
    }
  }

  removeResume(): void {
    // Defensive: Only clear resume, do not trigger logout or navigation
    this.uploadedResume = null;
    this.file = null;
    this.inputFileName = '';
    // If any logout or navigation is triggered here, prevent it
    // (No API call or localStorage/sessionStorage clearing should happen here)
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
      // Initialize at least one skill row if none exists
      if (this.userSkills.length === 0) {
        this.addSkillsRow();
      }
    }
    // Update the URL without reloading the component
    this.location.replaceState(`/jobseeker/jobseeker-registration/${sectionNumber}`);
  }

  isCanada = false
  buildFristPageData() {
    if (!this.checkLoginValid()) return;
    
    // Preserve current form data before rebuilding
    this.preserveFormData();
    
    // Ensure all required controls are present and match the template
    this.candidateFormGroup = new FormGroup({
      userID: new FormControl(this.loginData?.user.userID),
      userProfileID: new FormControl(0),
      detailID: new FormControl(0),
      firstName: new FormControl(this.loginData?.user?.firstName || '', { nonNullable: true, validators: [Validators.required] }),
      lastName: new FormControl(this.loginData?.user?.lastname || '', { nonNullable: true, validators: [Validators.required] }),
      email: new FormControl(this.loginData?.user?.email || '', { nonNullable: true, validators: [Validators.required, Validators.email] }),
      phoneNumber: new FormControl(this.loginData?.user?.phoneNumber || '', { nonNullable: true, validators: [Validators.required, Validators.maxLength(10)] }),
      countryID: new FormControl(this.loginData?.user?.countryID || '', { validators: [Validators.required] }),
      stateID: new FormControl('', { validators: [Validators.required] }),
      cityID: new FormControl('', { validators: [Validators.required] }),
      postalCode: new FormControl('', { validators: [Validators.minLength(5), Validators.maxLength(10)] }),
      overallExperience: new FormControl(''),
      educationalArrayData: new FormArray([this.createEducationalQualificationArray()]),
    });

    // Restore preserved data if available
    if (this.preservedFormData) {
      // Add a small delay to ensure the form is fully initialized
      setTimeout(() => {
        this.restoreFormData();
      }, 0);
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

    // Set states and cities if countryID is present
    const countryID = this.candidateFormGroup.value.countryID;
    if (countryID) {
      this.setStates(countryID);
      // Only update city options if stateID is already set
      if (this.candidateFormGroup.get('stateID')?.value) {
        this.setCities(this.candidateFormGroup.get('stateID')?.value);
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
    return this.candidateFormGroup.get('educationalArrayData') as FormArray;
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
      console.log(`Skipping buildSecondPageData call #${this._buildSecondPageDataCallCount} - already built`);
      return;
    }
    
    console.log(`Building second page data... (call #${this._buildSecondPageDataCallCount})`);
    console.log('loginData:', this.loginData);
    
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
    console.log('Experience form group created:', this.experienceFormGroup);
    console.log('First experience form values:', this.experienceFormGroup.get('experienceData.0')?.value);
    console.log('First experience form valid:', this.experienceFormGroup.get('experienceData.0')?.valid);
    
    // Initialize educational qualification form group
    this.buildEducationalQualificationFormGroup();
    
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
    // Always add at least one row
    if (this.keySkillsFormArray.length === 0) {
      this.addSkillsRow();
    }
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
      return obj
        .map(this.cleanEducationPayload.bind(this))
        .filter(item => item !== null);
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
  
      // Filter out incomplete entries
      if (
        cleaned.hasOwnProperty('school') &&
        (!cleaned.school || !cleaned.degreeID || !cleaned.startDate)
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
    console.log('[onBackClick] called. Current activeSection:', this.activeSection);
    if (this.activeSection > 1) {
      // Preserve form data before navigation
      this.preserveFormData();
      
      const previousSection = this.activeSection - 1;
      console.log('[onBackClick] Navigating to section:', previousSection);
      this.goToSection(previousSection);
    }
  }

  updateMobileValue(e: any) {
    console.log('[updateMobileValue] Phone picker event:', e);
    
    if (!e.validNumber)
      this.isVerified = '';
    this.defaultPhoneCountryCode = e.countryCode; // Update the default country code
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
        console.log('[updateMobileValue] Phone number changed, reset verification status');
      }
    }
    
    console.log('[updateMobileValue] Updated values:', {
      countryCode: e.countryCode,
      selectedCountryDetail: this.selectedCountryDetail,
      isPhoneVerified: this.isPhoneVerified,
      isRestoring: this.isRestoringFormData || !!this.preservedFormData
    });
  }

  // Method to handle phone country selection from phone picker
  private handlePhoneCountrySelection(e: any) {
    // Don't process phone country selection during form data restoration
    if (this.isRestoringFormData) {
      console.log('[handlePhoneCountrySelection] Skipping during form restoration');
      return;
    }
    
    // If we have a verified phone number and the country code matches, preserve the original country
    if (this.isPhoneVerified && this.verifiedPhoneNumber && e.number === this.verifiedPhoneNumber) {
      console.log('[handlePhoneCountrySelection] Preserving verified phone country selection');
      // Restore the verified country details
      if (this.verifiedCountryDetail) {
        this.selectedCountryDetail = { ...this.verifiedCountryDetail };
        console.log('[handlePhoneCountrySelection] Restored verified country details:', this.selectedCountryDetail);
      }
      return;
    }
    
    // Store the full country detail for OTP modal
    // Only update if we have a proper country detail object, not just a string
    if (e.countryDetail && typeof e.countryDetail === 'object') {
      this.selectedCountryDetail = e.countryDetail;
      console.log('[handlePhoneCountrySelection] Set selectedCountryDetail from object:', this.selectedCountryDetail);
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
        console.log('[handlePhoneCountrySelection] Set selectedCountryDetail from masterData:', this.selectedCountryDetail);
      } else {
        // Fallback to the string if we can't find the country
        this.selectedCountryDetail = e.countryDetail;
        console.log('[handlePhoneCountrySelection] Set selectedCountryDetail as string:', this.selectedCountryDetail);
      }
    }
    
    // Update changedCountryCode to match the phone picker selection
    if (e.countryCode && e.countryCode !== this.changedCountryCode) {
      this.changedCountryCode = e.countryCode;
      console.log('[handlePhoneCountrySelection] Updated changedCountryCode to:', e.countryCode);
    }
    
    // If we have countryName from the phone picker, use it to ensure correct country identification
    if (e.countryName && this.selectedCountryDetail) {
      // Update the country name in selectedCountryDetail to match the phone picker
      this.selectedCountryDetail.countryName = e.countryName;
      this.selectedCountryDetail.name = e.countryName;
      console.log('[handlePhoneCountrySelection] Updated country name to match phone picker:', e.countryName);
    }
    
    // Log the current state
    console.log('[handlePhoneCountrySelection] Current state:', {
      countryCode: e.countryCode,
      countryName: e.countryName,
      selectedCountryDetail: this.selectedCountryDetail,
      isCanada: this.isCurrentCountryCanada()
    });
  }

  setStates(countryId: any): void {
    // Store current state and city values before updating
    const currentStateID = this.candidateFormGroup.get('stateID')?.value;
    const currentCityID = this.candidateFormGroup.get('cityID')?.value;
    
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
    
    // Only filter cities for the selected state, do not auto-select
    this.cities = (this.masterData?.cities || [])
      .filter((c: any) => c.stateID === Number(stateId))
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
    console.log('[onCountryChange] Country changed:', event);
    
    // Handle custom dropdown selection - event is the full option object
    const selectedCountryID = event.value || event;
    
    // The form control value is already set by formControlName binding
    // Clear state and city when country changes
    this.candidateFormGroup.get('stateID')?.setValue('');
    this.candidateFormGroup.get('cityID')?.setValue('');
    
    // Update states based on the selected country
    this.setStates(selectedCountryID);
    
    // Only update phone country code if we're not currently restoring form data
    // and if the phone picker doesn't already have a verified country selected
    if (!this.isRestoringFormData && !this.preservedFormData && selectedCountryID && this.masterData?.countries) {
      // Don't sync phone country if it's already verified with a different country
      if (!this.isPhoneVerified || !this.selectedCountryDetail) {
        this.syncPhoneCountryWithDropdown(selectedCountryID);
      } else {
        console.log('[onCountryChange] Skipping phone country sync - phone already verified with:', this.selectedCountryDetail);
      }
    }
  }

  // Method to sync phone country with dropdown selection
  private syncPhoneCountryWithDropdown(countryID: number) {
    const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === countryID);
    if (selectedCountry && selectedCountry.isdCode) {
      const newCountryCode = `+${selectedCountry.isdCode}`;
      
      console.log('[syncPhoneCountryWithDropdown] Syncing phone country:', {
        countryName: selectedCountry.countryName,
        newCountryCode: newCountryCode,
        currentPhoneCountry: this.selectedCountryDetail?.dial_code,
        isPhoneVerified: this.isPhoneVerified
      });
      
      // Special handling for +1 dial code (US and Canada)
      if (newCountryCode === '+1') {
        // Check if the phone picker already has a verified +1 country
        if (this.selectedCountryDetail && 
            this.selectedCountryDetail.dial_code === '+1' && 
            this.isPhoneVerified) {
          
          // If phone is already verified with +1, check if it's the same country
          const currentCountryName = this.getSelectedCountryName();
          if (currentCountryName.toLowerCase() === selectedCountry.countryName.toLowerCase()) {
            console.log('[syncPhoneCountryWithDropdown] Phone country already matches verified country, no update needed');
            return;
          }
          
          // If it's a different +1 country (US vs Canada), don't change if phone is verified
          console.log('[syncPhoneCountryWithDropdown] Phone already verified with different +1 country, preserving current selection');
          return;
        }
      }
      
      // Only update if the phone picker doesn't already have a different country
      // or if the phone is not verified (allowing user to change country)
      if (!this.selectedCountryDetail || 
          this.selectedCountryDetail.dial_code !== newCountryCode ||
          !this.isPhoneVerified) {
        
        console.log('[syncPhoneCountryWithDropdown] Updating phone country code to:', newCountryCode);
        this.defaultPhoneCountryCode = newCountryCode;
        
        // Also update the selectedCountryDetail to match
        this.selectedCountryDetail = {
          dial_code: newCountryCode,
          countryName: selectedCountry.countryName,
          name: selectedCountry.countryName
        };
        
        // Reset phone verification since country changed
        this.isPhoneVerified = false;
      } else {
        console.log('[syncPhoneCountryWithDropdown] Phone country already matches, no update needed');
      }
    }
  }

  onStateChange(option: any) {
    console.log('[onStateChange] State changed:', option);
    if (option && option.value) {
      // option is the full option object from custom dropdown
      this.candidateFormGroup.get('stateID')?.setValue(option.value);
      this.setCities(option.value);
    } else if (option === null) {
      // Handle clear event
      this.candidateFormGroup.get('stateID')?.setValue(null);
      this.candidateFormGroup.get('cityID')?.setValue(null);
      this.cities = [];
      this.cityOptions = [];
      this.selectedCity = null;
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
          console.log('[onFileUpload] Resume parsing response:', res);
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

  fillAllPagesFromParser() {
    this.setPageOneValuesFromParser(this.parserDetails);
    this.setPageTwoValuesFromParser(this.parserDetails);
    this.setPageThreeValuesFromParser(this.parserDetails);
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
      
      // Update phone country code based on the selected country from resume
      if (this.masterData?.countries) {
        const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === countryID);
        if (selectedCountry && selectedCountry.isdCode) {
          this.defaultPhoneCountryCode = `+${selectedCountry.isdCode}`;
        }
      }
    }
    
    // Parse phone number from Mobile field
    if (basic.Mobile) {
      const phoneNumber = basic.Mobile;
      
      // Extract country code and number from format like "+1 123-456-7890"
      const phoneMatch = phoneNumber.match(/^\+(\d+)\s*(.+)$/);
      if (phoneMatch) {
        const countryCode = `+${phoneMatch[1]}`;
        const number = phoneMatch[2].replace(/[-\s]/g, ''); // Remove dashes and spaces
        
        // Only update phone country code if it matches the selected country
        // This ensures consistency between country field and phone country code
        if (countryID && this.masterData?.countries) {
          const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === countryID);
          if (selectedCountry && selectedCountry.isdCode && `+${selectedCountry.isdCode}` === countryCode) {
            // Phone country code matches the selected country, so we can use it
            this.defaultPhoneCountryCode = countryCode;
          }
          // If they don't match, we keep the country code from the selected country
        } else {
          // No country selected, use the phone country code
          this.defaultPhoneCountryCode = countryCode;
        }
        
        // Set the phone number in the form
        this.candidateFormGroup.get('phoneNumber')?.setValue(number);
      } else {
        // If no country code found, just set the number as is
        this.candidateFormGroup.get('phoneNumber')?.setValue(phoneNumber.replace(/[-\s]/g, ''));
      }
    } else if (basic.phoneNumber) {
      // Fallback to phoneNumber field if Mobile is not available
      this.candidateFormGroup.get('phoneNumber')?.setValue(String(basic.phoneNumber));
    }
    // Patch other fields
      const stateName = basic.stateName?.toLowerCase() || '';
      const cityName = basic.cityName?.toLowerCase() || '';
    
    // Now find state in the updated states list for the new country
    const state = this.states?.find((x: any) => x?.stateName?.toLowerCase().includes(stateName));
      const stateID = state?.stateID ?? null;
      let cityID: any = null;
      if (stateID) {
        this.setCities(stateID);
      // Now find city in the updated cities list for the new state
      cityID = this.cities?.find((x: any) => x?.cityName?.toLowerCase().includes(cityName))?.cityID ?? null;
    }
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
        stateID: stateID,
      cityID: cityID ? String(cityID) : null
    });
    this.selectedCountryID = countryID;
    // --- Education parsing logic: update candidateFormGroup's educationalArrayData ---
    const educationData: any[] = this.parserDetails?.education || [];
    const degreeMap = new Map<string, any>();
    (this.masterData?.degrees || []).forEach((d: any) => {
      const key = d.degreeName.toLowerCase().replace(/['']/g, '');
      degreeMap.set(key, d);
    });
    const eduArray = this.candidateFormGroup.get('educationalArrayData') as FormArray;
    eduArray.clear();
    for (const edu of educationData) {
      const eduForm = this.createEducationalQualificationArray();
      
      // Match degree from parser
      const parsedDegreeName = (edu?.degree || '').toLowerCase().trim();
      const matchedDegree = degreeMap.get(parsedDegreeName);

      let startYearDate = null;
      if (edu?.startDate) {
        const match = String(edu.startDate).match(/\d{4}/);
        if (match) startYearDate = new Date(parseInt(match[0]), 0, 1);
      }
  
      let endYearDate = null;
      if (edu?.endDate) {
        const match = String(edu.endDate).match(/\d{4}/);
        if (match) endYearDate = new Date(parseInt(match[0]), 0, 1);
      }
  
      eduForm.patchValue({
        school: edu?.institute ?? '',
        degreeID: matchedDegree?.degreeID ?? null,
        startDateYear: startYearDate,
        endDateYear: endYearDate,
      });
      eduArray.push(eduForm);
    }
    this.cd.detectChanges();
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
    const experienceData: any[] = this.parserDetails?.experience || [];
    const cityMap = new Map<string, any>();
    (this.masterData?.cities || []).forEach((c: any) => {
      const key = c.cityName.toLowerCase();
      cityMap.set(key, c.cityID);
    });
    const expArray = this.experienceFormGroup.get('experienceData') as FormArray;
    expArray.clear();
    for (const [i, exp] of experienceData.entries()) {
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
      expForm.patchValue({
        companyName: exp?.companyName ?? '',
        jobDescription: exp?.jobDescription ?? '',
        jobTitle: exp?.jobTitle ?? '',
        isWorkingCurrently: exp?.isWorkingCurrently ?? false,
        cityID: cityID ? String(cityID) : null,
        startDate: exp?.startDate && !isNaN(Date.parse(exp.startDate)) ? new Date(exp.startDate).toISOString().split('T')[0] : '',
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
    }
  }

  setPageThreeValuesFromParser(parsedResume: any) {
    const skills = this.parserDetails?.skills || [];
    
    // Check if master data is available
    if (!this.masterData?.skills || this.masterData.skills.length === 0) {
      // Wait for master data to be loaded
      setTimeout(() => {
        this.setPageThreeValuesFromParser(parsedResume);
      }, 1000);
      return;
    }
    
    // Ensure keySkillsFormGroup is initialized
    if (!this.keySkillsFormGroup) {
      this.buildThirdPageData();
    }
    
    const keySkillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    keySkillsArray.clear();
    
    // Create a map of existing skills from master data for quick lookup
    const skillMap = new Map(
      (this.masterData?.skills || []).map((s: any) =>
        [s.skillName.toLowerCase().trim(), s.skillID])
    );
    
    const uniqueIDs = new Set<number>();
    
    for (const skillObj of skills) {
      const skillNameLower = (skillObj.skill ?? '').toLowerCase().trim();
      const skillID = skillMap.get(skillNameLower);
      
      if (!skillID || uniqueIDs.has(skillID)) {
        continue;
      }
      
      uniqueIDs.add(skillID);
      
      // Use the correct form creation method that matches the template
      const fg = this.createKeySkillFormGroup();
      const expStr = skillObj.yearsOfExperience?.toString() ?? '0';
      const [yPart, mPart] = expStr.split('.');
      const years = parseInt(yPart, 10) || 0;
      const months = mPart ? parseInt(mPart.charAt(0), 10) : 0;
      
      // Find the skill object from master data to get the proper format
      const skillFromMaster = this.masterData?.skills?.find((s: any) => s.skillID === skillID);
      const skillObject = skillFromMaster ? { label: skillFromMaster.skillName, value: skillFromMaster.skillID } : null;
      
      // Set values individually to avoid type issues
      (fg.get('skillID') as any)?.setValue(skillObject);
      (fg.get('years') as any)?.setValue(years);
      (fg.get('months') as any)?.setValue(months);
      (fg.get('primary') as any)?.setValue(true);
      
      keySkillsArray.push(fg);
    }
    
    // Ensure at least one skill row exists
    if (keySkillsArray.length === 0) {
        keySkillsArray.push(this.createKeySkillFormGroup());
    }
    
    // Update filtered skill options to include master data skills
    this.updateFilteredSkillOptions();
    
    // Force change detection
    this.cd.detectChanges();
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
    return !this.candidateFormGroup.valid;
  }

  onNext() {
    if (this.activeSection === 1) {
      console.log('[onNext] Section 1: Start');
      // Validate only required fields for section 1
      const requiredFields = [
        'firstName', 'lastName', 'email', 'phoneNumber', 'countryID', 'stateID', 'cityID'
      ];
      if (!this.validateRequiredFields(this.candidateFormGroup, requiredFields)) {
        console.log('[onNext] Section 1: Validation failed', this.candidateFormGroup.value);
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
          this.showOtpModal = true;
          this.cd.detectChanges();
          setTimeout(() => this.otpComponent?.sendOtpOnOpen(), 0);
          this.toastService.add({
            severity: 'warn',
            summary: 'Verification Required',
            detail: phoneNumberChanged ? 'Phone number has changed. Please verify the new number via OTP before proceeding.' : 'Please verify your phone number via OTP before proceeding.',
            life: 3000
          });
          return;
        } else {
          console.log('[onNext] Phone already verified for US/Canada, proceeding');
        }
      } else {
        console.log('[onNext] Not US/Canada number, proceeding');
      }

      // For all countries, proceed to next section (unified approach)
                this.goToSection(2);
      if (!this.experienceFormGroup) {
        this.buildSecondPageData();
      }
      return;
    } else if (this.activeSection === 2) {
      console.log('[onNext] Section 2: Start');
      // Only require companyName, jobTitle, and noticePeriod (if isWorkingCurrently)
      const experienceArray = this.experienceFormGroup.get('experienceData').value || [];
      let invalid = false;
      experienceArray.forEach((exp: any) => {
        if (!exp.companyName || exp.companyName.trim() === '') invalid = true;
        if (!exp.jobTitle || exp.jobTitle.trim() === '') invalid = true;
        if (exp.isWorkingCurrently && (!exp.noticePeriod || exp.noticePeriod.toString().trim() === '')) invalid = true;
      });
      if (invalid) {
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please fill Company Name, Designation, and Notice Period (if required) before proceeding.',
          life: 4000
        });
        return;
      }
      const todayIso = new Date().toISOString();
      const cleanedEmployments = experienceArray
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
      const userEmploymentPayload = { userEmployments: cleanedEmployments };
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
  
      setTimeout(() => {
        this.toastService.add({
          severity: 'success',
          summary: 'Phone Verified Successfully',
          detail: 'Your phone number has been successfully verified!',
          life: 4000,
          styleClass: 'resume-success-toast'
        });
      }, 100);
  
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
    } else if (option === null) {
      // Handle clear event
      this.candidateFormGroup.get('cityID').setValue(null);
      this.selectedCity = null;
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
    return this.stateOptions.find(opt => opt.value === stateID) || null;
  }

  // Getter for selected city option for the dropdown
  get selectedCityOption() {
    const cityID = this.candidateFormGroup?.get('cityID')?.value;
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
    // Try to get the country name from the selected country detail (from phone picker)
    let name = '';
    if (this.selectedCountryDetail?.name) {
      if (typeof this.selectedCountryDetail.name === 'string') {
        name = this.selectedCountryDetail.name;
      } else if (typeof this.selectedCountryDetail.name === 'object') {
        // Try to get the most user-friendly name
        name = this.selectedCountryDetail.name.common || this.selectedCountryDetail.name.official || '';
      }
    }
    if (!name && this.selectedCountryDetail?.countryName) {
      name = this.selectedCountryDetail.countryName;
    }
    // Fallback to selectedCountry (from dropdown)
    if (!name && this.selectedCountry?.label) {
      name = this.selectedCountry.label;
    }
    if (!name && this.selectedCountry?.countryName) {
      name = this.selectedCountry.countryName;
    }
    // Fallback: try to find by dial_code in masterData
    if (!name) {
      const code = this.getOtpCountryCode();
      const foundCountry = (this.masterData.countries || []).find((c: any) => (c.dial_code || '').replace('+', '') === code);
      name = foundCountry?.countryName || '';
    }
    return name;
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
    this.userSkills[i].skillID = event;
  }

  onYearsChange(event: any, i: number) {
    const value = parseInt((event.target as HTMLInputElement)?.value || '0', 10);
    this.userSkills[i].years = value;
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(value, this.userSkills[i].months || 0);
  }

  onMonthsChange(event: any, i: number) {
    const value = parseInt((event.target as HTMLInputElement)?.value || '0', 10);
    this.userSkills[i].months = value;
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(this.userSkills[i].years || 0, value);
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
    if (this.showOtpModal && !this.otpModalWasShown && this.otpComponent) {
      this.otpModalWasShown = true;
      setTimeout(() => {
        this.otpComponent?.sendOtpOnOpen();
      }, 0);
    } else if (!this.showOtpModal) {
      this.otpModalWasShown = false;
    }
  }

  submitCandidateDetails(): void {
    if (this.activeSection == 1) {
      // Only validate the five required fields
      const requiredFields = ['firstName', 'lastName', 'email', 'countryID', 'phoneNumber'];
      let invalid = false;
      requiredFields.forEach(field => {
        const control = this.candidateFormGroup.get(field);
        control.markAsTouched();
        if (!control || control.invalid) invalid = true;
      });
      if (invalid) return;

      // Check if phone verification is required (for US/Canada)
      // Use selectedCountryDetail which contains the phone country info
      const phoneCountry = this.selectedCountryDetail;
      const phoneCountryCode = phoneCountry?.dial_code || '';
      const phoneCountryName = phoneCountry?.countryName?.toLowerCase() || '';
      const isUsaOrCanada = phoneCountryName === 'united states' || phoneCountryName === 'canada' || phoneCountryCode === '+1';
      
      console.log('[submitCandidateDetails] Phone verification check:', {
        phoneCountry,
        phoneCountryCode,
        phoneCountryName,
        isUsaOrCanada,
        isPhoneVerified: this.isPhoneVerified
      });
      
      if (isUsaOrCanada && !this.isPhoneVerified) {
        console.log('[submitCandidateDetails] Showing OTP modal for US/Canada number');
          this.showOtpModal = true;
          this.toastService.add({
            severity: 'error',
            summary: 'Verification Required',
            detail: 'Please verify your phone number via OTP before proceeding.',
            life: 3000
          });
          return;
        }

      // For all countries, proceed to next section
        this.goToSection(2);
      // Defensive: ensure experienceFormGroup is initialized
        if (!this.experienceFormGroup) {
          this.buildSecondPageData();
        }
        return;
    }
    else if (this.activeSection == 2) {
      // Skip validation and API call, just go to next section
      this.goToSection(3);
      return;
    }
    else if (this.activeSection == 3) {
      // Enhanced validation for skills section
      if (!this.userSkills.length) {
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please add at least one skill.',
          life: 3000
        });
        return;
      }
      
      // Check if all skills have valid skillID
      const invalidSkills = this.userSkills.filter(skill => !skill.skillID);
      if (invalidSkills.length > 0) {
          this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please select a skill name for all skills.',
            life: 3000
          });
        return;
      }
      
      // Check if skills have some experience (at least one skill with years or months)
      const skillsWithExperience = this.userSkills.filter(skill => 
        (skill.years && skill.years > 0) || (skill.months && skill.months > 0)
      );
      
      if (skillsWithExperience.length === 0) {
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please add experience (years or months) for at least one skill.',
          life: 3000
        });
        return;
      }
      
      this.loadingService.showLoading();
      
      // Prepare payload for candidateProfileAdditionalDetails API (unified approach)
      const userProfileID = this.loginData?.user?.userID || 
        this.loginData?.userDetail?.userProfileID || 
        this.loginData?.userProfileID || 
        this.loginData?.userDetailID || 0;
      
      // Transform skills for the API
      const transformSkills = (skills: any) => {
        return skills.map((skill: any) => ({
          skillID: typeof skill.skillID === 'object' ? skill.skillID.value : skill.skillID,
          userSkillID: skill.userSkillID || 0,
          userProfileID: userProfileID,
          yearsOfExperience: (skill.years || 0) * 12 + (skill.months || 0),
          isPrimary: !!skill.primary
        }));
      };
      
      // Prepare the complete payload with CandidateDetails structure (unified approach)
      const payload = {
        candidateDetails: {
          userID: this.loginData?.user?.userID,
          userProfileID: userProfileID,
          detailID: 0,
          firstName: this.candidateFormGroup?.get('firstName')?.value || '',
          lastName: this.candidateFormGroup?.get('lastName')?.value || '',
          email: this.candidateFormGroup?.get('email')?.value || '',
          phoneNumber: this.candidateFormGroup?.get('phoneNumber')?.value || '',
          countryID: this.candidateFormGroup?.get('countryID')?.value || '',
          stateID: this.candidateFormGroup?.get('stateID')?.value || '',
          cityID: this.candidateFormGroup?.get('cityID')?.value || '',
          postalCode: this.candidateFormGroup?.get('postalCode')?.value || '',
          overallExperience: this.candidateFormGroup?.get('overallExperience')?.value || '',
          address: this.candidateFormGroup?.get('address')?.value || '',
          isFresher: this.candidateFormGroup?.get('isFresher')?.value || false,
          // Additional fields that might be required
          gender: '',
          maritalStatus: '',
          dateOfBirth: '',
          language: '',
          professionalSummary: '',
          executiveSummary: '',
          profilePhoto: null,
          resume: this.file || null,
          createdBy: this.loginData?.user?.email || '',
          createdDate: new Date().toISOString(),
          modifiedBy: null,
          modifiedDate: null,
          isActive: true,
          isDeleted: false,
          isKYC: true,
          // Include all profile data in the same payload
          userSkills: transformSkills(this.userSkills),
          userEmployments: this.experienceFormGroup?.value?.experienceData || [],
          userEducations: this.candidateFormGroup?.value?.educationalArrayData || [],
          userJobPreferences: [],
          userLocationPreferences: [],
          userWorkPermits: [],
          userQualifications: [],
          userReferences: [],
          userProjects: [],
          userCareerBreak: []
        },
        resumeFile: this.file || null,
        parserDetails: this.parserDetails || null
      };
      
      console.log('[submitCandidateDetails] Calling candidateProfileAdditionalDetails with payload:', payload);
      
      this.candidateservice.candidateProfileAdditionalDetails(payload).subscribe({
        next: (data: any) => {
          console.log('[submitCandidateDetails] API response:', data);
          
          this.toastService.add({
            severity: 'success',
            summary: 'Profile Created Successfully',
            detail: data?.message || 'Your profile has been created successfully!',
            life: 4000,
            styleClass: 'resume-success-toast'
          });
          
          this.loadingService.hideLoading();
          
          localStorage.setItem('registrationProgress', JSON.stringify({
            section1: true,
            section2: true,
            section3: true
          }));
          
          let userDetailObject = { ...this.loginData };
          userDetailObject.isKYC = true;
          userDetailObject.userDetail = { ...userDetailObject.userDetail, ...data?.data };
          localStorage.setItem('loginData', JSON.stringify(userDetailObject));
          this.loginData = userDetailObject;
          
          this.router.navigateByUrl('/jobseeker/candidate-dashboard');
        },
        error: (err: any) => {
          console.error('[submitCandidateDetails] API error:', err);
          
          let errorMsg = 'Failed to save profile details';
          if (err?.error?.message) {
            errorMsg = err.error.message;
          } else if (err?.message) {
            errorMsg = err.message;
          }
          
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: errorMsg,
            life: 3000,
            styleClass: 'otp-failure-toast'
          });
          
          this.loadingService.hideLoading();
        }
      });
      return;
    }
    localStorage.setItem('registrationProgress', JSON.stringify({
      section1: true,
      section2: this.activeSection >= 2,
      section3: this.activeSection >= 3
    }));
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
    // Use unified approach - proceed to next section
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


  
  submitExperience(): void {
  // Mark all form controls as touched to trigger error messages
  this.markFormGroupTouched(this.experienceFormGroup);
  
  // Also mark education form controls as touched
  if (this.educationalQualificationFormGroup) {
    this.markFormGroupTouched(this.educationalQualificationFormGroup);
  }
  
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
  
  // Check if experience form is valid after marking as touched
  if (!this.experienceFormGroup.valid) {
    this.toastService.add({
      severity: 'error',
      summary: 'Validation Error',
      detail: 'Please fill all required fields in experience before proceeding.',
      life: 4000
    });
    return;
  }

  // Check if education form is valid
  if (this.educationalQualificationFormGroup && !this.educationalQualificationFormGroup.valid) {
    this.toastService.add({
      severity: 'error',
      summary: 'Validation Error',
      detail: 'Please fill all required fields in education before proceeding.',
      life: 4000
    });
    return;
  }

  const experienceFormValue = this.experienceFormGroup.value;
  const cleanedExperiencePayload = this.cleanPayload(experienceFormValue.experienceData);

  // Get education data
  const educationFormValue = this.educationalQualificationFormGroup?.value;
  const cleanedEducationPayload = educationFormValue?.educationalArrayData ? 
    this.cleanEducationPayload(educationFormValue.educationalArrayData) : [];

  const finalPayload = {
    candidateDetailsDTO: {
      userSkills: [], // Will be handled separately
      userEmployments: cleanedExperiencePayload,
      userEducation: cleanedEducationPayload,
      userWorkPermits: [],
      userQualifications: [],
      userCareerBreaks: [],
      userJobPreferences: null,
      userDetailID: 0,
      userProfileID: Number(this.loginData?.user?.userProfileID) || Number(this.loginData?.user?.userID),
      overalLExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
      createdBy: this.loginData?.user?.email || '',
      createdDate: new Date().toISOString()
    }
  };

  console.log('Final Payload to Submit (Experience + Education):', JSON.stringify(finalPayload, null, 2));

  this.candidateservice.candidateProfileAdditionalDetails(finalPayload).subscribe({
    next: (response) => {
      console.log('Experience and Education submission successful:', response);
      this.toastService.add({
        severity: 'success',
        summary: 'Profile Complete',
        detail: 'Your profile has been completed successfully! Redirecting to dashboard...',
        life: 3000
      });
      
      // Navigate to dashboard after successful submission
      setTimeout(() => {
        this.router.navigate(['/jobseeker/candidate-dashboard']).then(() => {
          console.log('Navigation to dashboard successful');
        }).catch((err) => {
          console.error('Navigation to dashboard failed:', err);
          // Fallback navigation
          this.router.navigate(['/jobseeker']);
        });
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
    console.log('submitSkills called. Current activeSection:', this.activeSection);
    console.log('candidateFormGroup valid:', this.candidateFormGroup?.valid);
    console.log('candidateFormGroup value:', this.candidateFormGroup?.value);
    
    // Validate all required fields across all sections
    const section1Fields = [
      'firstName', 'lastName', 'email', 'phoneNumber', 'countryID', 'stateID', 'cityID'
    ];
    // postalCode is optional, so we don't include it in required validation
    
    // Debug each field
    section1Fields.forEach(field => {
      const control = this.candidateFormGroup?.get(field);
      console.log(`Field ${field}:`, {
        value: control?.value,
        valid: control?.valid,
        touched: control?.touched,
        dirty: control?.dirty
      });
    });
    
    const validationResult = this.validateRequiredFields(this.candidateFormGroup, section1Fields);
    if (!validationResult.isValid) {
      console.log('Basic details validation failed. Missing fields:', validationResult.missingFields);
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
          userProfileID: Number(this.loginData?.user?.userID),
        yearsOfExperience: (skill.years || 0) * 12 + (skill.months || 0),
        isPrimary: !!skill.primary
        };
      });
    };
    const payload = {
      userID: Number(this.loginData?.user?.userID), // Use numeric userID as per DTO
      phone: this.candidateFormGroup?.get('phoneNumber')?.value || '',
      userProfileID: Number(this.loginData?.user?.userID), // Use numeric userID as per DTO
        detailID: 0,
      gender: this.candidateFormGroup?.get('gender')?.value || '',
      maritalStatus: this.candidateFormGroup?.get('maritalStatus')?.value || '',
      dateOfBirth: this.candidateFormGroup?.get('dateOfBirth')?.value || null,
      language: this.candidateFormGroup?.get('language')?.value || '',
        address: this.candidateFormGroup?.get('address')?.value || '',
      stateID: this.candidateFormGroup?.get('stateID')?.value || 0,
      cityID: this.candidateFormGroup?.get('cityID')?.value || 0,
      postalCode: this.candidateFormGroup?.get('postalCode')?.value || '',
      professionalSummary: this.candidateFormGroup?.get('professionalSummary')?.value || '',
      summary: this.candidateFormGroup?.get('summary')?.value || '',
      executiveSummary: this.candidateFormGroup?.get('executiveSummary')?.value || '',
        createdBy: this.loginData?.user?.email || '',
        createdDate: new Date().toISOString(),
        modifiedBy: null,
        modifiedDate: null,
      overallExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
      mobile: this.candidateFormGroup?.get('phoneNumber')?.value || '',
      countryID: this.candidateFormGroup?.get('countryID')?.value || 0,
      openToWork: true, // Default to true
      userSkills: transformSkills(this.keySkillArray.value),
      userJobPreferences: null // Will be handled separately if needed
    };
    // Log the payload for debugging
    console.log('Submitting UserProfileDTO with payload:', payload);
    console.log('UserID being sent:', payload.userID);
    console.log('UserProfileID being sent:', payload.userProfileID);
    console.log('UserID type:', typeof payload.userID);
    console.log('UserProfileID type:', typeof payload.userProfileID);
    console.log('Login data:', this.loginData);
    console.log('User object:', this.loginData?.user);
    console.log('About to call candidateProfileCreation API...');
    
    this.candidateservice.candidateProfileCreation(payload).subscribe({
      next: (response) => {
        console.log('Candidate profile creation successful:', response);
        console.log('Response data:', response.data);
        
        // Store the new userProfileID from response
        if (response.data?.userProfileID) {
          // Update login data with new userProfileID
          if (this.loginData?.user) {
            this.loginData.user.userProfileID = response.data.userProfileID;
          }
        }
        
        this.toastService.add({
          severity: 'success',
          summary: 'Profile Created',
          detail: 'Your profile has been successfully created!',
          life: 3000
        });
        
        // Try navigation with error handling
        setTimeout(() => {
          this.router.navigate(['/jobseeker/candidate-dashboard']).then(() => {
            console.log('Navigation successful');
          }).catch((err) => {
            console.error('Navigation failed:', err);
            // Fallback navigation
            this.router.navigate(['/jobseeker']);
          });
        }, 1000); // Small delay to show the success message
      },
      error: (err) => {
        console.error('Candidate profile creation failed:', err);
        console.error('Error details:', err.error);
        console.error('Full error object:', err);
        
        let errorMessage = 'Failed to save skills and complete profile.';
        if (err.error?.message) {
          errorMessage = err.error.message;
        } else if (err.message) {
          errorMessage = err.message;
        }
        
        // If user not found, provide more specific guidance
        if (err.error?.message === 'user not found') {
          errorMessage = 'User account not found. Please ensure you are properly logged in and try again.';
        }
        
        this.toastService.add({
          severity: 'error',
          summary: 'Submission Failed',
          detail: errorMessage,
          life: 5000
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
    this.keySkillArray.push(this.createKeySkillFormGroup());
  }

  removeSkill(index: number) {
    this.keySkillArray.removeAt(index);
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
    const skills = this.keySkillsFormGroup.get('keySkillData')?.value || [];
    
    // Check if at least one skill has skillID and years
    const hasValidSkills = skills.some((s: any) => s && s.skillID && s.years !== null && s.years !== undefined && s.years !== '');
    
    if (!hasValidSkills) {
      return false;
    }
    
    // Check for duplicate skills
    const skillIDs = skills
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
    
    return !hasDuplicates;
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
      const newSkill = await this.newSkillUtilService.addSkillAndUpdateMasterData(skillName, this.loginData);
      if (newSkill) {
        const skillControl = this.keySkillArray?.at(index);
        if (skillControl) {
          skillControl.get('skillID')?.setValue(newSkill);
        }
        // Update the filtered options to include the new skill
        this.updateFilteredSkillOptions();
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
  validateRequiredFields(formGroup: FormGroup, requiredFields: string[]): { isValid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];
    requiredFields.forEach(field => {
      const control = formGroup.get(field);
      control?.markAsTouched();
      if (!control || !control.value || control.value === '') {
        missingFields.push(field);
      }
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
    return this.EducationalQualificationArray.controls as FormGroup[];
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
    if (this.preservedFormData && this.candidateFormGroup) {
      console.log('[restoreFormData] Restoring form data:', this.preservedFormData);
      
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

  // Method to check if the current country is Canada
  isCurrentCountryCanada(): boolean {
    const countryName = this.getSelectedCountryName();
    return countryName.toLowerCase() === 'canada';
  }
}

