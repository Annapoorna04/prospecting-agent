import { Component, ElementRef, HostListener, Inject, OnInit, PLATFORM_ID, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { MenuItem, MessageService, PrimeNGConfig } from 'primeng/api';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { IAppState } from '../../../core/store/core.state';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { ICity, IMasterData, ISkill, IState } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { Menu } from 'primeng/menu';
import { QuillEditorComponent } from 'ngx-quill';
import { InterviewerService } from '../interviewer.service';
import { isPlatformBrowser } from '@angular/common';
import { Subscription, debounceTime, lastValueFrom } from 'rxjs';
import { CompanyService } from '../../company/services/company.service';
import { IInterviewType } from '../../company/job-post/models/post-job.model';
import { PaymentService } from '../../company/services/payment.service';
import { NewSkillUtilService } from '../../../shared/new-skill-util.service';
import { ToastrService } from 'ngx-toastr';
import { DomSanitizer } from '@angular/platform-browser';
import { FileUploadModule } from 'primeng/fileupload';
import { HttpClient } from '@angular/common/http';
import { SafeResourceUrl } from '@angular/platform-browser';


@Component({
  selector: 'hb-interviewer-details',
  templateUrl: './interviewer-details.component.html',
  styleUrl: './interviewer-details.component.scss',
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
  ]
})
export class InterviewerDetailsComponent implements OnInit {

  isVerified: string = ''
  @ViewChild('mymenu') mymenu!: Menu;
  @ViewChild('imageUpload') imageUpload!: ElementRef<HTMLInputElement>;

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



  masterData: IMasterData = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();
  items: MenuItem[] | undefined;
  todayDate = new Date()
  interviewerFormGroup: any
  professionalDetailsFormGroup: any
  keySkillsFormGroup: any
  experienceFormGroup: any
  ProjectFormGroup: any
  bankDetailsFromGroup: any
  interviewPreferanceFormGroup: any;
  verificationFromGroup: any

  faceProgressBar = 60
  idProgressBar = 60
  maskValue: any = ''
  isMobileValid = false
  isTelValid = false
  loginData: any
  states?: IState[] = [];
  cities?: ICity[] = [];
  filter = true
  activeSection = 1
  routeData: any
  transactionStatus: any
  paymentId: any;
  allowForIDVerification: any;

  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ]

  languages: any[] = []

  employmentType: any[] = [
    { name: 'Part Time', value: 'Part Time' },
    { name: 'Full Time', value: 'Full Time' },
    { name: 'Skill Rental', value: 'Skill Rental' }
  ]

  DegreeType: any[] = [
    { name: 'Bachelor', value: 'Bachelor' },
    { name: 'Masters', value: 'Masters' },
    { name: 'PHD', value: 'PHD' },
    { name: 'Diploma', value: 'Diploma' }
  ]
  currencyList: any[] = [
    { name: '$ Dollar', symbol: '$', value: "1" },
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
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;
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


  constructor(private userService: UserService,
    private commonService: CommonService,
    private interviewerservice: InterviewerService,
    private is: InterviewerService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private primengConfig: PrimeNGConfig,
    private companyService: CompanyService,
    private router: Router,
    private route: ActivatedRoute,
    private paymentService: PaymentService,
    private newSkillUtilService: NewSkillUtilService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private toast: ToastrService,
    private sanitizer: DomSanitizer,
    private store: Store<IAppState>) {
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
  selectedCountry: any
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForinterviewPreferance: any[] = []

  ngOnInit() {

    if (isPlatformBrowser(this.platformId)) {
      this.registrationRoute = this.router.url.startsWith('/interviewer/registration') ? true : false


      this.subscription = this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.registrationRoute = this.router.url.startsWith('/interviewer/registration') ? true : false

        }
      });

    }


    this.primengConfig.ripple = true;
    this.loginData = this.userService.getLoginData()

    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
      this.languages = this.masterData.languages
      this.industry = masterData.industries
      this.interviewTypes = masterData.interviewTypes.filter(
        x => x.interviewTypeName.toLowerCase() !== 'bot' && x.interviewTypeName.toLowerCase() !== 'coding test'
      );

      this.masterData.cities.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) => {
          return stateData.stateID == cityData.stateID
        })
        let counterTemp: any = this.masterData.countries.filter((countryData: any) => {
          return countryData.countryID == stateTemp[0].countryID
        })
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, id: cityData.cityID, city: cityData.cityName })
      })
    });
    this.generateYears()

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
      // if (!this.routeData?.payment_status) {
      //   alert("We are now proceeding to payment . Please make sure you have stable internet connection.")
      // }
    })

    this.route.params.subscribe((params: any) => {


      if (params?.id) {
        this.activeSection = params.id
        if (this.activeSection == 1) {
          this.buildFristPageData();

          if (!!this.loginData?.user?.mobile) {
            const mblno = this.loginData?.user?.mobile?.split("-")[1];
            const isdcode = this.loginData?.user?.mobile?.split("-")[0].slice(1);
            this.selectedCountry = isdcode;
            this.interviewerFormGroup?.controls?.additionalDetails?.patchValue({ phoneNumber: mblno, phoneISDCode: isdcode });
          }
        }
        else if (this.activeSection == 2) {
          this.buildSecondPageData()
        }
        else {
          this.buildThirdPageData()
        }
      }
    })

    if (this.editorComponent?.quillEditor) {
      this.editorComponent.quillEditor.format('color', '#000000');
    }
    this.obs = this.interviewerFormGroup?.controls['address']?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });
    this.commonService.getservicechargeforinterview().subscribe({
      next: (res: any) => {
        this.serviceCharge = Math.floor(res.data);
      }, error: (err: Error) => {

      }
    })
    this.fetchUploadedResume();

  }

  currentSelectedLocation: any

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data

    this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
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
          if (selectedCountry[0].countryID != this.loginData?.user.countryID) {

            let originalCountry = countryListTemp.filter((daat: any) => {
              return daat.countryID == this.loginData?.user.countryID
            })
            this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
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
            selectedCountry[0].countryID = this.loginData?.user.countryID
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

  async serachLocations(data: any) {
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data?.replace(/,/g, '%2c').replace(/ /g, '%20')))
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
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
    this.interviewerFormGroup = new FormGroup({

      userID: new FormControl(this.loginData?.user.userID),
      phone: new FormControl(''),
      userProfileID: new FormControl(0),
      detailID: new FormControl(0),
      address: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      cityID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      stateID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      postalCode: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5), Validators.maxLength(10)] }),
      email: new FormControl(this.loginData?.user?.email),
      countryID: new FormControl(this.loginData?.user.countryID),
      overallExperience: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      mobile: new FormControl(this.loginData?.user.mobile.startsWith('+') ? this.loginData?.user.mobile.split('-')[1] : this.loginData?.user.mobile, { nonNullable: true, validators: [Validators.required] }),
      phoneISDCode: new FormControl(''),
      mobileISDCode: new FormControl('')

    })
    this.setStates(this.interviewerFormGroup.value.countryID)
    this.masterData?.countries?.forEach((e: any) => {
      if (e.countryID == this.loginData?.user.countryID) {
        this.selectedCountry = e.isdCode
        if (e.countryName == "Canada") {
          this.isCanada = true
        }
      }
    })
    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      dateOfBirth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      language: new FormControl([], { nonNullable: true, validators: [Validators.required] }),
      resume: new FormControl('', { nonNullable: true, validators: [Validators.required] }),

    })
    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////
  }

  verifyExperience(e: any, formGrading?: any, index?: any) {

    if (e.target.value.endsWith('.0')) {
      this.interviewerFormGroup.get('overallExperience')?.setValue(e.target.value.split('.')[0])
    }
    else if (e.target.value.split('.')[1]?.endsWith('0')) {
      this.interviewerFormGroup.get('overallExperience')?.setValue(Number(e.target.value).toFixed(1))
    }
  }



  /////////////second page group list //////////////////////////////////////////////////
  buildSecondPageData() {
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: this.loginData?.userDetail?.overallExperience > 0 ? new FormArray([this.createKeySkillFormArray()]) : new FormArray([])
    })
    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([this.createxperienceFormArray()])
    })
    ///////////////////////////////////////////// Employment Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Bank Detail Form Group  //////////////////////////////////////////////////////////
    this.bankDetailsFromGroup = new FormGroup({
      bankDetailsData: new FormArray([])
    })
    ///////////////////////////////////////////// Bank Detail Form Group  //////////////////////////////////////////////////////////

    /////////////////////////////////////////////Job preferance Form Group  //////////////////////////////////////////////////////////
    this.interviewPreferanceFormGroup = new FormGroup({
      interviewPreferanceData: new FormArray([])
    })

    this.experienceFormArray.controls.forEach((data, index) => {
      if (this.experienceFormArray.controls[index].get('isWorkingCurrently')) {
        this.experienceFormArray.controls[index].get('endDate')?.disable()
        this.experienceFormArray.controls[index].get('endDate')?.setValue(null)
        this.experienceFormArray.controls[index].get('noticePeriod')?.enable()
      } else {
        this.experienceFormArray.controls[index].get('endDate')?.enable()
        this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
        this.experienceFormArray.controls[index].get('noticePeriod')?.disable()
      }
    })

    this.addInterviewPreference();
    /////////////////////////////////////////////Job preferance Form Group  //////////////////////////////////////////////////////////
  }


  buildThirdPageData() {
    this.verificationFromGroup = new FormGroup({
      kycDetailID: new FormControl(0),
      status: new FormControl('pending'),
      documentType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      documentNumber: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^(?!.*--)[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9]){4,29}$/)] }),
      photo: new FormControl(null, { nonNullable: true, validators: [Validators.required] }),
      document: new FormControl(null, { nonNullable: true, validators: [Validators.required] }),
      userProfileID: new FormControl(this.loginData.userDetail.userProfileID),
    })
    this.RefrenceVerificationFromGroup = new FormGroup({
      refrenceVerificationData: new FormArray([])
    })
    /////////////////////////////////////////// Refrence Verification /////////////////////////////// 
  }

  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }

  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      userSkillID: new FormControl(0),
      userProfileID: new FormControl(this.loginData.userDetail.userProfileID),
      yearsOfExperience: new FormControl(null, { nonNullable: true, validators: [Validators.required] }),
      monthsOfExperience: new FormControl(0),
      isPrimary: new FormControl(true),
    })
  }

  addKeySkill() {
    this.keySkillsFormArray.push(this.createKeySkillFormArray())
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
  }

  get experienceFormArray() {
    return this.experienceFormGroup.get('experienceData') as FormArray
  }

  createxperienceFormArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData.userDetail.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userEmploymentID: new FormControl(0),
      companyName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      industryID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      jobDescription: new FormControl(''),
      cityID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      endDate: new FormControl(''),
      jobTitle: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      employmentType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      isWorkingCurrently: new FormControl(true),
      noticePeriod: new FormControl(''),
      media: new FormControl(''),
    })
  }

  addexperience() {
    this.experienceFormArray.push(this.createxperienceFormArray())
    this.experienceFormArray.controls[this.experienceFormArray.value.length - 1].get('endDate')?.disable()
  }

  experienceWorkingToggled(event: any, index: any) {

    if (event.checked) {
      this.experienceFormArray.controls[index].get('endDate')?.disable()
      this.experienceFormArray.controls[index].get('endDate')?.setValue(null)
      this.experienceFormArray.controls[index].get('noticePeriod')?.enable()
    } else {
      this.experienceFormArray.controls[index].get('endDate')?.enable()
      this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
      this.experienceFormArray.controls[index].get('noticePeriod')?.disable()
    }

  }

  removexperienceData(index: any) {
    this.experienceFormArray.removeAt(index)
  }


  ///////////////////////////////////////////// Employment Form Group functions ends  //////////////////////////////////////////////////////////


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



  ///////////////////////////////////////////// WrokPermit Form Group functions  //////////////////////////////////////////////////////////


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

  ///////////////////////////////////////////// WrokPermit Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Job Preferance Form Group functions  //////////////////////////////////////////////////////////


  get interviewPreferanceArray() {
    return this.interviewPreferanceFormGroup?.get('interviewPreferanceData') as FormArray
  }

  createinterviewPreferanceArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData.userDetail.userProfileID, { nonNullable: true, validators: [Validators.required] }),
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

  ///////////////////////////////////////////// Job Preferance Form Group functions ends  //////////////////////////////////////////////////////////



  ///////////////////////////////////////////// Refrence Verification Form Group functions  //////////////////////////////////////////////////////////


  get RefrenceVerificationArray() {
    return this.RefrenceVerificationFromGroup.get('refrenceVerificationData') as FormArray
  }

  createRefrenceVerificationArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData.userDetail.userProfileID),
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

  ///////////////////////////////////////////// Refrence Verification Form Group functions ends  //////////////////////////////////////////////////////////


  updateinterviewerDetails(): void {
    this.activeSection = this.activeSection + 1
  }

  async submitinterviewerDetails() {
    if (this.activeSection == 1) {
      //uncomment
      if (this.isVerified == 'notverified') {
        this.toastService.add({
          severity: 'error',
          summary: 'Verification',
          detail: 'Please verify your Mobile number before proceeding further.',
          life: 3000
        });
        return
      }
      // this.markAllAsTouched(this.interviewerFormGroup)
      // this.markAllAsTouched(this.professionalDetailsFormGroup)

      if (this.interviewerFormGroup.invalid || this.professionalDetailsFormGroup.invalid) return
      this.loadingService.showLoading()

      let formObject = { ...this.interviewerFormGroup.value, ...this.professionalDetailsFormGroup.value }
      formObject.language = formObject?.language?.toString()
      formObject.phone = `${formObject.phoneISDCode}-${formObject.phone}`
      formObject.resume = this.uploadedResumeUrl || formObject.resume
      this.interviewerservice.interviewerProfileCreation(formObject).subscribe({
        next: (data: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Profile Creation',
            detail: data?.message,
            life: 3000
          });
          let userDetailObject = { ...this.loginData, userDetail: { ...formObject, ...data.data } }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          this.activeSection = 2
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
      this.bankDetailsFromGroup.markAllAsTouched()
      this.interviewPreferanceFormGroup.markAllAsTouched()

      if (this.keySkillsFormGroup.invalid || this.experienceFormGroup.invalid || this.interviewPreferanceFormGroup.invalid || this.bankDetailsFromGroup.invalid) return

      this.loadingService.showLoading()

      let formObject: any = { 'userQualifications': null, 'userSkills': [...this.keySkillsFormGroup.value.keySkillData], 'userEmployments': [...this.experienceFormGroup.value.experienceData], 'userbankDetails': [...this.bankDetailsFromGroup.value.bankDetailsData], 'userinterviewPreferences': [...this.interviewPreferanceFormGroup.value.interviewPreferanceData] }

      Object.keys(formObject).forEach((key: string) => {
        if (formObject[key]) {
          let temp = formObject[key]
          if (temp?.length >= 1) {
            ////// Used Only when month and year in dropdown value //////////////////////
            // temp.forEach((keyValue: any, index: any) => {
            //   
            //   Object.keys(keyValue).forEach((childKeyValues: any) => {
            //     if (childKeyValues == 'startDate' || childKeyValues == 'endDate') {
            //       if (childKeyValues == 'startDate') {
            //         
            //         
            //         
            //         formObject[key][index].startDate = this.dateConversion(formObject[key][index].startDateMonth, formObject[key][index].startDateYear)
            //       } else {
            //         formObject[key][index].endDate = this.dateConversion(formObject[key][index].endDateMonth, formObject[key][index].endDateYear)
            //       }
            //     }
            //   })
            // })
            ////// Used Only when month and year in dropdown value //////////////////////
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
          this.activeSection = this.activeSection + 1
          let userDetailObject = { ...this.loginData, educations: [...formObject.userEducation] }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          this.loadingService.hideLoading()
          this.activeSection = 3
          this.buildThirdPageData()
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
    else if (this.activeSection == 3) {

      this.verificationFromGroup.markAllAsTouched()
      this.RefrenceVerificationFromGroup.markAllAsTouched()

      if (this.verificationFromGroup.invalid || this.RefrenceVerificationFromGroup.invalid) return
      this.loadingService.showLoading()

      let formObject = { ...this.verificationFromGroup.value, 'userReferences': this.RefrenceVerificationFromGroup.value.refrenceVerificationData.length >= 1 ? [...this.RefrenceVerificationFromGroup.value.refrenceVerificationData] : null }

      if (formObject.userReferences?.length >= 1) {
        formObject.userReferences = formObject.userReferences.map((data: any) => {
          data.mobileNumber = `${data.mobileISDCode}-${data.mobileNumber}`
          return data
        })
      }

      try {

        const formData = new FormData();
        formData.append('file', this.actualUploadedImage ? this.actualUploadedImage : this.capturesid[0]);
        this.interviewerservice.uploadinterviewerId(formData, this.loginData?.user?.userID).subscribe((response: any) => {
          this.verificationFromGroup.get('document').setValue(response?.data)

          const formData1 = new FormData();
          formData1.append('file', this.captures[0]);
          this.interviewerservice.uploadinterviewerPhoto(formData1, this.loginData?.user?.userID).subscribe((response: any) => {
            this.verificationFromGroup.get('photo').setValue(response?.data)

            this.interviewerservice.interviewerKycDetailsSubmit(formObject).subscribe({
              next: (response: any) => {
                this.toastService.add({
                  severity: 'success',
                  summary: 'KYC verification',
                  detail: response?.message,
                  life: 3000
                });
                let userDetailObject = { ...this.loginData, isKYC: true }
                localStorage.setItem('loginData', JSON.stringify(userDetailObject))
                this.loginData = userDetailObject
                this.is.initializeVariables();
                this.router.navigateByUrl('/id-verification')

                this.loadingService.hideLoading()
              }, error: (err: any) => {
                let error: any = sessionStorage.getItem('errorMassage')
                this.toastService.add({
                  severity: 'error',
                  summary: 'KYC verification error',
                  detail: error,
                  life: 3000
                });
                this.loadingService.hideLoading()
              }
            })
          });
        })
      } catch (err) {
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error uploading photo',
          detail: error,
          life: 3000
        });
        return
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

  onBackClick() {
    this.activeSection = this.activeSection - 1
  }

  updateMobileValue(e: any) {
    if (e.countryDetail.fifa !== 'CAN') {
      this.isCanada = false
    }

    if (!e.validNumber) {
      this.isVerified = '';
    }
    const checkPrevSetMobile = this.interviewerFormGroup?.get('mobile')?.value;
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('mobileISDCode')?.setValue(e.countryCode);
    this.selectedCountry = e.countryCode.slice(1);
    this.isMobileValid = e.validNumber;
    if (e.countryCode == '+91') {
      this.isVerified = ''
      this.isCanada = false;
    } else if (this.selectedCountryName !== "United States") {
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
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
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

  setCities(stateId: any): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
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
    const maxSize = 2 * 1024 * 1024; // 2MB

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
        detail: 'Maximum allowed file size is 2MB.' 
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

    this.interviewerservice.uploadFreelancerResume(userId, file).subscribe({
      next: (res: any) => {
        this.uploadedResumeUrl = res.data;
        this.resumeFileName = decodeURIComponent(file.name);
        this.lastUpdatedDate = new Date();
        this.professionalDetailsFormGroup.get('resume')?.setValue(this.uploadedResumeUrl);
        this.toastService.add({ 
          severity: 'success', 
          summary: 'Upload Successful', 
          detail: 'Resume uploaded successfully.' 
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
          this.professionalDetailsFormGroup.get('resume')?.setValue(this.uploadedResumeUrl);
        }
      },
      error: () => {
        this.uploadedResumeUrl = null;
      }
    });
  }

  viewResume() {
    if (!this.uploadedResumeUrl) {
      this.toastService.add({ 
        severity: 'warn', 
        summary: 'No Resume', 
        detail: 'No resume uploaded yet.' 
      });
      return;
    }
  
    const fileExt = this.uploadedResumeUrl.split('.').pop()?.toLowerCase();
    const isPdf = fileExt === 'pdf';
  
    if (isPdf) {
      this.resumeViewerUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.uploadedResumeUrl);
      this.showResumeViewer = true;
    }else if (fileExt === 'docx' || fileExt === 'doc') {
      const viewerUrl = `https://docs.google.com/gview?url=${encodeURIComponent(this.uploadedResumeUrl)}&embedded=true`;
      this.resumeViewerUrl = this.sanitizer.bypassSecurityTrustResourceUrl(viewerUrl);
      this.showResumeViewer = true;
    }
    else {
      window.open(this.uploadedResumeUrl, '_blank');
    }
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

  onResumeLoaded() {
    // Called once the resume is loaded in ngx-doc-viewer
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
    // this.uploadFaceFile();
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
      reader.readAsDataURL(file); // Read file as data URL
      reader.onload = () => {
        this.uploadedImage = reader.result; // Store data URL in uploadedImage
        // 
        this.verificationFromGroup.get('document').setValue('photo uploaded')
        this.isImageUploaded = null
      };
      event.target.value = null
      // 
      // this.uploadedImage = file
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





  //////// Used Only when month and year in dropdown value //////////////////////
  // dateConversion(month: any, year: any) {
  //   const monthNames = [
  //     "January", "February", "March", "April", "May", "June",
  //     "July", "August", "September", "October", "November", "December"
  //   ];

  //   const numericMonth = monthNames.indexOf(month) + 1;

  //   if (month !== "" && year !== "" && numericMonth >= 1 && numericMonth <= 12 && !isNaN(year)) {
  //     const date = new Date(year, numericMonth - 1, 1);
  //     const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  //     const formattedDate = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}T00:00:00.000Z`;
  //     return formattedDate;
  //   } else {
  //     console.error("Invalid month or year");
  //     return "";
  //   }
  // }
  //////// Used Only when month and year in dropdown value //////////////////////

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
    this.keySkillsFormGroup.markAllAsTouched()
    if (this.keySkillsFormGroup.invalid) return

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
    this.keySkillsFormArray.setValue(transformSkills(this.keySkillsFormArray.value))
    this.interviewerservice.interviewerSkillsDetailsSubmit([...this.keySkillsFormArray.value]).subscribe({
      next: (data: any) => {

      },
      error: (err: any) => {

      }
    })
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


  submitBasicDetails() {
    //uncomment
    if (this.isVerified == 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000
      });
      return
    }
    this.interviewerFormGroup.markAllAsTouched()
    this.professionalDetailsFormGroup.markAllAsTouched()
    if (this.interviewerFormGroup.invalid || this.professionalDetailsFormGroup.invalid) return
    let formObject = { ...this.interviewerFormGroup.value, ...this.professionalDetailsFormGroup.value }
    formObject.language = formObject?.language?.toString()
    formObject.phone = `${formObject.phoneISDCode}-${formObject.phone}`
    formObject.mobile = `${formObject.mobileISDCode}-${formObject.mobile}`
    formObject.resume = this.uploadedResumeUrl || formObject.resume
    this.interviewerservice.interviewerBasicDetailsSubmit(formObject).subscribe({
      next: (data: any) => {

        this.toastService.add({
          severity: 'success',
          summary: 'Profile Creation',
          detail: data?.message,
          life: 3000
        });
        let userDetailObject = { ...this.loginData, userDetail: { ...formObject, ...data.data } }
        localStorage.setItem('loginData', JSON.stringify(userDetailObject))
        this.loginData = userDetailObject
        this.activeSection = 2
        this.loadingService.hideLoading()
        this.buildSecondPageData()
      },
      error: (err: any) => {

      }
    })
  }
  submittedStep2 = false;

  async submitAdditionlaDetails() {
    // this.markAllAsTouched
    this.submittedStep2 = true;
    this.keySkillsFormGroup.markAllAsTouched()
    if (this.keySkillsFormGroup.invalid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill in all required fields before proceeding.',
        life: 3000
      });
      return;
    }
    this.bankDetailsArray.controls.forEach(control => control.markAllAsTouched?.());
    this.interviewPreferanceArray.controls.forEach(control => control.markAllAsTouched?.());
    this.keySkillsFormArray.controls.forEach(control => control.markAllAsTouched?.());
    this.experienceFormArray.controls.forEach(control => control.markAllAsTouched?.());


    try {
      this.loadingService.showLoading()

      if (this.bankDetailsArray.valid && this.bankDetailsArray.value.length > 0) {
        await lastValueFrom(this.interviewerservice.interviewerBankDetailsSubmit({ ...this.bankDetailsArray.value[0] }));
      }
      if (this.interviewPreferanceArray.valid && this.interviewPreferanceArray.value.length > 0) {
        await lastValueFrom(this.interviewerservice.interviewerPreferanceDetailsSubmit({ ...this.interviewPreferanceArray.value[0] }));
      }
      if (this.keySkillsFormArray.valid && this.keySkillsFormArray.value.length > 0) {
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
      if (this.interviewPreferanceArray.invalid) {
        this.toastService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please complete all required interview preference fields.',
          life: 3000
        });
        return;
      }
      if (this.experienceFormArray.valid && this.experienceFormArray.value.length > 0) {
        await lastValueFrom(this.interviewerservice.interviewerEmploymentDetailsSubmit([...this.experienceFormArray.value]));
      }
      const userDetailObject = { ...this.loginData, userEmployments: [...this.experienceFormArray.value] }
      localStorage.setItem('loginData', JSON.stringify(userDetailObject))
      this.loginData = userDetailObject
      this.activeSection = 3
      this.loadingService.hideLoading()
      this.toastService.add({
        severity: 'success',
        summary: 'Saving additional details',
        detail: 'Successfully saved additional details.',
        life: 3000
      });
      this.buildThirdPageData()
    }
    catch (e: any) {
      this.loadingService.hideLoading()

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
    this.experienceFormGroup.markAllAsTouched()
    if (this.experienceFormGroup.invalid) return

    this.interviewerservice.interviewerEmploymentDetailsSubmit([...this.experienceFormArray.value]).subscribe({
      next: (data: any) => {

      },
      error: (err: any) => {

      }
    })
  }

  submitInterviewPreferance() {
    this.interviewPreferanceFormGroup.markAllAsTouched()
    if (this.interviewPreferanceFormGroup.invalid) return

    this.interviewerservice.interviewerPreferanceDetailsSubmit({ ...this.interviewPreferanceArray.value[0] }).subscribe({
      next: (data: any) => {

      },
      error: (err: any) => {

      }
    })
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
    return this.masterData?.skills?.filter(skill => !selectedSkills?.includes(skill?.skillID) || skill?.skillID === currentSkillID);
  }

  twelveDigitValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value as string;
    const regex = /^[2-9]\d{11}$/; // Starts with 2-9, followed by 11 digits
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
    // this.errorVisible = true
    this.loadingService.hideLoading()
  }

  handleSuccess() {
    console.log('success', this.paymentId)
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
          console.log('lasakyo')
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
    this.uploadedResumeUrl = null;
    this.resumeFileName = '';
    this.lastUpdatedDate = null;
    this.professionalDetailsFormGroup.get('resume')?.setValue(null);
    this.toastService.add({
      severity: 'info',
      summary: 'Resume Removed',
      detail: 'Your uploaded resume has been removed.'
    });
  }
}

