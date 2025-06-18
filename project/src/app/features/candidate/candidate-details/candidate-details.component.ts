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
  resumeParserPopup: boolean = false;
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
  professionalDetailsFormGroup: any
  keySkillsFormGroup: any
  experienceFormGroup: any
  careerBreakFormGroup: any
  ProjectFormGroup: any
  workPermitFromGroup: any
  educationalQualificationFormGroup: any;
  jobPreferanceFormGroup: any;
  verificationFromGroup: any

  faceProgressBar = 60
  idProgressBar = 60

  isMobileValid = false
  loginData: any
  states?: IState[] = [];
  cities?: ICity[] = [];
  filter = true
  activeSection = 1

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
    private store: Store<IAppState>) {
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
  }
  selectedCountry: any
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForCareerBreak: any[] = []
  filteredFormatedCityForJobPreferance: any[] = []
  parserDetails: any;


  ngOnInit() {

    const progress = JSON.parse(localStorage.getItem('registrationProgress') || '{}');
    this.loginData = this.userService.getLoginData();

    if (progress.section3 && this.loginData?.isKYC) {
      this.router.navigate(['/jobseeker/candidate-dashboard']);
      return;
    }
    this.primengConfig.ripple = true;
    this.loginData = this.userService.getLoginData()
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
      this.languages = this.masterData.languages
      this.industry = masterData.industries
      this.masterData.cities?.forEach((cityData: any) => {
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
    })

    this.route.params.subscribe((params: any) => {


      if (params?.id) {
        this.activeSection = params.id
        if (this.activeSection == 1 || this.activeSection == 2) {
          this.resumeParserPopup = true;
          this.buildFristPageData()
        }
        if (this.activeSection == 2) {
          this.buildSecondPageData()
          this.watchFormStatusForParsedFlow();
        }
        else if (this.activeSection == 3) {
          this.buildThirdPageData()
        }
      }
      
    })

    if (this.editorComponent?.quillEditor) {
      this.editorComponent.quillEditor.format('color', '#000000');
    }

    if (this.activeSection == 2) {

      // this.experienceFormArray.controls.forEach((data, index) => {
      //   if (this.experienceFormArray.controls[index].get('isWorkingCurrently')) {
      //     this.experienceFormArray.controls[index].get('endDate')?.disable()
      //     this.experienceFormArray.controls[index].get('endDate')?.setValue(null)
      //     this.experienceFormArray.controls[index].get('noticePeriod')?.enable()
      //   } else {
      //     this.experienceFormArray.controls[index].get('endDate')?.enable()
      //     this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
      //     this.experienceFormArray.controls[index].get('noticePeriod')?.disable()
      //   }
      // })
    }
    // this.obs = this.candidateFormGroup?.controls['address']?.valueChanges
    //   .pipe(debounceTime(500))
    //   .subscribe((data: any) => {
    //     if (this.currentSelectedLocation?.name === data) {

    //       this.showSuggestionDropdown = false
    //       return
    //     }
    //     let temp = data
    //     if(!this.autoFill){
    //       this.serachLocations(temp)
    //     } else {
    //       this.autoFill = false;
    //     }
    //   });

    this.addressDropdown();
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
            this.candidateFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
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

  isCanada = false
  buildFristPageData() {

    this.candidateFormGroup = new FormGroup({
      userID: new FormControl(this.loginData?.user.userID),
      userProfileID: new FormControl(0),
      detailID: new FormControl(0),
      address: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      cityID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      stateID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      postalCode: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5), Validators.maxLength(10)] }),
      summary: new FormControl(''),
      email: new FormControl(this.loginData?.user?.email),
      countryID: new FormControl(this.loginData?.user.countryID, Validators.required),
      mobile: new FormControl(this.loginData?.user.mobile.startsWith('+') ? this.loginData?.user.mobile.split('-')[1] : this.loginData?.user.mobile),
      mobileISDCode: new FormControl(this.loginData?.user.mobile.startsWith('+') ? this.loginData?.user.mobile.split('-')[0] : this.loginData?.user.mobile),
      isFresher: new FormControl(false),
      overallExperience: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      openToWork: new FormControl(true),
    })

    this.keySkillsFormGroup = new FormGroup({
      keySkillData: new FormArray([this.createKeySkillFormArray()])
      // this.createKeySkillFormArray()
    })
    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////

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
  
      this.professionalDetailsFormGroup.patchValue({
        gender: detail.gender,
        language: detail.language?.split(',') || [],
        dateOfBirth: detail.dateOfBirth ? new Date(detail.dateOfBirth) : null
      });
  
      const skillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
      skillsArray.clear();
  
      detail.userSkills?.forEach((skill: any) => {
        const fg = this.createKeySkillFormArray();
        fg.patchValue({
          skillID: skill.skillID,
          userSkillID: skill.userSkillID,
          yearsOfExperience: null,
          monthsOfExperience: null,
          isPrimary: skill.isPrimary
        });
        skillsArray.push(fg);
      });
    }

    this.setStates(this.candidateFormGroup.value.countryID)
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

    })

    if (this.selectedCountry == '91') {
      this.isVerified = ''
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
  
      this.professionalDetailsFormGroup.patchValue({
        gender: detail.gender,
        language: detail.language?.split(',') || [],
        dateOfBirth: detail.dateOfBirth ? new Date(detail.dateOfBirth) : null
      });
  
      const skillsArray = this.keySkillsFormGroup.get('keySkillData') as FormArray;
      skillsArray.clear();
  
      detail.userSkills?.forEach((skill: any) => {
        const fg = this.createKeySkillFormArray();
        fg.patchValue({
          skillID: skill.skillID,
          userSkillID: skill.userSkillID,
          yearsOfExperience: null,
          monthsOfExperience: null,
          isPrimary: skill.isPrimary
        });
        skillsArray.push(fg);
      });
    } 
  }

  buildSecondPageData() {
    ///////////////////////////////////////////// Employment Form Group  //////////////////////////////////////////////////////////
    this.experienceFormGroup = new FormGroup({
      experienceData: this.loginData?.userDetail?.overallExperience > 0 ? new FormArray([this.createxperienceFormArray()]) : new FormArray([])
    })
    ///////////////////////////////////////////// Employment Form Group  //////////////////////////////////////////////////////////


    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////
    this.careerBreakFormGroup = new FormGroup({
      careerBreakData: new FormArray([])
    })
    ///////////////////////////////////////////// Career Break Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// User Project Form Group  //////////////////////////////////////////////////////////
    this.ProjectFormGroup = new FormGroup({
      projectData: new FormArray([this.createProjectArray()])
    })
    ///////////////////////////////////////////// User Project Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Educational qualification Form Group  //////////////////////////////////////////////////////////

    this.educationalQualificationFormGroup = new FormGroup({
      educationalArrayData: new FormArray([this.createEducationalQualificationArray()])
    })

    ///////////////////////////////////////////// Educational qualification Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Work Permit Form Group  //////////////////////////////////////////////////////////
    this.workPermitFromGroup = new FormGroup({
      workPermitData: new FormArray([])
    })
    ///////////////////////////////////////////// Work Permit Form Group  //////////////////////////////////////////////////////////

    /////////////////////////////////////////////Job preferance Form Group  //////////////////////////////////////////////////////////
    this.jobPreferanceFormGroup = new FormGroup({
      jobPreferanceData: new FormArray([])
    })
    /////////////////////////////////////////////Job preferance Form Group  //////////////////////////////////////////////////////////
  }


  buildThirdPageData() {

    ///////////////////////////////////////////// Verification Form Group  //////////////////////////////////////////////////////////
    this.verificationFromGroup = new FormGroup({
      kycDetailID: new FormControl(0),
      status: new FormControl('pending'),
      documentType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      documentNumber: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^(?!.*--)[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9]){4,29}$/)] }),
      photo: new FormControl(null, { nonNullable: true, validators: [Validators.required] }),
      document: new FormControl(null, { nonNullable: true, validators: [Validators.required] }),
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
    })
    // }
    ///////////////////////////////////////////// Verification Form Group  //////////////////////////////////////////////////////////

    /////////////////////////////////////////// Refrence Verification ///////////////////////////////
    this.RefrenceVerificationFromGroup = new FormGroup({
      refrenceVerificationData: new FormArray([])
    })
    /////////////////////////////////////////// Refrence Verification ///////////////////////////////
  }

  watchFormStatusForParsedFlow() {
    if (!this.isParsedResumeFlow) return;
  
    const allGroups = [
      this.candidateFormGroup,
      this.professionalDetailsFormGroup,
      this.keySkillsFormGroup,
      this.experienceFormGroup,
      this.educationalQualificationFormGroup
    ];
  
    allGroups.forEach(group => {
      group.statusChanges.subscribe(() => {
        this.cd.detectChanges();
      });
    });
  }

  ///////////// third page group list //////////////////////////////////////////////////////////



  ///////////////////////////////////////////// Key Skill Form Group functions //////////////////////////////////////////////////////////
  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }

  createKeySkillFormArray() {
    return new FormGroup({
      skillID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      userSkillID: new FormControl(0),
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
      yearsOfExperience: new FormControl<number | null>(null, { nonNullable: true, validators: [Validators.required] }),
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
    return this.experienceFormGroup?.get('experienceData') as FormArray
  }

  createxperienceFormArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID, { nonNullable: true }),
      userEmploymentID: new FormControl(0),
      companyName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      industryID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      jobDescription: new FormControl(''),
      cityID: new FormControl(''),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      endDate: new FormControl(''),
      jobTitle: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      employmentType: new FormControl(''),
      startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      isWorkingCurrently: new FormControl(true),
      noticePeriod: new FormControl(''),
      noticeType: new FormControl('weeks'),
      media: new FormControl(''),
      userProjects: new FormArray([])
    })
  }

  addexperience() {
    this.experienceFormArray.push(this.createxperienceFormArray())
    this.experienceFormArray.controls[this.experienceFormArray.value.length - 1].get('endDate')?.disable()
  }

  // experienceWorkingToggled(event: any, index: any) {
  //   if (event.checked) {
  //     this.experienceFormArray.controls[index].get('endDate')?.disable()
  //     this.experienceFormArray.controls[index].get('endDate')?.setValue(null)
  //     this.experienceFormArray.controls[index].get('noticePeriod')?.enable()
  //     this.experienceFormArray.controls[index].get('noticeType')?.enable()
  //   } else {
  //     this.experienceFormArray.controls[index].get('endDate')?.enable()
  //     this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
  //     this.experienceFormArray.controls[index].get('noticePeriod')?.disable()
  //     this.experienceFormArray.controls[index].get('noticeType')?.disable()
  //   }

  // }

  removexperienceData(index: any) {
    this.experienceFormArray.removeAt(index)
  }


  get ProjectArray() {
    return this.ProjectFormGroup.get('projectData') as FormArray
  }

  getProjectsFormArray(index: number): FormArray {
    return this.experienceFormArray
      .at(index)
      .get('userProjects') as FormArray;
  }

  createProjectArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID, { nonNullable: true, }),
      userProjectID: new FormControl(0),
      userEmploymentID: new FormControl(0),
      projectTitle: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      status: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      role: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      teamSize: new FormControl('', { validators: [Validators.required] }),
      duration: new FormControl('', { validators: [Validators.required] }),
      monthDuration: new FormControl('', { validators: [Validators.required] }),
      skills: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl('', { validators: [Validators.required] }),
    })
  }

  addProject(index: any) {
    this.getProjectsFormArray(index).push(this.createProjectArray());
  }

  removProjectData(index: any, nestedIndex: any) {
    this.getProjectsFormArray(index).removeAt(nestedIndex)
  }


  get EducationalQualificationArray() {
    return this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray
  }

  createEducationalQualificationArray() {
    const gradeControl = new FormControl({ value: '', disabled: true }, { validators: [Validators.required] });
    const gradingsystemControl = new FormControl({ value: 1, disabled: true }, { validators: [Validators.required] });

    const overallExperience = this.loginData?.userDetail?.overallExperience;
    if (typeof overallExperience !== 'undefined' && overallExperience === 0) {
      this.isFresher = true;
    }
    if (!this.isFresher) {
      gradeControl.disable();
      gradingsystemControl.disable();
    } else {
      gradeControl.enable();
      gradingsystemControl.enable();
    }
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
      userEducationID: new FormControl(0),
      school: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      degreeID: new FormControl('', { validators: [Validators.required] }),
      fieldOfStudy: new FormControl('', { validators: [] }),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      startDate: new FormControl(''),
      endDate: new FormControl('', { nonNullable: true }),
      grade: gradeControl,
      gradingsystemID: gradingsystemControl,
    })
  }

  addEducationalQualification() {
    this.EducationalQualificationArray.push(this.createEducationalQualificationArray())
  }

  removEducationalQualificationData(index: any) {
    this.EducationalQualificationArray.removeAt(index)
  }


  get careerBreakFormArray() {
    return this.careerBreakFormGroup.get('careerBreakData') as FormArray
  }

  createcareerBreakFormArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userCareerBreakID: new FormControl(0),
      haveTakenCareerBreak: new FormControl(true, { nonNullable: true, validators: [Validators.required] }),
      careerBreakType: new FormControl(''),
      cityID: new FormControl('', { validators: [Validators.required] }),
      isCurrentlyONBreak: new FormControl(false),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      description: new FormControl(''),
    })
  }

  addcareerBreakForm() {
    this.careerBreakFormArray.push(this.createcareerBreakFormArray())
  }

  removcareerBreakFormData(index: any) {
    this.careerBreakFormArray.removeAt(index)
  }

  careerBreakDateChanged(index: any) {
    this.careerBreakFormArray.controls[index].get('isCurrentlyONBreak')?.setValue(this.compareDate(this.careerBreakFormArray.controls[index].get('endDate')?.value))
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


  get WorkPermitArray() {
    return this.workPermitFromGroup.get('workPermitData') as FormArray
  }

  createWorkPermitArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
      userWorkPermitID: new FormControl(0),
      workPermitType: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      countryID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      expiryDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl(''),
    })
  }

  addWorkPermit() {
    this.WorkPermitArray.push(this.createWorkPermitArray())
  }

  removWorkPermitData(index: any) {
    this.WorkPermitArray.removeAt(index)
  }


  get JobPreferanceArray() {
    return this.jobPreferanceFormGroup.get('jobPreferanceData') as FormArray
  }

  createJobPreferanceArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userJobPreferenceID: new FormControl(0),
      expectedSalary: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      preferredJobType: new FormControl(''),
      preferredEmploymentType: new FormControl(''),
      cityIDs: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
  }

  addJobPreferance() {
    this.JobPreferanceArray.push(this.createJobPreferanceArray())
  }

  removJobPreferanceData(index: any) {
    this.JobPreferanceArray.removeAt(index)
  }


  get RefrenceVerificationArray() {
    return this.RefrenceVerificationFromGroup.get('refrenceVerificationData') as FormArray
  }

  createRefrenceVerificationArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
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


  updateCandidateDetails(): void {
    this.activeSection = this.activeSection + 1
  }

  async submitCandidateDetails() {
    if (this.activeSection == 1) {
      if (this.isVerified == 'notverified') {
        this.toastService.add({
          severity: 'error',
          summary: 'Verification',
          detail: 'Please verify your Mobile number before proceeding further.',
          life: 3000,
        });
        return;
      }
      this.markAllAsTouched(this.candidateFormGroup)
      this.markAllAsTouched(this.professionalDetailsFormGroup)
      this.keySkillsFormGroup.markAllAsTouched()

      if (this.candidateFormGroup.invalid || this.professionalDetailsFormGroup.invalid || this.keySkillsFormGroup.invalid) return
      this.loadingService.showLoading()
      const transformSkills = (skills: any) => {
        return skills.map((skill: any) => ({
          skillID: skill.skillID,
          userSkillID: skill.userSkillID,
          userProfileID: skill.userProfileID !== null ? skill.userProfileID : 0,
          yearsOfExperience: (skill.yearsOfExperience * 12) + (typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : 0),
          isPrimary: skill.isPrimary
        }));
      };
      this.keySkillsFormGroup.value.keySkillData = transformSkills(this.keySkillsFormGroup.value.keySkillData)
      let formObject = {
        ...this.candidateFormGroup.value, mobile: `+${this.selectedCountry}-${this.candidateFormGroup.value.mobile}`,
        phone: `+${this.selectedCountry}-${this.candidateFormGroup.value.phone}`, ...this.professionalDetailsFormGroup.value,
        userSkills: [...this.keySkillsFormGroup.value.keySkillData],
      }

      formObject.language = formObject?.language?.toString()
      this.candidateservice.candidateProfileCreation(formObject).subscribe({
        next: (data: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Profile Creation',
            detail: data?.message,
            life: 3000
          });
          let userDetailObject = { ...this.loginData, userDetail: { ...formObject, ...data.data } }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          localStorage.setItem('registrationProgress', JSON.stringify({ section1: true, section2: false, section3: false }));
          this.activeSection = 2;
          this.loginData = userDetailObject
          this.router.navigateByUrl('/jobseeker/jobseeker-registration/2');
          this.loadingService.hideLoading()
          this.buildSecondPageData()
          // this.experienceFormArray.controls.forEach((data, index) => {
          //   if (this.experienceFormArray.controls[index].get('isWorkingCurrently')) {
          //     this.experienceFormArray.controls[index].get('endDate')?.disable()
          //     this.experienceFormArray.controls[index].get('endDate')?.setValue(null)
          //     this.experienceFormArray.controls[index].get('noticePeriod')?.enable()
          //   } else {
          //     this.experienceFormArray.controls[index].get('endDate')?.enable()
          //     this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
          //     this.experienceFormArray.controls[index].get('noticePeriod')?.disable()
          //   }
          // })
        },
        error: (err: any) => {
          this.loadingService.hideLoading()
        }
      })


    }
    else if (this.activeSection == 2) {
      this.experienceFormGroup.markAllAsTouched()
      this.careerBreakFormGroup.markAllAsTouched()
      this.educationalQualificationFormGroup.markAllAsTouched()
      this.workPermitFromGroup.markAllAsTouched()
      this.jobPreferanceFormGroup.markAllAsTouched()
      if (this.careerBreakFormGroup.invalid || this.experienceFormGroup.invalid || this.educationalQualificationFormGroup.invalid || this.jobPreferanceFormGroup.invalid || this.workPermitFromGroup.invalid) return

      this.loadingService.showLoading()

      this.experienceFormGroup.value.experienceData = this.experienceFormGroup.value.experienceData.map((item: any) => ({
        ...item,
        //noticePeriod: item.noticePeriod ? `${item.noticePeriod} ${item.noticeType}` : '',
        userProjects: item.userProjects.map((project: any) => ({
          ...project,
          duration: (project.duration * 12) + project.monthDuration,
        })),
      }));

      let formObject: any = { 'userQualifications': null, 'userEmployments': [...this.experienceFormGroup.value.experienceData], 'userCareerBreak': [...this.careerBreakFormGroup.value.careerBreakData], 'userEducation': [...this.educationalQualificationFormGroup.value.educationalArrayData], 'userWorkPermits': [...this.workPermitFromGroup.value.workPermitData], 'userJobPreferences': [...this.jobPreferanceFormGroup.value.jobPreferanceData] }


      Object.keys(formObject).forEach((key: string) => {
        if (formObject[key]) {
          let temp = formObject[key]
          if (temp?.length < 1) {
            formObject[key] = null
          }
        }
      });

      // console.log("this.experienceFormGroup.value.experienceData::"+JSON.stringify(this.experienceFormGroup.value.experienceData))
      // this.loadingService.hideLoading()
      // return;

      if (formObject.userProjects?.length > 0) {
        formObject.userProjects.forEach((projectData: any, index: any) => {
          formObject.userProjects[index].skills = formObject.userProjects[index].skills.toString()
        })
      }

      if (formObject.userEmployments?.length > 0) {
        formObject.userEmployments.forEach((employemntData: any, index: any) => {
          formObject.userEmployments[index].userProjects.forEach((projectData: any, jindex: any) => {
            formObject.userEmployments[index].userProjects[jindex].skills = formObject.userEmployments[index].userProjects[jindex].skills.toString()
          })
        })
      }

      if (formObject.userJobPreferences?.length > 0) {
        formObject.userJobPreferences = formObject.userJobPreferences[0]
      }

      formObject.userDetailID = 0
      formObject.userProfileID = this.loginData?.userDetail?.userProfileID
      formObject.overalLExperience = 0

      this.candidateservice.candidateProfileAdditionalDetails(formObject).subscribe({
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
          this.router.navigateByUrl('/jobseeker/jobseeker-registration/3')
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
        this.candidateservice.uploadCandidateId(formData, this.loginData?.user?.userID).subscribe((response: any) => {
          this.verificationFromGroup.get('document').setValue(response?.data)
          formObject.document = response.data
          const formData1 = new FormData();
          formData1.append('file', this.captures[0]);
          this.candidateservice.uploadCandidatePhoto(formData1, this.loginData?.user?.userID).subscribe((response: any) => {
            this.verificationFromGroup.get('photo').setValue(response?.data)
            formObject.photo = response.data
            this.candidateservice.candidateKycDetailsSubmit(formObject).subscribe({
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
                this.cs.initializeVariables();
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
        }, (error) => {
          this.toastService.add({
            summary: 'KYC Verification error',
            severity: 'error',
            detail: `Error ${this.userService.getErrorMassage()}`,
          });
          this.loadingService.hideLoading()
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
    localStorage.setItem('registrationProgress', JSON.stringify({
      section1: true,
      section2: this.activeSection >= 2,
      section3: this.activeSection >= 3
    }));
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
    if (!e.validNumber)
      this.isVerified = '';
    this.changedCountryCode = e.countryCode;
    const checkPrevSetMobile = this.candidateFormGroup?.get('mobile')?.value;
    this.candidateFormGroup?.get('mobile')?.setValue(e.number);
    this.candidateFormGroup?.get('mobileISDCode')?.setValue(e.countryCode)
    this.isMobileValid = e.validNumber

  }

  updateRefrenceValue(e: any, index: any) {
    this.RefrenceVerificationArray?.controls[index]?.get('mobileNumber')?.setValue(e.number)
    this.RefrenceVerificationArray?.controls[index]?.get('mobileISDCode')?.setValue(e.countryCode)
    this.RefrenceVerificationArray?.controls[index]?.get('isMobileValid')?.setValue(e.validNumber)
  }

  setStates(countryId: any): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);


  }

  clearPostalCode() {
    this.candidateFormGroup?.get('postalCode')?.setValue('')
  }

  setCities(stateId: any): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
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

    const file: any = new File([blob], 'capturedId.png', { type: 'image/png' });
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
    console.log("uploaded file", this.file)
    this.loadingResume = true;
    this.isParsedResumeFlow = true;
    const fileSize = this.file?.size;
    const mime = this.file?.type;
    if (fileSize && fileSize > 5 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Resume file size should be less than 5MB.',
      });
      this.loadingResume = false;
      return;
    } else if (!['application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Only PDF, DOC, and DOCX files are allowed.',
      });
      this.loadingResume = false;
      return;
    } else {
      this.candidateservice.parseResume(this.file).subscribe({
        next: (res: any) => {
          this.parserDetails = res;
          if (!this.loginData.userDetail) {
            this.loginData.userDetail = {};
          }
          this.loginData.userDetail.userProfileID = 0
          this.setPageOneValuesFromParser();
          this.buildSecondPageData();
          this.setPageTwoValuesFromParser()
          this.resumeParserPopup = false;
          this.filledFormPopup = true;
          this.clearValidatorsForResumeParser()
          this.hideManualEntry = true;
          setTimeout(() => {
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Resume uploaded successfully!'
            });
            this.loadingResume = false;
          })
          console.log(res)
        }, error: (err: Error) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          });
          this.loadingResume = false;

        }
      })
    }
  }
  accept: any;
  removeFile() {
    this.inputFileName = '';
    this.file = null;
  }

  onFileSelected(event: any) {
    this.inputFileName = event.dataTransfer ? event.dataTransfer.files : event.target.files[0].name;
    this.file = event.target.files[0];

    this.onFileUpload();
  }

  setPageOneValuesFromParser() {
    console.log(this.parserDetails)
    const basic = this.parserDetails?.basicDetails;
    const personal = this.parserDetails?.personalDetails;
    if (basic) {
      const stateName = basic.stateName?.toLowerCase() || '';
      const cityName = basic.cityName?.toLowerCase() || '';

      const state = this.states?.find(x => x?.stateName?.toLowerCase().includes(stateName));
      const stateID = state?.stateID ?? null;

      let cityID: any = null;
      if (stateID) {
        this.setCities(stateID);
        cityID = this.masterData?.cities?.find(x => x?.cityName?.toLowerCase().includes(cityName))?.cityID ?? null;
      }

      const overallExp = typeof basic.overallExperience === 'string'
        ? parseInt(basic.overallExperience.match(/\d+/)?.[0] || '0', 10)
        : basic.overallExperience;

      this.candidateFormGroup.patchValue({
        summary: basic.professionalSummary ?? '',
        overallExperience: overallExp ?? '',
        isFresher: basic.isFresher ?? false,
        address: basic.streetAddress ?? '',
        postalCode: basic.postalCode ?? '',
        stateID: stateID,
        cityID: cityID ? String(cityID) : null
      });

      this.autoFill = true;
    }


    if (personal) {
      if (typeof personal.language === 'string') {
        personal.language = personal.language.split(',').map((lang: string) => lang.trim());
      }


      let dob: Date | null = null;
      if (personal.dateOfBirth?.includes('/')) {
        const [day, month, year] = personal.dateOfBirth.split('/').map(Number);
        dob = new Date(year, month - 1, day);
      } else if (personal.dateOfBirth) {
        dob = new Date(personal.dateOfBirth);
      }

      this.professionalDetailsFormGroup.patchValue({
        gender: personal.gender?.toLowerCase() || '',
        language: personal.language || [],
        dateOfBirth: dob
      });
    }


    if (this.parserDetails?.skills) {
      const keySkillsArrayData = this.keySkillsFormGroup.get('keySkillData') as FormArray;
      keySkillsArrayData.clear();

    
      const parsedSkills = this.parserDetails.skills.map((s: any) => ({
        skillName: s.skill.toLowerCase().trim(),
        yearsOfExperience: s.yearsOfExperience
      }));

      const uniqueSkills = new Set();
      const allSkills = JSON.parse(JSON.stringify(this.masterData?.skills || []));

      const matchedSkills = allSkills.filter((skillItem: any) => {
        const masterSkillName = skillItem.skillName?.toLowerCase()?.trim();

      
        const matchedParsedSkill = parsedSkills.find((s: any) => s.skillName === masterSkillName);

        if (matchedParsedSkill && !uniqueSkills.has(skillItem.skillID)) {
          uniqueSkills.add(skillItem.skillID);

        
          skillItem.yearsOfExperience = matchedParsedSkill.yearsOfExperience;
          return true;
        }
        return false;
      });

    
      matchedSkills.forEach((skill: any) => {

        const newSkillFormGroup = this.createKeySkillFormArray();
        newSkillFormGroup.patchValue({
          skillID: skill.skillID || null,
          yearsOfExperience: skill.yearsOfExperience || null
        });
        keySkillsArrayData.push(newSkillFormGroup);
      });

      
      if (!this.keySkillsFormGroup.value.keySkillData?.length) {
        this.keySkillsFormGroup = new FormGroup({
          keySkillData: new FormArray([this.createKeySkillFormArray()])
        });
      }
    }

  }

  setPageTwoValuesFromParser(): void {
  const educationData: any[] = this.parserDetails?.education || [];
  const experienceData: any[] = this.parserDetails?.experience || [];

 
  const degreeMap = new Map<string, any>();
  (this.masterData?.degrees || []).forEach((d: any) => {
    const key = d.degreeName.toLowerCase().replace(/['']/g, '');
    degreeMap.set(key, d);
  });
  const cityMap = new Map<string, any>();
  (this.masterData?.cities || []).forEach((c: any) => {
    const key = c.cityName.toLowerCase();
    cityMap.set(key, c.cityID);
  });

  const eduArray = this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray;
  eduArray.clear();

  for (const edu of educationData) {
    const eduForm = this.createEducationalQualificationArray();

    const words = (edu?.degree || '').toLowerCase().replace(/['']/g, '').split(' ');
    let matchedDegree: any = null;
    for (const word of words) {
      if (degreeMap.has(word)) {
        matchedDegree = degreeMap.get(word);
        break;
      }
    }

    const numericValue = typeof edu?.grade === "number"
      ? edu.grade
      : parseInt(edu?.grade?.match(/\d+/)?.[0] || "0", 10);

    eduForm.patchValue({
      school: edu?.institute ?? '',
      degreeID: matchedDegree?.degreeID ?? null,
      fieldOfStudy: edu?.fieldOfStudy ?? '',
      gradingsystemID: numericValue || null,
      startDate: edu?.startDate ? new Date(edu.startDate).toISOString().split('T')[0] : '',
      endDate: edu?.endDate ? new Date(edu.endDate).toISOString().split('T')[0] : '',
    });

    eduArray.push(eduForm);
  }

  const expArray = this.experienceFormGroup.get('experienceData') as FormArray;
  expArray.clear();

  for (const exp of experienceData) {
    const expForm = this.createxperienceFormArray();

    const cityID = exp?.city ? cityMap.get(exp.city.toLowerCase()) : null;

    if (exp.noticePeriod) {
      const [period, type] = exp.noticePeriod.split(' ');
      expForm.get('endDate')?.disable();
      expForm.patchValue({
        noticePeriod: period || '',
        noticeType: type?.toLowerCase() || ''
      });
    }

    expForm.patchValue({
      companyName: exp?.companyName ?? '',
      jobDescription: exp?.jobDescription ?? '',
      jobTitle: exp?.jobTitle ?? '',
      isWorkingCurrently: exp?.isWorkingCurrently ?? false,
      cityID: cityID ? String(cityID) : null,
      startDate: exp?.startDate ? new Date(exp.startDate).toISOString().split('T')[0] : '',
      endDate: exp?.endDate ? new Date(exp.endDate).toISOString().split('T')[0] : '',
      employmentType: exp?.employmentType ?? '',
    });

    const projArray = expForm.get('userProjects') as FormArray;
    projArray.clear();

    for (const proj of exp?.userProjects || []) {
      const projForm = this.createProjectArray();
      const skills = this.filterValidSkills(proj.skills || []);
      projForm.patchValue({
        userProfileID: this.loginData?.userDetail?.userProfileID ?? 0,
        projectTitle: proj?.projectTitle ?? '',
        description: proj?.description ?? '',
        duration: proj?.duration ?? '',
        teamSize: proj?.teamSize ?? '',
        skills: skills.join(', ')
      });
      projArray.push(projForm);
    }

    expArray.push(expForm);
  }
}

  handleError() {
    // this.errorVisible = true
    this.loadingService.hideLoading()
  }

  clearValidatorsForResumeParser() {
    Object.values(this.professionalDetailsFormGroup.controls as FormGroup[]).forEach((control) => {
      control.clearValidators();
      control.updateValueAndValidity();
    });

    (this.experienceFormArray.controls as FormGroup[]).forEach((group) => {
      const industryIDControl = group.get('industryID');
      if (industryIDControl) {
        industryIDControl.clearValidators();
        industryIDControl.updateValueAndValidity();
      }
    });
  }

  submitResumeParsedCandidateDetails() {
    const formObject = {
      ...this.candidateFormGroup.value,
      mobile: `+${this.selectedCountry}-${this.candidateFormGroup.value.mobile}`,
      phone: `+${this.selectedCountry}-${this.candidateFormGroup.value.phone}`,
      ...this.professionalDetailsFormGroup.value
    };
    formObject.language = formObject.language?.toString();
  
    const skills = this.keySkillsFormGroup.value.keySkillData.map((s: any) => ({
      skillID: s.skillID,
      userSkillID: s.userSkillID,
      userProfileID: s.userProfileID,
      yearsOfExperience: (s.yearsOfExperience * 12) + (s.monthsOfExperience ?? 0),
      isPrimary: s.isPrimary
    }));
  
    const additional = {
      userSkills: skills,
      userEmployments: this.experienceFormGroup.value.experienceData,
      userEducation: this.educationalQualificationFormGroup.value.educationalArrayData,
      userWorkPermits: [],
      userQualifications: [],
      userCareerBreaks: [],
      userJobPreferences: null,
      userDetailID: 0,
      userProfileID: this.loginData?.userDetail?.userProfileID || 0,
      overalLExperience: this.candidateFormGroup.value.overallExperience || 0
    };
  
    const payload = {
      candidateProfile: formObject,
      candidateDetails: additional
    };
  
    this.loadingService.showLoading();
  
    this.candidateservice.saveuserdetailsfromresume(payload).subscribe({
      next: (res: any) => {
        const updatedUserDetail = {
          ...res.data.userProfile,
          profileCompleted: true
        };
        this.loginData.userDetail = updatedUserDetail;
        localStorage.setItem('loginData', JSON.stringify(this.loginData));
        localStorage.setItem('registrationProgress', JSON.stringify({ section1: true, section2: true, section3: false }));
        this.activeSection = 3;
        this.router.navigateByUrl('/jobseeker/jobseeker-registration/3');
        this.buildThirdPageData();
        this.loadingService.hideLoading();
      },
      error: () => {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Resume details not saved' });
        this.loadingService.hideLoading();
      }
    });
  }

  submitFullCandidateDetails() {
    if (this.isVerified == 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000,
      });
      return;
    }
  
    let formObject = {
      ...this.candidateFormGroup.value,
      mobile: `+${this.selectedCountry}-${this.candidateFormGroup.value.mobile}`,
      phone: `+${this.selectedCountry}-${this.candidateFormGroup.value.phone}`,
      ...this.professionalDetailsFormGroup.value,
    };
    formObject.language = formObject?.language?.toString();
  
    let formObject1: any = {
      userQualifications: null,
      userEmployments: [...this.experienceFormGroup.value.experienceData],
      userCareerBreak: [...this.careerBreakFormGroup.value.careerBreakData],
      userProjects: [...this.ProjectFormGroup.value.projectData],
      userEducation: [...this.educationalQualificationFormGroup.value.educationalArrayData],
      userWorkPermits: [...this.workPermitFromGroup.value.workPermitData],
      userJobPreferences: [...this.jobPreferanceFormGroup.value.jobPreferanceData],
      userSkills: [...this.keySkillsFormGroup.value.keySkillData],
    };
  
    Object.keys(formObject1).forEach((key: string) => {
      if (formObject1[key] && formObject1[key].length < 1) {
        formObject1[key] = null;
      }
    });
  
    if (formObject1.userEducation?.length > 0) {
      formObject1.userEducation.forEach((edu: any) => {
        edu.startDate = edu.startDateMonth && edu.startDateYear ? `${edu.startDateYear}-${edu.startDateMonth}-01` : '';
        edu.endDate = edu.endDateMonth && edu.endDateYear ? `${edu.endDateYear}-${edu.endDateMonth}-01` : '';
      });
    }
  
    if (formObject1.userProjects?.length > 0) {
      formObject1.userProjects.forEach((project: any) => {
        project.skills = project.skills.toString();
      });
    }
  
    if (formObject1.userEmployments?.length > 0) {
      formObject1.userEmployments.forEach((employment: any) => {
        employment.userProjects?.forEach((project: any) => {
          project.skills = project.skills.toString();
        });
        if (!employment.industryID || employment.industryID === '') {
          employment.industryID = null;
        }
      });
    }
  
    if (formObject1.userJobPreferences?.length > 0) {
      formObject1.userJobPreferences = formObject1.userJobPreferences[0];
    }
  
    formObject1.userDetailID = 0;
    formObject1.userProfileID = this.loginData?.userDetail?.userProfileID;
    formObject1.overalLExperience = 0;
    formObject1.createdBy = '';
  
    delete formObject1.userProjects;
  
    const payload = {
      candidateProfile: formObject,
      candidateDetails: formObject1,
    };
  
    this.loadingService.showLoading();
  
    this.candidateservice.saveuserdetailsfromresume(payload).subscribe({
      next: (res: any) => {
        this.toastService.add({
          severity: 'success',
          summary: 'Profile updated',
          detail: res?.message,
          life: 3000,
        });
        const updatedUserDetail = {
          ...res.data.userProfile,
          profileCompleted: true,
        };
        this.loginData.userDetail = updatedUserDetail;
  
        const userDetailObject = {
          ...this.loginData,
          educations: [...formObject1.userEducation],
          userDetail: updatedUserDetail,
        };
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
  
        this.activeSection = 3;
        this.router.navigateByUrl('/jobseeker/jobseeker-registration/3');
        this.buildThirdPageData();
        this.filledFormPopup = false;
        this.hideManualEntry = false;
        this.loadingService.hideLoading();
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Profile update failed',
          detail: this.userService.getErrorMassage(),
          life: 3000,
        });
      },
    });
    localStorage.setItem('registrationProgress', JSON.stringify({
      section1: true,
      section2: this.activeSection >= 2,
      section3: this.activeSection >= 3
    }));
  }

  onClose() {
    this.filledFormPopup = false;
    this.hideManualEntry = false;
    this.autoFill = false;
    this.isParsedResumeFlow = false;
    this.buildFristPageData();
    this.addressDropdown();

  }

 private filterValidSkills(inputSkills: string | string[]): string[] {
  let skillsArray: string[] = [];

  if (Array.isArray(inputSkills)) {
    skillsArray = inputSkills.map(skill => skill?.trim().toLowerCase());
  } else if (typeof inputSkills === 'string') {
    skillsArray = inputSkills.split(',').map(skill => skill?.trim().toLowerCase());
  } else {
    return [];
  }

  return skillsArray
    .map(inputSkill => {
      const match = this.masterData?.skills?.find(s =>
        s.skillName.toLowerCase().includes(inputSkill)
      );
      return match ? match.skillName : null;
    })
    .filter(skill => skill !== null) as string[];
}

  twelveDigitValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value as string;
    const regex = /^[2-9]\d{11}$/; // Starts with 2-9, followed by 11 digits
    return value && !regex.test(value) ? { twelveDigits: true } : null;
  }

  onIDcardChange(event: any) {
    const documentNumberControl = this.verificationFromGroup.get('documentNumber');
    this.verificationFromGroup.get('documentNumber')?.reset();
    if (event.value == 'Aadhar Card') {
      this.verificationFromGroup.get('documentNumber')?.addValidators(this.twelveDigitValidator)
      this.maskValue = '0000 0000 0000'
    } else {
      this.verificationFromGroup.get('documentNumber')?.removeValidators(this.twelveDigitValidator)
      this.maskValue = '';
    }
    this.verificationFromGroup.get('documentNumber')?.updateValueAndValidity()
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
  ///////////////////////////////////////////////////////////Add New skills functionality////////////////////////////////////////////////////////////////////////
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

  isFormValidForManualEntry(): boolean {
    // Basic required forms
    if (this.candidateFormGroup?.invalid || this.professionalDetailsFormGroup?.invalid || this.keySkillsFormGroup?.invalid) {
      return false;
    }

    // Optional forms - only validate if they have data
    if (this.experienceFormGroup?.invalid && this.experienceFormGroup?.value?.experienceData?.length > 0) {
      return false;
    }

    if (this.educationalQualificationFormGroup?.invalid && this.educationalQualificationFormGroup?.value?.educationalArrayData?.length > 0) {
      return false;
    }

    if (this.jobPreferanceFormGroup?.invalid && this.jobPreferanceFormGroup?.value?.jobPreferanceData?.length > 0) {
      return false;
    }

    if (this.workPermitFromGroup?.invalid && this.workPermitFromGroup?.value?.workPermitData?.length > 0) {
      return false;
    }

    if (this.careerBreakFormGroup?.invalid && this.careerBreakFormGroup?.value?.careerBreakData?.length > 0) {
      return false;
    }

    return true;
  }

}

