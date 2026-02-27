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
import { PostJobService } from '../../company/job-post/post-job.service';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { ALLOWED_COUNTRIES } from '../../../shared/constants/shared.constants';
import { CandidateSharedService } from '../../../shared/services/candidate.service';
import { CandidateService } from '../../candidate/candidate.service';
import { FreelancerInterviewService, FreelancerInterviewCreateRequest } from '../../superadmin/services/freelancer-interview.service';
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
  private otpModalWasShown = false;
  defaultPhoneCountryCode: string = '';
  defaultPhoneNumber: string = '';
  selectedCountryNameInput: string = '';
  private phoneInitialized: boolean = false;
  private initialFormValues: any = null; // Store initial form values to detect changes
  @ViewChild('mymenu') mymenu!: Menu;
  @ViewChild('imageUpload') imageUpload!: ElementRef<HTMLInputElement>;
  @ViewChild(QuillEditorComponent) editorComponent!: QuillEditorComponent;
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
  educationalQualificationFormGroup: any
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
  activeSection = 1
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
  ];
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
  resumeFileSize: string | null = null;
  interviewTypeOptions: any[] = [];
  cityOptions: any[] = [];
  stateOptions: any[] = [];
  loading: boolean = true;
  stateSearchText: string = '';
  citySearchText: string = '';
  parserDetails: any = null;
  isParsing: boolean = false;
  isFromResumeParse: boolean = false;
  private resumeFile: File | null = null;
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
  resumeParsingCompleted = false;
  private animationTimer: any;
  private animationCompleted: boolean = false;
  showLoadingScreen = false;
  loadingScreenMessage = 'Preparing form data, please wait...';
  loadingScreenProgress = 0;
  private loadingScreenTimer: any;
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
    private jobPostService: PostJobService,
    private candidateService: CandidateSharedService,
    private candidateEducationService: CandidateService,
    private freelancerInterviewService: FreelancerInterviewService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private toast: ToastrService,
    private sanitizer: DomSanitizer,
    private store: Store<IAppState>,
    private cdr: ChangeDetectorRef) {
    this.items = [ {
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
    } ]
  }
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForinterviewPreferance: any[] = []
  ngOnInit() {
    const loginDataRaw = localStorage.getItem('loginData');
    const loginData = loginDataRaw ? JSON.parse(loginDataRaw) : null;
    if (loginData?.userEmployments?.length > 0) {
      loginData.isKYC = true;
      localStorage.setItem('loginData', JSON.stringify(loginData));
      this.router.navigate([ '/interviewer/dashboard' ], { replaceUrl: true });
      return;
    }
    this.loading = false;
    if (!this.checkLoginValid()) return;
    this.loginData = this.userService.getLoginData();
    this.store.select(selectMasterData).pipe(take(1)).subscribe(masterData => {
      if (!masterData || !masterData.countries?.length) {
        this.commonService.getMasterData().subscribe((data: IMasterData) => {
          this.masterData = {
            ...data,
          };
          this.employmentType = (this.masterData.jobTypes || []).map((jt: any) => ({ label: jt.jobTypeName, value: jt.jobTypeID }));
          this.setInterviewTypeOptions();
          this.initFormAndOptions();
          this.initSectionForm();
          if (this.activeSection === 2 && (!this.experienceFormGroup || this.experienceFormArray?.length === 0)) {
            this.buildSecondPageData();
          }
          if (this.loginData?.userDetail?.userProfileID) {
            setTimeout(() => {
              this.loadFullProfileData();
            }, 200);
          }
        });
      } else {
        this.masterData = {
          ...masterData,
        };
        this.employmentType = (this.masterData.jobTypes || []).map((jt: any) => ({ label: jt.jobTypeName, value: jt.jobTypeID }));
        this.setInterviewTypeOptions();
        this.initFormAndOptions();
        this.initSectionForm();
        if (this.activeSection === 2 && (!this.experienceFormGroup || this.experienceFormArray?.length === 0)) {
          this.buildSecondPageData();
        }

        if (this.loginData?.userDetail?.userProfileID) {
          setTimeout(() => {
            this.loadFullProfileData();
          }, 200);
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
      const id = params?.[ 'id' ];
      this.activeSection = id ? +id : 1;
      this.initSectionForm();
    });
  }
  initFormAndOptions() {
    this.buildFristPageData();
    this.interviewerFormGroup.get('countryID')?.valueChanges.subscribe((countryID: number) => {
      this.setStates(countryID);
      this.interviewerFormGroup.get('stateID')?.setValue('');
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });
    this.interviewerFormGroup.get('stateID')?.valueChanges.subscribe((stateID: number) => {
      this.setCities(stateID);
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });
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
          if (selectedCountry[ 0 ].countryID != this.loginData?.user?.countryID) {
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
              detail: `Please select address inside ${originalCountry[ 0 ].countryName}`,
              life: 3000
            });
            this.interviewerFormGroup.get('address')?.setValue('')
            selectedCountry[ 0 ].countryID = this.loginData?.user?.countryID
            return
          }
          if (selectedCountry.length > 0) {
            this.interviewerFormGroup.get('countryID')?.setValue(selectedCountry[ 0 ]?.countryID)
            this.setStates(selectedCountry[ 0 ]?.countryID)
          }
        }
      })
      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountry[ 0 ]?.countryID
      })
      let selectedState: any
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("administrative_area_level_1")) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedState.length > 0) {
            this.interviewerFormGroup.get('stateID')?.setValue(selectedState[ 0 ].stateID)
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
            this.interviewerFormGroup.get('cityID')?.setValue(selectedCity[ 0 ].cityID);
            break;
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
    return countryList
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
      .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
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
    if (this.masterData?.cities) {
      this.masterData.cities.forEach((cityData: any) => {
        let stateTemp: any = this.masterData?.states?.filter((stateData: any) => stateData.stateID == cityData.stateID);
        let counterTemp: any = this.masterData?.countries?.filter((countryData: any) => countryData.countryID == stateTemp?.[ 0 ]?.countryID);
        if (stateTemp?.[ 0 ] && counterTemp?.[ 0 ]) {
          this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[ 0 ].stateName}-${counterTemp[ 0 ].countryName}`, id: cityData.cityID, city: cityData.cityName });
        }
      });
    }
    const existingUserProfileID = this.loginData?.userDetail?.userProfileID || 0;
    const userDetail = this.loginData?.userDetail || {};
    this.interviewerFormGroup = new FormGroup({
      userID: new FormControl(this.loginData?.user?.userID || ''),
      firstName: new FormControl(this.loginData?.user?.firstName || '', { nonNullable: true, validators: [ Validators.required ] }),
      lastName: new FormControl(this.loginData?.user?.lastname || '', { nonNullable: true, validators: [ Validators.required ] }),
      phone: new FormControl(''),
      userProfileID: new FormControl(existingUserProfileID),
      detailID: new FormControl(userDetail.detailID || 0),
      address: new FormControl(userDetail.address || '', { nonNullable: true }),
      cityID: new FormControl(userDetail.cityID || '', { nonNullable: true, validators: [ Validators.required ] }),
      stateID: new FormControl(userDetail.stateID || '', { nonNullable: true, validators: [ Validators.required ] }),
      postalCode: new FormControl(userDetail.postalCode || userDetail.postalcode || '', { nonNullable: true, validators: [ Validators.minLength(5), Validators.maxLength(10) ] }),
      email: new FormControl(this.loginData?.user?.email || ''),
      countryID: new FormControl(this.loginData?.user?.countryID || ''),
      country: new FormControl('India', { nonNullable: true, validators: [ Validators.required ] }),
      overallExperience: new FormControl(userDetail.overallExperience || '', { nonNullable: true, validators: [ Validators.required ] }),
      mobile: new FormControl(this.loginData?.user?.mobile && this.loginData?.user?.mobile.startsWith('+') ? this.loginData?.user?.mobile.split('-')[ 1 ] : this.loginData?.user?.mobile || '', { nonNullable: true, validators: [ Validators.required ] }),
      phoneISDCode: new FormControl(''),
      mobileISDCode: new FormControl(''),
    });
    if (this.loginData?.user?.mobile) {
      const mobileValue = this.loginData.user.mobile;
      let mobileNumber = '';
      let mobileISDCode = '+91';
      if (mobileValue.includes('-')) {
        const parts = mobileValue.split('-');
        mobileISDCode = parts[ 0 ];
        mobileNumber = parts[ 1 ] || '';
      } else if (mobileValue.startsWith('+')) {
        const match = mobileValue.match(/^(\+\d{1,3})(\d+)$/);
        if (match) {
          mobileISDCode = match[ 1 ];
          mobileNumber = match[ 2 ];
        } else {
          mobileNumber = mobileValue.replace(/^\+/, '');
        }
      } else {
        mobileNumber = mobileValue;
        if (this.loginData?.user?.countryID && this.masterData?.countries) {
          const country = this.masterData.countries.find((c: any) => c.countryID === this.loginData.user.countryID);
          if (country && country.isdCode) {
            mobileISDCode = `+${country.isdCode}`;
            this.selectedCountryNameInput = country.countryName || '';
          }
        }
      }
      if (mobileISDCode && !mobileISDCode.startsWith('+')) {
        mobileISDCode = `+${mobileISDCode}`;
      }
      if (!this.selectedCountryNameInput && this.masterData?.countries) {
        if (this.loginData?.user?.countryID) {
          const country = this.masterData.countries.find((c: any) => c.countryID === this.loginData.user.countryID);
          if (country) {
            this.selectedCountryNameInput = country.countryName || '';
          }
        }
        if (!this.selectedCountryNameInput) {
          const country = this.masterData.countries.find((c: any) => {
            const countryCode = c.isdCode ? `+${c.isdCode}` : c.CountryPhoneCode;
            return countryCode === mobileISDCode;
          });
          if (country) {
            this.selectedCountryNameInput = country.countryName || '';
          }
        }
      }
      this.defaultPhoneCountryCode = mobileISDCode;
      this.defaultPhoneNumber = mobileNumber;
      if (mobileNumber) {
        this.interviewerFormGroup.get('mobile')?.setValue(mobileNumber);
      }
      if (mobileISDCode) {
        this.interviewerFormGroup.get('mobileISDCode')?.setValue(mobileISDCode);
      }
      this.cdr.detectChanges();
      setTimeout(() => {
        this.phoneInitialized = false;
      }, 1000);
    } else if (this.loginData?.user?.countryID && this.masterData?.countries) {
      const country = this.masterData.countries.find((c: any) => c.countryID === this.loginData.user.countryID);
      if (country && country.isdCode) {
        this.defaultPhoneCountryCode = `+${country.isdCode}`;
        this.selectedCountryNameInput = country.countryName || '';
        this.interviewerFormGroup.get('mobileISDCode')?.setValue(this.defaultPhoneCountryCode);
      }
    }
    const userCountryID = this.loginData?.user?.countryID;
    const formCountryID = this.interviewerFormGroup?.get('countryID')?.value;
    const countryID = formCountryID || userCountryID;
    const userDetailStateID = userDetail.stateID;
    const userDetailCityID = userDetail.cityID;
    
    if (countryID) {
      this.setStates(countryID);
      if (!this.defaultPhoneCountryCode && this.masterData?.countries) {
        const country = this.masterData.countries.find((c: any) => c.countryID === countryID);
        if (country && country.isdCode) {
          this.defaultPhoneCountryCode = `+${country.isdCode}`;
          this.selectedCountryNameInput = country.countryName || '';
          this.interviewerFormGroup.get('mobileISDCode')?.setValue(this.defaultPhoneCountryCode);
        }
      }
      if (this.defaultPhoneCountryCode && !this.selectedCountryNameInput && this.masterData?.countries) {
        const country = this.masterData.countries.find((c: any) => c.countryID === countryID);
        if (country) {
          this.selectedCountryNameInput = country.countryName || '';
        }
      }
    }
    this.cityOptions = (this.cities ?? []).sort((a: any, b: any) => a.label.localeCompare(b.label));
    this.filterStates();
    this.filterCities();
    if (userCountryID) {
      this.interviewerFormGroup.get('countryID')?.disable();
    }
    
    // Only set stateID and cityID if we have values from userDetail, otherwise leave empty
    if (userDetailStateID) {
      this.setCities(userDetailStateID);
      // Use setTimeout to ensure states/cities are loaded before setting values
      setTimeout(() => {
        this.interviewerFormGroup.get('stateID')?.setValue(userDetailStateID);
        if (userDetailCityID) {
          this.interviewerFormGroup.get('cityID')?.setValue(userDetailCityID);
        }
        this.cdr.detectChanges();
        // Store initial form values after all data is populated
        this.storeInitialFormValues();
      }, 200);
    } else {
      this.interviewerFormGroup.get('stateID')?.setValue('');
      this.interviewerFormGroup.get('cityID')?.setValue('');
      // Store initial form values
      setTimeout(() => {
        this.storeInitialFormValues();
      }, 100);
    }
    this.interviewerFormGroup.get('stateID')?.valueChanges.subscribe((stateID: number) => {
      this.cityOptions = (this.masterData?.cities ?? []).filter((c: any) => c.stateID === stateID).map((city: any) => ({
        label: city.cityName,
        value: city.cityID
      })).sort((a: any, b: any) => a.label.localeCompare(b.label));
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });
    this.interviewerFormGroup.get('countryID')?.valueChanges.subscribe((countryID: number) => {
      this.setStates(countryID);
      this.cityOptions = [];
      this.interviewerFormGroup.get('stateID')?.setValue('');
      this.interviewerFormGroup.get('cityID')?.setValue('');
    });
    if (!this.interviewPreferanceFormGroup) {
      this.interviewPreferanceFormGroup = new FormGroup({
        interviewPreferenceType: new FormControl('', Validators.required),
        hourlyRate: new FormControl('', Validators.required),
        currency: new FormControl('', Validators.required),
      });
    }
    if (!this.educationalQualificationFormGroup) {
      this.educationalQualificationFormGroup = new FormGroup({
        educationalArrayData: new FormArray([ this.createEducationalQualificationArray() ])
      });
    }
    this.setupDuplicateEducationToastSubscription();
  }
  
  private loadFullProfileData(): void {
    const userId = this.loginData?.user?.userID;
    if (!userId) return;
    
    this.candidateEducationService.getInterviewerData().subscribe({
      next: (response: any) => {
        if (response?.data) {
          const profileData = response.data;
          
          if (profileData.interviewPreferences) {
            const pref = Array.isArray(profileData.interviewPreferences) 
              ? profileData.interviewPreferences[0] 
              : profileData.interviewPreferences;
            if (pref && this.interviewPreferanceFormGroup) {
              this.interviewPreferanceFormGroup.patchValue({
                interviewPreferenceType: pref.interviewPreferenceType || pref.interviewPreferenceTypeID || '',
                hourlyRate: pref.hourlyRate || '',
                currency: pref.currency || pref.currencyID || '',
              });
              this.cdr.detectChanges();
            }
          }
          if (profileData.userEducations && profileData.userEducations.length > 0) {
            if (!this.educationalQualificationFormGroup) {
              this.educationalQualificationFormGroup = new FormGroup({
                educationalArrayData: new FormArray([])
              });
            }
            const eduArray = this.EducationalQualificationArray;
            while (eduArray.length > 0) {
              eduArray.removeAt(0);
            }
            profileData.userEducations.forEach((edu: any) => {
              const eduForm = this.createEducationalQualificationArray();
              let startYearDate: Date | null = null;
              let endYearDate: Date | null = null;
              
              if (edu.startDate) {
                startYearDate = new Date(edu.startDate);
              } else if (edu.startDateYear) {
                const year = typeof edu.startDateYear === 'number' ? edu.startDateYear : parseInt(String(edu.startDateYear));
                if (year && year > 1900 && year <= new Date().getFullYear()) {
                  startYearDate = new Date(year, 0, 1);
                }
              }
              
              if (edu.endDate) {
                endYearDate = new Date(edu.endDate);
              } else if (edu.endDateYear) {
                const year = typeof edu.endDateYear === 'number' ? edu.endDateYear : parseInt(String(edu.endDateYear));
                if (year && year > 1900 && year <= new Date().getFullYear()) {
                  endYearDate = new Date(year, 0, 1);
                }
              }
              
              eduForm.patchValue({
                userProfileID: edu.userProfileID || this.loginData?.userDetail?.userProfileID,
                userEducationID: edu.userEducationID || 0,
                school: edu.school || edu.institute || '',
                degreeID: edu.degreeID || null,
                fieldOfStudy: edu.fieldOfStudy || '',
                startDateYear: startYearDate,
                endDateYear: endYearDate,
                startDateMonth: edu.startDateMonth || null,
                endDateMonth: edu.endDateMonth || null,
                activities: edu.activities || '',
                grade: edu.grade || '',
                gradingSystemID: edu.gradingSystemID || 1
              });
              eduArray.push(eduForm);
            });
            this.cdr.detectChanges();
          }
          
          // Map experience data if needed (for section 2)
          if (profileData.userEmployments && profileData.userEmployments.length > 0 && this.activeSection === 2) {
            if (!this.experienceFormGroup) {
              this.buildSecondPageData();
            }
            const expArray = this.experienceFormArray;
            while (expArray.length > 0) {
              expArray.removeAt(0);
            }
            profileData.userEmployments.forEach((emp: any) => {
              const expGroup = this.createExperienceFormGroup();
              expGroup.patchValue({
                userEmploymentID: emp.userEmploymentID || 0,
                companyName: emp.companyName || '',
                jobTitle: emp.jobTitle || '',
                employmentType: emp.employmentType || '',
                locationID: emp.cityID || emp.locationID || '',
                countryID: emp.countryID || '',
                stateID: emp.stateID || '',
                cityID: emp.cityID || '',
                startDate: emp.startDate ? new Date(emp.startDate) : null,
                endDate: emp.endDate ? new Date(emp.endDate) : null,
                isWorkingCurrently: emp.isWorkingCurrently || false,
                jobDescription: emp.jobDescription || '',
                noticePeriod: emp.noticePeriod || '',
                isBuyoutAvailable: emp.isBuyoutAvailable || false,
              });
              expArray.push(expGroup);
            });
            this.cdr.detectChanges();
          }
          if (profileData.userSkills && profileData.userSkills.length > 0 && this.activeSection === 3) {
            if (!this.keySkillsFormGroup) {
              this.buildThirdPageData();
            }
            const skillsArray = this.keySkillsFormArray;
            while (skillsArray.length > 0) {
              skillsArray.removeAt(0);
            }
            this.userSkills = [];
            profileData.userSkills.forEach((skill: any) => {
              const skillFormGroup = this.createKeySkillFormArray();
              const totalMonths = skill.yearsOfExperience || 0;
              const years = Math.floor(totalMonths / 12);
              const months = totalMonths % 12;
              
              skillFormGroup.patchValue({
                skillID: skill.skillID || 0,
                userSkillID: skill.userSkillID || 0,
                userProfileID: skill.userProfileID || this.loginData?.userDetail?.userProfileID,
                yearsOfExperience: totalMonths,
                monthsOfExperience: months,
                isPrimary: skill.isPrimary || false,
              });
              skillsArray.push(skillFormGroup);
              
              this.userSkills.push({
                skillID: skill.skillID || 0,
                skillName: skill.skillName || '',
                years: { label: years.toString(), value: years },
                months: { label: months.toString(), value: months },
                yearsOfExperience: totalMonths,
                monthsOfExperience: months,
                primary: skill.isPrimary || false,
              });
            });
            this.cdr.detectChanges();
          }
          
          setTimeout(() => {
            this.storeInitialFormValues();
          }, 300);
        }
      },
      error: (err: any) => {
        console.error('Error loading full profile data:', err);
      }
    });
  }
  
  private duplicateEducationToastShown = false;
  private educationFormSub?: Subscription;
  private setupDuplicateEducationToastSubscription(): void {
    this.educationFormSub?.unsubscribe();
    const arr = this.EducationalQualificationArray;
    if (!arr) return;
    this.educationFormSub = arr.valueChanges.pipe(debounceTime(400)).subscribe(() => {
      if (this.hasDuplicateEducationEntries()) {
        if (!this.duplicateEducationToastShown) {
          this.duplicateEducationToastShown = true;
          this.toastService.add({
            severity: 'warn',
            summary: 'Duplicate Education',
            detail: 'You already have an education entry with the same institute, degree and year. Please remove the duplicate before adding another.',
            life: 4000
          });
        }
      } else {
        this.duplicateEducationToastShown = false;
      }
    });
  }
  verifyExperience(e: any, formGrading?: any, index?: any) {
    if (e.target.value.endsWith('.0')) {
      this.interviewerFormGroup.get('overallExperience')?.setValue(e.target.value.split('.')[ 0 ])
    }
    else if (e.target.value.split('.')[ 1 ]?.endsWith('0')) {
      this.interviewerFormGroup.get('overallExperience')?.setValue(Number(e.target.value).toFixed(1))
    }
  }
  buildSecondPageData() {
    if (!this.keySkillsFormGroup) {
      this.keySkillsFormGroup = new FormGroup({
        keySkillData: new FormArray([ this.createKeySkillFormArray() ])
      });
    }
    if (!this.experienceFormGroup) {
      this.experienceFormGroup = new FormGroup({
        experienceData: new FormArray([ this.createExperienceFormGroup() ])
      }, { validators: this.duplicateFullTimeDatesValidator });
    }
    if (!this.experienceFormArray || this.experienceFormArray.length === 0) {
      this.experienceFormArray.push(this.createExperienceFormGroup());
    }
  }
  buildThirdPageData() {
    if (!this.userSkills || this.userSkills.length === 0) {
      this.userSkills = [ {
        skillID: null,
        years: null,
        months: null,
        yearsOfExperience: 0,
        primary: false
      } ];
    }
    this.skipVerification();
  }
  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }
  get EducationalQualificationArray() {
    return this.educationalQualificationFormGroup?.get('educationalArrayData') as FormArray;
  }
  get EducationalQualificationFormGroups(): FormGroup[] {
    return this.EducationalQualificationArray?.controls as FormGroup[] || [];
  }
  get degreeOptions() {
    return (this.masterData?.degrees || []).map((d: any) => ({ label: d.degreeName, value: d.degreeID }));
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
  addEducationalQualification() {
    const existingEducations = this.EducationalQualificationArray?.controls || [];
    if (existingEducations.length > 0) {
      const hasFilledEducation = existingEducations.some((eduControl: AbstractControl) => {
        const school = eduControl.get('school')?.value;
        const degreeID = eduControl.get('degreeID')?.value;
        return (school && school.trim() !== '') || (degreeID !== null && degreeID !== undefined && degreeID !== '');
      });
      
      if (!hasFilledEducation) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Education Required',
          detail: 'Please fill in at least one education entry (Institute or Degree) before adding another.',
          life: 3000
        });
        return;
      }
      if (this.hasDuplicateEducationEntries()) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Duplicate Education',
          detail: 'You already have an education entry with the same institute, degree and year. Please remove the duplicate before adding another.',
          life: 4000
        });
        return;
      }
    }
    
    const eduGroup = this.createEducationalQualificationArray();
    this.EducationalQualificationArray.push(eduGroup);
  }
  private hasDuplicateEducationEntries(): boolean {
    const controls = this.EducationalQualificationArray?.controls || [];
    const seen = new Set<string>();
    for (const ctrl of controls) {
      const school = (ctrl.get('school')?.value || '').trim().toLowerCase();
      const degreeID = ctrl.get('degreeID')?.value;
      const startDateVal = ctrl.get('startDateYear')?.value;
      if (!school || degreeID == null || degreeID === '' || !startDateVal) continue;
      const startYear = startDateVal instanceof Date ? startDateVal.getFullYear() : new Date(startDateVal)?.getFullYear();
      if (!startYear) continue;
      const key = `${school}|${degreeID}|${startYear}`;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }
  private hasDuplicateEducationEntriesFromData(entries: any[]): boolean {
    const seen = new Set<string>();
    for (const data of entries) {
      const school = (data.school || '').trim().toLowerCase();
      const degreeID = data.degreeID?.value ?? data.degreeID;
      const startDateVal = data.startDate || data.startDateYear;
      if (!school || degreeID == null || degreeID === '' || !startDateVal) continue;
      const startYear = startDateVal instanceof Date ? startDateVal.getFullYear() : new Date(startDateVal)?.getFullYear();
      if (!startYear) continue;
      const key = `${school}|${degreeID}|${startYear}`;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }
  removEducationalQualificationData(index: number) {
    this.EducationalQualificationArray.removeAt(index);
  }
  canAddMoreEducation(): boolean {
    const existingEducations = this.EducationalQualificationArray?.controls || [];
    if (existingEducations.length === 0) {
      return true;
    }
    const hasFilled = existingEducations.some((eduControl: AbstractControl) => {
      const school = eduControl.get('school')?.value;
      const degreeID = eduControl.get('degreeID')?.value;
      return (school && school.trim() !== '') || (degreeID !== null && degreeID !== undefined && degreeID !== '');
    });
    return hasFilled && !this.hasDuplicateEducationEntries();
  }
  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl('', { nonNullable: true }),
      userSkillID: new FormControl(0),
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
      yearsOfExperience: new FormControl(null, { nonNullable: true }),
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
      IndustryID: new FormControl(1),
      jobDescription: new FormControl(''),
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
    }, { validators: this.fullTimeDateRangeValidator });
    group.get('isWorkingCurrently')?.valueChanges.subscribe((checked: boolean | null) => {
      if (checked) {
        group.get('endDate')?.disable();
        group.get('endDate')?.setValue(null);
      } else {
        group.get('endDate')?.enable();
      }
    });
    if (group.get('isWorkingCurrently')?.value) {
      group.get('endDate')?.disable();
      group.get('endDate')?.setValue(null);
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
    this.experienceFormArray.controls[ index ].get('isWorkingCurrently')?.setValue(this.compareDate(this.experienceFormArray.controls[ index ].get('endDate')?.value))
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
      accountHolderName: new FormControl('', { nonNullable: true, validators: [ Validators.required, Validators.minLength(9), Validators.maxLength(34) ] }),
      accountNumber: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
      bankName: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
      bankAddress: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
      branch: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
      ifscCode: new FormControl('', { nonNullable: true, validators: [ Validators.required, Validators.minLength(9) ] }),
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
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0, { nonNullable: true, validators: [ Validators.required ] }),
      userinterviewPreferenceID: new FormControl(0),
      hourlyRate: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
      currency: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
      interviewPreferenceType: new FormControl('', { nonNullable: true, validators: [ Validators.required ] }),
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
      this.interviewPreferanceFormGroup.markAllAsTouched()
      if (this.keySkillsFormGroup.invalid || this.experienceFormGroup.invalid || this.interviewPreferanceFormGroup.invalid || this.bankDetailsFromGroup.invalid) return
      this.loadingService.showLoading()
      let formObject: any = { 'userQualifications': null, 'userSkills': [ ...this.keySkillsFormGroup.value.keySkillData ], 'userEmployments': [ ...this.experienceFormGroup.value.experienceData ], 'userbankDetails': [ ...this.bankDetailsFromGroup.value.bankDetailsData ], 'userinterviewPreferences': [ ...this.interviewPreferanceFormGroup.value ] }
      Object.keys(formObject).forEach((key: string) => {
        if (formObject[ key ]) {
          let temp = formObject[ key ]
          if (temp?.length >= 1) {
          }
          else {
            formObject[ key ] = null
          }
        }
      });
      if (formObject.userEducation?.length > 0) {
        formObject.userEducation.forEach((educationData: any, index: any) => {
          formObject.userEducation[ index ].activities = formObject.userEducation[ index ].activities.toString()
        })
      }
      if (formObject.userinterviewPreferences?.length > 0) {
        formObject.userinterviewPreferences = formObject.userinterviewPreferences[ 0 ]
      }
      formObject.userDetailID = 0
      formObject.userProfileID = this.loginData.userDetail.userProfileID
      formObject.overalLExperience = 0
      this.interviewerservice.interviewerProfileAdditionalDetails(formObject).subscribe({
        next: (data: any) => {
          this.loadingService.hideLoading()
          let userDetailObject = { ...this.loginData, educations: [ ...formObject.userEducation ] }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          this.loadingService.hideLoading()
          this.router.navigate([ '/interviewer/dashboard' ]);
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
    if (!this.phoneInitialized && this.defaultPhoneCountryCode && e.countryCode !== this.defaultPhoneCountryCode) {
      return;
    }
    if (!this.phoneInitialized && e.countryCode === this.defaultPhoneCountryCode) {
      this.phoneInitialized = true;
    }
    if (!e.validNumber) this.isVerified = '';
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('mobileISDCode')?.setValue(e.countryCode);
    this.selectedCountryDetail = e.countryDetail || null;
    this.isMobileValid = e.validNumber;
    this.isPhoneVerified = false;
    if (this.phoneInitialized || e.countryCode === this.defaultPhoneCountryCode) {
      if (e.countryCode) {
        this.defaultPhoneCountryCode = e.countryCode;
      }
      if (e.number) {
        this.defaultPhoneNumber = e.number;
      }
      if (e.countryDetail?.name?.common) {
        this.selectedCountryNameInput = e.countryDetail.name.common;
      } else if (e.countryName) {
        this.selectedCountryNameInput = e.countryName;
      }
    }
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
    this.RefrenceVerificationArray?.controls[ index ]?.get('mobileNumber')?.setValue(e.number)
    this.RefrenceVerificationArray?.controls[ index ]?.get('mobileISDCode')?.setValue(e.countryCode)
    this.RefrenceVerificationArray?.controls[ index ]?.get('isMobileValid')?.setValue(e.validNumber)
  }
  updateTelValue(e: any) {
    this.selectedCountryName = e?.countryName ?? '';
    this.interviewerFormGroup?.get('phone')?.setValue(e.number)
    this.interviewerFormGroup?.get('phoneISDCode')?.setValue(e.countryCode)
    this.isTelValid = e.validNumber;
  }
  setStates(countryId: any): void {
    this.states = (this.masterData?.states ?? []).filter((s: any) => s.countryID === Number(countryId));
    this.stateOptions = (this.states ?? []).map((s: any) => ({ label: s.stateName, value: s.stateID }))
      .sort((a: any, b: any) => a.label.localeCompare(b.label));
    this.filteredStateOptions = [ ...this.stateOptions ];
    this.cdr.detectChanges();
  }
  setCities(stateId: any): void {
    this.cities = (this.masterData?.cities ?? []).filter((c: any) => c.stateID === stateId).map((city: any) => ({
      label: city.cityName,
      value: city.cityID
    }));
    this.cityOptions = (this.cities ?? [] as any[]).sort((a: any, b: any) => a.label.localeCompare(b.label));
    this.filteredCityOptions = [ ...this.cityOptions ];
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
  get stateOptionsForDropdown(): any[] {
    const countryID = this.interviewerFormGroup?.get('countryID')?.value;
    if (countryID == null || countryID === '') return this.stateOptions ?? [];
    const states = (this.masterData?.states ?? []).filter((s: any) => s.countryID === Number(countryID));
    return states.map((s: any) => ({ label: s.stateName, value: s.stateID }))
      .sort((a: any, b: any) => (a.label || '').localeCompare(b.label || ''));
  }
  get selectedStateOption() {
    const stateID = this.interviewerFormGroup?.get('stateID')?.value;
    const options = this.stateOptionsForDropdown.length ? this.stateOptionsForDropdown : this.stateOptions;
    return options.find((opt: any) => opt.value === stateID) || null;
  }
  get selectedCityOption() {
    const cityID = this.interviewerFormGroup?.get('cityID')?.value;
    return this.cityOptions.find(opt => opt.value === cityID) || null;
  }
  allowedCountries = ALLOWED_COUNTRIES;
  get countryOptions() {
    return (this.masterData?.countries || [])
      .filter((c: any) => this.allowedCountries.includes(c.countryName))
      .sort((a: any, b: any) => a.countryName.localeCompare(b.countryName))
      .map((c: any) => ({ label: c.countryName, value: c.countryID }));
  }
  get selectedCountryOption() {
    const countryID = this.interviewerFormGroup?.get('countryID')?.value;
    return this.countryOptions.find((opt: any) => opt.value === countryID) || null;
  }
  get countryDisabled() {
    return !!this.loginData?.user?.countryID;
  }
  onChangeCountry(): void {
    const controls = this.interviewerFormGroup.controls;
    controls.postalCode.setValue('');
    controls.postalCode.markAsPristine();
    controls.postalCode.markAsUntouched();
    controls.postalCode.updateValueAndValidity();
    const countryId = controls[ 'countryID' ]?.value;
    if (countryId != null) {
      this.updateInterviewerPostalCodeValidators(countryId);
    }
  }
  updateInterviewerPostalCodeValidators(countryId: number): void {
    const postalControl = this.interviewerFormGroup.controls.postalCode;
    postalControl.clearValidators();
    if (countryId === 39) {
      this.isCanada = true;
      postalControl.setValidators([
        Validators.required,
        Validators.pattern(/^[A-Za-z0-9\s\-]{5,10}$/)
      ]);
    } else {
      this.isCanada = false;
      postalControl.setValidators([
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(6),
        Validators.pattern(/^\d+$/)
      ]);
    }
    postalControl.updateValueAndValidity();
  }
  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const selectedCountryId = this.interviewerFormGroup.controls[ 'countryID' ]?.value;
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
    const file = event.target.files[ 0 ];
    if (!file) return;
    const allowedTypes = [ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ];
    const maxSize = 5 * 1024 * 1024;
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
    this.resumeFile = file;
    this.parseResumeAndPopulateForms(file);
  }
  parseResumeAndPopulateForms(file: File) {
    this.isParsing = true;
    this.isFromResumeParse = true;
    this.startParsingAnimation();
    this.candidateService.parseResume(file, '', '', '').subscribe({
      next: (res: any) => {
        this.parserDetails = res;
        this.resumeParsingCompleted = true;
        this.endParsingAnimation();
        this.loadingService.hideLoading();
        this.isParsing = false;
        if (!this.interviewerFormGroup) {
          this.buildFristPageData();
        }
        if (!this.experienceFormGroup) {
          this.buildSecondPageData();
        }
        if (!this.keySkillsFormGroup) {
          this.buildThirdPageData();
        }
        if (!this.educationalQualificationFormGroup) {
          this.buildFristPageData();
        }
        this.setPageOneValuesFromParser(res);
        this.setPageTwoValuesFromParser(res);
        this.setPageThreeValuesFromParser(res);
        this.setEducationValuesFromParser(res);
        this.hideLoadingScreen();
        this.uploadFile(file);
      },
      error: (error: any) => {
        this.endParsingAnimation();
        this.loadingService.hideLoading();
        this.isParsing = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Parsing Failed',
          detail: this.userService.getErrorMassage() || 'Failed to parse resume. You can still upload it manually.',
          life: 5000
        });
        this.uploadFile(file);
      }
    });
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
        if (this.professionalDetailsFormGroup) {
          this.professionalDetailsFormGroup.get('resume')?.setValue(this.uploadedResumeUrl);
        }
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
  setPageOneValuesFromParser(parserDetails: any) {
    if (!this.interviewerFormGroup || !parserDetails) {
      return;
    }
    const p = parserDetails;
    const b = p?.basicDetails || {};
    const countryNameLower = (b.countryName ?? '').toLowerCase().trim();
    let stateNameLower = (b.stateName ?? '').toLowerCase().trim();
    const cityNameLower = (b.cityName ?? '').toLowerCase().trim();
    const indianStateAbbreviations: { [ key: string ]: string } = {
      'ap': 'andhra pradesh',
      'ar': 'arunachal pradesh',
      'as': 'assam',
      'br': 'bihar',
      'ct': 'chhattisgarh',
      'ga': 'goa',
      'gj': 'gujarat',
      'hr': 'haryana',
      'hp': 'himachal pradesh',
      'jk': 'jammu and kashmir',
      'jh': 'jharkhand',
      'ka': 'karnataka',
      'kl': 'kerala',
      'mp': 'madhya pradesh',
      'mh': 'maharashtra',
      'mn': 'manipur',
      'ml': 'meghalaya',
      'mz': 'mizoram',
      'nl': 'nagaland',
      'or': 'odisha',
      'pb': 'punjab',
      'rj': 'rajasthan',
      'sk': 'sikkim',
      'tn': 'tamil nadu',
      'tg': 'telangana',
      'tr': 'tripura',
      'up': 'uttar pradesh',
      'uk': 'uttarakhand',
      'wb': 'west bengal',
      'an': 'andaman and nicobar islands',
      'ch': 'chandigarh',
      'dh': 'dadra and nagar haveli and daman and diu',
      'dl': 'delhi',
      'la': 'ladakh',
      'ld': 'lakshadweep',
      'py': 'puducherry'
    };
    if (stateNameLower && stateNameLower.length === 2 && indianStateAbbreviations[ stateNameLower ]) {
      const expandedStateName = indianStateAbbreviations[ stateNameLower ];
      stateNameLower = expandedStateName;
    }
    const countryID = this.masterData?.countries
      ?.find((c: any) => (c.countryName ?? '').toLowerCase().includes(countryNameLower))
      ?.countryID;
    let stateID: number | null = null;
    if (countryID && stateNameLower) {
      let stateObj = this.masterData?.states
        ?.filter((s: any) => s.countryID === countryID)
        ?.find((s: any) => {
          const masterStateName = (s.stateName ?? '').toLowerCase();
          return masterStateName === stateNameLower ||
            masterStateName.includes(stateNameLower) ||
            stateNameLower.includes(masterStateName);
        });
      if (!stateObj && stateNameLower.length === 2) {
        const statesForCountry = this.masterData?.states?.filter((s: any) => s.countryID === countryID) || [];
      }
      stateID = stateObj?.stateID ?? null;
    }
    let cityID: number | null = null;
    if (stateID) {
      this.setCities(stateID);
      cityID = this.masterData?.cities
        ?.filter((x: any) => x.stateID === stateID)
        ?.find((x: any) => (x.cityName ?? '').toLowerCase().includes(cityNameLower))
        ?.cityID ?? null;
    }
    if (!cityID && cityNameLower) {
      const cityWithoutState = this.masterData?.cities?.find((x: any) =>
        (x.cityName ?? '').toLowerCase() === cityNameLower ||
        (x.cityName ?? '').toLowerCase().includes(cityNameLower) ||
        cityNameLower.includes((x.cityName ?? '').toLowerCase())
      );
      if (cityWithoutState) {
        cityID = cityWithoutState.cityID;
        if (!stateID && cityWithoutState.stateID) {
          stateID = cityWithoutState.stateID;
          const stateFromCity = this.masterData?.states?.find((s: any) => s.stateID === stateID);
          if (stateFromCity) {
            this.setStates(countryID);
            this.setCities(stateID);
          }
        }
      } else {
      }
    }
    if (stateID) {
      const finalState = this.masterData?.states?.find((s: any) => s.stateID === stateID);
    }
    if (cityID) {
      const finalCity = this.masterData?.cities?.find((c: any) => c.cityID === cityID);
    }
    const overallExp = typeof b.overallExperience === 'string'
      ? parseInt(b.overallExperience.match(/\d+/)?.[ 0 ] ?? '0', 10)
      : b.overallExperience ?? 0;
    let mobileNumber = b.Mobile || '';
    let mobileISDCode = '+91';
    if (mobileNumber) {
      if (mobileNumber.startsWith('+')) {
        const parts = mobileNumber.split(/[\s-]/);
        if (parts.length > 1) {
          mobileISDCode = parts[ 0 ];
          mobileNumber = parts.slice(1).join('').replace(/\D/g, '');
        }
      }
    }
    const formValues: any = {
      firstName: b.FirstName || this.interviewerFormGroup.get('firstName')?.value || '',
      lastName: b.LastName || this.interviewerFormGroup.get('lastName')?.value || '',
      overallExperience: overallExp || 0,
      address: b.streetAddress || '',
      postalCode: b.postalCode || '',
    };
    if (countryID) {
      formValues.countryID = countryID;
      this.setStates(countryID);
    }
    if (stateID) {
      formValues.stateID = stateID;
      this.setCities(stateID);
      const stateName = this.masterData?.states?.find((s: any) => s.stateID === stateID)?.stateName;
    }
    if (cityID) {
      formValues.cityID = cityID;
      const cityName = this.masterData?.cities?.find((c: any) => c.cityID === cityID)?.cityName;
    }
    if (mobileNumber) {
      formValues.mobile = mobileNumber;
      formValues.mobileISDCode = mobileISDCode;
    }
    const firstNameControl = this.interviewerFormGroup.get('firstName');
    const lastNameControl = this.interviewerFormGroup.get('lastName');
    const wasFirstNameDisabled = firstNameControl?.disabled;
    const wasLastNameDisabled = lastNameControl?.disabled;
    if (wasFirstNameDisabled) {
      firstNameControl?.enable();
    }
    if (wasLastNameDisabled) {
      lastNameControl?.enable();
    }
    this.interviewerFormGroup.patchValue(formValues);
    if (wasFirstNameDisabled) {
      firstNameControl?.disable();
    }
    if (wasLastNameDisabled) {
      lastNameControl?.disable();
    }
    const formCountryID = this.interviewerFormGroup.get('countryID')?.value;
    const formStateID = this.interviewerFormGroup.get('stateID')?.value;
    const formCityID = this.interviewerFormGroup.get('cityID')?.value;
    if (formStateID) {
      const formState = this.masterData?.states?.find((s: any) => s.stateID === formStateID);
    }
    if (formCityID) {
      const formCity = this.masterData?.cities?.find((c: any) => c.cityID === formCityID);
    }
    if (b.FirstName && firstNameControl) {
      firstNameControl.setValue(b.FirstName);
    }
    if (b.LastName && lastNameControl) {
      lastNameControl.setValue(b.LastName);
    }
    if (mobileNumber && mobileISDCode) {
      this.defaultPhoneCountryCode = mobileISDCode;
      this.defaultPhoneNumber = mobileNumber;
      if (this.masterData?.countries) {
        const country = this.masterData.countries.find((c: any) => {
          const countryCode = c.isdCode ? `+${c.isdCode}` : c.CountryPhoneCode;
          return countryCode === mobileISDCode;
        });
        if (country) {
          this.selectedCountryNameInput = country.countryName || country.label || '';
        }
      }
      setTimeout(() => {
        this.updateMobileValue({
          number: mobileNumber,
          countryCode: mobileISDCode,
          validNumber: true
        });
        this.cdr.detectChanges();
      }, 100);
    }
    this.cdr.detectChanges();
  }
  setPageTwoValuesFromParser(parserDetails: any) {
    if (!this.experienceFormGroup || !parserDetails) {
      return;
    }
    const p = parserDetails;
    const employments = p?.experience || p?.employments || [];
    if (employments.length === 0) {
      return;
    }
    const cityMap = new Map<string, number>();
    const cityPartialMap = new Map<string, number>();
    if (this.masterData?.cities) {
      this.masterData.cities.forEach((c: any) => {
        if (c.cityName && c.cityID) {
          const cityNameLower = c.cityName.toLowerCase().trim();
          cityMap.set(cityNameLower, c.cityID);
          const words = cityNameLower.split(/\s+/);
          words.forEach((word: string) => {
            if (word.length > 2 && !cityPartialMap.has(word)) {
              cityPartialMap.set(word, c.cityID);
            }
          });
        }
      });
    }
    const experienceArray = this.experienceFormArray;
    while (experienceArray.length > 0) {
      experienceArray.removeAt(0);
    }
    const processEmployments = (startIndex: number) => {
      const chunkSize = 5;
      const endIndex = Math.min(startIndex + chunkSize, employments.length);
      for (let i = startIndex; i < endIndex; i++) {
        const emp = employments[ i ];
        const expGroup = this.createExperienceFormGroup();
        let locationID: number | null = null;
        const cityName = emp.city || emp.cityName || '';
        if (cityName) {
          const cityNameLower = cityName.toLowerCase().trim();
          locationID = cityMap.get(cityNameLower) || null;
          if (!locationID) {
            const cityWords = cityNameLower.split(/\s+/);
            for (const word of cityWords) {
              if (word.length > 2) {
                locationID = cityPartialMap.get(word) || null;
                if (locationID) break;
              }
            }
          }
          if (!locationID) {
            const city = this.masterData?.cities?.find((c: any) =>
              c.cityName?.toLowerCase().includes(cityNameLower) ||
              cityNameLower.includes(c.cityName?.toLowerCase())
            );
            if (city) {
              locationID = city.cityID;
            }
          }
        }
        let startDate: Date | null = null;
        let endDate: Date | null = null;
        if (emp.startDate) {
          startDate = new Date(emp.startDate);
        } else if (emp.startDateMonth && emp.startDateYear) {
          const monthNames = [ 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December' ];
          const monthIndex = monthNames.findIndex(m => m.toLowerCase() === emp.startDateMonth.toLowerCase());
          if (monthIndex !== -1) {
            startDate = new Date(emp.startDateYear, monthIndex, 1);
          }
        }
        if (emp.endDate) {
          endDate = new Date(emp.endDate);
        } else if (emp.endDateMonth && emp.endDateYear) {
          const monthNames = [ 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December' ];
          const monthIndex = monthNames.findIndex(m => m.toLowerCase() === emp.endDateMonth.toLowerCase());
          if (monthIndex !== -1) {
            endDate = new Date(emp.endDateYear, monthIndex + 1, 0);
          }
        }
        if (emp.isWorkingCurrently || (!emp.endDate && !emp.endDateMonth && !emp.endDateYear)) {
          expGroup.get('isWorkingCurrently')?.setValue(true);
        }
        const expValues = {
          companyName: emp.companyName || '',
          jobTitle: emp.jobTitle || emp.designation || '',
          locationID: locationID || '',
          startDate: startDate,
          endDate: endDate,
          jobDescription: emp.jobDescription || emp.description || '',
        };
        expGroup.patchValue(expValues);
        experienceArray.push(expGroup);
      }
      if (endIndex < employments.length) {
        requestAnimationFrame(() => {
          processEmployments(endIndex);
        });
      } else {
        if (experienceArray.length === 0) {
          experienceArray.push(this.createExperienceFormGroup());
        }
        requestAnimationFrame(() => {
          this.cdr.detectChanges();
        });
      }
    };
    requestAnimationFrame(() => {
      processEmployments(0);
    });
  }
  setPageThreeValuesFromParser(parserDetails: any) {
    if (!this.keySkillsFormGroup || !parserDetails) {
      return;
    }
    const p = parserDetails;
    const parsedSkills = p.skills || [];
    if (parsedSkills.length === 0) {
      return;
    }
    const skillsArray = this.keySkillsFormArray;
    while (skillsArray.length > 0) {
      skillsArray.removeAt(0);
    }
    this.userSkills = [];
    const processSkills = (startIndex: number) => {
      const chunkSize = 10;
      const endIndex = Math.min(startIndex + chunkSize, parsedSkills.length);
      for (let i = startIndex; i < endIndex; i++) {
        const skillObj = parsedSkills[ i ];
        const skillName = (skillObj.skill || skillObj.skillName || '').trim();
        if (!skillName) {
          continue;
        }
        const skillID = skillObj.skillID || skillObj.id || 0;
        const expStr = skillObj.yearsOfExperience?.toString() ?? '0';
        const [ yPart, mPart ] = expStr.split('.');
        const years = parseInt(yPart, 10) || 0;
        const months = mPart ? parseInt(mPart.charAt(0), 10) : 0;
        const skillFormGroup = this.createKeySkillFormArray();
        skillFormGroup.get('skillID')?.setValue(skillID || 0);
        (skillFormGroup.get('yearsOfExperience') as FormControl<number | null>)?.setValue(years || 0);
        skillFormGroup.get('monthsOfExperience')?.setValue(months || 0);
        skillFormGroup.get('isPrimary')?.setValue(i === 0);
        skillsArray.push(skillFormGroup);
        this.userSkills.push({
          skillID: skillID || 0,
          skillName: skillName,
          years: { label: years.toString(), value: years },
          months: { label: months.toString(), value: months },
          yearsOfExperience: years,
          monthsOfExperience: months,
          primary: i === 0,
        });
      }
      if (endIndex < parsedSkills.length) {
        requestAnimationFrame(() => {
          processSkills(endIndex);
        });
      } else {
        if (skillsArray.length === 0) {
          skillsArray.push(this.createKeySkillFormArray());
          this.userSkills.push({
            skillID: null,
            years: null,
            months: null,
            yearsOfExperience: 0,
            primary: false
          });
        }
        requestAnimationFrame(() => {
          this.cdr.detectChanges();
        });
      }
    };
    requestAnimationFrame(() => {
      processSkills(0);
    });
  }
  setEducationValuesFromParser(parserDetails: any) {
    if (!this.educationalQualificationFormGroup || !parserDetails) {
      return;
    }
    const educationData: any[] = parserDetails?.education || [];
    if (educationData.length === 0) {
      return;
    }
    if (!this.masterData?.degrees || this.masterData.degrees.length === 0) {
      setTimeout(() => {
        this.setEducationValuesFromParser(parserDetails);
      }, 1000);
      return;
    }
    const degreeMap = new Map<string, any>();
    (this.masterData?.degrees || []).forEach((d: any) => {
      const key = (d.degreeName || '').toLowerCase().replace(/['']/g, '').trim();
      if (key) {
        degreeMap.set(key, d);
      }
    });
    const eduArray = this.EducationalQualificationArray;
    if (!eduArray) {
      return;
    }
    while (eduArray.length > 0) {
      eduArray.removeAt(0);
    }
    educationData.forEach((edu: any) => {
      const eduForm = this.createEducationalQualificationArray();
      const parsedDegreeName = (edu?.degree || edu?.degreeName || '').toLowerCase().trim();
      let matchedDegree = degreeMap.get(parsedDegreeName);
      if (!matchedDegree && parsedDegreeName) {
        matchedDegree = this.masterData?.degrees?.find((d: any) => {
          const degreeName = (d.degreeName || '').toLowerCase().replace(/['']/g, '').trim();
          return degreeName.includes(parsedDegreeName) || parsedDegreeName.includes(degreeName);
        });
      }
      let startYearDate: Date | null = null;
      if (edu?.startDate) {
        const match = String(edu.startDate).match(/\d{4}/);
        if (match) {
          startYearDate = new Date(parseInt(match[ 0 ]), 0, 1);
        }
      } else if (edu?.startDateYear) {
        const year = parseInt(String(edu.startDateYear).match(/\d{4}/)?.[ 0 ] || String(edu.startDateYear));
        if (year && year > 1900 && year <= new Date().getFullYear()) {
          startYearDate = new Date(year, 0, 1);
        }
      }
      let endYearDate: Date | null = null;
      if (edu?.endDate) {
        const match = String(edu.endDate).match(/\d{4}/);
        if (match) {
          endYearDate = new Date(parseInt(match[ 0 ]), 0, 1);
        }
      } else if (edu?.endDateYear) {
        const year = parseInt(String(edu.endDateYear).match(/\d{4}/)?.[ 0 ] || String(edu.endDateYear));
        if (year && year > 1900 && year <= new Date().getFullYear()) {
          endYearDate = new Date(year, 0, 1);
        }
      }
      eduForm.patchValue({
        school: edu?.institute || edu?.school || edu?.institution || '',
        degreeID: matchedDegree?.degreeID || null,
        startDateYear: startYearDate,
        endDateYear: endYearDate,
        fieldOfStudy: edu?.fieldOfStudy || edu?.fieldofStudy || '',
        grade: edu?.grade || '',
        activities: edu?.activities || ''
      });
      eduArray.push(eduForm);
    });
  }
  fetchUploadedResume() {
    const userId = this.loginData?.user?.userID;
    if (!userId) return;
    this.interviewerservice.getFreelancerProfile(userId).subscribe({
      next: (res: any) => {
        // If backend returns an existing userProfileID for this freelancer,
        // make sure we hydrate it into loginData so subsequent submits UPDATE
        // the same profile instead of creating a new one.
        const existingProfileId =
          res?.data?.userProfileID ||
          res?.data?.userProfileId ||
          res?.data?.userDetail?.userProfileID ||
          res?.data?.userDetails?.userProfileID;
        if (existingProfileId) {
          if (!this.loginData.userDetail) {
            this.loginData.userDetail = {};
          }
          this.loginData.userDetail.userProfileID = existingProfileId;
          localStorage.setItem('loginData', JSON.stringify(this.loginData));
        }

        if (res && res.data && res.data.resume) {
          this.uploadedResumeUrl = res.data.resume;
          this.resumeFileName = decodeURIComponent(res.data.resume.split('/').pop()?.split('?')[ 0 ] || 'resume');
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
    const file = event.dataTransfer?.files[ 0 ];
    if (file) {
      this.onFileSelected({ target: { files: [ file ] } });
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
    const byteCharacters = atob(base64Image.split(',')[ 1 ]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[ i ] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([ byteArray ], { type: 'image/png' });
    const file: any = new File([ blob ], 'image.png', { type: 'image/png' });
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
    image.src = this.captures[ idx ];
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
    const byteCharacters = atob(base64Image.split(',')[ 1 ]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[ i ] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([ byteArray ], { type: 'image/png' });
    const file: any = new File([ blob ], 'image.png', { type: 'image/png' });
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
    image.src = this.capturesid[ idx ];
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
    const file = event.target?.files[ 0 ];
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
    else if (![ 'image/jpeg', 'image/png', 'image/jpg', 'image/webp' ].includes(mime)) {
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
    this.educationFormSub?.unsubscribe();
    this.closeFaceCamera()
    this.closeIdCamera()
    if (this.loadingScreenTimer) {
      clearInterval(this.loadingScreenTimer);
      this.loadingScreenTimer = null;
    }
  }
  skipVerification() {
    let userDetailObject = { ...this.loginData, userID: this.loginData.user.userID, isKYC: true }
    localStorage.setItem('loginData', JSON.stringify(userDetailObject))
    this.loginData = userDetailObject;
    this.router.navigate([ '/interviewer/dashboard' ])
  }
  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
    }, 100)
  }
  submitSkills() {
    this.keySkillsFormGroup.markAllAsTouched();
    const skillsArray = this.keySkillsFormArray.value;
    const hasSkills = this.userSkills && this.userSkills.some((skill: any) =>
      (skill.skillID && skill.skillID !== 0) || (skill.skillName && skill.skillName.trim() !== '')
    );
    if (!hasSkills) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Skills Required',
        detail: 'Please add at least one skill before proceeding.',
        life: 3000
      });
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
        const totalExperienceInMonths = this.calculateYearsOfExpInMonths(years, months);
        return {
          skillID: skillID,
          userSkillID: skill.userSkillID || 0,
          userProfileID: skill.userProfileID || this.loginData?.userDetail?.userProfileID,
          yearsOfExperience: totalExperienceInMonths,
          monthsOfExperience: months,
          isPrimary: skill.primary || false
        };
      }).filter((skill: any) => {
        return skill.skillID !== null;
      });
    };
    const transformedSkills = transformSkills(this.userSkills);
    while (this.keySkillsFormArray.length > transformedSkills.length) {
      this.keySkillsFormArray.removeAt(this.keySkillsFormArray.length - 1);
    }
    while (this.keySkillsFormArray.length < transformedSkills.length) {
      this.keySkillsFormArray.push(this.createKeySkillFormArray());
    }
    this.keySkillsFormArray.setValue(transformedSkills);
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
    
    this.interviewerservice.interviewerSkillsDetailsSubmit(skillsPayload).subscribe({
      next: (data: any) => {
        // Extract response data (created skills from backend)
        // Response structure: { success: true, data: [...] } or { data: { data: [...] } }
        let createdSkills = [];
        if (data?.data) {
          createdSkills = Array.isArray(data.data) ? data.data : (data.data?.data || []);
        } else if (Array.isArray(data)) {
          createdSkills = data;
        }

        // Update localStorage with created skills (use response data, not original payload)
        const userDetailObject = {
          ...this.loginData,
          userDetail: {
            ...this.loginData.userDetail,
            userSkills: createdSkills.length > 0 ? createdSkills : skillsPayload
          }
        };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        
        // Schedule bot interview using the API response data (contains created skills with userSkillID)
        // Pass both createdSkills and original payload for fallback
        this.scheduleBotInterviewForFreelancer(createdSkills.length > 0 ? createdSkills : skillsPayload);
        
        this.router.navigate([ '/interviewer/dashboard' ]);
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

  scheduleBotInterviewForFreelancer(skillsPayload: any[]): void {
    try {
      const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
      const freelancerUserId = loginData?.userID || loginData?.user?.userID;
      
      if (!freelancerUserId) {
        return;
      }

   
      const skillIDs = skillsPayload
        .filter(skill => skill.skillID && skill.skillID !== null && skill.skillID !== 0)
        .map(skill => skill.skillID)
        .filter((id, index, self) => self.indexOf(id) === index); 

  
      const now = new Date();
      const startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), 0);

      const interviewRequest: FreelancerInterviewCreateRequest = {
        freelancerUserID: freelancerUserId,
        interviewType: 1, 
        scheduledBy: freelancerUserId,
        startTime: startTime,
        skillIDs: skillIDs 
      };

      this.freelancerInterviewService.scheduleBoInterview(interviewRequest).subscribe({
        next: (response: any) => {
          console.log('[scheduleBotInterviewForFreelancer] Bot interview scheduled successfully', response);
        },
        error: (error: any) => {
         
          console.error('[scheduleBotInterviewForFreelancer] Failed to schedule bot interview:', error);
        }
      });
    } catch (error) {
      console.error('[scheduleBotInterviewForFreelancer] Exception:', error);
    }
  }

  submitBankDetails() {
    this.bankDetailsFromGroup.markAllAsTouched()
    if (this.bankDetailsFromGroup.invalid) return
    this.interviewerservice.interviewerBankDetailsSubmit({ ...this.bankDetailsArray.value[ 0 ] }).subscribe({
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
  private hasFormDataChanged(): boolean {
    if (!this.interviewerFormGroup || !this.initialFormValues) {
      return true;
    }
    
    const currentValues = { ...this.interviewerFormGroup.value };
    const initialValues = { ...this.initialFormValues };
    const normalizeValue = (val: any): any => {
      if (val === null || val === undefined) return '';
      if (typeof val === 'string') return val.trim();
      return val;
    };
    const normalizeMobile = (val: string, isd: string) => {
      const normalizedVal = normalizeValue(val);
      if (!normalizedVal) return '';
      const normalizedIsd = normalizeValue(isd);
      if (normalizedIsd && !normalizedVal.startsWith('+')) {
        return `${normalizedIsd}-${normalizedVal}`;
      }
      return normalizedVal;
    };
    
    const currentMobile = normalizeMobile(currentValues.mobile, currentValues.mobileISDCode);
    const initialMobile = normalizeMobile(initialValues.mobile, initialValues.mobileISDCode);
    const fieldsToCompare = [
      'address', 'cityID', 'stateID', 'postalCode', 'overallExperience', 
      'phone', 'phoneISDCode', 'resume'
    ];
    
    for (const field of fieldsToCompare) {
      const current = normalizeValue(currentValues[field]);
      const initial = normalizeValue(initialValues[field]);
      if (current !== initial) {
        return true;
      }
    }
    if (currentMobile !== initialMobile) {
      return true;
    }
    
    return false;
  }
  
  private storeInitialFormValues(): void {
    if (this.interviewerFormGroup) {
      this.initialFormValues = { ...this.interviewerFormGroup.value };
    }
  }

  async submitBasicDetails(): Promise<boolean> {
    return new Promise((resolve, reject) => {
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
      const existingProfileId = this.loginData?.userDetail?.userProfileID;
      if (existingProfileId) {
        formObject.userProfileID = existingProfileId;
        if (!this.hasFormDataChanged()) {
          this.loadingService.hideLoading();
          this.buildSecondPageData();
          resolve(true);
          return;
        }
      }
      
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

      const basicDetails$ = existingProfileId
        ? this.candidateEducationService.putInterviewerbasicDetails(formObject)
        : this.interviewerservice.interviewerBasicDetailsSubmit(formObject);

      basicDetails$.subscribe({
        next: (data: any) => {
          const returnedProfileId = data?.data?.userProfileID;
          if (returnedProfileId) {
            if (!this.loginData.userDetail) {
              this.loginData.userDetail = {};
            }
            this.loginData.userDetail.userProfileID = returnedProfileId;
          }
          const mergedUserDetail = {
            ...(this.loginData.userDetail || {}),
            ...formObject,
            ...(data?.data || {}),
          };
          if (!mergedUserDetail.userProfileID && existingProfileId) {
            mergedUserDetail.userProfileID = existingProfileId;
          }
          let userDetailObject = { ...this.loginData, userDetail: mergedUserDetail }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject

          setTimeout(() => {
            this.storeInitialFormValues();
          }, 100);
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
  submitBasicDetailsInBackground(): void {
    if (this.isVerified == 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number. Data will be saved once verified.',
        life: 5000
      });
      return;
    }
    this.interviewerFormGroup.markAllAsTouched();
    let formObject = { ...this.interviewerFormGroup.value };
    const existingProfileId = this.loginData?.userDetail?.userProfileID;
    
    if (existingProfileId) {
      formObject.userProfileID = existingProfileId;
      if (!this.hasFormDataChanged()) {
        if (!this.experienceFormGroup || !this.keySkillsFormGroup) {
          this.buildSecondPageData();
        }
        this.submitInterviewPreferance();
        return;
      }
    }
    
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

    const basicDetails$ = existingProfileId
      ? this.candidateEducationService.putInterviewerbasicDetails(formObject)
      : this.interviewerservice.interviewerBasicDetailsSubmit(formObject);

    basicDetails$.subscribe({
      next: (data: any) => {
        const returnedProfileId = data?.data?.userProfileID;
        if (returnedProfileId) {
          if (!this.loginData.userDetail) {
            this.loginData.userDetail = {};
          }
          this.loginData.userDetail.userProfileID = returnedProfileId;
        }
        const mergedUserDetail = {
          ...(this.loginData.userDetail || {}),
          ...formObject,
          ...(data?.data || {}),
        };
        if (!mergedUserDetail.userProfileID && existingProfileId) {
          mergedUserDetail.userProfileID = existingProfileId;
        }
        let userDetailObject = { ...this.loginData, userDetail: mergedUserDetail };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        setTimeout(() => {
          this.storeInitialFormValues();
        }, 100);
        if (!this.experienceFormGroup || !this.keySkillsFormGroup) {
          this.buildSecondPageData();
        }
        this.submitInterviewPreferance();
      },
      error: (err: any) => {
        this.toastService.add({
          severity: 'warn',
          summary: 'Save Failed',
          detail: 'Failed to save basic details. You can continue and save later.',
          life: 5000
        });
      }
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
        await lastValueFrom(this.interviewerservice.interviewerBankDetailsSubmit({ ...this.bankDetailsArray.value[ 0 ] }));
      }
      if (this.interviewPreferanceFormGroup.valid) {
        await lastValueFrom(this.interviewerservice.interviewerPreferanceDetailsSubmit({ ...this.interviewPreferanceFormGroup.value }));
        await this.submitEducationDetailsAsync();
      }
      const skillsArray = this.userSkills;
      const hasSkills = skillsArray.some((skill: any) => skill.skillID && skill.skillID !== 0);
      if (hasSkills) {
        const transformSkills = (skills: any) => {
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
        while (this.keySkillsFormArray.length > transformedSkills.length) {
          this.keySkillsFormArray.removeAt(this.keySkillsFormArray.length - 1);
        }
        while (this.keySkillsFormArray.length < transformedSkills.length) {
          this.keySkillsFormArray.push(this.createKeySkillFormArray());
        }
        this.keySkillsFormArray.setValue(transformedSkills);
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
        await lastValueFrom(this.interviewerservice.interviewerSkillsDetailsSubmit(skillsPayload));
      }
      if (this.interviewPreferanceFormGroup.invalid) {
        return;
      }
      if (this.experienceFormArray.valid && this.experienceFormArray.value.length > 0) {
        await lastValueFrom(this.interviewerservice.interviewerEmploymentDetailsSubmit([ ...this.experienceFormArray.value ]));
      }
      const userDetailObject = {
        ...this.loginData,
        userDetail: {
          ...this.loginData.userDetail,
          userSkills: [ ...this.keySkillsFormArray.value ],
          userEmployments: [ ...this.experienceFormArray.value ]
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
        const userDetailObject = {
          ...this.loginData,
          userEmployments: [ ...transformedPayload ]
        };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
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
    if (this.interviewPreferanceFormGroup.invalid) {
      return;
    }
    const userProfileID = this.loginData?.userDetail?.userProfileID;
    if (!userProfileID) {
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
        this.submitEducationDetails();
      },
      error: (err: any) => {
      }
    });
  }
  submitEducationDetails() {
    if (!this.educationalQualificationFormGroup || !this.EducationalQualificationArray) {
      return;
    }
    const formObject: any = [ ...this.educationalQualificationFormGroup.value.educationalArrayData ];
    const validEducationData = formObject
      .filter((data: any) => data.school || data.degreeID)
      .map((data: any) => {
        const educationData: any = {
          userProfileID: this.loginData?.userDetail?.userProfileID || data.userProfileID,
          userEducationID: data.userEducationID || 0,
          school: data.school || '',
          degreeID: data.degreeID?.value || data.degreeID || null,
          fieldOfStudy: data.fieldOfStudy || data.fieldofStudy || '',
          startDate: data.startDateYear || data.startDate || null,
          endDate: data.endDateYear || data.endDate || null,
          startDateMonth: data.startDateMonth || null,
          endDateMonth: data.endDateMonth || null,
          activities: data.activities || '',
          grade: data.grade || '',
          gradingSystemID: data.gradingSystemID || 1
        };
        return educationData;
      });
    if (validEducationData.length === 0) {
      return;
    }
    if (this.hasDuplicateEducationEntriesFromData(validEducationData)) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Education',
        detail: 'You have duplicate education entries (same institute, degree and year). Please remove duplicates before saving.',
        life: 4000
      });
      return;
    }
    const createObject: any[] = [];
    const updateObject: any[] = [];
    validEducationData.forEach((data: any) => {
      if (data.userEducationID == 0 || !data.userEducationID) {
        createObject.push(data);
      } else {
        updateObject.push(data);
      }
    });
    if (updateObject.length > 0) {
      this.candidateEducationService.putInterviewerEducations(updateObject).subscribe({
        next: (data: any) => {
          if (createObject.length > 0) {
            this.candidateEducationService.postInterviewerEducations(createObject).subscribe({
              next: (createData: any) => {
              },
              error: (error: any) => {
                this.toastService.add({
                  severity: 'warn',
                  summary: 'Education Save Warning',
                  detail: 'Some education details could not be saved.',
                  life: 3000
                });
              }
            });
          }
        },
        error: (error: any) => {
          if (createObject.length > 0) {
            this.candidateEducationService.postInterviewerEducations(createObject).subscribe({
              next: (createData: any) => {
              },
              error: (createError: any) => {
                this.toastService.add({
                  severity: 'warn',
                  summary: 'Education Save Warning',
                  detail: 'Education details could not be saved. You can save them later.',
                  life: 3000
                });
              }
            });
          }
        }
      });
    } else if (createObject.length > 0) {
      this.candidateEducationService.postInterviewerEducations(createObject).subscribe({
        next: (data: any) => {
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'warn',
            summary: 'Education Save Warning',
            detail: 'Education details could not be saved. You can save them later.',
            life: 3000
          });
        }
      });
    }
  }
  async submitEducationDetailsAsync(): Promise<void> {
    if (!this.educationalQualificationFormGroup || !this.EducationalQualificationArray) {
      return;
    }
    const formObject: any = [ ...this.educationalQualificationFormGroup.value.educationalArrayData ];
    const validEducationData = formObject
      .filter((data: any) => data.school || data.degreeID)
      .map((data: any) => {
        const educationData: any = {
          userProfileID: this.loginData?.userDetail?.userProfileID || data.userProfileID,
          userEducationID: data.userEducationID || 0,
          school: data.school || '',
          degreeID: data.degreeID?.value || data.degreeID || null,
          fieldOfStudy: data.fieldOfStudy || data.fieldofStudy || '',
          startDate: data.startDateYear || data.startDate || null,
          endDate: data.endDateYear || data.endDate || null,
          startDateMonth: data.startDateMonth || null,
          endDateMonth: data.endDateMonth || null,
          activities: data.activities || '',
          grade: data.grade || '',
          gradingSystemID: data.gradingSystemID || 1
        };
        return educationData;
      });
    if (validEducationData.length === 0) {
      return;
    }
    if (this.hasDuplicateEducationEntriesFromData(validEducationData)) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Education',
        detail: 'You have duplicate education entries (same institute, degree and year). Please remove duplicates before saving.',
        life: 4000
      });
      return;
    }
    const createObject: any[] = [];
    const updateObject: any[] = [];
    validEducationData.forEach((data: any) => {
      if (data.userEducationID == 0 || !data.userEducationID) {
        createObject.push(data);
      } else {
        updateObject.push(data);
      }
    });
    try {
      if (updateObject.length > 0) {
        await lastValueFrom(this.candidateEducationService.putInterviewerEducations(updateObject));
      }
      if (createObject.length > 0) {
        await lastValueFrom(this.candidateEducationService.postInterviewerEducations(createObject));
      }
    } catch (error: any) {
      // Education details could not be saved
    }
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
  twelveDigitValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value as string;
    const regex = /^[2-9]\d{11}$/;
    return value && !regex.test(value) ? { twelveDigits: true } : null;
  }
  fullTimeDateRangeValidator(group: AbstractControl): ValidationErrors | null {
    const emp = group.get('employmentType')?.value;
    const label = typeof emp === 'object' && emp !== null && emp.label != null ? emp.label : (emp ?? '');
    const isFullTime = String(label).toLowerCase().trim() === 'full time';
    if (!isFullTime) return null;
    const startVal = group.get('startDate')?.value;
    const endVal = group.get('endDate')?.value;
    if (startVal == null || endVal == null) return null;
    const start = new Date(startVal);
    const end = new Date(endVal);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
    const sameDay = start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate();
    return sameDay ? { fullTimeSameDate: true } : null;
  }
  duplicateFullTimeDatesValidator(parent: AbstractControl): ValidationErrors | null {
    const array = parent.get('experienceData') as FormArray | null;
    if (!array || !array.controls.length) return null;
    const dateKey = (g: AbstractControl) => {
      const emp = g.get('employmentType')?.value;
      const label = typeof emp === 'object' && emp !== null && emp.label != null ? emp.label : (emp ?? '');
      if (String(label).toLowerCase().trim() !== 'full time') return null;
      const s = g.get('startDate')?.value;
      const e = g.get('endDate')?.value;
      if (s == null || e == null) return null;
      const start = new Date(s);
      const end = new Date(e);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
      return `${start.getTime()}_${end.getTime()}`;
    };
    const keyToIndices: Record<string, number[]> = {};
    array.controls.forEach((g, i) => {
      const k = dateKey(g);
      if (k != null) {
        if (!keyToIndices[k]) keyToIndices[k] = [];
        keyToIndices[k].push(i);
      }
    });
    let hasDuplicates = false;
    array.controls.forEach((g, i) => {
      const err = (g as FormGroup).errors;
      const k = dateKey(g);
      const isDuplicate = k != null && keyToIndices[k] && keyToIndices[k].length > 1 && keyToIndices[k].includes(i);
      if (isDuplicate) hasDuplicates = true;
      if (isDuplicate) {
        (g as FormGroup).setErrors({ ...err, duplicateFullTimeDates: true });
      } else if (err && (err as Record<string, unknown>)['duplicateFullTimeDates']) {
        const { duplicateFullTimeDates: _, ...rest } = err as Record<string, unknown>;
        (g as FormGroup).setErrors(Object.keys(rest).length ? rest : null);
      }
    });
    return hasDuplicates ? { duplicateFullTimeDates: true } : null;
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
    if (changes[ 'options' ]) {
      this.filteredStateOptions = [ ...this.stateOptions ];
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
    if (!event) {
      this.userSkills[ i ].skillID = null;
      this.syncUserSkillsToFormArray();
      return;
    }
    const selectedSkillName = event?.skillName || event?.label || '';
    const selectedSkillID = event?.skillID || event?.value || null;
    const isDuplicate = this.userSkills.some((skill: any, index: number) => {
      if (index === i) return false;
      const skillName = skill.skillName || skill.skillID?.skillName || skill.skillID?.label || '';
      return skillName?.toLowerCase() === selectedSkillName?.toLowerCase();
    });
    if (isDuplicate) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skill',
        detail: `Skill "${selectedSkillName}" is already added. Please select a different skill.`,
        life: 3000
      });
      return;
    }
    const currentYears = this.userSkills[ i ].years;
    const currentMonths = this.userSkills[ i ].months;
    const currentPrimary = this.userSkills[ i ].primary;
    this.userSkills[ i ] = {
      ...this.userSkills[ i ],
      skillID: selectedSkillID || 0,
      skillName: selectedSkillName,
      years: currentYears,
      months: currentMonths,
      primary: currentPrimary
    };
    this.userSkills = [ ...this.userSkills ];
    this.cdr.detectChanges();
    this.syncUserSkillsToFormArray();
  }
  onYearsChange(event: any, i: number) {
    const value = event?.value ?? event;
    const label = event?.label ?? value?.toString();
    this.userSkills[ i ].years = { label, value };
    this.userSkills[ i ].yearsOfExperience = this.calculateYearsOfExpInMonths(
      this.userSkills[ i ].years?.value,
      this.userSkills[ i ].months?.value
    );
    this.syncUserSkillsToFormArray();
  }
  onMonthsChange(event: any, i: number) {
    const value = event?.value ?? event;
    const label = event?.label ?? value?.toString();
    this.userSkills[ i ].months = { label, value };
    this.userSkills[ i ].yearsOfExperience = this.calculateYearsOfExpInMonths(
      this.userSkills[ i ].years?.value,
      this.userSkills[ i ].months?.value
    );
    this.syncUserSkillsToFormArray();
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
    const numValue = num === 0 ? null : num;
    this.userSkills[ i ].years = numValue !== null ? { label: numValue.toString(), value: numValue } : null;
    this.userSkills[ i ].yearsOfExperience = this.calculateYearsOfExpInMonths(
      this.userSkills[ i ].years?.value ?? 0,
      this.userSkills[ i ].months?.value ?? 0
    );
    this.syncUserSkillsToFormArray();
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
    const numValue = num === 0 ? null : num;
    this.userSkills[ i ].months = numValue !== null ? { label: numValue.toString(), value: numValue } : null;
    this.userSkills[ i ].yearsOfExperience = this.calculateYearsOfExpInMonths(
      this.userSkills[ i ].years?.value ?? 0,
      this.userSkills[ i ].months?.value ?? 0
    );
    this.syncUserSkillsToFormArray();
  }
  limitDigits(event: any, maxLength: number) {
    if (event.target.value.length > maxLength) {
      event.target.value = event.target.value.slice(0, maxLength);
    }
  }
  calculateYearsOfExpInMonths(years: number = 0, months: number = 0): number {
    return (years * 12) + months;
  }
  addSkills() {
    let skills: any = [];
    const index = this.userSkills.findIndex(
      (skill: any) =>
        skill.skillID === this.interviewerFormGroup.controls.userSkills.value
    );
    if (index !== -1) {
      this.userSkills[ index ].yearsOfExperience =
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
    }
  }
  createxperienceFormArray() {
    const defaultCountry = this.getCountriesForExperience()[ 0 ]?.countryID ?? '';
    const defaultState = (this.masterData?.states ?? []).find(
      (s: { stateID: number; countryID: number; stateName: string; stateCode: string }) => s.countryID === defaultCountry
    )?.stateID ?? '';
    const defaultCity = (this.masterData?.cities ?? []).find(
      (c: { cityID: number; stateID: number; cityName: string }) => c.stateID === defaultState
    )?.cityID ?? '';
    const defaultEmploymentType = this.employmentType[ 0 ] || null;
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
  private onChange: any = () => { };
  private onTouched: any = () => { };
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
        let skillIDValue = skill.skillID;
        if (typeof skill.skillID === 'object' && skill.skillID !== null) {
          skillIDValue = skill.skillID.skillID || skill.skillID.value || 0;
        } else if (typeof skill.skillID === 'number') {
          skillIDValue = skill.skillID;
        } else {
          skillIDValue = 0;
        }
        const years = skill.years?.value || 0;
        const months = skill.months?.value || 0;
        const totalExperienceInMonths = this.calculateYearsOfExpInMonths(years, months);
        this.keySkillsFormArray.push(new FormGroup({
          skillID: new FormControl(skillIDValue),
          userSkillID: new FormControl(skill.userSkillID || 0),
          userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
          yearsOfExperience: new FormControl(totalExperienceInMonths),
          monthsOfExperience: new FormControl(months),
          isPrimary: new FormControl(skill.primary || false),
        }));
      });
    }
    try {
      await this.submitBasicDetails();
    } catch (error) {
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
      const transformSkills = (skills: any) => {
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
          if (skillID === 0 && !skill.skillName) {
            skillID = null;
          }
          const totalExperienceInMonths = this.calculateYearsOfExpInMonths(years, months);
          return {
            skillID: skillID,
            userSkillID: skill.userSkillID || 0,
            userProfileID: skill.userProfileID || this.loginData?.userDetail?.userProfileID,
            yearsOfExperience: totalExperienceInMonths,
            monthsOfExperience: months,
            isPrimary: skill.primary || false
          };
        }).filter((skill: any) => {
          return skill.skillID !== null;
        });
      };
      const skillsArray = this.userSkills;
      const hasSkills = skillsArray.some((skill: any) =>
        (skill.skillID && skill.skillID !== 0) || (skill.skillName && skill.skillName.trim() !== '')
      );
      if (hasSkills) {
        const transformedSkills = transformSkills(this.userSkills);
        while (this.keySkillsFormArray.length > transformedSkills.length) {
          this.keySkillsFormArray.removeAt(this.keySkillsFormArray.length - 1);
        }
        while (this.keySkillsFormArray.length < transformedSkills.length) {
          this.keySkillsFormArray.push(this.createKeySkillFormArray());
        }
        this.keySkillsFormArray.setValue(transformedSkills);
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
        await lastValueFrom(this.interviewerservice.interviewerSkillsDetailsSubmit(skillsPayload));
      }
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
      await this.submitEducationDetailsAsync();
      if (hasSkills) {
        await lastValueFrom(this.interviewerservice.interviewerSkillsDetailsSubmit([ ...this.keySkillsFormArray.value ]));
      }
      this.router.navigate([ '/interviewer/dashboard' ]);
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
    const endDateControl = exp.get('endDate');
    if (isWorking) {
      endDateControl?.disable();
      endDateControl?.setValue(null);
    } else {
      endDateControl?.enable();
    }
    exp.updateValueAndValidity();
    this.experienceFormGroup?.updateValueAndValidity();
  }
  onNextOrSubmit() {
    if (this.activeSection === 1) {
      if (this.interviewerFormGroup.invalid || this.interviewPreferanceFormGroup.invalid) {
        this.interviewerFormGroup.markAllAsTouched();
        this.interviewPreferanceFormGroup.markAllAsTouched();
        this.toastService.add({
          severity: 'warn',
          summary: 'Validation Error',
          detail: 'Please fill in all required fields before proceeding.',
          life: 3000
        });
        return;
      }
      if (this.isVerified == 'notverified') {
        this.toastService.add({
          severity: 'error',
          summary: 'Verification Required',
          detail: 'Please verify your Mobile number before proceeding further.',
          life: 3000
        });
        return;
      }
      const hourlyRate = this.interviewPreferanceFormGroup?.get('hourlyRate')?.value;
      if (hourlyRate && hourlyRate > 250) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Invalid Rate',
          detail: 'Hourly rate must be 250 or less.',
          life: 3000
        });
        return;
      }
      this.submitted = true;
      this.activeSection = 2;
      this.submitted = false;
      if (!this.experienceFormGroup || !this.keySkillsFormGroup) {
        requestAnimationFrame(() => {
          this.buildSecondPageData();
        });
      }
      setTimeout(() => {
        this.submitBasicDetailsInBackground();
      }, 0);
    } else if (this.activeSection === 2) {
      if (this.experienceFormGroup.invalid) {
        this.experienceFormGroup.markAllAsTouched();
        this.toastService.add({
          severity: 'warn',
          summary: 'Validation Error',
          detail: 'Please fill in all required fields before proceeding.',
          life: 3000
        });
        return;
      }
      requestAnimationFrame(() => {
        this.onNext();
        requestAnimationFrame(() => {
          setTimeout(() => {
            this.submitEmployments();
          }, 0);
        });
      });
    } else if (this.activeSection === 3) {
      const hasSkills = this.userSkills && this.userSkills.some((skill: any) =>
        (skill.skillID && skill.skillID !== 0) || (skill.skillName && skill.skillName.trim() !== '')
      );
      if (!hasSkills) {
        this.keySkillsFormGroup.markAllAsTouched();
        this.toastService.add({
          severity: 'warn',
          summary: 'Skills Required',
          detail: 'Please add at least one skill before proceeding.',
          life: 3000
        });
        return;
      }
      if (this.hasDuplicateSkills()) {
        return;
      }
      this.submitSkills();
    }
  }
  syncUserSkillsToFormArray() {
    while (this.keySkillsFormArray.length > 0) {
      this.keySkillsFormArray.removeAt(0);
    }
    this.userSkills.forEach((skill, index) => {
      let yearsValue = 0;
      let monthsValue = 0;
      if (skill.years) {
        if (typeof skill.years === 'object' && skill.years.value !== undefined) {
          yearsValue = skill.years.value;
        } else if (typeof skill.years === 'number') {
          yearsValue = skill.years;
        } else if (typeof skill.years === 'string') {
          yearsValue = parseInt(skill.years) || 0;
        }
      }
      if (skill.months) {
        if (typeof skill.months === 'object' && skill.months.value !== undefined) {
          monthsValue = skill.months.value;
        } else if (typeof skill.months === 'number') {
          monthsValue = skill.months;
        } else if (typeof skill.months === 'string') {
          monthsValue = parseInt(skill.months) || 0;
        }
      }
      if (yearsValue === 0 && skill.yearsOfExperience !== undefined) {
        yearsValue = typeof skill.yearsOfExperience === 'number' ? skill.yearsOfExperience : parseInt(skill.yearsOfExperience) || 0;
      }
      if (monthsValue === 0 && skill.monthsOfExperience !== undefined) {
        monthsValue = typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : parseInt(skill.monthsOfExperience) || 0;
      }
      let skillIDValue = skill.skillID;
      if (typeof skill.skillID === 'object' && skill.skillID !== null) {
        skillIDValue = skill.skillID.skillID || skill.skillID.value || 0;
      } else if (typeof skill.skillID === 'number') {
        skillIDValue = skill.skillID;
      } else {
        skillIDValue = 0;
      }
      this.keySkillsFormArray.push(new FormGroup({
        skillID: new FormControl(skillIDValue, Validators.required),
        userSkillID: new FormControl(skill.userSkillID || 0),
        userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID || 0),
        yearsOfExperience: new FormControl(yearsValue, Validators.required),
        monthsOfExperience: new FormControl(monthsValue),
        isPrimary: new FormControl(skill.primary || false),
      }));
    });
    this.keySkillsFormArray.markAllAsTouched();
  }
  onPrimaryChange(i: number) {
    this.syncUserSkillsToFormArray();
  }
  private hasDuplicateSkills(): boolean {
    const skillNames = this.userSkills
      .filter((skill: any) => skill.skillID && skill.skillID !== 0)
      .map((skill: any) => {
        const skillName = skill.skillName || skill.skillID?.label || skill.skillID?.skillName || '';
        return skillName?.toLowerCase();
      })
      .filter(name => name);
    const uniqueSkillNames = new Set(skillNames);
    const hasDuplicates = skillNames.length !== uniqueSkillNames.size;
    if (hasDuplicates) {
      const duplicateSkills = this.getDuplicateSkillNames();
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skills Detected',
        detail: `Duplicate skills found: ${duplicateSkills.join(', ')}. Please remove duplicates before proceeding.`,
        life: 5000
      });
    }
    return hasDuplicates;
  }
  private getDuplicateSkillNames(): string[] {
    const skillNameCounts = new Map<string, number>();
    this.userSkills
      .filter((skill: any) => skill.skillID)
      .forEach((skill: any) => {
        const skillName = skill.skillID?.label || skill.skillID?.skillName || skill.skillName;
        if (skillName) {
          const normalizedName = skillName.toLowerCase();
          skillNameCounts.set(normalizedName, (skillNameCounts.get(normalizedName) || 0) + 1);
        }
      });
    return Array.from(skillNameCounts.entries())
      .filter(([ name, count ]) => count > 1)
      .map(([ name ]) => name);
  }
  isCurrentSectionValid(): boolean {
    switch (this.activeSection) {
      case 1:
        const basicFormsValid = !(this.interviewerFormGroup?.invalid || this.interviewPreferanceFormGroup?.invalid);
        const hourlyRateValid = this.interviewPreferanceFormGroup?.get('hourlyRate')?.value <= 250;
        return basicFormsValid && hourlyRateValid;
      case 2:
        return !this.experienceFormGroup?.invalid;
      case 3:
        const hasSkills = this.userSkills && this.userSkills.some((skill: any) =>
          (skill.skillID && skill.skillID !== 0) || (skill.skillName && skill.skillName.trim() !== '')
        );
        const noDuplicates = !this.hasDuplicateSkills();
        return hasSkills && noDuplicates;
      default:
        return true;
    }
  }
  onHourlyRateInput(event: any): void {
    const input = event.target;
    let value = input.value;
    value = value.replace(/\D/g, '');
    if (value.length > 3) {
      value = value.substring(0, 3);
    }
    const numValue = Number(value);
    input.value = numValue;
    this.interviewPreferanceFormGroup.get('hourlyRate')?.setValue(numValue);
  }
  onOtpDialogClose(verified: boolean) {
    this.otpDialogVisible = false;
    if (verified) {
      this.otpVerified = true;
      if (this.interviewerFormGroup.invalid || this.interviewPreferanceFormGroup.invalid) {
        this.interviewerFormGroup.markAllAsTouched();
        this.interviewPreferanceFormGroup.markAllAsTouched();
        this.toastService.add({
          severity: 'warn',
          summary: 'Validation Error',
          detail: 'Please fill in all required fields before proceeding.',
          life: 3000
        });
        return;
      }
      const hourlyRate = this.interviewPreferanceFormGroup?.get('hourlyRate')?.value;
      if (hourlyRate && hourlyRate > 250) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Invalid Rate',
          detail: 'Hourly rate must be 250 or less.',
          life: 3000
        });
        return;
      }
      this.onNext();
      setTimeout(() => {
        this.submitBasicDetailsInBackground();
      }, 0);
    }
  }
  async onOtpModalClosed(event: boolean) {
  }
  ngAfterViewChecked() {
  }
  private refreshMasterDataSkills(): void {
    this.commonService.getMasterData().subscribe({
      next: (masterData) => {
        this.masterData = masterData;
        this.store.dispatch(loadMasterDataAction({ masterData }));
      },
      error: (error) => {
      }
    });
  }
  private ensureFormArrayInitialized(): void {
    if (!this.keySkillsFormGroup) {
      return;
    }
    const formArray = this.keySkillsFormGroup.controls.keySkillData as FormArray;
    if (!formArray) {
      return;
    }
    while (formArray.length < this.userSkills.length) {
      formArray.push(this.createKeySkillFormArray());
    }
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
    this.cdr.detectChanges();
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
    this.cdr.detectChanges();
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
        this.cdr.detectChanges();
      }
    }, 50);
    setTimeout(() => {
      if (newStep) {
        newStep.status = 'settled';
        newStep.position = 'pos3';
        newStep.settled = true;
        newStep.checkmarkFilled = true;
        this.cdr.detectChanges();
      }
    }, 1200);
    setTimeout(() => {
      if (this.visibleParsingSteps.length > 3) {
        const pos1Row = this.visibleParsingSteps[ 0 ];
        if (pos1Row && pos1Row.position === 'pos1') {
          if (pos1Row.text === 'Finalizing your profile') {
            pos1Row.status = 'fading-out';
            this.cdr.detectChanges();
            setTimeout(() => {
              if (this.visibleParsingSteps.length > 3) {
                this.visibleParsingSteps.shift();
                this.cdr.detectChanges();
              }
              if (!this.showLoadingScreen) {
                this.showLoadingScreen = true;
                this.loadingScreenProgress = 0;
                this.cdr.detectChanges();
                this.loadingScreenTimer = setInterval(() => {
                  this.loadingScreenProgress += Math.random() * 15;
                  if (this.loadingScreenProgress >= 100) {
                    this.loadingScreenProgress = 100;
                  }
                  this.cdr.detectChanges();
                }, 200);
              } else {
              }
            }, 600);
          } else {
            pos1Row.status = 'fading-out';
            setTimeout(() => {
              if (this.visibleParsingSteps.length > 3) {
                this.visibleParsingSteps.shift();
                this.cdr.detectChanges();
              }
            }, 600);
          }
        }
      }
    }, 1250);
    setTimeout(() => {
      if (!this.resumeParsingCompleted) {
        this.currentParsingStep++;
        this.animateNextStep();
      }
    }, 2000);
  }
  private completeAllSteps(): void {
    this.visibleParsingSteps.forEach(step => {
      step.status = 'settled';
      step.settled = true;
      step.checkmarkFilled = true;
    });
    this.cdr.detectChanges();
    const finalizingStep = this.visibleParsingSteps.find(step => step.text === 'Finalizing your profile');
    if (finalizingStep) {
      finalizingStep.position = 'pos1';
      finalizingStep.status = 'fading-out';
      this.cdr.detectChanges();
      setTimeout(() => {
        this.visibleParsingSteps = [];
        this.cdr.detectChanges();
        if (!this.showLoadingScreen) {
          this.showLoadingScreen = true;
          this.loadingScreenProgress = 0;
          this.cdr.detectChanges();
          this.loadingScreenTimer = setInterval(() => {
            this.loadingScreenProgress += Math.random() * 15;
            if (this.loadingScreenProgress >= 100) {
              this.loadingScreenProgress = 100;
            }
            this.cdr.detectChanges();
          }, 200);
        }
        setTimeout(() => {
          this.resumeParsingCompleted = true;
          this.endParsingAnimation();
        }, 100);
      }, 600);
    } else {
      setTimeout(() => {
        this.resumeParsingCompleted = true;
        this.endParsingAnimation();
      }, 1000);
    }
  }
  endParsingAnimation(): void {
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
      this.cdr.detectChanges();
    }, 100);
  }
  hideLoadingScreen(): void {
    if (this.loadingScreenTimer) {
      clearInterval(this.loadingScreenTimer);
      this.loadingScreenTimer = null;
    }
    this.loadingScreenProgress = 100;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.showLoadingScreen = false;
      this.loadingScreenProgress = 0;
      this.cdr.detectChanges();
    }, 300);
  }
}