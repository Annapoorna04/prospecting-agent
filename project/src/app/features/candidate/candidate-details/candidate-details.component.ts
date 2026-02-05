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
import { ALLOWED_COUNTRIES } from '../../../shared/constants/shared.constants';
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
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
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
        [ 'bold', 'italic', 'underline', 'strike' ],
        [ 'code-block' ],
        [ { 'header': 1 }, { 'header': 2 } ],
        [ { 'list': 'ordered' }, { 'list': 'bullet' } ],
        [ 'clean' ],
        [ { 'color': [ '#000000', '#e60000', '#ff9900', '#ffff00', '#008a00', '#006699', '#9933ff', '#ffffff', '#facccc', '#ffebcc', '#ffffcc', '#cce8cc', '#cce0f5', '#ebd6ff', '#bbbbbb', '#f06666', '#ffc266', '#ffff66', '#66b966', '#66a3e0', '#c285ff', '#888888', '#a10000', '#b26b00', '#b2b200', '#006100', '#0047b2', '#6b24b2', '#444444', '#5c0000', '#663d00', '#666600', '#003700', '#002966', '#3d1466' ] } ],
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
  workPermitFormGroup: any
  educationalQualificationFormGroup: any;
  verificationFromGroup: any
  userProfileIDResponse: number = 0;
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
  isSubmittingStep1 = false;
  isSubmittingStep2 = false;
  isSubmittingStep3 = false;
  stateOptions: any[] = [];
  cityOptions: any[] = [];
  showOtpModal = false;
  selectedCountryDetail: any = null;
  isPhoneVerified: boolean = false;
  verifiedPhoneNumber: string = '';
  verifiedCountryDetail: any = null;
  userSkills: any[] = [];
  experienceOptions = Array.from({ length: 99 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  monthOptions = Array.from({ length: 12 }, (_, i) => ({ label: i.toString(), value: i }));
  private animationTimer: any;
  selectedCountryID: number | null = null;
  private otpModalWasShown = false;
  private _buildSecondPageDataCallCount = 0;
  private _secondPageDataBuilt = false;
  private preservedFormData: any = null;
  private isRestoringFormData: boolean = false;
  private isManuallySettingSection: boolean = false;
  private phonePickerFixed: boolean = false;
  private inferredStateIDFromCity: number | null = null;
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
    private paymentService: PaymentService,
    private jobPostService: PostJobService,
    private newSkillUtilService: NewSkillUtilService,
    private cd: ChangeDetectorRef,
    private store: Store<IAppState>,
    private countryService: CountryService,
    private location: Location,
    private fb: FormBuilder) {
    this.items = [ {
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
    } ]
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
  private animationCompleted: boolean = false;
  showLoadingScreen = false;
  loadingScreenMessage = 'Preparing form data, please wait...';
  loadingScreenProgress = 0;
  private loadingScreenTimer: any;
  ngOnInit() {
    if (this.router.url.includes('candidate-dashboard')) {
      return;
    }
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
          if (this.activeSection === 1) {
            this.buildFristPageData();
          } else {
          }
        });
      } else {
        if (this.activeSection === 1) {
          this.buildFristPageData();
        } else {
        }
      }
    });
    const progress = JSON.parse(localStorage.getItem('registrationProgress') || '{}');
    const isFromSuccessfulSubmission = sessionStorage.getItem('fromSuccessfulSubmission') === 'true';
    const shouldRedirectToDashboard = progress.section3 &&
      (this.loginData?.isKYC || this.loginData?.userDetail?.userProfileID) &&
      !isFromSuccessfulSubmission &&
      this.activeSection !== 3;
    if (shouldRedirectToDashboard) {
      this.router.navigate([ '/jobseeker/candidate-dashboard' ]);
      return;
    }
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
        if (!stateTemp[ 0 ]) return;
        let counterTemp: any = (this.masterData.countries || []).filter((countryData: any) => countryData.countryID == stateTemp[ 0 ].countryID);
        if (!counterTemp[ 0 ]) return;
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[ 0 ].stateName}-${counterTemp[ 0 ].countryName}`, id: cityData.cityID, city: cityData.cityName });
      });
      this.countries = this.getCountries();
      this.applyDefaultEmploymentTypeToExperiences();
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
      const allCountries = (this.masterData.countries || []);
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
      if (sessionStorage.getItem('fromSuccessfulSubmission') === 'true') {
        return;
      }
      if (this.isManuallySettingSection) {
        this.isManuallySettingSection = false;
        return;
      }
      if (this.activeSection === 3) {
        if (params?.id && +params.id !== 3) {
          this.location.replaceState('/jobseeker/jobseeker-registration/3');
        }
        return;
      }
      if (params?.id) {
        const routeSection = +params.id;
        if (!this.activeSection || this.activeSection !== routeSection) {
          this.activeSection = routeSection;
        }
      } else {
        this.activeSection = 1;
        if (!this.location.path().includes('/jobseeker/jobseeker-registration/1')) {
          this.location.replaceState('/jobseeker/jobseeker-registration/1');
        }
      }
      
      const resumePath = this.loginData?.user?.resume || this.loginData?.userDetail?.resumePath;
      if (this.activeSection === 1 && resumePath) {
        this.loadAndParseExistingResume();
      }
      
      if (this.activeSection === 1 && this.loginData?.userDetail?.userProfileID) {
        this.loadExistingDataFromLogin();
      }
      
      if (this.activeSection == 1) {
        if (!this.candidateFormGroup) {
          this.buildFristPageData();
        }
        this.cd.detectChanges();
      } else if (this.activeSection == 2) {
        if (!this.experienceFormGroup) {
          this.buildSecondPageData();
        }
        if (this.isParsedResumeFlow && this.parserDetails) {
          this.setPageTwoValuesFromParser(this.parserDetails);
        }
        this.watchFormStatusForParsedFlow();
        this.cd.detectChanges();
      } else if (this.activeSection == 3) {
        if (!this.keySkillsFormGroup) {
          this.buildThirdPageData();
        }
        if (this.userSkills.length === 0 && !this.isParsedResumeFlow) {
          this.addSkillsRow();
        }
        this.cd.detectChanges();
        if (this.parserDetails) {
          this.setPageThreeValuesFromParser(this.parserDetails);
        }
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
    if (this.experienceFormGroup) {
      this.experienceFormGroup.statusChanges.subscribe((status: string) => {
        if (this.experienceFormArray && this.experienceFormArray.length > 0) {
        }
      });
    }
    this.router.events
      .pipe(filter((event: any) => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
      });
    this.testPhoneNumberParsing();
  }
  addressDropdown() {
    this.obs = this.candidateFormGroup?.controls[ 'address' ]?.valueChanges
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
          if (selectedCountryTemp[ 0 ].countryID != this.loginData?.user.countryID) {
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
              detail: `Please select address inside ${originalCountry[ 0 ].countryName}`,
              life: 3000
            });
            this.candidateFormGroup.get('address')?.setValue('')
            selectedCountryTemp[ 0 ].countryID = this.loginData?.user.countryID
            return
          }
          if (selectedCountryTemp.length > 0) {
            this.candidateFormGroup.get('countryID').setValue(selectedCountryTemp[ 0 ]?.countryID)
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
    if (this.loadingScreenTimer) {
      clearInterval(this.loadingScreenTimer);
      this.loadingScreenTimer = null;
    }
    this.visibleParsingSteps = [];
    this.isParsing = true;
    this.resumeParsingCompleted = false;
    this.currentParsingStep = 0;
    this.animationCompleted = false;
    this.showLoadingScreen = false;
    this.loadingScreenProgress = 0;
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
      if (!this.isParsing || this.animationCompleted) {
        return;
      }
      if (this.visibleParsingSteps.length > 3) {
        const pos1Row = this.visibleParsingSteps[ 0 ];
        if (pos1Row && pos1Row.position === 'pos1') {
          if (pos1Row.text === 'Finalizing your profile') {
            pos1Row.status = 'fading-out';
            this.cd.detectChanges();
            setTimeout(() => {
              if (!this.isParsing || this.animationCompleted) {
                return;
              }
              if (this.visibleParsingSteps.length > 3) {
                this.visibleParsingSteps.shift();
                this.cd.detectChanges();
              }
              if (!this.showLoadingScreen && this.isParsing && !this.animationCompleted) {
                this.showLoadingScreen = true;
                this.loadingScreenProgress = 0;
                this.cd.detectChanges();
                this.loadingScreenTimer = setInterval(() => {
                  if (!this.isParsing || this.animationCompleted) {
                    if (this.loadingScreenTimer) {
                      clearInterval(this.loadingScreenTimer);
                      this.loadingScreenTimer = null;
                    }
                    this.showLoadingScreen = false;
                    this.loadingScreenProgress = 0;
                    this.cd.detectChanges();
                    return;
                  }
                  this.loadingScreenProgress += Math.random() * 15;
                  if (this.loadingScreenProgress >= 100) {
                    this.loadingScreenProgress = 100;
                  }
                  this.cd.detectChanges();
                }, 200);
              } else {
              }
            }, 600);
          } else {
            pos1Row.status = 'fading-out';
            setTimeout(() => {
              if (!this.isParsing || this.animationCompleted) {
                return;
              }
              if (this.visibleParsingSteps.length > 3) {
                this.visibleParsingSteps.shift();
                this.cd.detectChanges();
              }
            }, 600);
          }
        }
      }
    }, 1250);
    setTimeout(() => {
      if (!this.resumeParsingCompleted && this.isParsing && !this.animationCompleted) {
        this.currentParsingStep++;
        this.animateNextStep();
      }
    }, 2000);
  }
  private completeAllSteps(): void {
    if (!this.isParsing || this.animationCompleted) {
      return;
    }
    this.visibleParsingSteps.forEach(step => {
      step.status = 'settled';
      step.settled = true;
      step.checkmarkFilled = true;
    });
    this.cd.detectChanges();
    const finalizingStep = this.visibleParsingSteps.find(step => step.text === 'Finalizing your profile');
    if (finalizingStep) {
      finalizingStep.position = 'pos1';
      finalizingStep.status = 'fading-out';
      this.cd.detectChanges();
      setTimeout(() => {
        if (!this.isParsing || this.animationCompleted) {
          return;
        }
        this.visibleParsingSteps = [];
        this.cd.detectChanges();
        if (!this.showLoadingScreen && this.isParsing && !this.animationCompleted) {
          this.showLoadingScreen = true;
          this.loadingScreenProgress = 0;
          this.cd.detectChanges();
          this.loadingScreenTimer = setInterval(() => {
            if (!this.isParsing || this.animationCompleted) {
              if (this.loadingScreenTimer) {
                clearInterval(this.loadingScreenTimer);
                this.loadingScreenTimer = null;
              }
              return;
            }
            this.loadingScreenProgress += Math.random() * 15;
            if (this.loadingScreenProgress >= 100) {
              this.loadingScreenProgress = 100;
            }
            this.cd.detectChanges();
          }, 200);
        }
        setTimeout(() => {
          if (this.isParsing && !this.animationCompleted) {
            this.resumeParsingCompleted = true;
            this.endParsingAnimation();
          }
        }, 100);
      }, 600);
    } else {
      setTimeout(() => {
        if (this.isParsing && !this.animationCompleted) {
          this.resumeParsingCompleted = true;
          this.endParsingAnimation();
        }
      }, 1000);
    }
  }
  endParsingAnimation(showSuccess: boolean = true): void {
    if (this.animationCompleted) {
      return;
    }
    this.animationCompleted = true;
    if (this.animationTimer) {
      clearInterval(this.animationTimer);
    }
    setTimeout(() => {
      this.isParsing = false;
      this.visibleParsingSteps = [];
      this.currentParsingStep = 0;
      this.cd.detectChanges();
      if (showSuccess) {
        this.showResumeSuccess = true;
        this.toastService.add({
          severity: 'success',
          summary: 'Resume Parsed Successfully',
          detail: 'Your resume has been successfully parsed and details have been auto-filled!',
          life: 4000,
          styleClass: 'resume-success-toast'
        });
        setTimeout(() => this.showResumeSuccess = false, 3000);
      }
    }, 100);
  }
  hideLoadingScreen(): void {
    if (this.loadingScreenTimer) {
      clearInterval(this.loadingScreenTimer);
      this.loadingScreenTimer = null;
    }
    this.loadingScreenProgress = 100;
    this.cd.detectChanges();
    setTimeout(() => {
      this.showLoadingScreen = false;
      this.loadingScreenProgress = 0;
      this.cd.detectChanges();
    }, 300);
  }
  viewResume(event?: Event): void {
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
    } else if (this.uploadedResume && typeof this.uploadedResume === 'object' && (this.uploadedResume as any).path) {
      // Handle resume object with path property (from existing resume)
      const resumePath = (this.uploadedResume as any).path;
      this.commonService.getFiles(resumePath).subscribe({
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
    this.uploadedResume = null;
    this.file = null;
    this.inputFileName = '';
    this.parserDetails = null;
    this.isParsedResumeFlow = false;
    this.selectedCountryDetail = null;
    this.changedCountryCode = '';
    this.isPhoneCanada = false;
    this.phonePickerFixed = false;
    this.inferredStateIDFromCity = null;
    if (this.candidateFormGroup) {
      this.candidateFormGroup.get('phoneNumber')?.setValue('');
      this.candidateFormGroup.get('stateID')?.setValue('');
      this.candidateFormGroup.get('cityID')?.setValue('');
      this.candidateFormGroup.get('stateID')?.markAsPristine();
      this.candidateFormGroup.get('stateID')?.markAsUntouched();
      this.candidateFormGroup.get('cityID')?.markAsPristine();
      this.candidateFormGroup.get('cityID')?.markAsUntouched();
      this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
      this.candidateFormGroup.get('cityID')?.updateValueAndValidity();
    }
    this.cities = [];
    this.cityOptions = [];
    this.stateOptions = [];
    this.selectedCity = null;
    const originalStateOptions = [ ...this.stateOptions ];
    const originalCityOptions = [ ...this.cityOptions ];
    this.stateOptions = [];
    this.cityOptions = [];
    this.cd.detectChanges();
    setTimeout(() => {
      this.stateOptions = originalStateOptions;
      this.cityOptions = originalCityOptions;
      this.cd.detectChanges();
    }, 50);
    setTimeout(() => {
      this.candidateFormGroup.get('stateID')?.setValue('');
      this.candidateFormGroup.get('cityID')?.setValue('');
      this.cd.detectChanges();
    }, 100);
    setTimeout(() => {
      this.candidateFormGroup.get('stateID')?.setValue('temp');
      this.candidateFormGroup.get('cityID')?.setValue('temp');
      this.cd.detectChanges();
      setTimeout(() => {
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.cd.detectChanges();
      }, 10);
    }, 150);
    this.cd.detectChanges();
    setTimeout(() => {
      this.cd.detectChanges();
    }, 100);
    if (this.preservedFormData) {
      delete this.preservedFormData.phoneNumber;
      delete this.preservedFormData.countryCode;
      delete this.preservedFormData.selectedCountryDetail;
    }
    this.isParsing = false;
    this.parsingResume = false;
    this.resumeParsingCompleted = false;
    this.currentParsingStep = 0;
    this.checkmarkStep = 0;
    this.cd.detectChanges();
  }
  goToSection(sectionNumber: number) {
    this.preserveFormData();
    this.activeSection = sectionNumber;
    if (sectionNumber === 2 && !this.experienceFormGroup) {
      this.buildSecondPageData();
    }
    if (sectionNumber === 3 && !this.keySkillsFormGroup) {
      this.buildThirdPageData();
      if (this.userSkills.length === 0 && !this.isParsedResumeFlow) {
        this.addSkillsRow();
      }
    }
    this.location.replaceState(`/jobseeker/jobseeker-registration/${sectionNumber}`);
  }
  isCanada = false
  isPhoneCanada = false
  buildFristPageData() {
    if (!this.checkLoginValid()) return;
    if (this.activeSection === 3) {
      return;
    }
    if (this.activeSection === 1) {
      this.preserveFormData();
    }
    this.candidateFormGroup = new FormGroup({
      userID: new FormControl(this.loginData?.user.userID),
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
      detailID: new FormControl(0),
      firstName: new FormControl(this.loginData?.user?.firstName || '', { nonNullable: true, validators: [ Validators.required ] }),
      lastName: new FormControl(this.loginData?.user?.lastname || '', { nonNullable: true, validators: [ Validators.required ] }),
      email: new FormControl(this.loginData?.user?.email || '', { nonNullable: true, validators: [ Validators.required, Validators.email ] }),
      phoneNumber: new FormControl(this.loginData?.user?.phoneNumber || '', { nonNullable: true, validators: [ Validators.required, this.phoneNumberValidator.bind(this) ] }),
      countryID: new FormControl(this.loginData?.user?.countryID || '', { validators: [ Validators.required ] }),
      stateID: new FormControl('', { validators: [ Validators.required ] }),
      cityID: new FormControl('', { validators: [ Validators.required ] }),
      postalCode: new FormControl('', { validators: [ Validators.minLength(1), Validators.maxLength(30) ] }),
      overallExperience: new FormControl(0),
    });
    this.candidateFormGroup.get('stateID')?.valueChanges.subscribe((value: any) => {
      if (value && this.masterData?.cities) {
        this.setCities(value);
      }
    });
    this.buildEducationalQualificationFormGroup();
    if (this.preservedFormData && this.activeSection === 1) {
      setTimeout(() => {
        this.restoreFormData();
      }, 0);
    } else if (this.activeSection === 3) {
      return;
    } else {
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
      if (countryID && this.masterData?.countries) {
        const userCountry = this.masterData.countries.find((c: any) => c.countryID === countryID);
        if (userCountry && userCountry.isdCode) {
          this.defaultPhoneCountryCode = `+${userCountry.isdCode}`;
          this.initializePhoneCountryDetail(userCountry);
        }
      }
    }
  }
  private initializePhoneCountryDetail(country: any) {
    if (country) {
      this.selectedCountryDetail = {
        dial_code: `+${country.isdCode}`,
        countryName: country.countryName,
        name: country.countryName
      };
    }
  }
  get EducationalQualificationArray() {
    return this.educationalQualificationFormGroup?.get('educationalArrayData') as FormArray;
  }
  addEducationalQualification() {
    const eduGroup = this.fb.group({
      school: [ '' ],
      degreeID: [ '' ],
      startDateYear: [ '' ],
      endDateYear: [ '' ]
    });
    this.EducationalQualificationArray.push(eduGroup);
  }
  removEducationalQualificationData(index: number) {
    this.EducationalQualificationArray.removeAt(index);
  }
  buildSecondPageData() {
    if (!this._buildSecondPageDataCallCount) {
      this._buildSecondPageDataCallCount = 0;
    }
    this._buildSecondPageDataCallCount++;
    if (this._secondPageDataBuilt && this.experienceFormGroup) {
      return;
    }
    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([ this.createxperienceFormArray() ])
    })
    const firstExp = (this.experienceFormGroup.get('experienceData') as FormArray).at(0);
    if (firstExp) {
      firstExp.get('isWorkingCurrently')?.setValue(true);
      firstExp.get('endDate')?.disable();
      this.setDefaultEmploymentTypeForExperience(firstExp);
    }
    // Initialize work permit form group
    this.workPermitFormGroup = new FormGroup({
      workPermitData: new FormArray([this.createWorkPermitFormArray()])
    });
    this._secondPageDataBuilt = true;
  }
  buildEducationalQualificationFormGroup() {
    this.educationalQualificationFormGroup = new FormGroup({
      educationalArrayData: new FormArray([ this.createEducationalQualificationArray() ])
    });
  }
  buildThirdPageData() {
    this.keySkillsFormGroup = this.fb.group({
      keySkillData: this.fb.array([], [ Validators.required, Validators.minLength(1) ])
    });
    if (!this.userSkills || this.userSkills.length === 0) {
      this.userSkills = [];
    }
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
      if (group && group.statusChanges) {
        group.statusChanges.subscribe(() => {
          this.cd.detectChanges();
        });
      }
    });
  }
  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
      userSkillID: new FormControl(0),
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
      years: new FormControl<number | null>(null, { nonNullable: true, validators: [ Validators.required ] }),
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
    const userProfileID = this.loginData?.userDetail?.userProfileID || this.userProfileIDResponse;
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
      endDate: new FormControl<Date | null>({ value: null, disabled: true }),
      jobTitle: new FormControl('', Validators.required),
      employmentType: new FormControl(''),
      startDate: new FormControl<Date | null>(null, Validators.required),
      isWorkingCurrently: new FormControl(true),
      noticePeriod: new FormControl(15, [ Validators.pattern('^[0-9]+$'), Validators.max(200) ]),
      noticeType: new FormControl('days'),
      media: new FormControl(''),
      userProjects: new FormArray([])
    }, { validators: includeNoticePeriod ? this.noticePeriodRequiredIfWorking() : null });
    if (!includeNoticePeriod) {
      group.get('noticePeriod')?.clearValidators();
      group.get('noticePeriod')?.updateValueAndValidity();
    }
    return group;
  }
  createAdditionalExperienceFormArray() {
    return this.createxperienceFormArray(false);
  }
  addexperience() {
    this.experienceFormArray.push(this.createAdditionalExperienceFormArray())
    this.experienceFormArray.controls[ this.experienceFormArray.value.length - 1 ].get('endDate')?.enable()
    const newExp = this.experienceFormArray.at(this.experienceFormArray.length - 1) as FormGroup;
    this.setDefaultEmploymentTypeForExperience(newExp);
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
  get workPermitFormArray() {
    return this.workPermitFormGroup?.get('workPermitData') as FormArray;
  }
  createWorkPermitFormArray(data?: any) {
    const userProfileID = this.loginData?.userDetail?.userProfileID || this.userProfileIDResponse || 0;
    return new FormGroup({
      userProfileID: new FormControl(userProfileID),
      userWorkPermitID: new FormControl(data?.userWorkPermitID ? data?.userWorkPermitID : 0),
      workPermitType: new FormControl(
        data?.workPermitType ? data?.workPermitType : ''
      ),
      countryID: new FormControl(data?.countryID ? data?.countryID : '', {
        nonNullable: true,
      }),
      expiryDate: new FormControl(
        data?.expiryDate ? new Date(data?.expiryDate) : ''
      ),
      description: new FormControl(data?.description ? data?.description : ''),
    });
  }
  addWorkPermit() {
    if (!this.workPermitFormGroup) {
      this.workPermitFormGroup = new FormGroup({
        workPermitData: new FormArray([])
      });
    }
    this.workPermitFormArray.push(this.createWorkPermitFormArray());
  }
  removeWorkPermitData(index: any) {
    this.workPermitFormArray.removeAt(index);
  }
  onWorkPermitCountryChange(event: any, index: number) {
    const wpGroup = this.workPermitFormArray.at(index) as FormGroup;
    if (event && typeof event === 'object' && event.countryID) {
      wpGroup.get('countryID')?.setValue(event.countryID);
    } else if (typeof event === 'number' || typeof event === 'string') {
      wpGroup.get('countryID')?.setValue(event);
    }
  }
  onWorkPermitTypeChange(event: any, index: number) {
    const wpGroup = this.workPermitFormArray.at(index) as FormGroup;
    if (event && typeof event === 'object' && event.value) {
      wpGroup.get('workPermitType')?.setValue(event.value);
    } else if (typeof event === 'string') {
      wpGroup.get('workPermitType')?.setValue(event);
    }
  }
  onExperienceTypeChange() {
    const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
    if (!experienceArray) return;
    if (this.isFresher) {
      for (let i = 0; i < experienceArray.length; i++) {
        const expGroup = experienceArray.at(i) as FormGroup;
        Object.keys(expGroup.controls).forEach(key => {
          const control = expGroup.get(key);
          control?.clearValidators();
          control?.updateValueAndValidity();
          control?.disable();
        });
      }
    } else {
      for (let i = 0; i < experienceArray.length; i++) {
        const expGroup = experienceArray.at(i) as FormGroup;
        Object.keys(expGroup.controls).forEach(key => {
          const control = expGroup.get(key);
          control?.enable();
        });
        expGroup.get('companyName')?.setValidators([ Validators.required ]);
        expGroup.get('jobTitle')?.setValidators([ Validators.required ]);
        expGroup.get('startDate')?.setValidators([ Validators.required ]);
        Object.keys(expGroup.controls).forEach(key => {
          expGroup.get(key)?.updateValueAndValidity();
        });
      }
    }
    this.experienceFormGroup.updateValueAndValidity();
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
      if (!this.keySkillsFormGroup || this.keySkillsFormArray.length === 0) {
        this.populateSkillsFromParsedData();
      }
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
      skillID: [ skill.skillID || null ],
      skillName: [ skill.skillName || '' ],
      years: [ skill.years || 0 ],
      months: [ skill.months || 0 ]
    }));
    const formArray = this.fb.array(skillControls);
    this.keySkillsFormGroup.setControl('keySkillData', formArray);
  }
  get keySkillsFormArray(): FormArray {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray;
  }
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
        let value = obj[ key ];
        if (typeof value === 'string' && value.trim() === '') {
          value = null;
        }
        if (key === 'employmentType' && value !== null && typeof value === 'object') {
          value = value.value ?? null;
        }
        if (key === 'noticePeriod' && value !== null) {
          value = Number(value);
          if (isNaN(value)) value = null;
        }
        if ((key === 'startDate' || key === 'endDate') && value) {
          const dateObj = new Date(value);
          value = isNaN(dateObj.getTime()) ? null : dateObj.toISOString();
        }
        cleaned[ key ] = value;
      }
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
  private getDefaultEmploymentTypeValue(): string | number | null {
    const jobTypes = this.masterData?.jobTypes || [];
    if (!jobTypes.length) {
      return null;
    }
    const fullTimeType = jobTypes.find(
      (type: any) => typeof type?.jobTypeName === 'string' && type.jobTypeName.toLowerCase().includes('full')
    );
    const selectedType = fullTimeType || jobTypes[0];
    if (!selectedType) {
      return null;
    }
    if (selectedType.jobTypeID !== undefined && selectedType.jobTypeID !== null) {
      return selectedType.jobTypeID;
    }
    return selectedType.jobTypeName ?? null;
  }
  private setDefaultEmploymentTypeForExperience(expGroup: AbstractControl | FormGroup): void {
    if (!(expGroup instanceof FormGroup)) {
      return;
    }
    const employmentControl = expGroup.get('employmentType');
    if (!employmentControl) {
      return;
    }
    const currentValue: any = employmentControl.value;
    const hasPrimitiveValue =
      (typeof currentValue === 'string' && currentValue.trim() !== '') ||
      (typeof currentValue === 'number' && !isNaN(currentValue));
    const hasObjectValue =
      typeof currentValue === 'object' &&
      currentValue !== null &&
      (
        (Object.prototype.hasOwnProperty.call(currentValue, 'value') &&
          currentValue.value !== null &&
          currentValue.value !== undefined &&
          `${currentValue.value}` !== '') ||
        (Object.prototype.hasOwnProperty.call(currentValue, 'jobTypeID') &&
          currentValue.jobTypeID !== null &&
          currentValue.jobTypeID !== undefined)
      );
    if (hasPrimitiveValue || hasObjectValue) {
      return;
    }
    const defaultValue = this.getDefaultEmploymentTypeValue();
    if (defaultValue !== null && defaultValue !== undefined) {
      employmentControl.setValue(defaultValue);
    }
  }
  private parseDateToDate(dateValue: any): Date | null {
    if (!dateValue) {
      return null;
    }
    if (dateValue instanceof Date) {
      return isNaN(dateValue.getTime()) ? null : dateValue;
    }
    const parsedDate = new Date(dateValue);
    if (isNaN(parsedDate.getTime())) {
      return null;
    }
    return parsedDate;
  }
  private getMonthNumberFromValue(monthValue: any): number | null {
    if (monthValue === null || monthValue === undefined || monthValue === '') {
      return null;
    }
    if (typeof monthValue === 'number') {
      return monthValue >= 1 && monthValue <= 12 ? monthValue : null;
    }
    const monthString = String(monthValue).trim();
    if (monthString === '') {
      return null;
    }
    const numericMonth = Number(monthString);
    if (!isNaN(numericMonth) && numericMonth >= 1 && numericMonth <= 12) {
      return numericMonth;
    }
    const normalizedMonth = monthString.toLowerCase();
    const matchedMonth = this.months.find(
      (month: any) =>
        (month?.name && month.name.toLowerCase() === normalizedMonth) ||
        (month?.value && String(month.value).toLowerCase() === normalizedMonth)
    );
    if (matchedMonth?.number) {
      return matchedMonth.number;
    }
    const fallbackDate = new Date(`${monthString} 1, 2000`);
    if (!isNaN(fallbackDate.getTime())) {
      return fallbackDate.getMonth() + 1;
    }
    return null;
  }
  private buildDateFromMonthYear(monthValue: any, yearValue: any): Date | null {
    const monthNumber = this.getMonthNumberFromValue(monthValue);
    const yearNumber = Number(yearValue);
    if (!monthNumber || isNaN(yearNumber) || yearNumber < 1900) {
      return null;
    }
    const constructedDate = new Date(yearNumber, monthNumber - 1, 1);
    if (isNaN(constructedDate.getTime())) {
      return null;
    }
    return constructedDate;
  }
  private normalizeExperienceDateValue(dateValue: any, monthValue: any, yearValue: any): Date | null {
    return this.parseDateToDate(dateValue) ?? this.buildDateFromMonthYear(monthValue, yearValue);
  }
  private applyDefaultEmploymentTypeToExperiences(): void {
    if (!this.experienceFormGroup) {
      return;
    }
    const defaultValue = this.getDefaultEmploymentTypeValue();
    if (defaultValue === null || defaultValue === undefined) {
      return;
    }
    this.experienceFormArray?.controls.forEach((control: AbstractControl) => {
      if (control instanceof FormGroup) {
        this.setDefaultEmploymentTypeForExperience(control as FormGroup);
      }
    });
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
        let value = obj[ key ];
        if (typeof value === 'string' && value.trim() === '') {
          value = null;
        }
        if (key === 'degreeID' && value !== null && typeof value === 'object') {
          value = value.value ?? null;
        }
        if ((key === 'degreeID' || key === 'gradingSystemID') && value !== null) {
          value = Number(value);
          if (isNaN(value)) value = null;
        }
        if ((key === 'startDate' || key === 'endDate' || key === 'startDateYear' || key === 'endDateYear') && value) {
          const dateObj = new Date(value);
          value = isNaN(dateObj.getTime()) ? null : dateObj.toISOString();
        }
        cleaned[ key ] = value;
      }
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
      this.preserveFormData();
      const previousSection = this.activeSection - 1;
      if (previousSection === 1) {
        const phoneCountry = this.selectedCountryDetail;
        const phoneCountryCode = phoneCountry?.dial_code || '';
        const phoneCountryName = phoneCountry?.countryName?.toLowerCase() || '';
        const isUsaOrCanada = phoneCountryName === 'united states' || phoneCountryName === 'canada' || phoneCountryCode === '+1';
        if (isUsaOrCanada && this.isPhoneVerified) {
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
      this.defaultPhoneCountryCode = e.countryCode;
    }
    this.candidateFormGroup?.get('phoneNumber')?.setValue(e.number);
    this.isMobileValid = e.validNumber;
    this.handlePhoneCountrySelection(e);
    if (!this.isRestoringFormData && !this.preservedFormData) {
      const currentPhoneNumber = e.number;
      if (this.verifiedPhoneNumber && this.verifiedPhoneNumber !== currentPhoneNumber) {
        this.isPhoneVerified = false;
        this.verifiedPhoneNumber = '';
      }
    }
  }
  private handlePhoneCountrySelection(e: any) {
    if (this.isRestoringFormData) {
      return;
    }
    if (this.isPhoneVerified && this.verifiedPhoneNumber && e.number === this.verifiedPhoneNumber) {
      if (this.verifiedCountryDetail) {
        this.selectedCountryDetail = { ...this.verifiedCountryDetail };
      }
      return;
    }
    if (e.countryDetail && typeof e.countryDetail === 'object') {
      this.selectedCountryDetail = e.countryDetail;
    } else if (e.countryDetail && typeof e.countryDetail === 'string') {
      const countryCode = e.countryDetail.replace('+', '');
      const foundCountry = this.masterData?.countries?.find((c: any) => c.isdCode === countryCode);
      if (foundCountry) {
        this.selectedCountryDetail = {
          dial_code: `+${foundCountry.isdCode}`,
          countryName: foundCountry.countryName,
          name: foundCountry.countryName
        };
      } else {
        this.selectedCountryDetail = e.countryDetail;
      }
    }
    if (e.countryCode && e.countryCode !== this.changedCountryCode) {
      this.changedCountryCode = e.countryCode;
    }
    if (e.countryName && this.selectedCountryDetail) {
      this.selectedCountryDetail.countryName = e.countryName;
      this.selectedCountryDetail.name = e.countryName;
    }
  }
  setStates(countryId: any): void {
    const currentStateID = this.candidateFormGroup.get('stateID')?.value;
    const currentCityID = this.candidateFormGroup.get('cityID')?.value;
    if (!this.masterData?.states || this.masterData.states.length === 0) {
      return;
    }
    this.states = (this.masterData?.states || [])
      .filter((s: any) => s.countryID === Number(countryId))
      .sort((a: any, b: any) => a.stateName.localeCompare(b.stateName));
    this.stateOptions = this.states.map((s: any) => ({ label: s.stateName, value: s.stateID }));
    const isCurrentStateValid = this.states.some((s: any) => s.stateID === currentStateID);
    if (!isCurrentStateValid) {
      this.candidateFormGroup.get('stateID')?.setValue('');
      this.cities = [];
      this.candidateFormGroup.get('cityID')?.setValue('');
    } else {
      this.setCities(currentStateID);
      const isCurrentCityValid = this.cities.some((c: any) => c.cityID === currentCityID);
      if (!isCurrentCityValid) {
        this.candidateFormGroup.get('cityID')?.setValue('');
      }
    }
  }
  setCities(stateId: any): void {
    const currentCityID = this.candidateFormGroup.get('cityID')?.value;
    if (!this.masterData?.cities || this.masterData.cities.length === 0) {
      return;
    }
    const citiesForState = this.masterData.cities.filter((c: any) => c.stateID === Number(stateId));
    this.cities = citiesForState
      .sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
    this.cityOptions = this.cities.map((c: any) => ({ label: c.cityName, value: c.cityID }));
    const isCurrentCityValid = this.cities.some((c: any) => c.cityID === currentCityID);
    if (!isCurrentCityValid) {
      this.candidateFormGroup.get('cityID')?.setValue('');
    }
  }
  onCountryChange(event: any) {
    const selectedCountryID = event.value || event;
    if (!this.isParsedResumeFlow) {
      this.candidateFormGroup.get('stateID')?.setValue('');
      this.candidateFormGroup.get('cityID')?.setValue('');
    }
    this.setStates(selectedCountryID);
    if (selectedCountryID && this.masterData?.countries) {
      const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
      if (selectedCountry) {
        if (selectedCountry.countryName === 'India') {
          this.defaultPhoneCountryCode = '+91';
          this.selectedCountryDetail = {
            dial_code: '+91',
            countryName: 'India',
            name: 'India'
          };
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
    if (!this.isRestoringFormData && !this.preservedFormData && selectedCountryID && this.masterData?.countries) {
      if (!this.isPhoneVerified || !this.selectedCountryDetail) {
        this.syncPhoneCountryWithDropdown(selectedCountryID);
        setTimeout(() => {
          this.updatePhonePickerFromFormContext();
        }, 100);
      }
    }
  }
  private syncPhoneCountryWithDropdown(countryID: number) {
    const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === countryID);
    if (selectedCountry && selectedCountry.isdCode) {
      const newCountryCode = `+${selectedCountry.isdCode}`;
      if (newCountryCode === '+1') {
        if (this.selectedCountryDetail &&
          this.selectedCountryDetail.dial_code === '+1' &&
          this.isPhoneVerified) {
          const currentCountryName = this.getSelectedCountryName();
          if (currentCountryName.toLowerCase() === selectedCountry.countryName.toLowerCase()) {
            return;
          }
          return;
        }
      }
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
      this.inferredStateIDFromCity = null;
      return;
    }
    if (stateId) {
      const previousStateID = this.candidateFormGroup.get('stateID')?.value;
      const currentCityID = this.candidateFormGroup.get('cityID')?.value;
      
      // Check if state is changing
      const isStateChanging = previousStateID !== stateId;
      
      // If state is changing, clear city unless new state matches inferred state
      if (isStateChanging) {
        const shouldRetainCity = this.inferredStateIDFromCity !== null && 
                                  Number(stateId) === Number(this.inferredStateIDFromCity);
        
        if (!shouldRetainCity) {
          // Clear city when state changes to a different state
          this.candidateFormGroup.get('cityID')?.setValue(null);
          this.selectedCity = null;
        }
      }
      
      this.candidateFormGroup.get('stateID')?.setValue(stateId);
      this.candidateFormGroup.get('stateID')?.markAsTouched();
      this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
      
      // Populate cities for the selected state
      this.setCities(stateId);
      
      // If new state matches inferred state and city should be retained, validate city
      if (this.inferredStateIDFromCity !== null && 
          Number(stateId) === Number(this.inferredStateIDFromCity) && 
          currentCityID) {
        // Verify city is still valid for the new state
        setTimeout(() => {
          const citiesForState = this.masterData?.cities?.filter((c: any) => c.stateID === Number(stateId)) || [];
          const isCityValid = citiesForState.some((c: any) => c.cityID === currentCityID);
          if (!isCityValid) {
            this.candidateFormGroup.get('cityID')?.setValue(null);
            this.selectedCity = null;
          }
        }, 100);
      }
      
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
    const years: Array<{ name: number; value: number }> = [];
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
    const byteCharacters = atob(base64Image.split(',')[ 1 ]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[ i ] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([ byteArray ], { type: 'image/png' });
    const file: any = new File([ blob ], 'capturedDocument.png', { type: 'image/png' });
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
    image.src = this.capturesid[ idx ];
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
      return selectedItems.map(item => item.name.split('-')[ 0 ]).join(', ')
    }
    else {
      return ''
    }
  }
  getFormattedCityName(city: any): string {
    return city.name.split('-')[ 0 ];
  }
  ngOnDestroy() {
    this.closeFaceCamera()
    this.closeIdCamera()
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
        this.EducationalQualificationArray.controls[ index ].get('grade')?.setValue(e.target.value.split('.')[ 0 ])
      }
      else {
        this.candidateFormGroup.get('overallExperience')?.setValue(e.target.value.split('.')[ 0 ])
      }
    }
    else if (e.target.value.split('.')[ 1 ]?.endsWith('0')) {
      if (formGrading) {
        this.EducationalQualificationArray.controls[ index ].get('grade')?.setValue(Number(e.target.value).toFixed(1))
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
      this.candidateFormGroup.get('overallExperience').setValidators([ Validators.required ]);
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
    this.inputFileName = pFileList[ 0 ].name;
    this.file = pFileList[ 0 ];
  }
  loadingResume = false;
  onFileUpload() {
    if (!this.file) return;
    const fileSize = this.file?.size;
    const mime = this.file?.type;
    if (fileSize > 5 * 1024 * 1024) {
      this.toastService.add({ summary: 'Error', severity: 'error', detail: 'Resume file size should be less than 5MB.' });
      this.isParsing = false;
      return;
    }
    if (![ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ].includes(mime)) {
      this.toastService.add({ summary: 'Error', severity: 'error', detail: 'Only PDF, DOC, and DOCX files are allowed.' });
      this.isParsing = false;
      return;
    }
    this.loadingResume = true;
    this.isParsedResumeFlow = true;
    this.currentParsingStep = 0;
    this.candidateservice.parseResume(this.file, '', '', '').subscribe({
      next: (res: any) => {
        this.parserDetails = res;
        this.loginData.userDetail = this.loginData.userDetail || {};
        this.buildSecondPageData();
        this.buildThirdPageData();
        this.setPageOneValuesFromParser(this.parserDetails);
        this.setPageTwoValuesFromParser(this.parserDetails);
        this.setPageThreeValuesFromParser(this.parserDetails);
        this.clearValidatorsForResumeParser();
        this.hideManualEntry = true;
        this.resumeParsingCompleted = true;
        this.filledFormPopup = true;
        this.endParsingAnimation();
        this.hideLoadingScreen();
        this.loadingResume = false;
      },
      error: (error: any) => {
        let errorMessage = '';
        if (typeof error === 'string') {
          errorMessage = error;
        }
        else if (error?.error?.message) {
          errorMessage = error.error.message;
        }
        else if (this.userService.getErrorMassage()) {
          errorMessage = this.userService.getErrorMassage();
        }
        else if (error?.message) {
          errorMessage = error.message;
        }
        else {
          errorMessage = 'Failed to parse resume. Please upload a valid resume document.';
        }
        console.error('Resume parse error:', error);
        console.error('Error message to display:', errorMessage);
        this.resumeParsingCompleted = true;
        this.loadingResume = false;
        this.isParsing = false;
        if (this.animationTimer) {
          clearInterval(this.animationTimer);
          this.animationTimer = null;
        }
        if (this.loadingScreenTimer) {
          clearInterval(this.loadingScreenTimer);
          this.loadingScreenTimer = null;
        }
        this.showLoadingScreen = false;
        this.loadingScreenProgress = 0;
        this.endParsingAnimation(false);
        this.hideLoadingScreen();
        this.file = null;
        this.uploadedResume = null;
        this.inputFileName = '';
        this.parserDetails = null;
        this.isParsedResumeFlow = false;
        this.cd.detectChanges();
        setTimeout(() => {
          this.toastService.add({
            severity: 'error',
            summary: 'Resume Parse Failed',
            detail: errorMessage,
            life: 5000,
            closable: true,
            styleClass: 'error-toast-high-z-index'
          });
          this.cd.detectChanges();
        }, 100);
        if (this.fileInput?.nativeElement) {
          this.fileInput.nativeElement.value = '';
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
    setTimeout(() => {
      this.cd.detectChanges();
      this.isParsedResumeFlow = false;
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
    this.setPageTwoValuesFromParser(this.parserDetails);
    this.ensureExperienceParsing();
    this.toastService.add({
      severity: 'success',
      summary: 'Experience Parsed',
      detail: 'Experience has been parsed from resume successfully.',
      life: 3000
    });
  }
  public debugExperienceParsing() {
    if (this.experienceFormGroup) {
      const expArray = this.experienceFormGroup.get('experienceData') as FormArray;
    }
  }
  setPageOneValuesFromParser(parsedResume: any) {
    const basic = this.parserDetails?.basicDetails;
    if (!basic) return;
    if (!this.educationalQualificationFormGroup) {
      this.buildEducationalQualificationFormGroup();
    }
    const countryName = basic.countryName?.toLowerCase() || '';
    const country = this.masterData?.countries?.find((x: any) => x.countryName?.toLowerCase() === countryName);
    const countryID = country?.countryID ?? null;
    if (countryID) {
      this.selectedCountryID = countryID;
      this.candidateFormGroup.get('countryID')?.setValue(countryID);
      // Always populate state options when country is set, even if state is not parsed
      this.setStates(countryID);
    }
    if (!this.candidateFormGroup.get('firstName')?.value) {
      this.candidateFormGroup.get('firstName')?.setValue(basic.firstName ?? '');
    }
    if (!this.candidateFormGroup.get('lastName')?.value) {
      this.candidateFormGroup.get('lastName')?.setValue(basic.lastName ?? '');
    }
    if (!this.candidateFormGroup.get('email')?.value) {
      this.candidateFormGroup.get('email')?.setValue(basic.email ?? '');
    }
    if (basic.Mobile) {
      const phoneNumber = basic.Mobile;
      this.isParsedResumeFlow = true;
      const phoneData = this.parsePhoneNumber(phoneNumber);
      if (phoneData) {
        const validatedData = this.validateNumberAgainstCountries(phoneData.number);
        if (validatedData) {
          const phoneControl = this.candidateFormGroup.get('phoneNumber');
          if (phoneControl) {
            phoneControl.setValue(validatedData.number);
            phoneControl.updateValueAndValidity();
          }
          this.changedCountryCode = validatedData.countryCode;
          if (this.masterData?.countries) {
            let country;
            if (validatedData.preferredCountry) {
              country = this.masterData.countries.find((c: any) =>
                c.isdCode && `+${c.isdCode}` === validatedData.countryCode &&
                c.countryName === validatedData.preferredCountry
              );
            }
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
              this.isPhoneCanada = validatedData.preferredCountry?.toLowerCase() === 'canada';
            }
          }
          this.cd.detectChanges();
          this.updatePhonePickerWithCountryCode(
            validatedData.countryCode,
            validatedData.number,
            validatedData.preferredCountry
          );
        } else {
          this.updatePhonePickerWithCountryCode(phoneData.countryCode, phoneData.number);
        }
      } else {
        const numberOnly = phoneNumber.replace(/[^0-9]/g, '');
        if (numberOnly.length >= 10) {
          const validatedPhoneData = this.validateNumberAgainstCountries(numberOnly);
          if (validatedPhoneData) {
            const phoneControl = this.candidateFormGroup.get('phoneNumber');
            if (phoneControl) {
              phoneControl.setValue(validatedPhoneData.number);
              phoneControl.updateValueAndValidity();
            }
            this.changedCountryCode = validatedPhoneData.countryCode;
            this.defaultPhoneCountryCode = validatedPhoneData.countryCode;
            this.updatePhonePickerWithCountryCode(validatedPhoneData.countryCode, validatedPhoneData.number, validatedPhoneData.preferredCountry);
          } else {
            const originalPhoneData = this.parsePhoneNumber(phoneNumber);
            const phoneControl = this.candidateFormGroup.get('phoneNumber');
            if (originalPhoneData) {
              if (phoneControl) {
                phoneControl.setValue(originalPhoneData.number);
                phoneControl.updateValueAndValidity();
              }
              this.changedCountryCode = originalPhoneData.countryCode;
              this.updatePhonePickerWithCountryCode(originalPhoneData.countryCode, originalPhoneData.number);
            } else {
              if (phoneControl) {
                phoneControl.setValue(numberOnly);
                phoneControl.updateValueAndValidity();
              }
              setTimeout(() => {
                this.isParsedResumeFlow = false;
              }, 300);
            }
          }
        } else {
          const phoneControl = this.candidateFormGroup.get('phoneNumber');
          if (phoneControl) {
            phoneControl.setValue(numberOnly);
            phoneControl.updateValueAndValidity();
          }
          setTimeout(() => {
            this.isParsedResumeFlow = false;
          }, 300);
        }
      }
    } else if (basic.phoneNumber) {
      const phoneData = this.parsePhoneNumber(String(basic.phoneNumber));
      if (phoneData) {
        const phoneControl = this.candidateFormGroup.get('phoneNumber');
        if (phoneControl) {
          phoneControl.setValue(phoneData.number);
          phoneControl.updateValueAndValidity();
        }
        this.defaultPhoneCountryCode = phoneData.countryCode;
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
        const phoneControl = this.candidateFormGroup.get('phoneNumber');
        if (phoneControl) {
          phoneControl.setValue(String(basic.phoneNumber));
          phoneControl.updateValueAndValidity();
        }
      }
    }
    let stateID: any;
    let cityID: any;
    const normalizeValue = (value: string) =>
      value ? value.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    const parsedCityName = basic.cityName?.trim();
    const parsedStateName = basic.stateName?.trim();
    const availableStates = this.masterData?.states || [];
    const availableCities = this.masterData?.cities || [];
    const statesById = new Map<number, any>();
    availableStates.forEach((state: any) => {
      if (state && state.stateID) {
        statesById.set(state.stateID, state);
      }
    });
    const citiesForCountry = countryID
      ? availableCities.filter((city: any) => {
        const state = statesById.get(city.stateID);
        return state ? state.countryID === Number(countryID) : true;
      })
      : availableCities;
    if (parsedCityName && citiesForCountry.length) {
      const normalizedCity = normalizeValue(parsedCityName);
      const matchedCity =
        citiesForCountry.find(
          (city: any) => normalizeValue(city.cityName) === normalizedCity
        ) ||
        citiesForCountry.find((city: any) =>
          normalizeValue(city.cityName).includes(normalizedCity)
        ) ||
        citiesForCountry.find((city: any) =>
          normalizedCity.includes(normalizeValue(city.cityName))
        ) ||
        citiesForCountry.find(
          (city: any) =>
            this.getStringSimilarityScore(
              normalizeValue(city.cityName),
              normalizedCity
            ) >= 0.7
        );
      if (matchedCity) {
        cityID = matchedCity.cityID;
        const inferredState = matchedCity.stateID;
        if (!parsedStateName && inferredState) {
          this.inferredStateIDFromCity = inferredState;
        }
        stateID = inferredState;
      }
    }
    if (!stateID && parsedStateName && availableStates.length) {
      const normalizedState = normalizeValue(parsedStateName);
      const statesForCountry = countryID
        ? availableStates.filter(
          (state: any) => state.countryID === Number(countryID)
        )
        : availableStates;
      const matchedState =
        statesForCountry.find(
          (state: any) => normalizeValue(state.stateName) === normalizedState
        ) ||
        statesForCountry.find((state: any) =>
          normalizeValue(state.stateName).includes(normalizedState)
        ) ||
        statesForCountry.find((state: any) =>
          normalizedState.includes(normalizeValue(state.stateName))
        ) ||
        statesForCountry.find(
          (state: any) =>
            this.getStringSimilarityScore(
              normalizeValue(state.stateName),
              normalizedState
            ) >= 0.7
        );
      if (matchedState) {
        stateID = matchedState.stateID;
        this.inferredStateIDFromCity = null;
      }
    }
    if (!cityID && parsedCityName && stateID && availableCities.length) {
      const normalizedCity = normalizeValue(parsedCityName);
      const citiesForState = citiesForCountry.filter(
        (city: any) => city.stateID === stateID
      );
      const matchedCityInState =
        citiesForState.find(
          (city: any) => normalizeValue(city.cityName) === normalizedCity
        ) ||
        citiesForState.find((city: any) =>
          normalizeValue(city.cityName).includes(normalizedCity)
        ) ||
        citiesForState.find((city: any) =>
          normalizedCity.includes(normalizeValue(city.cityName))
        ) ||
        citiesForState.find(
          (city: any) =>
            this.getStringSimilarityScore(
              normalizeValue(city.cityName),
              normalizedCity
            ) >= 0.7
        );
      if (matchedCityInState) {
        cityID = matchedCityInState.cityID;
      }
    }
    let overallExp = '';
    if (typeof basic.overallExperience === 'string') {
      const match = basic.overallExperience.match(/(\d+)(\.\d+)?/);
      if (match) {
        overallExp = match[ 0 ];
      }
    } else if (typeof basic.overallExperience === 'number') {
      overallExp = basic.overallExperience.toString();
    }
    this.candidateFormGroup.patchValue({
      overallExperience: overallExp,
      isFresher: basic.isFresher ?? false,
      address: basic.streetAddress ?? '',
      postalCode: basic.postalCode ?? ''
    });
    const stateControl = this.candidateFormGroup.get('stateID');
    const cityControl = this.candidateFormGroup.get('cityID');
    
    if (cityID && !stateID && this.inferredStateIDFromCity) {
      stateID = this.inferredStateIDFromCity;
    }
    
    if (stateControl) {
      if (stateID) {
        stateControl.setValue(stateID);
        stateControl.markAsTouched();
        this.setCities(stateID);
      } else {
        if (!cityID) {
          stateControl.setValue('');
          cityControl?.setValue('');
        }
        if (countryID && (!this.stateOptions || this.stateOptions.length === 0)) {
          this.setStates(countryID);
        }
      }
      stateControl.updateValueAndValidity();
    }
    if (cityControl) {
      if (cityID) {
        cityControl.setValue(cityID);
        cityControl.markAsTouched();
      } else {
        cityControl.setValue('');
        const currentStateID = this.candidateFormGroup.get('stateID')?.value;
        if (currentStateID && (!this.cityOptions || this.cityOptions.length === 0)) {
          this.setCities(currentStateID);
        }
      }
      cityControl.updateValueAndValidity();
    }
    this.selectedCountryID = countryID;
    
    this.candidateFormGroup.updateValueAndValidity();
    
    this.cd.detectChanges();
    setTimeout(() => {
      this.cd.detectChanges();
    }, 0);
    if (this.parserDetails?.skills) {
      const matchedSkills = (this.parserDetails.skills || []).map((skill: any) => {
        const skillName = (skill.skill || skill.skillName || '').trim();
        const skillID = skill.skillID || skill.id || 0;
        return {
          skillID: skillID || 0,
          skillName: skillName,
          years: Math.floor(skill.yearsOfExperience || 0),
          months: Math.round(((skill.yearsOfExperience || 0) % 1) * 12),
          primary: false,
          unmatched: true
        };
      }).filter((x: any) => !!x && x.skillName);
      this.userSkills = matchedSkills.map((skill: any) => ({
        skillID: skill.skillID,
        skillName: skill.skillName,
        years: skill.years,
        months: skill.months,
        primary: skill.primary,
        unmatched: skill.unmatched
      }));
    }
    if (parsedResume.education && Array.isArray(parsedResume.education)) {
      const eduArray = parsedResume.education.map((edu: any) => {
        let startYearDate: Date | null = null;
        let endYearDate: Date | null = null;
        if (edu.startDateYear) {
          startYearDate = new Date(parseInt(edu.startDateYear), 0, 1);
        } else if (edu.startDate) {
          const match = edu.startDate.match(/\d{4}/);
          if (match) {
            startYearDate = new Date(parseInt(match[0]), 0, 1);
          }
        }
        if (edu.endDateYear) {
          endYearDate = new Date(parseInt(edu.endDateYear), 0, 1);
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
      const eduFormArray = this.fb.array(eduArray.map((e: any) => this.fb.group(e)));
      this.educationalQualificationFormGroup.setControl('educationalArrayData', eduFormArray);
    }
    
    setTimeout(() => {
      const currentCountryID = this.candidateFormGroup.get('countryID')?.value;
      const currentStateID = this.candidateFormGroup.get('stateID')?.value;
      
      if (currentCountryID && (!this.stateOptions || this.stateOptions.length === 0)) {
        this.setStates(currentCountryID);
      }
      
      if (currentStateID && (!this.cityOptions || this.cityOptions.length === 0)) {
        this.setCities(currentStateID);
      }
      
      this.candidateFormGroup.updateValueAndValidity();
      this.candidateFormGroup.get('phoneNumber')?.updateValueAndValidity();
      this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
      this.candidateFormGroup.get('cityID')?.updateValueAndValidity();
      this.candidateFormGroup.get('countryID')?.updateValueAndValidity();
      this.cd.detectChanges();
    }, 100);
  }
  setPageTwoValuesFromParser(parsedResume: any) {
    const experienceData: any[] = this.parserDetails?.experience || [];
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
    expArray.clear();
    if (experienceData.length === 0) {
      const emptyExpForm = this.createxperienceFormArray(true);
      expArray.push(emptyExpForm);
      this.setDefaultEmploymentTypeForExperience(emptyExpForm);
    } else {
      for (const [ i, exp ] of experienceData.entries()) {
        const expForm = i === 0 ? this.createxperienceFormArray(true) : this.createAdditionalExperienceFormArray();
        const cityID = exp?.city ? cityMap.get(exp.city.toLowerCase()) : null;
        let industryID: number | null = null;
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
        const normalizedStartDate = this.normalizeExperienceDateValue(
          exp?.startDate,
          exp?.startDateMonth,
          exp?.startDateYear
        );
        const normalizedEndDate = this.normalizeExperienceDateValue(
          exp?.endDate,
          exp?.endDateMonth,
          exp?.endDateYear
        );
        const derivedStartMonth =
          exp?.startDateMonth ??
          (normalizedStartDate
            ? this.months.find(
              (month: any) =>
                month.number === (normalizedStartDate as Date).getMonth() + 1
            )?.name ?? ''
            : '');
        const derivedStartYear =
          exp?.startDateYear ??
          (normalizedStartDate ? (normalizedStartDate as Date).getFullYear().toString() : '');
        const derivedEndMonth =
          exp?.endDateMonth ??
          (normalizedEndDate
            ? this.months.find(
              (month: any) =>
                month.number === (normalizedEndDate as Date).getMonth() + 1
            )?.name ?? ''
            : '');
        const derivedEndYear =
          exp?.endDateYear ??
          (normalizedEndDate ? (normalizedEndDate as Date).getFullYear().toString() : '');
        let resolvedLocationId = '';
        if (cityID) {
          const matchedLocation = this.formattedCity.find(
            (loc: any) => String(loc.id) === String(cityID)
          );
          resolvedLocationId = matchedLocation ? String(matchedLocation.id) : String(cityID);
        } else if (exp?.city) {
          const normalizedCityName = String(exp.city).toLowerCase();
          const matchedByName = this.formattedCity.find(
            (loc: any) => String(loc.city || '').toLowerCase() === normalizedCityName
          );
          if (matchedByName) {
            resolvedLocationId = String(matchedByName.id);
          }
        }
        expForm.patchValue({
          companyName: exp?.companyName ?? '',
          jobDescription: exp?.jobDescription ?? '',
          jobTitle: exp?.jobTitle ?? '',
          isWorkingCurrently: exp?.isWorkingCurrently ?? false,
          cityID: cityID ? String(cityID) : null,
          locationID: resolvedLocationId,
          startDate: normalizedStartDate,
          endDate: normalizedEndDate ?? null,
          employmentType: exp?.employmentType ?? '',
          industryID: typeof industryID === 'number' ? String(industryID) : '',
          startDateMonth: derivedStartMonth,
          startDateYear: derivedStartYear,
          endDateMonth: derivedEndMonth,
          endDateYear: derivedEndYear,
        });
        const isWorkingCurrently = expForm.get('isWorkingCurrently')?.value;
        if (isWorkingCurrently) {
          expForm.get('endDate')?.setValue(null);
          expForm.get('endDate')?.disable();
        } else {
          expForm.get('endDate')?.enable();
        }
        if (i > 0 && !isWorkingCurrently) {
          expForm.get('endDate')?.enable();
        }
        const startDateValue = expForm.get('startDate')?.value as Date | null;
        const endDateValue = expForm.get('endDate')?.value as Date | null;
        if (startDateValue && endDateValue && endDateValue < startDateValue) {
          expForm.get('endDate')?.setValue(null);
        }
        const projArray = expForm.get('userProjects') as FormArray;
        projArray.clear();
        for (const proj of exp?.userProjects || []) {
          let skills: any[] = [];
          if (Array.isArray(proj.skills)) {
            skills = proj.skills.filter((s: any) => !!s);
          } else if (typeof proj.skills === 'string' && proj.skills.trim() !== '') {
            skills = proj.skills.split(',').map((s: string) => s.trim()).filter((s: string) => !!s);
          }
        }
        this.setDefaultEmploymentTypeForExperience(expForm);
        expArray.push(expForm);
      }
    }
    const educationData: any[] = this.parserDetails?.education || [];
    const degreeMap = new Map<string, any>();
    (this.masterData?.degrees || []).forEach((d: any) => {
      const key = d.degreeName.toLowerCase().replace(/['']/g, '');
      degreeMap.set(key, d);
    });
    if (!this.educationalQualificationFormGroup) {
      this.buildEducationalQualificationFormGroup();
    }
    const eduArray = this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray;
    if (eduArray) {
      eduArray.clear();
    } else {
      console.warn('[setPageTwoValuesFromParser] educationalArrayData FormArray is null, skipping education parsing');
      return;
    }
    for (const edu of educationData) {
      const eduForm = this.createEducationalQualificationArray();
      const parsedDegreeName = (edu?.degree || '').toLowerCase().trim();
      const matchedDegree = degreeMap.get(parsedDegreeName);
      let startYearDate: Date | null = null;
      let endYearDate: Date | null = null;
      const sanitizeYear = (value: any) => {
        if (value === null || value === undefined) {
          return null;
        }
        const str = String(value).trim();
        const match = str.match(/\d{4}/);
        if (!match) {
          return null;
        }
        const year = parseInt(match[ 0 ], 10);
        if (isNaN(year) || year < 1900 || year > 2500) {
          return null;
        }
        return new Date(year, 0, 1);
      };
      startYearDate = sanitizeYear(edu?.startDate) || sanitizeYear(edu?.startDateYear);
      endYearDate = sanitizeYear(edu?.endDate) || sanitizeYear(edu?.endDateYear);
      const normalizeMonth = (value: any) => {
        if (value === null || value === undefined || value === '') {
          return null;
        }
        const num = Number(value);
        if (isNaN(num) || num < 1 || num > 12) {
          return null;
        }
        return num;
      };
      const startMonth = normalizeMonth(edu?.startDateMonth);
      const endMonth = normalizeMonth(edu?.endDateMonth);
      eduForm.patchValue({
        school: edu?.institute ?? edu?.school ?? '',
        degreeID: matchedDegree?.degreeID ?? null,
        startDateYear: startYearDate,
        endDateYear: endYearDate,
        startDateMonth: !isNaN(startMonth as number) && startMonth ? startMonth : null,
        endDateMonth: !isNaN(endMonth as number) && endMonth ? endMonth : null,
        grade: edu?.grade ?? '',
        fieldOfStudy: edu?.fieldOfStudy ?? '',
        activities: edu?.activities ?? ''
      });
      eduArray.push(eduForm);
    }
    this.cd.detectChanges();
  }
  setPageThreeValuesFromParser(parsedResume: any) {
    const skills = this.parserDetails?.skills || [];
    if (!this.masterData?.skills || this.masterData.skills.length === 0) {
      setTimeout(() => {
        this.setPageThreeValuesFromParser(parsedResume);
      }, 1000);
      return;
    }
    this.userSkills = [];
    const addedSkills: any[] = [];
    for (const skillObj of skills) {
      const parsedSkillName = (skillObj.skill || skillObj.skillName || '').trim();
      if (!parsedSkillName) {
        continue;
      }
      const skillID = skillObj.skillID || skillObj.id || 0;
      const expStr = skillObj.yearsOfExperience?.toString() ?? '0';
      const [ yPart, mPart ] = expStr.split('.');
      const years = parseInt(yPart, 10) || 0;
      const months = mPart ? parseInt(mPart.charAt(0), 10) : 0;
      addedSkills.push({
        skillID: skillID || 0,
        skillName: parsedSkillName,
        years: years,
        months: months,
        yearsOfExperience: (years * 12) + months,
        primary: false,
        hasError: false,
        errorMessage: '',
        unmatched: true
      });
    }
    this.userSkills = addedSkills;
    if (this.userSkills.length === 0) {
      this.addSkillsRow();
    }
    this.syncUserSkillsToFormArray();
    this.cd.detectChanges();
  }
  public debugSkillsParsing() {
    if (this.parserDetails?.skills) {
      this.setPageThreeValuesFromParser(this.parserDetails);
    }
  }
  accept: any;
  removeFile() {
    this.inputFileName = '';
    this.file = null;
  }
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input?.files && input.files.length > 0) {
      const selectedFile = input.files[ 0 ];
      const fileSize = selectedFile.size;
      const mime = selectedFile.type;
      if (fileSize > 5 * 1024 * 1024) {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Resume file size should be less than 5MB.'
        });
        input.value = '';
        this.file = null;
        this.uploadedResume = null;
        return;
      }

      if (![ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ].includes(mime)) {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Only PDF, DOC, and DOCX files are allowed.'
        });
        input.value = '';
        this.file = null;
        this.uploadedResume = null;
        return;
      }

      this.file = selectedFile;
      this.uploadedResume = this.file;
      if (this.isParsing) {
        input.value = '';
        return;
      }
      this.parserDetails = null;
      this.isParsedResumeFlow = false;
      this.selectedCountryDetail = null;
      this.changedCountryCode = '';
      this.isPhoneCanada = false;
      this.phonePickerFixed = false;
      this.inferredStateIDFromCity = null;
      if (this.candidateFormGroup) {
        this.candidateFormGroup.get('phoneNumber')?.setValue('');
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.candidateFormGroup.get('stateID')?.markAsPristine();
        this.candidateFormGroup.get('stateID')?.markAsUntouched();
        this.candidateFormGroup.get('cityID')?.markAsPristine();
        this.candidateFormGroup.get('cityID')?.markAsUntouched();
        this.candidateFormGroup.get('stateID')?.updateValueAndValidity();
        this.candidateFormGroup.get('cityID')?.updateValueAndValidity();
      }
      this.cities = [];
      this.cityOptions = [];
      this.stateOptions = [];
      this.selectedCity = null;
      const originalStateOptions = [ ...this.stateOptions ];
      const originalCityOptions = [ ...this.cityOptions ];
      this.stateOptions = [];
      this.cityOptions = [];
      this.cd.detectChanges();
      setTimeout(() => {
        this.stateOptions = originalStateOptions;
        this.cityOptions = originalCityOptions;
        this.cd.detectChanges();
      }, 50);
      setTimeout(() => {
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.cd.detectChanges();
      }, 100);
      setTimeout(() => {
        this.candidateFormGroup.get('stateID')?.setValue('temp');
        this.candidateFormGroup.get('cityID')?.setValue('temp');
        this.cd.detectChanges();
        setTimeout(() => {
          this.candidateFormGroup.get('stateID')?.setValue('');
          this.candidateFormGroup.get('cityID')?.setValue('');
          this.cd.detectChanges();
        }, 10);
      }, 150);
      setTimeout(() => {
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.cd.detectChanges();
      }, 100);
      setTimeout(() => {
        this.candidateFormGroup.get('stateID')?.setValue('');
        this.candidateFormGroup.get('cityID')?.setValue('');
        this.cd.detectChanges();
        setTimeout(() => this.cd.detectChanges(), 10);
        setTimeout(() => this.cd.detectChanges(), 20);
      }, 150);
      this.cd.detectChanges();
      setTimeout(() => {
        this.cd.detectChanges();
      }, 100);
      this.cd.detectChanges();
      setTimeout(() => {
        this.cd.detectChanges();
      }, 100);
      this.cd.detectChanges();
      this.startParsingAnimation();
      this.onFileUpload();
    }
  }
  simulateParsingSteps(callback: () => void): void {
    const stepDuration = 1200;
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
    this.loadingService.hideLoading();
  }
  clearValidatorsForResumeParser() {
  }
  onMobileVerified(status: boolean): void {
    this.isPhoneVerified = status;
    if (status) {
      const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
      this.verifiedPhoneNumber = currentPhoneNumber;
    } else {
      this.verifiedPhoneNumber = '';
    }
  }
  isBasicDetailsInvalid(): boolean {
    return !this.candidateFormGroup.valid;
  }
  isPhoneNumberInvalid(): boolean {
    const phoneControl = this.candidateFormGroup?.get('phoneNumber');
    if (!phoneControl) return false;
    const errors = phoneControl.errors;
    if (errors && errors['invalidPhoneNumber']) {
      return true;
    }
    const phoneNumber = phoneControl.value;
    if (!phoneNumber) return false;
    const numberOnly = phoneNumber.replace(/[^0-9]/g, '');
    const validationRules = [
      { pattern: /^[6-9]\d{9}$/ },
      { pattern: /^[2-9]\d{9}$/ },
      { pattern: /^[1-9]\d{9,10}$/ },
      { pattern: /^[2-9]\d{7,8}$/ },
    ];
    const isValid = validationRules.some(rule => rule.pattern.test(numberOnly));
    return !isValid;
  }
  onNext() {
    if (this.activeSection === 1) {
      this.isSubmittingStep1 = true;
      this.markAllAsTouched(this.candidateFormGroup);
      const requiredFields = [
        'firstName', 'lastName', 'email', 'phoneNumber', 'countryID', 'stateID', 'cityID'
      ];
      const validation = this.validateRequiredFields(this.candidateFormGroup, requiredFields);
      if (!validation.isValid) {
        this.isSubmittingStep1 = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please fill all required fields before proceeding.',
          life: 4000
        });
        return;
      }
      const phoneCountry = this.selectedCountryDetail;
      const phoneCountryCode = phoneCountry?.dial_code || '';
      const phoneCountryName = phoneCountry?.countryName?.toLowerCase() || '';
      const isUsaOrCanada = phoneCountryName === 'united states' || phoneCountryName === 'canada' || phoneCountryCode === '+1';
      if (isUsaOrCanada) {
        const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
        const phoneNumberChanged = this.verifiedPhoneNumber && this.verifiedPhoneNumber !== currentPhoneNumber;
        if (!this.isPhoneVerified || phoneNumberChanged) {
          const currentPhoneNumber = this.candidateFormGroup.get('phoneNumber')?.value;
          const currentCountryCode = this.changedCountryCode || this.defaultPhoneCountryCode;
        }
      }
      if (this.educationalQualificationFormGroup) {
        this.markAllAsTouched(this.educationalQualificationFormGroup);
        const educationArray = this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray;
        const rawEducationData = (educationArray?.value || [])
          .filter((edu: any) => edu !== null && edu !== undefined)
          .map((edu: any) => this.cleanEducationPayload(edu))
          .filter((edu: any) => edu !== null && (edu.school || edu.degreeID));
        // Use existing userProfileID if available, don't create new one
        const existingUserProfileID = this.loginData?.userDetail?.userProfileID || this.userProfileIDResponse || 0;
        
        // If userProfileID already exists, skip the create API call to avoid creating a new one
        if (existingUserProfileID > 0) {
          // User already has userProfileID, preserve it and just update education if needed
          this.userProfileIDResponse = existingUserProfileID;
          this.showBasicDetailsSuccess = true;
          setTimeout(() => {
            this.showBasicDetailsSuccess = false;
          }, 5000);
          
          if (rawEducationData.length > 0) {
            const finalUserProfileID = existingUserProfileID;
            const cleanedEducation = rawEducationData.map((edu: any) => {
              const startDate = edu.startDateYear ? new Date(edu.startDateYear) : null;
              const endDate = edu.endDateYear ? new Date(edu.endDateYear) : null;
              return {
                userProfileID: Number(finalUserProfileID),
                school: edu.school || '',
                degreeID: (edu.degreeID && typeof edu.degreeID === 'object') ? edu.degreeID.value : edu.degreeID,
                fieldofStudy: edu.fieldOfStudy || '',
                startDate: startDate ? startDate.toISOString() : null,
                endDate: endDate ? endDate.toISOString() : null,
                userEducationID: edu.userEducationID || 0, // Preserve existing ID if updating
                activities: edu.activities || '',
                grade: edu.grade || '',
                gradingSystemID: edu.gradingSystemID || 1
              };
            });
            const educationPayload = {
              userSkills: [],
              userEmployments: [],
              userEducation: cleanedEducation,
              userWorkPermits: [],
              userQualifications: [],
              userCareerBreaks: [],
              userJobPreferences: null,
              userDetailID: 0,
              userProfileID: Number(finalUserProfileID),
              overalLExperience: 0,
              createdBy: this.loginData?.user?.email || '',
              createdDate: new Date().toISOString()
            };
            this.candidateservice.candidateProfileAdditionalDetails(educationPayload).subscribe({
              next: (eduRes) => {
                let educationDataToStore = cleanedEducation;
                if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                  educationDataToStore = eduRes.data.userEducation;
                }
                if (educationDataToStore && educationDataToStore.length > 0) {
                  const userDetailObject = {
                    ...this.loginData,
                    userEducation: [ ...educationDataToStore ]
                  };
                  localStorage.setItem('loginData', JSON.stringify(userDetailObject));
                  this.loginData = userDetailObject;
                }
                if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                  const success = this.ensureDataPersistence('userEducation', eduRes.data.userEducation);
                  if (success) {
                  } else {
                    console.error('[onNext] Failed to store education data from API response');
                  }
                } else if (cleanedEducation && cleanedEducation.length > 0) {
                  const success = this.ensureDataPersistence('userEducation', cleanedEducation);
                  if (success) {
                  } else {
                    console.error('[onNext] Failed to store education data from form data');
                  }
                }
                this.isSubmittingStep1 = false;
                this.goToSection(2);
                if (!this.experienceFormGroup) {
                  this.buildSecondPageData();
                }
              },
              error: (eduErr) => {
                this.isSubmittingStep1 = false;
                console.error('[onNext] Section 1: Education API error', eduErr);
                this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save education details.' });
              }
            });
          } else {
            this.isSubmittingStep1 = false;
            this.showBasicDetailsSuccess = true;
            setTimeout(() => {
              this.showBasicDetailsSuccess = false;
            }, 5000);
            this.goToSection(2);
            if (!this.experienceFormGroup) {
              this.buildSecondPageData();
            }
          }
        } else {
          // New user - create userProfileID via API
          const phoneNumber = this.candidateFormGroup.get('phoneNumber')?.value;
          const countryCode = this.changedCountryCode || this.defaultPhoneCountryCode || '';
          const formattedPhoneNumber = phoneNumber && countryCode ? `${countryCode}-${phoneNumber}` : phoneNumber;
          const basicDetailsPayload = {
            userID: this.candidateFormGroup.get('userID')?.value,
            userProfileID: 0, // New user, let API create userProfileID
            firstName: this.candidateFormGroup.get('firstName')?.value,
            lastName: this.candidateFormGroup.get('lastName')?.value,
            email: this.candidateFormGroup.get('email')?.value,
            mobile: formattedPhoneNumber,
            countryID: this.candidateFormGroup.get('countryID')?.value,
            stateID: this.candidateFormGroup.get('stateID')?.value,
            cityID: this.candidateFormGroup.get('cityID')?.value,
            postalCode: this.candidateFormGroup.get('postalCode')?.value,
            overallExperience: this.candidateFormGroup.get('overallExperience')?.value,
            isKYC: true
          };
          this.candidateservice.candidateProfileCreation(basicDetailsPayload).subscribe({
            next: (res) => {
              // New user - update userProfileID from response
              if (res?.data?.userProfileID) {
                this.loginData.userDetail = this.loginData.userDetail || {};
                this.loginData.userDetail.userProfileID = res.data.userProfileID;
                this.userProfileIDResponse = res.data.userProfileID;
                localStorage.setItem('loginData', JSON.stringify(this.loginData));
              }
              this.showBasicDetailsSuccess = true;
              setTimeout(() => {
                this.showBasicDetailsSuccess = false;
              }, 5000);
              if (rawEducationData.length > 0) {
                const finalUserProfileID = res?.data?.userProfileID || this.userProfileIDResponse || 0;
                const cleanedEducation = rawEducationData.map((edu: any) => {
                  const startDate = edu.startDateYear ? new Date(edu.startDateYear) : null;
                  const endDate = edu.endDateYear ? new Date(edu.endDateYear) : null;
                  return {
                    userProfileID: Number(finalUserProfileID),
                    school: edu.school || '',
                    degreeID: (edu.degreeID && typeof edu.degreeID === 'object') ? edu.degreeID.value : edu.degreeID,
                    fieldofStudy: edu.fieldOfStudy || '',
                    startDate: startDate ? startDate.toISOString() : null,
                    endDate: endDate ? endDate.toISOString() : null,
                    userEducationID: 0,
                    activities: edu.activities || '',
                    grade: edu.grade || '',
                    gradingSystemID: edu.gradingSystemID || 1
                  };
                });
                const educationPayload = {
                  userSkills: [],
                  userEmployments: [],
                  userEducation: cleanedEducation,
                  userWorkPermits: [],
                  userQualifications: [],
                  userCareerBreaks: [],
                  userJobPreferences: null,
                  userDetailID: 0,
                  userProfileID: Number(finalUserProfileID),
                  overalLExperience: 0,
                  createdBy: this.loginData?.user?.email || '',
                  createdDate: new Date().toISOString()
                };
                this.candidateservice.candidateProfileAdditionalDetails(educationPayload).subscribe({
                  next: (eduRes) => {
                    let educationDataToStore = cleanedEducation;
                    if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                      educationDataToStore = eduRes.data.userEducation;
                    }
                    if (educationDataToStore && educationDataToStore.length > 0) {
                      const userDetailObject = {
                        ...this.loginData,
                        userEducation: [ ...educationDataToStore ]
                      };
                      localStorage.setItem('loginData', JSON.stringify(userDetailObject));
                      this.loginData = userDetailObject;
                    }
                    if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                      const success = this.ensureDataPersistence('userEducation', eduRes.data.userEducation);
                      if (success) {
                      } else {
                        console.error('[onNext] Failed to store education data from API response');
                      }
                    } else if (cleanedEducation && cleanedEducation.length > 0) {
                      const success = this.ensureDataPersistence('userEducation', cleanedEducation);
                      if (success) {
                      } else {
                        console.error('[onNext] Failed to store education data from form data');
                      }
                    }
                    this.isSubmittingStep1 = false;
                    this.goToSection(2);
                    if (!this.experienceFormGroup) {
                      this.buildSecondPageData();
                    }
                  },
                  error: (eduErr) => {
                    this.isSubmittingStep1 = false;
                    console.error('[onNext] Section 1: Education API error', eduErr);
                    this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save education details.' });
                  }
                });
              } else {
                this.isSubmittingStep1 = false;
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
              this.isSubmittingStep1 = false;
              console.error('[onNext] Section 1: Basic details API error', err);
              this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save basic details.' });
            }
          });
        }
      } else {
        this.isSubmittingStep1 = false;
        this.goToSection(2);
        if (!this.experienceFormGroup) {
          this.buildSecondPageData();
        }
      }
      return;
    } else if (this.activeSection === 2) {
      this.markAllAsTouched(this.experienceFormGroup);
      const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
      let isValid = true;
      let missingFields: string[] = [];
      for (let i = 0; i < experienceArray.length; i++) {
        const expGroup = experienceArray.at(i) as FormGroup;
        const companyNameControl = expGroup.get('companyName');
        const jobTitleControl = expGroup.get('jobTitle');
        const startDateControl = expGroup.get('startDate');
        const isWorkingCurrently = expGroup.get('isWorkingCurrently')?.value;
        const noticePeriodControl = expGroup.get('noticePeriod');
        if (!companyNameControl?.value || companyNameControl?.value?.trim() === '') {
          isValid = false;
          missingFields.push(`Company Name for Experience ${i + 1}`);
        }
        if (!jobTitleControl?.value || jobTitleControl?.value?.trim() === '') {
          isValid = false;
          missingFields.push(`Job Title for Experience ${i + 1}`);
        }
        const startDateValue = startDateControl?.value;
        let isStartDateValid = false;
        if (startDateValue) {
          if (typeof startDateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(startDateValue)) {
            const date = new Date(startDateValue);
            isStartDateValid = !isNaN(date.getTime()) && date.getTime() > 0;
          }
          else if (startDateValue instanceof Date) {
            isStartDateValid = !isNaN(startDateValue.getTime()) && startDateValue.getTime() > 0;
          }
          else if (typeof startDateValue === 'string') {
            const parsedDate = new Date(startDateValue);
            isStartDateValid = !isNaN(parsedDate.getTime()) && parsedDate.getTime() > 0;
          }
        }
        if (!isStartDateValid) {
          isValid = false;
          missingFields.push(`Start Date for Experience ${i + 1} (must be selected from calendar)`);
        }
        if (i === 0 && isWorkingCurrently && (!noticePeriodControl?.value || noticePeriodControl?.value === '')) {
          isValid = false;
          missingFields.push(`Notice Period for Experience ${i + 1} (required when currently working)`);
        }
      }
      if (!isValid) {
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
            userProfileID: this.loginData?.userDetail?.userProfileID || this.userProfileIDResponse
          };
        })
        .filter((exp: any) => exp.companyName && exp.jobTitle);
      const userEmploymentPayload = {
        userQualifications: null,
        overalLExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
        userCareerBreak: null,
        userDetailID: 0,
        userEducation: this.loginData?.userEducation || [],
        userEmployments: cleanedEmployments,
        userProjects: [],
        userJobPreferences: null,
        userProfileID: this.loginData?.userDetail?.userProfileID || this.userProfileIDResponse,
        userWorkPermits: null
      };
      if (userEmploymentPayload.userEmployments.length > 0) {
        this.candidateservice.candidateProfileAdditionalDetails(userEmploymentPayload).subscribe({
          next: (res) => {
            this.goToSection(3);
          },
          error: (err) => {
            console.error('[onNext] Section 2: API error', err);
            this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save experience details.' });
          }
        });
      } else {
        this.goToSection(3);
      }
    }
  }
  onOtpVerified(event: boolean) {
    if (event === true) {
      this.isPhoneVerified = true;
      this.verifiedPhoneNumber = this.candidateFormGroup.get('phoneNumber')?.value;
      this.verifiedCountryDetail = this.selectedCountryDetail;
      this.showOtpModal = false;
      const phoneCountry = this.selectedCountryDetail;
      const phoneCountryCode = phoneCountry?.dial_code || '';
      const phoneCountryName = phoneCountry?.countryName?.toLowerCase() || '';
      const isUsaOrCanada = phoneCountryName === 'united states' || phoneCountryName === 'canada' || phoneCountryCode === '+1';
      if (isUsaOrCanada) {
        const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
        const phoneNumberChanged = this.verifiedPhoneNumber && this.verifiedPhoneNumber !== currentPhoneNumber;
        if (!this.isPhoneVerified || phoneNumberChanged) {
          this.toastService.add({
            severity: 'warn',
            summary: 'Verification Required',
            detail: 'Phone verification is still required for US/Canada numbers.',
            life: 3000
          });
          return;
        }
      }
      this.showOtpVerificationSuccess = true;
      setTimeout(() => {
        this.showOtpVerificationSuccess = false;
      }, 5000);
      this.onOtpVerifiedSuccess(this.parserDetails);
    } else {
      this.showOtpModal = false;
    }
  }
  onOtpModalClosed(event: boolean) {
    this.showOtpModal = false;
    if (event) {
      this.isPhoneVerified = true;
      const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
      this.verifiedPhoneNumber = currentPhoneNumber;
      this.verifiedCountryDetail = { ...this.selectedCountryDetail };
      this.showOtpVerificationSuccess = true;
      setTimeout(() => {
        this.showOtpVerificationSuccess = false;
      }, 5000);
      const selectedCountry = this.selectedCountryDetail;
      const countryCode = selectedCountry?.dial_code || '';
      const countryName = selectedCountry?.countryName?.toLowerCase() || selectedCountry?.name?.toLowerCase() || '';
      const isUsaOrCanada = countryName === 'united states' || countryName === 'canada' || countryCode === '+1';
      if (isUsaOrCanada) {
        this.toastService.add({
          severity: 'info',
          summary: 'Verification Complete',
          detail: 'Your phone number has been verified. You can now proceed with your profile creation.',
          life: 5000,
          styleClass: 'resume-success-toast'
        });
      }
      this.goToSection(2);
      if (!this.experienceFormGroup) {
        this.buildSecondPageData();
      }
      if (this.isParsedResumeFlow && this.parserDetails) {
        this.setPageTwoValuesFromParser(this.parserDetails);
      }
    }
  }
  getCountries() {
    const countryList = this.countryService.GetCountryList();
    return (countryList || [])
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name || c.name || c.countryName))
      .sort((a: any, b: any) => (a.Name || a.name || a.countryName).localeCompare(b.Name || b.name || b.countryName))
      .map((c: any) => ({
        label: c.Name || c.name || c.countryName || '',
        value: c.CountryID || c.countryID || '',
        dial_code: c.dial_code || c.dialCode || '',
        ...c
      }))
      .filter((c: any) => c.value);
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
  createEducationalQualificationArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || null),
      userEducationID: new FormControl(0),
      school: new FormControl(''),
      degreeID: new FormControl(null),
      fieldOfStudy: new FormControl(''),
      startDate: new FormControl<Date | null>(null),
      endDate: new FormControl<Date | null>(null),
      startDateYear: new FormControl<Date | null>(null),
      endDateYear: new FormControl<Date | null>(null),
      startDateMonth: new FormControl<number | null>(null),
      endDateMonth: new FormControl<number | null>(null),
      activities: new FormControl(''),
      grade: new FormControl(''),
      gradingSystemID: new FormControl(1)
    });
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
  onCityChange(option: any) {
    if (option && option.value) {
      this.candidateFormGroup.get('cityID').setValue(option.value);
      this.candidateFormGroup.get('cityID').markAsTouched();
      this.candidateFormGroup.get('cityID').updateValueAndValidity();
    } else if (option === null) {
      this.candidateFormGroup.get('cityID').setValue(null);
      this.selectedCity = null;
    }
  }
  debugCityData() {
    const currentStateID = this.candidateFormGroup.get('stateID')?.value;
    if (currentStateID && this.masterData?.cities) {
      const citiesForState = this.masterData.cities.filter((c: any) => c.stateID === Number(currentStateID));
    }
    if (this.masterData?.states && this.masterData?.cities) {
      const assamState = this.masterData.states.find((s: any) => s.stateName === 'Assam');
      if (assamState) {
        const assamCities = this.masterData.cities.filter((c: any) => c.stateID === assamState.stateID);
        this.cities = assamCities.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
        this.cityOptions = this.cities.map((c: any) => ({ label: c.cityName, value: c.cityID }));
      }
    }
  }
  loadAssamCities() {
    if (this.masterData?.states && this.masterData?.cities) {
      const assamState = this.masterData.states.find((s: any) => s.stateName === 'Assam');
      if (assamState) {
        const assamCities = this.masterData.cities.filter((c: any) => c.stateID === assamState.stateID);
        this.candidateFormGroup.get('stateID')?.setValue(assamState.stateID);
        this.cities = assamCities.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
        this.cityOptions = this.cities.map((c: any) => ({ label: c.cityName, value: c.cityID }));
      }
    }
  }
  private checkLoginValid(): boolean {
    this.loginData = this.userService.getLoginData();
    if (!this.loginData || typeof this.loginData !== 'object' || !this.loginData.user) {
      this.toastService.add({
        severity: 'error',
        summary: 'Session Expired',
        detail: 'Please login again.',
        life: 3000
      });
      this.router.navigate([ '/login' ]);
      return false;
    }
    return true;
  }
  get selectedStateOption() {
    const stateID = this.candidateFormGroup?.get('stateID')?.value;
    if (stateID === null || stateID === undefined || stateID === '' || stateID === 0) {
      return null;
    }
    return this.stateOptions.find(opt => opt.value === stateID) || null;
  }
  get selectedCityOption() {
    const cityID = this.candidateFormGroup?.get('cityID')?.value;
    if (cityID === null || cityID === undefined || cityID === '' || cityID === 0) {
      return null;
    }
    return this.cityOptions.find(opt => opt.value === cityID) || null;
  }
  get countryOptions() {
    return (this.masterData.countries || [])
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.countryName))
      .sort((a: any, b: any) => a.countryName.localeCompare(b.countryName))
      .map((c: any) => ({ label: c.countryName, value: c.countryID, ...c }));
  }
  getSelectedWorkPermitCountry(index: number) {
    const wp = this.workPermitFormArray.at(index);
    const countryID = wp?.get('countryID')?.value;
    return this.countryOptions.find(opt => opt.value === countryID) || null;
  }
  get selectedCountry() {
    const countryID = this.candidateFormGroup?.get('countryID')?.value;
    return this.countryOptions.find(c => c.value === countryID) || null;
  }
  objectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }
  getOtpCountryCode() {
    const code = this.selectedCountryDetail?.dial_code || this.selectedCountry?.dial_code || '';
    return code.startsWith('+') ? code.substring(1) : code;
  }
  getOtpCountryName() {
    if (this.selectedCountryDetail?.countryName) {
      return this.selectedCountryDetail.countryName;
    }
    if (this.selectedCountryDetail?.name && typeof this.selectedCountryDetail.name === 'string') {
      return this.selectedCountryDetail.name;
    }
    if (this.selectedCountryDetail?.name && typeof this.selectedCountryDetail.name === 'object') {
      const name = this.selectedCountryDetail.name.common || this.selectedCountryDetail.name.official || '';
      if (name) {
        return name;
      }
    }
    const phoneCountryCode = this.getOtpCountryCode();
    if (this.selectedCountry?.label && this.selectedCountry?.dial_code) {
      const dropdownCountryCode = this.selectedCountry.dial_code.replace('+', '');
      if (dropdownCountryCode === phoneCountryCode) {
        return this.selectedCountry.label;
      }
    }
    if (phoneCountryCode) {
      const foundCountry = (this.masterData.countries || []).find((c: any) => {
        const countryCode = (c.isdCode || '').toString();
        return countryCode === phoneCountryCode;
      });
      if (foundCountry?.countryName) {
        return foundCountry.countryName;
      }
    }
    if (this.selectedCountry?.label) {
      return this.selectedCountry.label;
    }
    if (this.selectedCountry?.countryName) {
      return this.selectedCountry.countryName;
    }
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
      exp.get('stateID')?.setValue(null);
      exp.get('cityID')?.setValue(null);
    }
  }
  onExperienceCityChange(event: any, i: number) {
    const exp = this.experienceFormArray.at(i);
    if (event && event.value) {
      exp.get('cityID')?.setValue(event.value);
    } else if (event === null) {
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
    const locationParts = selectedLocation.name.split('-');
    if (locationParts.length >= 3) {
      const cityName = locationParts[ 0 ].trim();
      const stateName = locationParts[ 1 ].trim();
      const countryName = locationParts[ 2 ].trim();
      const country = this.masterData?.countries?.find((c: any) => c.countryName === countryName);
      const state = this.masterData?.states?.find((s: any) => s.stateName === stateName && s.countryID === country?.countryID);
      const city = this.masterData?.cities?.find((c: any) => c.cityName === cityName && c.stateID === state?.stateID);
      this.experienceFormArray.at(index).patchValue({
        countryID: country?.countryID || '',
        stateID: state?.stateID || '',
        cityID: city?.cityID || ''
      });
    } else {
      console.warn('Location format not as expected:', selectedLocation.name);
    }
  }
  onSkillChange(event: any, i: number) {
    if (!event) {
      this.userSkills[i].skillID = null;
      this.userSkills[i].skillName = '';
      this.userSkills[i].hasError = false;
      this.userSkills[i].errorMessage = '';
      this.syncUserSkillsToFormArray();
      this.cd.detectChanges();
      return;
    }
    const selectedSkillID = event.skillID || event.value || 0;
    const selectedSkillName = event.skillName || event.label || '';
    const isDuplicate = this.userSkills.some((skill: any, index: number) => {
      if (index === i) return false;
      const existingSkillID = this.getSkillIDFromSkill(skill.skillID);
      return existingSkillID && existingSkillID.toString() === selectedSkillID?.toString();
    });
    if (isDuplicate) {
      this.userSkills[ i ].skillID = null;
      this.userSkills[ i ].skillName = '';
      this.userSkills[ i ].hasError = true;
      this.userSkills[ i ].errorMessage = `Skill "${selectedSkillName}" is already selected`;
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skill',
        detail: `Skill "${selectedSkillName}" is already added. Please select a different skill.`,
        life: 3000
      });
      this.cd.detectChanges();
      return;
    }
    this.userSkills[ i ].hasError = false;
    this.userSkills[ i ].errorMessage = '';
    this.userSkills[ i ].skillID = selectedSkillID || 0;
    this.userSkills[ i ].skillName = selectedSkillName;
    this.syncUserSkillsToFormArray();
    this.cd.detectChanges();
  }
  getSkillIDFromSkill(skillID: any): any {
    if (!skillID) return null;
    if (typeof skillID === 'object' && skillID !== null) {
      return skillID.skillID || skillID.value;
    }
    return skillID;
  }
  getSkillNameForDropdown(skill: any): string {
    if (!skill) return '';
    if (skill.skillName) return skill.skillName;
    if (skill.skillID && typeof skill.skillID === 'object' && skill.skillID.skillName) {
      return skill.skillID.skillName;
    }
    if (skill.skillID && typeof skill.skillID === 'object' && skill.skillID.label) {
      return skill.skillID.label;
    }
    return '';
  }
  getSelectedOptionForDropdown(skill: any): any {
    if (!skill) return null;
    if ((skill.skillID === 0 || skill.skillID === null) && skill.skillName) {
      return {
        skillID: skill.skillID || 0,
        skillName: skill.skillName
      };
    }
    if (skill.skillID && typeof skill.skillID === 'number' && skill.skillName) {
      return {
        skillID: skill.skillID,
        skillName: skill.skillName
      };
    }
    return skill.skillID;
  }
  onYearsChange(event: any, i: number) {
    const value = parseInt((event.target as HTMLInputElement)?.value || '0', 10);
    this.userSkills[ i ].years = value;
    this.userSkills[ i ].yearsOfExperience = this.calculateYearsOfExpInMonths(value, this.userSkills[ i ].months || 0);
    this.syncUserSkillsToFormArray();
  }
  onMonthsChange(event: any, i: number) {
    let value = parseInt((event.target as HTMLInputElement)?.value || '0', 10);
    if (isNaN(value)) {
      value = 0;
    }
    if (value > 11) {
      value = 11;
      (event.target as HTMLInputElement).value = value.toString();
    }
    this.userSkills[ i ].months = value;
    this.userSkills[ i ].yearsOfExperience = this.calculateYearsOfExpInMonths(this.userSkills[ i ].years || 0, value);
    this.syncUserSkillsToFormArray();
  }
  calculateYearsOfExpInMonths(years: any, months: any) {
    if (years === undefined) {
      return '';
    }
    return (years * 12) + (months || 0);
  }
  parseDateString(dateStr: string): Date | null {
    if (!dateStr) return null;
    const [ year, month, day ] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  ngAfterViewChecked() {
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
    if (!formGroup || !formGroup.controls) {
      console.warn('markFormGroupTouched: formGroup or controls is undefined');
      return;
    }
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
    if (this.educationalQualificationFormGroup) {
      this.markAllAsTouched(this.educationalQualificationFormGroup);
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
        .filter((edu: any) => edu.school || edu.degreeID);

      const existingUserProfileID = this.loginData?.userDetail?.userProfileID || this.userProfileIDResponse || 0;

      if (existingUserProfileID > 0) {

        this.userProfileIDResponse = existingUserProfileID;
        
        if (cleanedEducation.length > 0) {
          const finalUserProfileID = existingUserProfileID;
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
              userProfileID: finalUserProfileID,
              overalLExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
              createdBy: this.loginData?.user?.email || '',
              createdDate: new Date().toISOString(),
              isKYC: true
            }
          };
            this.candidateservice.candidateProfileAdditionalDetails(educationPayload).subscribe({
              next: (eduRes) => {
                let educationDataToStore = cleanedEducation;
                if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                  educationDataToStore = eduRes.data.userEducation;
                }
                if (educationDataToStore && educationDataToStore.length > 0) {
                  const userDetailObject = {
                    ...this.loginData,
                    userEducation: [ ...educationDataToStore ]
                  };
                  localStorage.setItem('loginData', JSON.stringify(userDetailObject));
                  this.loginData = userDetailObject;
                }
                if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                  const success = this.ensureDataPersistence('userEducation', eduRes.data.userEducation);
                  if (success) {
                  }
                } else if (cleanedEducation && cleanedEducation.length > 0) {
                  const success = this.ensureDataPersistence('userEducation', cleanedEducation);
                  if (success) {
                  }
                }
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
                this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save education details.' });
              }
            });
        } else {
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
      } else {

        const phoneNumber = this.candidateFormGroup.get('phoneNumber')?.value;
        const countryCode = this.changedCountryCode || this.defaultPhoneCountryCode || '';
        const formattedPhoneNumber = phoneNumber && countryCode ? `${countryCode}-${phoneNumber}` : phoneNumber;
        const basicDetailsPayload = {
          userID: this.candidateFormGroup.get('userID')?.value,
          userProfileID: 0,
          firstName: this.candidateFormGroup.get('firstName')?.value,
          lastName: this.candidateFormGroup.get('lastName')?.value,
          email: this.candidateFormGroup.get('email')?.value,
          mobile: formattedPhoneNumber,
          countryID: this.candidateFormGroup.get('countryID')?.value,
          stateID: this.candidateFormGroup.get('stateID')?.value,
          cityID: this.candidateFormGroup.get('cityID')?.value,
          postalCode: this.candidateFormGroup.get('postalCode')?.value,
          overallExperience: this.candidateFormGroup.get('overallExperience')?.value,
          isKYC: true
        };
        const finalUserProfileID = 0; 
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
            userProfileID: finalUserProfileID,
            overalLExperience: Number(this.candidateFormGroup?.get('overallExperience')?.value) || 0,
            createdBy: this.loginData?.user?.email || '',
            createdDate: new Date().toISOString(),
            isKYC: true
          }
        };
        this.candidateservice.candidateProfileCreation(basicDetailsPayload).subscribe({
          next: (res) => {

            if (res?.data?.userProfileID) {
              this.loginData.userDetail = this.loginData.userDetail || {};
              this.loginData.userDetail.userProfileID = res.data.userProfileID;
              this.userProfileIDResponse = res.data.userProfileID;
              localStorage.setItem('loginData', JSON.stringify(this.loginData));
            }
            if (cleanedEducation.length > 0) {
              educationPayload.candidateDetailsDTO.userProfileID = res?.data?.userProfileID || this.userProfileIDResponse || 0;
              this.candidateservice.candidateProfileAdditionalDetails(educationPayload).subscribe({
                next: (eduRes) => {
                  let educationDataToStore = cleanedEducation;
                  if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                    educationDataToStore = eduRes.data.userEducation;
                  }
                  if (educationDataToStore && educationDataToStore.length > 0) {
                    const userDetailObject = {
                      ...this.loginData,
                      userEducation: [ ...educationDataToStore ]
                    };
                    localStorage.setItem('loginData', JSON.stringify(userDetailObject));
                    this.loginData = userDetailObject;
                  }
                  if (eduRes?.data?.userEducation && eduRes.data.userEducation.length > 0) {
                    const success = this.ensureDataPersistence('userEducation', eduRes.data.userEducation);
                    if (success) {
                    }
                  } else if (cleanedEducation && cleanedEducation.length > 0) {
                    const success = this.ensureDataPersistence('userEducation', cleanedEducation);
                    if (success) {
                    }
                  }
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
                  this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save education details.' });
                }
              });
            } else {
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
            this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save basic details.' });
          }
        });
      }
    } else {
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
    this.isSubmittingStep2 = true;
    if (this.isFresher) {
      // Prepare work permit data for fresher
      let cleanedWorkPermitPayload: any[] = [];
      if (this.workPermitFormGroup && this.workPermitFormArray && this.workPermitFormArray.length > 0) {
        cleanedWorkPermitPayload = this.workPermitFormArray.value
          .map((wp: any) => {
            if (!wp.workPermitType || !wp.countryID || !wp.expiryDate) {
              return null;
            }
            const currentUserProfileID = this.loginData?.userDetail?.userProfileID || 0;
            return {
              userProfileID: wp.userProfileID || currentUserProfileID,
              userWorkPermitID: wp.userWorkPermitID || 0,
              workPermitType: wp.workPermitType,
              countryID: wp.countryID,
              expiryDate: wp.expiryDate ? new Date(wp.expiryDate).toISOString() : null,
              description: wp.description || ''
            };
          })
          .filter((wp: any) => wp !== null);
      }
      const finalPayload = {
        userSkills: [],
        userQualifications: null,
        overalLExperience: 0,
        userCareerBreak: null,
        userDetailID: 0,
        userEducation: [],
        userEmployments: [],
        userProjects: [],
        userJobPreferences: null,
        userProfileID: this.loginData?.userDetail?.userProfileID || 0,
        userWorkPermits: cleanedWorkPermitPayload
      };
      this.candidateservice.candidateProfileAdditionalDetails(finalPayload).subscribe({
        next: (response) => {
          this.isSubmittingStep2 = false;
          this.showExperienceSuccess = true;
          setTimeout(() => {
            this.showExperienceSuccess = false;
          }, 5000);
          setTimeout(() => {
            this.clearPreservedFormData();
            this.goToSection(3);
            if (!this.keySkillsFormGroup) {
              this.buildThirdPageData();
            }
          }, 1500);
        },
        error: (err) => {
          this.isSubmittingStep2 = false;
          this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save experience details.' });
        }
      });
      return;
    }
    this.markAllAsTouched(this.experienceFormGroup);
    const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
    let isValid = true;
    for (let i = 0; i < experienceArray.length; i++) {
      const expGroup = experienceArray.at(i) as FormGroup;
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
      this.isSubmittingStep2 = false;
      this.toastService.add({ severity: 'error', summary: 'Please fill all required fields in Experience section.' });
      return;
    }
    // Validate work permits if any are added (only validate if at least one field is filled)
    if (this.workPermitFormGroup && this.workPermitFormArray && this.workPermitFormArray.length > 0) {
      for (let i = 0; i < this.workPermitFormArray.length; i++) {
        const wpGroup = this.workPermitFormArray.at(i) as FormGroup;
        const workPermitTypeControl = wpGroup.get('workPermitType');
        const countryIDControl = wpGroup.get('countryID');
        const expiryDateControl = wpGroup.get('expiryDate');
        const hasWorkPermitType = workPermitTypeControl?.value && workPermitTypeControl.value.trim() !== '';
        const hasCountryID = countryIDControl?.value;
        const hasExpiryDate = expiryDateControl?.value;
        const hasAnyData = hasWorkPermitType || hasCountryID || hasExpiryDate;
        if (hasAnyData) {
          if (!workPermitTypeControl?.value || workPermitTypeControl.value.trim() === '') {
            isValid = false;
            workPermitTypeControl?.setErrors({ required: true });
          }
          if (!countryIDControl?.value) {
            isValid = false;
            countryIDControl?.setErrors({ required: true });
          }
          if (!expiryDateControl?.value) {
            isValid = false;
            expiryDateControl?.setErrors({ required: true });
          }
        }
      }
      if (!isValid) {
        this.isSubmittingStep2 = false;
        this.toastService.add({ severity: 'error', summary: 'Please fill all required fields in Work Permit section.' });
        return;
      }
    }
    const experienceFormValue = this.experienceFormGroup.value;
    const cleanedExperiencePayload = this.cleanPayload(experienceFormValue.experienceData);
    const userID = Number(this.loginData?.user?.userID);
    const currentUserProfileID =
      this.loginData?.userDetail?.userProfileID ||
      this.userProfileIDResponse ||
      this.candidateFormGroup?.get('userProfileID')?.value ||
      0;
    cleanedExperiencePayload.forEach((employment: any) => {
      if (!employment) {
        return;
      }
      employment.userID = userID;
      employment.userProfileID = currentUserProfileID;
    });
    // Prepare work permit data
    let cleanedWorkPermitPayload: any[] = [];
    if (this.workPermitFormGroup && this.workPermitFormArray && this.workPermitFormArray.length > 0) {
      cleanedWorkPermitPayload = this.workPermitFormArray.value
        .map((wp: any) => {
          if (!wp.workPermitType || !wp.countryID || !wp.expiryDate) {
            return null;
          }
          return {
            userProfileID: wp.userProfileID || currentUserProfileID,
            userWorkPermitID: wp.userWorkPermitID || 0,
            workPermitType: wp.workPermitType,
            countryID: wp.countryID,
            expiryDate: wp.expiryDate ? new Date(wp.expiryDate).toISOString() : null,
            description: wp.description || ''
          };
        })
        .filter((wp: any) => wp !== null);
    }
    const finalPayload = {
      userSkills: [],
      userQualifications: null,
      overalLExperience: 0,
      userCareerBreak: null,
      userDetailID: 0,
      userEducation: [],
      userEmployments: cleanedExperiencePayload,
      userProjects: [],
      userJobPreferences: null,
      userProfileID: this.loginData?.userDetail?.userProfileID || 0,
      userWorkPermits: cleanedWorkPermitPayload
    };
    this.candidateservice.candidateProfileAdditionalDetails(finalPayload).subscribe({
      next: (response) => {
        let employmentDataToStore = cleanedExperiencePayload;
        if (response?.data?.userEmployments && response.data.userEmployments.length > 0) {
          employmentDataToStore = response.data.userEmployments;
        }
        if (employmentDataToStore && employmentDataToStore.length > 0) {
          const userDetailObject = {
            ...this.loginData,
            employments: [...employmentDataToStore]
          };
          localStorage.setItem('loginData', JSON.stringify(userDetailObject));
          this.loginData = userDetailObject;
        }
        if (response?.data?.userEmployments && response.data.userEmployments.length > 0) {
          const success = this.ensureDataPersistence('employments', response.data.userEmployments);
          if (success) {
          }
        } else if (cleanedExperiencePayload && cleanedExperiencePayload.length > 0) {
          const success = this.ensureDataPersistence('employments', cleanedExperiencePayload);
        }
        this.isSubmittingStep2 = false;
        this.showExperienceSuccess = true;
        setTimeout(() => {
          this.showExperienceSuccess = false;
        }, 5000);
        setTimeout(() => {
          this.clearPreservedFormData();
          this.activeSection = 3;
          this.buildThirdPageData();
          this.isManuallySettingSection = true;
          this.activeSection = 3;
          this.location.replaceState('/jobseeker/jobseeker-registration/3');
          if (!this.keySkillsFormGroup) {
            this.buildThirdPageData();
          }
        }, 1000);
      },
      error: (err) => {
        this.isSubmittingStep2 = false;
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
    if (this.activeSection !== 3) {
      return;
    }
    this.isSubmittingStep3 = true;
    if (!this.isSkillFormValid) {
      this.isSubmittingStep3 = false;
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields in Skills before submitting.',
        life: 4000
      });
      return;
    }
    const userID = this.loginData?.user?.userID;
    if (!userID) {
      this.isSubmittingStep3 = false;
      this.toastService.add({
        severity: 'error',
        summary: 'User Error',
        detail: 'User information not found. Please log in again.',
        life: 5000
      });
      console.error('No userID found in loginData:', this.loginData);
      return;
    }
    const transformSkills = (skills: any[]) => {
      return skills.map((skill: any) => {
        let skillID = null;
        if (skill.skillID !== undefined && skill.skillID !== null) {
          if (typeof skill.skillID === 'object') {
            if (skill.skillID.skillID !== undefined) {
              skillID = skill.skillID.skillID;
            } else if (skill.skillID.value !== undefined) {
              skillID = skill.skillID.value;
            }
          } else if (typeof skill.skillID === 'number' || typeof skill.skillID === 'string') {
            skillID = typeof skill.skillID === 'string' ? parseInt(skill.skillID) || 0 : skill.skillID;
          }
        }
        if (skillID === 0 && !skill.skillName) {
          skillID = null;
        }
        let years = 0;
        let months = 0;
        if (skill.years) {
          if (typeof skill.years === 'object' && skill.years.value !== undefined) {
            years = skill.years.value;
          } else if (typeof skill.years === 'number') {
            years = skill.years;
          } else if (typeof skill.years === 'string') {
            years = parseInt(skill.years) || 0;
          }
        }
        if (skill.months) {
          if (typeof skill.months === 'object' && skill.months.value !== undefined) {
            months = skill.months.value;
          } else if (typeof skill.months === 'number') {
            months = skill.months;
          } else if (typeof skill.months === 'string') {
            months = parseInt(skill.months) || 0;
          }
        }
        if (years === 0 && skill.yearsOfExperience !== undefined) {
          years = typeof skill.yearsOfExperience === 'number' ? skill.yearsOfExperience : parseInt(skill.yearsOfExperience) || 0;
        }
        if (months === 0 && skill.monthsOfExperience !== undefined) {
          months = typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : parseInt(skill.monthsOfExperience) || 0;
        }
        return {
          skillID: skillID,
          userSkillID: skill.userSkillID || 0,
          userProfileID: skill.userProfileID || this.loginData?.userDetail?.userProfileID,
          yearsOfExperience: years,
          monthsOfExperience: months,
          isPrimary: skill.primary || false
        };
      }).filter((skill: any) => {
        return skill.skillID !== null;
      });
    };
    const transformedSkills = transformSkills(this.userSkills);
    const skillsPayload = transformedSkills.map((formSkill: any, index: number) => {
      const userSkill = this.userSkills[ index ] || this.userSkills.find((us: any) => {
        const usSkillID = typeof us.skillID === 'object' ? us.skillID?.skillID || us.skillID?.value : us.skillID;
        const fsSkillID = formSkill.skillID;
        return usSkillID === fsSkillID || (usSkillID === 0 && fsSkillID === 0);
      });
      if (userSkill && userSkill.skillName && (formSkill.skillID === 0 || formSkill.skillID === null)) {
        return { ...formSkill, skillName: userSkill.skillName };
      }
      return formSkill;
    }).filter((skill: any) => {
      const hasValidSkillID = skill.skillID !== null && skill.skillID !== undefined;
      const hasSkillName = skill.skillName && skill.skillName.trim() !== '';
      return hasValidSkillID || hasSkillName;
    });
    // Use existing userProfileID if available
    const existingUserProfileID = this.loginData?.userDetail?.userProfileID || this.userProfileIDResponse || 0;
    const apiPayload = skillsPayload.map((skill: any) => {
      const totalExperienceInMonths = (skill.yearsOfExperience || 0) * 12 + (skill.monthsOfExperience || 0);
      const payload: any = {
        skillId: skill.skillID || 0,
        userProfileId: existingUserProfileID > 0 ? existingUserProfileID : (skill.userProfileID || 0),
        yearsOfExperience: totalExperienceInMonths,
        createdBy: this.loginData?.user?.email || this.loginData?.email || '',
        createdDate: new Date().toISOString(),
        isActive: true
      };
      if (skill.skillName && (skill.skillID === 0 || skill.skillID === null)) {
        payload.skillName = skill.skillName;
      }
      return payload;
    });
    console.log('[submitSkills] Calling postCandidateSkills with payload:', apiPayload);
    this.cs.postCandidateSkills(apiPayload).subscribe({
      next: (response: any) => {
        console.log('[submitSkills] Skills submission successful:', response);
        let skillsDataToStore = transformSkills(this.userSkills);
        if (response?.data && Array.isArray(response.data) && response.data.length > 0) {
          skillsDataToStore = response.data;
        } else if (response?.data?.userSkills && response.data.userSkills.length > 0) {
          skillsDataToStore = response.data.userSkills;
        }
        if (skillsDataToStore && skillsDataToStore.length > 0) {
          const userDetailObject = {
            ...this.loginData,
            skills: [ ...skillsDataToStore ]
          };
          localStorage.setItem('loginData', JSON.stringify(userDetailObject));
          this.loginData = userDetailObject;
        }
        if (response?.data && Array.isArray(response.data) && response.data.length > 0) {
          const success = this.ensureDataPersistence('skills', response.data);
        } else if (response?.data?.userSkills && response.data.userSkills.length > 0) {
          const success = this.ensureDataPersistence('skills', response.data.userSkills);
        } else {
          const skillsData = transformSkills(this.userSkills);
          if (skillsData && skillsData.length > 0) {
            const success = this.ensureDataPersistence('skills', skillsData);
          }
        }
        this.isSubmittingStep3 = false;
        this.showSkillsSuccess = true;
        setTimeout(() => {
          this.showSkillsSuccess = false;
        }, 5000);
        this.clearPreservedFormData();
        const loginDataRaw = localStorage.getItem('loginData');
        const loginData = loginDataRaw ? JSON.parse(loginDataRaw) : null;
        if (loginData) {
          loginData.isKYC = true;
          localStorage.setItem('loginData', JSON.stringify(loginData));
        }
        this.toastService.add({
          severity: 'success',
          summary: 'Skills Saved',
          detail: response?.message || 'Skills have been saved successfully.',
          life: 3000
        });
        this.uploadResumeIfAvailable();   
        window.location.href = '/jobseeker/candidate-dashboard';
      },
      error: (error) => {
        this.isSubmittingStep3 = false;
        console.error('[submitSkills] Skills submission failed:', error);
        this.toastService.add({
          severity: 'error',
          summary: 'Skills Submission Failed',
          detail: error?.error?.message || 'Failed to save skills. Please try again.',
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
      skillID: [ null, Validators.required ],
      years: [ null, [ Validators.required, Validators.min(0) ] ],
      months: [ null, [ Validators.required, Validators.min(0), Validators.max(11) ] ],
      primary: [ false ]
    });
  }
  addSkillsRow() {
    const newSkill = {
      skillID: null,
      years: null,
      months: null,
      yearsOfExperience: 0,
      primary: false,
      hasError: false,
      errorMessage: ''
    };
    this.userSkills.push(newSkill);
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
      value = value.replace(/[^0-9]/g, '').slice(0, 10);
    } else if (countryID === 39) {
      value = value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
    } else {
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
    console.log('[isSkillFormValid] Checking validation for skills:', JSON.stringify(this.userSkills, null, 2));
    const hasUserStartedFilling = this.userSkills.some((s: any) =>
      s && (s.skillID !== null || s.years !== null || s.months !== null)
    );
    console.log('[isSkillFormValid] hasUserStartedFilling:', hasUserStartedFilling);
    if (!hasUserStartedFilling) {
      console.log('[isSkillFormValid] No skills filled, returning true');
      return true;
    }
    const hasValidSkills = this.userSkills.some((s: any) => {
      const hasValidSkillID = s && (
        (s.skillID !== null && s.skillID !== undefined && s.skillID !== 0) ||
        (s.skillID === 0 && s.skillName && s.skillName.trim() !== '')
      );
      const hasValidYears = s.years !== null && s.years !== undefined && s.years !== '';
      const isValid = hasValidSkillID && hasValidYears;
      console.log('[isSkillFormValid] Skill validation:', {
        skillID: s?.skillID,
        skillName: s?.skillName,
        years: s?.years,
        hasValidSkillID,
        hasValidYears,
        isValid
      });
      return isValid;
    });
    console.log('[isSkillFormValid] hasValidSkills:', hasValidSkills);
    if (!hasValidSkills) {
      console.log('[isSkillFormValid] No valid skills found, returning false');
      return false;
    }
    const skillIdentifiers = this.userSkills
      .map((skill: any, index: number) => {
        const hasValidID = skill && (
          (skill.skillID !== null && skill.skillID !== undefined && skill.skillID !== 0) ||
          (skill.skillID === 0 && skill.skillName && skill.skillName.trim() !== '')
        );
        if (hasValidID) {
          let skillID = null;
          if (typeof skill.skillID === 'object' && skill.skillID !== null) {
            skillID = skill.skillID.value;
          } else if (typeof skill.skillID === 'string' || typeof skill.skillID === 'number') {
            skillID = skill.skillID;
          }
          if (skillID === 0 && skill.skillName) {
            return `name:${skill.skillName.trim().toLowerCase()}`;
          } else if (skillID !== null && skillID !== undefined) {
            return `id:${skillID}`;
          }
        }
        return null;
      })
      .filter((id: any) => id !== null && id !== undefined);
    console.log('[isSkillFormValid] skillIdentifiers after filter:', skillIdentifiers);
    const uniqueIdentifiers = new Set(skillIdentifiers);
    const hasDuplicates = skillIdentifiers.length !== uniqueIdentifiers.size;
    console.log('[isSkillFormValid] hasDuplicates:', hasDuplicates, 'skillIdentifiers.length:', skillIdentifiers.length, 'uniqueIdentifiers.size:', uniqueIdentifiers.size);
    const result = !hasDuplicates;
    console.log('[isSkillFormValid] Final result:', result);
    return result;
  }
  get isExperienceFormValid(): boolean {
    if (this.isFresher) {
      return true;
    }
    if (!this.experienceFormGroup) {
      return false;
    }
    const experienceArray = this.experienceFormGroup.get('experienceData') as FormArray;
    if (!experienceArray || experienceArray.length === 0) {
      return false;
    }
    for (let i = 0; i < experienceArray.length; i++) {
      const expGroup = experienceArray.at(i) as FormGroup;
      const companyName = expGroup.get('companyName')?.value;
      const jobTitle = expGroup.get('jobTitle')?.value;
      const startDate = expGroup.get('startDate')?.value;
      const isWorkingCurrently = expGroup.get('isWorkingCurrently')?.value;
      const noticePeriod = expGroup.get('noticePeriod')?.value;
      if (!companyName || companyName.trim() === '') {
        return false;
      }
      if (!jobTitle || jobTitle.trim() === '') {
        return false;
      }
      if (!startDate || startDate === '' || startDate === null || startDate === undefined) {
        return false;
      }
      if (i === 0 && isWorkingCurrently && (!noticePeriod || noticePeriod === '')) {
        return false;
      }
    }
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
  private parsePhoneNumber(mobileNumber: string): { countryCode: string; number: string } | null {
    if (!mobileNumber) return null;
    const match = mobileNumber.match(/^\+(\d+)-(.+)$/);
    if (match) {
      const countryCode = `+${match[ 1 ]}`;
      const number = match[ 2 ].replace(/[^0-9]/g, '');
      return { countryCode, number };
    }
    const spaceMatch = mobileNumber.match(/^\+(\d+)\s+(.+)$/);
    if (spaceMatch) {
      const countryCode = `+${spaceMatch[ 1 ]}`;
      const number = spaceMatch[ 2 ].replace(/[^0-9]/g, '');
      return { countryCode, number };
    }
    const noSeparatorMatch = mobileNumber.match(/^\+(\d{1,3})(.+)$/);
    if (noSeparatorMatch) {
      const countryCode = `+${noSeparatorMatch[ 1 ]}`;
      const number = noSeparatorMatch[ 2 ].replace(/[^0-9]/g, '');
      return { countryCode, number };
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
    if (numberOnly.length === 10) {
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
  phoneNumberValidator(control: AbstractControl): { [key: string]: any } | null {
    const phoneNumber = control.value;
    if (!phoneNumber) return null;
    const numberOnly = phoneNumber.replace(/[^0-9]/g, '');
    const validationResult = this.validateNumberAgainstCountries(numberOnly);
    if (validationResult) {
      return null;
    }
    const validationRules = [
      { countryCode: '+91', pattern: /^[6-9]\d{9}$/, countries: [ 'India' ] },
      { countryCode: '+1', pattern: /^[2-9]\d{9}$/, countries: [ 'United States', 'Canada' ] },
      { countryCode: '+44', pattern: /^[1-9]\d{9,10}$/, countries: [ 'United Kingdom' ] },
      { countryCode: '+971', pattern: /^[2-9]\d{7,8}$/, countries: [ 'United Arab Emirates' ] },
    ];
    for (const rule of validationRules) {
      if (rule.pattern.test(numberOnly)) {
        return null;
      }
    }
    return { invalidPhoneNumber: { value: phoneNumber } };
  }
  private validateNumberAgainstCountries(phoneNumber: string): { countryCode: string; number: string; preferredCountry?: string } | null {
    if (!this.masterData?.countries || !phoneNumber) return null;
    const selectedCountryID = this.candidateFormGroup?.get('countryID')?.value;
    const selectedStateID = this.candidateFormGroup?.get('stateID')?.value;
    const validationRules = [
      { countryCode: '+91', pattern: /^[6-9]\d{9}$/, countries: [ 'India' ] },
      { countryCode: '+1', pattern: /^[2-9]\d{9}$/, countries: [ 'United States', 'Canada' ] },
      { countryCode: '+44', pattern: /^[1-9]\d{9,10}$/, countries: [ 'United Kingdom' ] },
      { countryCode: '+61', pattern: /^[2-9]\d{8}$/, countries: [ 'Australia' ] },
      { countryCode: '+49', pattern: /^[1-9]\d{10,11}$/, countries: [ 'Germany' ] },
      { countryCode: '+86', pattern: /^[1-9]\d{10}$/, countries: [ 'China' ] },
      { countryCode: '+81', pattern: /^[1-9]\d{9}$/, countries: [ 'Japan' ] },
      { countryCode: '+82', pattern: /^[1-9]\d{9}$/, countries: [ 'South Korea' ] },
      { countryCode: '+971', pattern: /^[2-9]\d{7,8}$/, countries: [ 'United Arab Emirates' ] },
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
              }
            }
          }
          const canadianSpecificAreaCodes = [
            '204', '226', '236', '249', '250', '289', '306', '343', '354', '365',
            '403', '416', '418', '431', '437', '438', '450', '506', '514', '519',
            '548', '579', '581', '587', '604', '613', '639', '647', '705', '709',
            '778', '780', '782', '807', '819', '825', '867', '873', '902', '905'
          ];
          if (canadianSpecificAreaCodes.includes(areaCode)) {
            return {
              countryCode: '+1',
              number: phoneNumber,
              preferredCountry: 'Canada'
            };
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
          } else {
            return {
              countryCode: '+1',
              number: phoneNumber,
              preferredCountry: 'United States'
            };
          }
        }
        if (rule.countryCode === '+91') {
          return {
            countryCode: '+91',
            number: phoneNumber,
            preferredCountry: 'India'
          };
        }
        if (rule.countryCode === '+971') {
          return {
            countryCode: '+971',
            number: phoneNumber,
            preferredCountry: 'United Arab Emirates'
          };
        }
        return { countryCode: rule.countryCode, number: phoneNumber };
      }
    }
    for (const country of this.masterData.countries) {
      if (country.isdCode) {
        const countryCode = `+${country.isdCode}`;
        if (this.isValidPhoneNumberForCountry(phoneNumber, countryCode)) {
          return { countryCode: countryCode, number: phoneNumber };
        }
      }
    }
    return null;
  }
  private isValidPhoneNumberForCountry(phoneNumber: string, countryCode: string): boolean {
    switch (countryCode) {
      case '+1':
        const isValidUS = /^[2-9]\d{9}$/.test(phoneNumber);
        return isValidUS;
      case '+91':
        const isValidIndia = /^[6-9]\d{9}$/.test(phoneNumber);
        return isValidIndia;
      case '+44':
        const isValidUK = /^[1-9]\d{9,10}$/.test(phoneNumber);
        return isValidUK;
      case '+61':
        const isValidAU = /^[2-9]\d{8}$/.test(phoneNumber);
        return isValidAU;
      case '+49':
        const isValidDE = /^[1-9]\d{10,11}$/.test(phoneNumber);
        return isValidDE;
      case '+971':
        const isValidUAE = /^[2-9]\d{7,8}$/.test(phoneNumber);
        return isValidUAE;
      default:
        const isValidDefault = /^\d{7,15}$/.test(phoneNumber);
        return isValidDefault;
    }
  }
  public updatePhonePickerFromFormContext() {
    const selectedCountryID = this.candidateFormGroup?.get('countryID')?.value;
    const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
    if (!selectedCountryID || !currentPhoneNumber) return;
    const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
    if (!selectedCountry) return;
    const parsedPhone = this.parsePhoneNumber(currentPhoneNumber);
    if (!parsedPhone) return;
    let correctCountryCode = '+1';
    let correctCountryName = 'United States';
    if (selectedCountry.countryName === 'Canada') {
      correctCountryCode = '+1';
      correctCountryName = 'Canada';
    } else if (selectedCountry.countryName === 'United States') {
      correctCountryCode = '+1';
      correctCountryName = 'United States';
    } else if (selectedCountry.countryName === 'India') {
      correctCountryCode = '+91';
      correctCountryName = 'India';
    } else if (selectedCountry.countryName === 'United Arab Emirates') {
      correctCountryCode = '+971';
      correctCountryName = 'United Arab Emirates';
    }
    const countryDetail = this.masterData.countries.find((c: any) =>
      c.countryName === correctCountryName && c.isdCode
    );
    if (countryDetail) {
      this.forceUpdatePhonePicker(correctCountryCode, parsedPhone.number, correctCountryName);
    }
  }
  public forceFixPhonePicker() {
    const currentPhoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
    const selectedCountryID = this.candidateFormGroup?.get('countryID')?.value;
    if (!currentPhoneNumber) {
      return;
    }
    if (selectedCountryID) {
      const selectedCountry = this.masterData.countries.find((c: any) => c.countryID === selectedCountryID);
      if (selectedCountry) {
        if (selectedCountry.countryName === 'United States') {
          this.defaultPhoneCountryCode = '+1';
          this.selectedCountryDetail = {
            dial_code: '+1',
            countryName: 'United States',
            name: 'United States',
            cca2: 'US'
          };
          this.cd.detectChanges();
          return;
        }
      }
    }
    const parsedPhone = this.parsePhoneNumber(currentPhoneNumber);
    if (parsedPhone) {
      if (parsedPhone.countryCode === '+1') {
        const areaCode = parsedPhone.number.substring(0, 3);
        const canadianAreaCodes = [
          '204', '226', '236', '249', '250', '289', '306', '343', '354', '365',
          '403', '416', '418', '431', '437', '438', '450', '506', '514', '519',
          '548', '579', '581', '587', '604', '613', '639', '647', '705', '709',
          '778', '780', '782', '807', '819', '825', '867', '873', '902', '905'
        ];
        if (!canadianAreaCodes.includes(areaCode)) {
          this.defaultPhoneCountryCode = '+1';
          this.selectedCountryDetail = {
            dial_code: '+1',
            countryName: 'United States',
            name: 'United States',
            cca2: 'US'
          };
          this.cd.detectChanges();
        }
      }
    }
  }
  public testPhonePickerFix() {
    this.forceFixPhonePicker();
    this.toastService.add({
      severity: 'info',
      summary: 'Phone Picker Fix',
      detail: 'Phone picker context has been updated. Please check if the validation error is resolved.',
      life: 3000
    });
  }
  private testPhoneNumberParsing() {
    const testNumbers = [
      "+1-3307483108",
      "+91-9407454442",
      "+1 3307483108",
      "+91 9407454442",
      "+13307483108",
      "+919407454442",
      "3307483108",
      "9407454442"
    ];
    testNumbers.forEach(number => {
      const result = this.parsePhoneNumber(number);
    });
    const numbersToValidate = ["3307483108", "9407454442", "1234567890"];
    numbersToValidate.forEach(number => {
      const result = this.validateNumberAgainstCountries(number);
    });
  }
  private retryPhoneNumberAutoFill(mobileNumber: string) {
    if (!this.masterData?.countries) {
      setTimeout(() => {
        this.retryPhoneNumberAutoFill(mobileNumber);
      }, 1000);
      return;
    }
    const phoneData = this.parsePhoneNumber(mobileNumber);
    if (phoneData) {
      this.defaultPhoneCountryCode = phoneData.countryCode;
      const country = this.masterData.countries.find((c: any) =>
        c.isdCode && `+${c.isdCode}` === phoneData.countryCode
      );
      if (country) {
        this.selectedCountryDetail = {
          dial_code: phoneData.countryCode,
          countryName: country.countryName,
          name: country.countryName
        };
      }
    }
  }
  public triggerPhoneNumberAutoFill() {
    if (this.loginData?.user?.mobile) {
      const mobileNumber = this.loginData.user.mobile;
      const phoneData = this.parsePhoneNumber(mobileNumber);
      if (phoneData) {
        this.candidateFormGroup.patchValue({
          phoneNumber: phoneData.number
        });
        this.defaultPhoneCountryCode = phoneData.countryCode;
        if (this.masterData?.countries) {
          let country;
          if (phoneData.countryCode === '+1') {
            const validatedData = this.validateNumberAgainstCountries(phoneData.number);
            if (validatedData && validatedData.preferredCountry) {
              country = this.masterData.countries.find((c: any) =>
                c.isdCode && `+${c.isdCode}` === phoneData.countryCode && c.countryName === validatedData.preferredCountry
              );
            }
          }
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
          }
        }
      }
    }
  }
  private parseLocationFromResume(parsedResume: any): { stateFound: boolean; stateName: string; cityFound: boolean; cityName: string } {
    const result = {
      stateFound: false,
      stateName: '',
      cityFound: false,
      cityName: ''
    };
    const basic = parsedResume.basic || {};
    if (basic.stateName && basic.stateName.trim()) {
      result.stateFound = true;
      result.stateName = basic.stateName.trim();
    }
    if (basic.cityName && basic.cityName.trim()) {
      result.cityFound = true;
      result.cityName = basic.cityName.trim();
    }
    const experienceData = parsedResume.experience || [];
    for (const exp of experienceData) {
      if (exp.location && exp.location.trim() && !result.stateFound) {
        const locationParts = exp.location.split(',').map((part: string) => part.trim());
        for (const part of locationParts) {
          if (this.isValidStateName(part)) {
            result.stateFound = true;
            result.stateName = part;
            break;
          }
        }
        for (const part of locationParts) {
          if (this.isValidCityName(part) && !result.cityFound) {
            result.cityFound = true;
            result.cityName = part;
            break;
          }
        }
      }
      if (exp.city && exp.city.trim() && !result.cityFound) {
        result.cityFound = true;
        result.cityName = exp.city.trim();
      }
    }
    const educationData = parsedResume.education || [];
    for (const edu of educationData) {
      if (edu.location && edu.location.trim() && !result.stateFound) {
        const locationParts = edu.location.split(',').map((part: string) => part.trim());
        for (const part of locationParts) {
          if (this.isValidStateName(part)) {
            result.stateFound = true;
            result.stateName = part;
            break;
          }
        }
      }
    }
    if (basic.streetAddress && basic.streetAddress.trim() && !result.stateFound) {
      const addressParts = basic.streetAddress.split(',').map((part: string) => part.trim());
      for (const part of addressParts) {
        if (this.isValidStateName(part)) {
          result.stateFound = true;
          result.stateName = part;
          break;
        }
      }
    }
    return result;
  }
  private isValidStateName(name: string): boolean {
    if (!name || name.length < 2) return false;
    if (this.masterData?.states) {
      const found = this.masterData.states.find((state: any) =>
        state.stateName.toLowerCase().includes(name.toLowerCase()) ||
        name.toLowerCase().includes(state.stateName.toLowerCase())
      );
      return !!found;
    }
    return /^[a-zA-Z\s]{2,20}$/.test(name);
  }
  private isValidCityName(name: string): boolean {
    if (!name || name.length < 2) return false;
    if (this.masterData?.cities) {
      const found = this.masterData.cities.find((city: any) =>
        city.cityName.toLowerCase().includes(name.toLowerCase()) ||
        name.toLowerCase().includes(city.cityName.toLowerCase())
      );
      return !!found;
    }
    return /^[a-zA-Z\s]{2,30}$/.test(name);
  }
  private getStringSimilarityScore(source: string, target: string): number {
    if (!source || !target) {
      return 0;
    }
    const a = source.toLowerCase();
    const b = target.toLowerCase();
    const lenA = a.length;
    const lenB = b.length;
    if (lenA === 0 || lenB === 0) {
      return 0;
    }
    const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
      Array(lenB + 1).fill(0)
    );
    for (let i = 0; i <= lenA; i++) {
      dp[ i ][ 0 ] = i;
    }
    for (let j = 0; j <= lenB; j++) {
      dp[ 0 ][ j ] = j;
    }
    for (let i = 1; i <= lenA; i++) {
      for (let j = 1; j <= lenB; j++) {
        const cost = a[ i - 1 ] === b[ j - 1 ] ? 0 : 1;
        dp[ i ][ j ] = Math.min(
          dp[ i - 1 ][ j ] + 1,
          dp[ i ][ j - 1 ] + 1,
          dp[ i - 1 ][ j - 1 ] + cost
        );
      }
    }
    const maxLen = Math.max(lenA, lenB);
    if (maxLen === 0) {
      return 0;
    }
    const distance = dp[lenA][lenB];
    return (maxLen - distance) / maxLen;
  }
  private updatePhonePickerWithCountryCode(countryCode: string, phoneNumber: string, preferredCountry?: string) {
    this.candidateFormGroup.get('phoneNumber')?.setValue('');
    this.changedCountryCode = countryCode;
    this.defaultPhoneCountryCode = countryCode;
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
      }
    }
    this.cd.detectChanges();
    setTimeout(() => {
      this.candidateFormGroup.get('phoneNumber')?.setValue(phoneNumber);
      this.cd.detectChanges();
      setTimeout(() => {
        this.isParsedResumeFlow = false;
      }, 300);
    }, 150);
  }
  private forceUpdatePhonePicker(countryCode: string, phoneNumber: string, preferredCountry?: string) {
    this.candidateFormGroup.get('phoneNumber')?.setValue('');
    this.changedCountryCode = countryCode;
    this.defaultPhoneCountryCode = countryCode;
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
      }
    }
    this.cd.detectChanges();
    setTimeout(() => {
      this.candidateFormGroup.get('phoneNumber')?.setValue(phoneNumber);
      this.cd.detectChanges();
    }, 100);
    setTimeout(() => {
      this.cd.detectChanges();
    }, 200);
    setTimeout(() => {
      this.cd.detectChanges();
    }, 300);
  }
  logoutAndGoHome() {
    try {
      localStorage.removeItem('loginData');
      localStorage.removeItem('registrationProgress');
      sessionStorage.clear();
    } catch (e) {
    }
    this.loginData = null;
    this.masterData = getDefaultMasterData();
    this.candidateFormGroup?.reset();
    this.keySkillsFormGroup?.reset();
    this.experienceFormGroup?.reset();
    this.educationalQualificationFormGroup?.reset();
    this.router.navigate(['/']);
  }
  onSkillDropdownSelect(option: any, i: number) {
    const skillControl = this.keySkillArray?.at(i);
    if (!skillControl) return;
    const selectedSkillID = typeof option === 'object' ? option.value : option;
    const currentSkills = this.keySkillArray.value;
    const isDuplicate = currentSkills.some((skill: any, index: number) => {
      if (index === i) return false;
      let existingSkillID;
      if (typeof skill.skillID === 'object' && skill.skillID !== null) {
        existingSkillID = skill.skillID.value;
      } else if (typeof skill.skillID === 'string' || typeof skill.skillID === 'number') {
        existingSkillID = skill.skillID;
      } else {
        return false;
      }
      return existingSkillID.toString() === selectedSkillID.toString();
    });
    if (isDuplicate) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skill',
        detail: 'This skill has already been added. Please select a different skill.',
        life: 3000
      });
      skillControl.get('skillID')?.setValue(null);
      return;
    }
    if (option.custom) {
      const customLabel = option.label.replace('Add "', '').replace('" as new skill', '');
      const customSkill = { label: customLabel, value: customLabel, custom: true };
      skillControl.get('skillID')?.setValue(customSkill);
    } else {
      skillControl.get('skillID')?.setValue(option);
    }
  }
  async addNewSkill(skillName: string, index: number): Promise<void> {
    try {
      const newSkill = await this.newSkillUtilService.addSkillAndUpdateMasterData(skillName, this.loginData);
      if (newSkill) {
        if (this.userSkills[ index ]) {
          this.userSkills[ index ].skillID = { label: newSkill.skillName, value: newSkill.skillID };
        }
        const skillControl = this.keySkillArray?.at(index);
        if (skillControl) {
          skillControl.get('skillID')?.setValue({ label: newSkill.skillName, value: newSkill.skillID });
        }
        this.cd.detectChanges();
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
  async saveNewSkill(label: string): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!label || !label.trim()) {
        reject('Invalid skill name');
        return;
      }
      const payload = {
        skillName: label.trim(),
        skillCategoryID: 0,
        createdBy: this.loginData?.email || 'system',
      };
      this.loadingService.showLoading();
      this.jobPostService.getAddSkill(payload).subscribe({
        next: (response: any) => {
          if (response?.success) {
            this.loadingService.hideLoading();
            const tempSkill = {
              skillID: response.data?.skillID || response.data?.id || Date.now(),
              skillName: label.trim(),
            };
            this.commonService.getMasterData().subscribe({
              next: (masterData) => {
                const updatedSkills = masterData?.skills || [];
                const matchedSkill = updatedSkills.find(
                  (e: any) => e?.skillName?.trim().toLowerCase() === label.trim().toLowerCase()
                );
                if (matchedSkill) {
                  const realSkill = {
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                  };
                  this.masterData = {
                    ...this.masterData,
                    skills: updatedSkills
                  };
                  this.store.dispatch(loadMasterDataAction({ masterData: this.masterData }));
                  resolve(realSkill);
                } else {
                  resolve(tempSkill);
                }
              },
              error: () => {
                resolve(tempSkill);
              }
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to add skill.',
            });
            reject('Failed to add skill');
          }
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          console.error('Add skill API error:', error);
          const errorMessage = error?.error?.message || error?.message || '';
          const isDuplicateError = errorMessage.toLowerCase().includes('duplicate') ||
            errorMessage.toLowerCase().includes('already exists') ||
            errorMessage.toLowerCase().includes('already exist');
          if (isDuplicateError) {
            this.toastService.add({
              severity: 'warn',
              summary: 'Skill Already Exists',
              detail: 'This skill already exists in the system. Please select it from the dropdown instead.',
            });
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: errorMessage || 'Failed to add skill. Please try again.',
            });
          }
          reject(error);
        }
      });
    });
  }
  private isParsingMode(): boolean {
    return this.isParsing || this.isParsedResumeFlow || this.parserDetails !== null;
  }
  getFormErrors(formGroup: FormGroup): any {
    const errors: any = {};
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      if (control && control.errors) {
        errors[ key ] = control.errors;
      }
    });
    return errors;
  }
  validateRequiredFields(formGroup: FormGroup, requiredFields: string[]): { isValid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];
    this.markAllAsTouched(formGroup);
    requiredFields.forEach(field => {
      const control = formGroup.get(field);
      if (!control) {
        missingFields.push(field);
        return;
      }
      if (control.invalid) {
        missingFields.push(field);
      }
      const value = control.value;
      if (value === null || value === undefined || value === '' ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === 'object' && Object.keys(value).length === 0)) {
        if (!missingFields.includes(field)) {
          missingFields.push(field);
        }
      }
    });
    return {
      isValid: missingFields.length === 0,
      missingFields: missingFields
    };
  }
  private cleanEmploymentPayload(employment: any): any {
    const cleaned: any = {};
    Object.keys(employment).forEach(key => {
      const value = employment[ key ];
      if (
        value !== null &&
        value !== undefined &&
        !(typeof value === 'string' && value.trim() === '')
      ) {
        cleaned[ key ] = value;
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
    if (this.changedCountryCode && this.changedCountryCode !== '') {
      return this.changedCountryCode;
    }
    if (this.selectedCountryDetail && this.selectedCountryDetail.dial_code) {
      return this.selectedCountryDetail.dial_code;
    }
    if (this.loginData?.user?.mobile) {
      const phoneData = this.parsePhoneNumber(this.loginData.user.mobile);
      if (phoneData && phoneData.countryCode) {
        return phoneData.countryCode;
      }
    }
    if (this.loginData?.user?.countryID && this.masterData?.countries) {
      const userCountry = this.masterData.countries.find((c: any) => c.countryID === this.loginData.user.countryID);
      if (userCountry && userCountry.isdCode) {
        return `+${userCountry.isdCode}`;
      }
    }
    return '+91';
  }
  set defaultPhoneCountryCode(value: string) {
    this.changedCountryCode = value;
  }
  private preserveFormData() {
    if (this.candidateFormGroup) {
      this.preservedFormData = {
        ...this.candidateFormGroup.value,
        states: this.states,
        cities: this.cities,
        stateOptions: this.stateOptions,
        cityOptions: this.cityOptions,
        changedCountryCode: this.changedCountryCode,
        selectedCountryDetail: this.selectedCountryDetail,
        isPhoneVerified: this.isPhoneVerified,
        verifiedPhoneNumber: this.verifiedPhoneNumber,
        verifiedCountryDetail: this.verifiedCountryDetail
      };
    }
  }
  private restoreFormData() {
    if (this.preservedFormData && this.candidateFormGroup && this.activeSection === 1) {
      this.isRestoringFormData = true;
      this.states = this.preservedFormData.states || [];
      this.cities = this.preservedFormData.cities || [];
      this.stateOptions = this.preservedFormData.stateOptions || [];
      this.cityOptions = this.preservedFormData.cityOptions || [];
      if (this.preservedFormData.changedCountryCode) {
        this.changedCountryCode = this.preservedFormData.changedCountryCode;
      }
      if (this.preservedFormData.selectedCountryDetail) {
        this.selectedCountryDetail = this.preservedFormData.selectedCountryDetail;
      }
      if (this.preservedFormData.isPhoneVerified !== undefined) {
        this.isPhoneVerified = this.preservedFormData.isPhoneVerified;
      }
      if (this.preservedFormData.verifiedPhoneNumber) {
        this.verifiedPhoneNumber = this.preservedFormData.verifiedPhoneNumber;
      }
      if (this.preservedFormData.verifiedCountryDetail) {
        this.verifiedCountryDetail = this.preservedFormData.verifiedCountryDetail;
      }
      this.cd.detectChanges();
      this.candidateFormGroup.patchValue(this.preservedFormData);
      if (this.preservedFormData.stateID) {
        this.candidateFormGroup.get('stateID')?.setValue(this.preservedFormData.stateID);
      }
      if (this.preservedFormData.cityID) {
        this.candidateFormGroup.get('cityID')?.setValue(this.preservedFormData.cityID);
      }
      this.initializePhonePickerWithRestoredData();
      if (!this.candidateFormGroup.get('phoneNumber')?.value && this.loginData?.user?.mobile) {
        const mobileNumber = this.loginData.user.mobile;
        const phoneData = this.parsePhoneNumber(mobileNumber);
        if (phoneData) {
          this.candidateFormGroup.patchValue({
            phoneNumber: phoneData.number
          });
          if (!this.changedCountryCode) {
            this.defaultPhoneCountryCode = phoneData.countryCode;
          }
        }
      }
      this.cd.detectChanges();
      this.preservedFormData = null;
      setTimeout(() => {
        this.isRestoringFormData = false;
      }, 100);
    }
  }
  private initializePhonePickerWithRestoredData() {
    if (this.selectedCountryDetail && this.selectedCountryDetail.dial_code) {
      const countryCode = this.selectedCountryDetail.dial_code;
      if (countryCode !== this.changedCountryCode) {
        this.changedCountryCode = countryCode;
      }
    }
  }
  private clearPreservedFormData() {
    this.preservedFormData = null;
  }
  private ensureDataPersistence(dataType: string, data: any) {
    try {
      const currentLoginData = localStorage.getItem('loginData');
      const updatedLoginData = currentLoginData ? JSON.parse(currentLoginData) : this.loginData;
      if (!updatedLoginData.userDetail) {
        updatedLoginData.userDetail = {};
      }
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
      this.loginData = updatedLoginData;
      localStorage.setItem('loginData', JSON.stringify(updatedLoginData));
      return true;
    } catch (error) {
      console.error(`[ensureDataPersistence] Error storing ${dataType} data:`, error);
      return false;
    }
  }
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
  private expandedSkills = new Set<string>();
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
  getCurrentPhoneNumberForOtp(): string {
    const phoneNumber = this.candidateFormGroup?.get('phoneNumber')?.value;
    return phoneNumber || '';
  }
  getCurrentCountryCodeForOtp(): string {
    if (this.defaultPhoneCountryCode) {
      return this.defaultPhoneCountryCode;
    }
    if (this.selectedCountryDetail?.dial_code) {
      return this.selectedCountryDetail.dial_code;
    }
    return '+91';
  }
  isCurrentCountryCanada(): boolean {
    if (this.isPhoneCanada !== undefined) {
      return this.isPhoneCanada;
    }
    if (this.selectedCountryDetail?.name) {
      return this.selectedCountryDetail.name.toLowerCase() === 'canada';
    }
    const countryName = this.getSelectedCountryName();
    return countryName.toLowerCase() === 'canada';
  }
  syncUserSkillsToFormArray() {
    if (!this.keySkillsFormGroup) return;
    const formArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
    if (!formArray) return;
    while (formArray.length > 0) {
      formArray.removeAt(0);
    }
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
  isPdfFile(): boolean {
    if (!this.uploadedResume) return false;
    const fileName = this.uploadedResume.name || '';
    const fileType = this.uploadedResume.type || '';
    return fileName.toLowerCase().endsWith('.pdf') || fileType === 'application/pdf';
  }
  testPhoneNumberValidation(phoneNumber: string = '9700268509'): void {
    const result = this.validateNumberAgainstCountries(phoneNumber);
    const parsed = this.parsePhoneNumber(phoneNumber);
    const indianPattern = /^[6-9]\d{9}$/;
    const isIndian = indianPattern.test(phoneNumber);
  }
  limitDigits(event: any, maxLength: number) {
    if (event.target.value.length > maxLength) {
      event.target.value = event.target.value.slice(0, maxLength);
    }
  }

  private loadAndParseExistingResume(): void {
    const resumePath = this.loginData?.user?.resume || this.loginData?.userDetail?.resumePath;
    if (!resumePath) {
      return;
    }
    
    const fileName = resumePath.split('/').pop() || 'resume.pdf';
    this.inputFileName = fileName;
    
    const resumeFileObject = {
      name: fileName,
      size: 0,
      path: resumePath,
      type: fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    this.uploadedResume = resumeFileObject;
    this.commonService.getFiles(resumePath).subscribe({
      next: (blob: Blob) => {

        const file = new File([blob], 'resume.pdf', { type: blob.type || 'application/pdf' });
        this.uploadedResume = file;
        this.file = file;
        this.inputFileName = file.name;
        
        this.isParsedResumeFlow = true;
        this.currentParsingStep = 0;
        this.startParsingAnimation();
        
        this.candidateservice.parseResume(file, '', '', '').subscribe({
          next: (res: any) => {
            this.parserDetails = res;
            this.loginData.userDetail = this.loginData.userDetail || {};
            

            if (!this.candidateFormGroup) {
              this.buildFristPageData();
            }
            if (!this.experienceFormGroup) {
              this.buildSecondPageData();
            }
            if (!this.keySkillsFormGroup) {
              this.buildThirdPageData();
            }
            

            this.setPageOneValuesFromParser(this.parserDetails);
            this.setPageTwoValuesFromParser(this.parserDetails);
            this.setPageThreeValuesFromParser(this.parserDetails);
            this.clearValidatorsForResumeParser();
            this.hideManualEntry = true;
            this.resumeParsingCompleted = true;
            this.filledFormPopup = true;
            this.endParsingAnimation();
            this.hideLoadingScreen();
          },
          error: (error: any) => {
            console.error('Error parsing existing resume:', error);
            this.endParsingAnimation(false);
            this.hideLoadingScreen();
           
          }
        });
      },
      error: (error: any) => {
        console.error('Error loading existing resume:', error);

      }
    });
  }
  

  private loadExistingDataFromLogin(): void {
    if (!this.loginData?.userDetail?.userProfileID) {
      return;
    }
    

    if (this.loginData?.skills && Array.isArray(this.loginData.skills) && this.loginData.skills.length > 0) {
      this.userSkills = this.loginData.skills.map((skill: any) => {
        const totalMonths = skill.yearsOfExperience || 0;
        const years = Math.floor(totalMonths / 12);
        const months = totalMonths % 12;
        return {
          skillID: skill.skillID || 0,
          skillName: skill.skillName || '',
          years: years,
          months: months,
          yearsOfExperience: totalMonths,
          primary: skill.isPrimary || false,
          userSkillID: skill.userSkillID || 0,
          userProfileID: skill.userProfileID || this.loginData?.userDetail?.userProfileID,
          hasError: false,
          errorMessage: ''
        };
      });
      

      if (this.keySkillsFormGroup) {
        this.syncUserSkillsToFormArray();
      }
    }
    

    if (this.loginData?.userEducation && Array.isArray(this.loginData.userEducation) && this.loginData.userEducation.length > 0) {
      if (!this.educationalQualificationFormGroup) {
        this.buildEducationalQualificationFormGroup();
      }
      const eduArray = this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray;
      if (eduArray) {

        while (eduArray.length > 0) {
          eduArray.removeAt(0);
        }
        
        this.loginData.userEducation.forEach((edu: any) => {
          const eduForm = this.createEducationalQualificationArray();
          const startDate = edu.startDate ? new Date(edu.startDate) : null;
          const endDate = edu.endDate ? new Date(edu.endDate) : null;
          eduForm.patchValue({
            userEducationID: edu.userEducationID || 0,
            school: edu.school || '',
            degreeID: edu.degreeID || null,
            fieldOfStudy: edu.fieldofStudy || edu.fieldOfStudy || '',
            startDateYear: startDate,
            endDateYear: endDate,
            grade: edu.grade || '',
            gradingSystemID: edu.gradingSystemID || 1,
            activities: edu.activities || ''
          });
          eduArray.push(eduForm);
        });
      }
    }
    
    if (this.loginData?.userEmployments && Array.isArray(this.loginData.userEmployments) && this.loginData.userEmployments.length > 0) {
      if (!this.experienceFormGroup) {
        this.buildSecondPageData();
      }
      const expArray = this.experienceFormGroup.get('experienceData') as FormArray;
      if (expArray) {

        while (expArray.length > 0) {
          expArray.removeAt(0);
        }

        this.loginData.userEmployments.forEach((emp: any, index: number) => {
          const expForm = index === 0 ? this.createxperienceFormArray(true) : this.createAdditionalExperienceFormArray();
          const startDate = emp.startDate ? new Date(emp.startDate) : null;
          const endDate = emp.endDate ? new Date(emp.endDate) : null;
          const isWorkingCurrently = emp.isWorkingCurrently || false;
          
          expForm.patchValue({
            userEmploymentID: emp.userEmploymentID || 0,
            companyName: emp.companyName || '',
            jobTitle: emp.jobTitle || '',
            employmentType: emp.employmentType || '',
            industryID: emp.industryID || '',
            jobDescription: emp.jobDescription || '',
            countryID: emp.countryID || '',
            stateID: emp.stateID || '',
            cityID: emp.cityID || '',
            startDate: startDate,
            endDate: endDate,
            isWorkingCurrently: isWorkingCurrently,
            noticePeriod: emp.noticePeriod || '',
            noticeType: emp.noticeType || 'days'
          });
          
          if (isWorkingCurrently) {
            expForm.get('endDate')?.disable();
          } else {
            expForm.get('endDate')?.enable();
          }
          
          this.setDefaultEmploymentTypeForExperience(expForm);
          expArray.push(expForm);
        });
      }
    }
    
    this.cd.detectChanges();
  }
  
  private uploadResumeIfAvailable(): void {
    const userID = this.loginData?.user?.userID;
    if (!userID) {
      return;
    }
    
    let resumeFile: File | null = null;
    
    if (this.file && this.file instanceof File) {
      resumeFile = this.file;
    }
    else if (this.uploadedResume && this.uploadedResume instanceof File) {
      resumeFile = this.uploadedResume;
    }
    
    if (resumeFile) {
      this.cs.uploadCanddiateResume(userID, resumeFile).subscribe({
        next: () => {
         
          console.log('Resume uploaded successfully after skills creation');
        },
        error: (err: any) => {

          console.error('Failed to upload resume after skills creation:', err);
        }
      });
    }
  }
}