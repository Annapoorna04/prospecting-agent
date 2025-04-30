import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { ICity, IMasterData, IState } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { UserData, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { CommonService } from '../../../shared/services/common.service';
import { debounceTime, lastValueFrom, Subscription } from 'rxjs';
import { CompanyService } from '../../company/services/company.service';
import { HeaderNavbarComponent } from '../../../shared/components/layout/header-navbar/header-navbar.component';
import { IInterviewType } from '../../company/job-post/models/post-job.model';
import { PaymentService } from '../../company/services/payment.service';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ISkill
  
} from '../../../shared/models/master-data.model';
import { PostJobService } from '../../company/job-post/post-job.service';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';

@Component({
  selector: 'hb-interviewer-profile',
  templateUrl: './interviewer-profile.component.html',
  styleUrls: ['./interviewer-profile.component.scss']
})
export class InterviewerProfileComponent implements OnInit { 
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!: HeaderNavbarComponent;
  isVerified = '';
  selectedCountry: any;
  isCanada: boolean = false;
  visible: boolean = false;
  number: string = '';
  isPhoneValid = false;
  serviceCharge: number = 0;
  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = ['html', 'css', 'java', 'angular'];
  showModal = false
  modalType: any = null
  modalFunctionality: any = null
  user!: UserData;
  userDetails!: any;
  dropdownOpen = false;
  searchTerm: string = '';
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;
  currentIndex: number | null = null;
  userSkills: any = [];
  userEmployments!: any
  userBankingDetails!: any
  currentCompanies!: any
  userJobPreferences!: any;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  userQualifications!: UserQualification[];
  interviewerDetails!: any;
  basicDetailsForm: any;
  showBasicDetailsModal = false;
  loginData: any
  languages: any[] = []
  industry: any[] = []
  formattedCity: any[] = []
  filteredFormatedCity: any[] = []
  filteredFormatedCityForCareerBreak: any[] = []
  filteredFormatedCityForJobPreferance: any[] = []
  filter = true
  masterData: IMasterData = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();
  imageData: any
  userProfile = {
    userProfile: "dGVzdA==",
    userProfileFileType: "png",
  }
  userImageUrl: any;
  validImage = false;
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };


  keySkillsFormGroup: any
  experienceFormGroup: any
  ProjectFormGroup: any
  todayDate = new Date()

  employmentType: any[] = [
    { name: 'Part Time', value: 'Part Time' },
    { name: 'Full Time', value: 'Full Time' },
    { name: 'Skill Rental', value: 'Skill Rental' }
  ]

  currencyList: any[] = [
    { name: '$ Dollar', symbol: '$', value: "1" },
    { name: 'Rs Rupee',symbol: 'Rs', value: "2" },
  ];

  noticePeriod: any[] = [
    { name: '1 Month', value: 1 },
    { name: '3 Month', value: 3 },
    { name: '6 Month', value: 6 },
    { name: 'One Year', value: 12 }
  ]

  getCurrentcyName(data: any) {
    if (!data) {
      return ''
    }
    let curr: any = this.currencyList?.find((e: any) => e.value == data)
    return curr.symbol
  }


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


  educationalQualificationFormGroup: any
  interviewPreferanceFormGroup: any
  bankDetailsFromGroup: any
  workPermitFromGroup: any

  activity: any[] = [
    { name: 'Singing', value: 'Singing' },
    { name: 'Dancing', value: 'Dancing' },
    { name: 'Reading', value: 'Reading' },
    { name: 'Football', value: 'Football' },
  ]

  permitType: any[] = [
    { name: 'Work Permit', value: 'Work Permit' },
    { name: 'Permanent Residency', value: 'Permanent Residency' },
    { name: 'Temporary Residency', value: 'Temporary Residency' }
  ]

  interviewerFormGroup: any
  professionalDetailsFormGroup: any
  isTelValid = false
  states?: IState[] = [];
  cities?: ICity[] = [];
  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ]

  maritialArray: any[] = [
    { name: 'Single', value: 'single' },
    { name: 'Married', value: 'married' },
    { name: 'Divorced', value: 'divorced' },
  ]



  items = [

    {
      label: 'Add' + this.modalType,
      command: () => {
      },
      disabled: false

    },
    {
      label: 'Update' + this.modalType,
      command: () => {
      },
      disabled: false
    }
  ];

  dataToBeDeleted: any
  deleteModal = false
  message = "You wont't be able to revert this."
  containerName: any
  telephoneNumber: any
  interviewTypes!: IInterviewType[];
  routeData: any
  transactionStatus: any
  paymentId: any;
  isExpiring: {
    isExpiringSoon: boolean,
    daysUntilExpiration: string
  } = {
    isExpiringSoon: false,
    daysUntilExpiration: ''
  };

  selectedCountryName: string = '';

  constructor(private toastService: MessageService,
    private userService: UserService, private candidateService: CandidateService,
    private store: Store<IAppState>,
    private confirmationService: ConfirmationService,
    private commonService: CommonService,
    private companyService: CompanyService,
    private spinnerService: LoadingSpinnerService,
    private paymentService: PaymentService,
    private route: ActivatedRoute,
    private router: Router,
    private loadingService: LoadingSpinnerService,
    private jobPostService: PostJobService
  ) {
  }

  checkExpiringSoon(idExpirationDate: any) {
    const expirationDate: any = new Date(idExpirationDate);
    const today: any = new Date();

    // Calculate the difference in days
    const timeDifference = expirationDate - today;
    const daysUntilExpiration = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));

    // Check if it's expiring within a week
    const isExpiringSoon = daysUntilExpiration <= 7;

    return {
        isExpiringSoon,
        daysUntilExpiration: daysUntilExpiration > 0 ? `Expires in ${daysUntilExpiration} days` : "Expired"
    };
  }

  openBasicUpdateModal() {
    this.ngOnInit();
    this.showBasicUpdateData = true;
    this.modalType = 'Basic Details';
    if (!!this.loginData?.user?.mobile) {
      const codenmobile = this.loginData?.user?.mobile?.split("-");
      const mblno = codenmobile[1];
      const isdcode = (this.loginData?.user?.mobile?.startsWith('+')) ? (codenmobile[0].slice(1)) : (codenmobile[0]);
      this.selectedCountry = isdcode;
      this.interviewerFormGroup?.patchValue({ mobile: mblno, phoneISDCode: isdcode });
    }
  }

  ngOnInit(): void {
    this.spinnerService.showLoading();
    this.loginData = this.userService.getLoginData()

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


    this.store.select(selectMasterData)?.subscribe(masterData => {
      this.masterData = masterData
      this.languages = this.masterData.languages
      this.industry = masterData.industries
      this.interviewTypes = masterData.interviewTypes.filter(x => x.interviewTypeName.toLowerCase() != 'bot')
      this.masterData?.cities?.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) => {
          return stateData.stateID == cityData.stateID
        })
        let counterTemp: any = this.masterData.countries.filter((countryData: any) => {
          return countryData.countryID == stateTemp[0].countryID
        })
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, id: cityData.cityID, city: cityData.cityName })
      })
    });
    this.candidateService.getInterviewerData().subscribe({
      next: (interviewerDetails: any) => {
        this.telephoneNumber = interviewerDetails.data.user.phone
        this.userProfile = interviewerDetails.data.user.profilePhoto
        this.containerName = interviewerDetails.data.user.containerName
        this.isExpiring = this.checkExpiringSoon(interviewerDetails.data?.interviewerIDVerification?.idExpirationDate);
        if (interviewerDetails.data.user.profilePhoto) {
          this.commonService.getFiles(interviewerDetails.data.user.profilePhoto).subscribe({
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
            },
            error: (err) => {
              this.validImage = false;
              console.error('Error loading image', err);
            }
          });
        }

        this.pdfUrl = interviewerDetails.data?.user?.resume
        this.interviewerDetails = interviewerDetails
        this.user = this.interviewerDetails.data.user;
        this.userDetails = this.interviewerDetails.data.userDetails;
        this.userSkills = this.interviewerDetails.data.userSkills;
        this.updateExperience();
        this.userEmployments = this.interviewerDetails.data.userEmployments;
        this.userJobPreferences = this.interviewerDetails.data?.interviewPreferences ? [this.interviewerDetails.data?.interviewPreferences] : []
        this.userEducations = this.interviewerDetails.data.userEducations;
        this.userWorkPermits = this.interviewerDetails.data.userWorkPermits;
        this.userBankingDetails = this.interviewerDetails.data.interviewerBankDetails ? [this.interviewerDetails.data?.interviewerBankDetails] : [];
        this.userLocationPreferences = this.interviewerDetails.data.userLocationPreferences;
        this.userQualifications = this.interviewerDetails.data.userQualifications;

        // this.currentCompanies = this.currentCompanies.map((dat: any) => {
        //   let formObject = <any>{ ...dat }
        //   let projectArray: any[] = []
        //   this.userProjects.forEach((proj: any) => {
        //     if (proj?.userEmploymentID === dat?.userEmploymentID) {
        //       projectArray.push(proj)
        //     }
        //   })
        //   formObject['project'] = projectArray
        //   return formObject
        // })
        this.spinnerService.hideLoading();
        this.initializeDialogueFormGroups();
        if (this.user?.mobile) {
          this.loginData["user"]["mobile"] = this.user?.mobile;
          localStorage.setItem("loginData", JSON.stringify(this.loginData));
        }

        if (!!this.loginData?.user?.mobile) {
          const codenmobile = this.loginData?.user?.mobile?.split("-");
          const mblno = codenmobile[1];
          const isdcode = (this.loginData?.user?.mobile?.startsWith('+')) ? (codenmobile[0].slice(1)) : (codenmobile[0]);
          this.selectedCountry = isdcode;
          this.interviewerFormGroup?.patchValue({ mobile: mblno, phoneISDCode: isdcode });
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Could not load profile',
          detail: this.interviewerDetails?.message,
          life: 2500
        });
      }
    });

    this.commonService.getservicechargeforinterview().subscribe({
      next: (res: any) => {
        this.serviceCharge = Math.floor(res.data);
      }, error: (err: Error) => {

      }
    })

  }

  currentSelectedLocation: any


  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data
    this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
    this.interviewerFormGroup.get('stateID')?.setValue(null)
    this.interviewerFormGroup.get('cityID')?.setValue(null)
    this.interviewerFormGroup.get('postalCode')?.setValue(null)
    this.spinnerService.showLoading();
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
      this.spinnerService.hideLoading()
    }
  }

  async serachLocations(data: any) {
    if (!data) return
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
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
  isMobileValid = false;

  updateMobileValue(e: any) {
    if(!e.validNumber){
      this.isVerified = '';
    }
    this.selectedCountryName = e?.countryName ? e.countryName : this.masterData?.countries?.find((c: any) => c.countryID === this.interviewerFormGroup?.get('countryID')?.value)?.countryName ?? '';
    const checkPrevSetMobile = this.interviewerFormGroup?.get('mobile')?.value;
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('mobileISDCode')?.setValue(e?.countryCode?.slice(1));
    this.selectedCountry = e.countryCode.slice(1);
    this.isMobileValid = e.validNumber;
    if(e.countryCode == '+91'){
      this.isVerified = ''
      this.isCanada = false;
    }else if(this.selectedCountryName !== "United States"){
      this.isCanada = true;
    }else{
      this.isCanada = false;
    }
  }

  updateValue(e: any) {
    this.selectedCountryName = e?.countryName ?? '';
    if (!e.validNumber)
      this.isVerified = '';
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('phoneISDCode')
      ?.setValue(e?.countryCode?.substring(1));
    this.selectedCountry = e?.countryCode?.substring(1);
    this.number = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.isScreenSizeGreaterThan500 = event.target.innerWidth > 500;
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

  editBasicDetailsModal() {
    this.showBasicDetailsModal = true;
  }

  cancelModalEdit() {
    this.showBasicUpdateData = false
    if (!!this.loginData?.user?.mobile) {
      const codenmobile = this.loginData?.user?.mobile?.split("-");
      const mblno = codenmobile[1];
      const isdcode = (this.loginData?.user?.mobile?.startsWith('+')) ? (codenmobile[0].slice(1)) : (codenmobile[0]);
      this.selectedCountry = isdcode;
      this.interviewerFormGroup?.patchValue({ mobile: mblno, phoneISDCode: isdcode });
    }
  }


  shouldBasicDetailsDisable(): boolean {
    return false
  }

  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset()
  }

  ///////////////////////////////////////////// Key Skill Form Group functions //////////////////////////////////////////////////////////

  fetchState(): Promise<IState[]> { // Assuming State is the type of your state objects
    return new Promise((resolve, reject) => {
      if (!this.masterData?.states || !this.interviewerFormGroup.value?.countryID) {
        reject("Invalid data or country ID"); // Error handling for invalid data or country ID
      } else {
        const filteredStates = this.masterData.states
          .filter(s => s.countryID === this.interviewerFormGroup.value.countryID)
          .sort((a, b) => a.stateName.localeCompare(b.stateName));
        resolve(filteredStates); // Fulfill the promise with the filtered and sorted states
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


  async initializeDialogueFormGroups() {
    let mobileisd = this.user.mobile.split("-")[0];
    this.interviewerFormGroup = new FormGroup({
      userID: new FormControl(this.userDetails?.userID ? this.userDetails?.userID : this.loginData?.user.userID),
      phone: new FormControl(this.userDetails?.phone ? this.userDetails?.phone : ''),
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : 0),
      detailID: new FormControl(this.userDetails?.detailID ? this.userDetails?.detailID : 0),
      address: new FormControl(this.userDetails?.address ? this.userDetails?.address : '', { nonNullable: true, validators: [Validators.required] }),
      cityID: new FormControl(this.userDetails?.cityID ? this.userDetails?.cityID : '', { nonNullable: true, validators: [Validators.required] }),
      stateID: new FormControl(this.userDetails?.stateID ? this.userDetails?.stateID : '', { nonNullable: true, validators: [Validators.required] }),
      postalCode: new FormControl(this.userDetails?.postalCode ? this.userDetails?.postalCode : '', { nonNullable: true, validators: [Validators.required, Validators.minLength(5), Validators.maxLength(10)] }),
      email: new FormControl(this.userDetails?.email ? this.userDetails?.email : this.loginData?.user?.email),
      countryID: new FormControl(this.userDetails?.countryID ? this.userDetails?.countryID : this.loginData?.user.countryID),
      overallExperience: new FormControl(this.userDetails?.overallExperience ? this.userDetails?.overallExperience : '', { nonNullable: true, validators: [Validators.required] }),
      mobile: new FormControl(this.user?.mobile ? this.user.mobile.startsWith('+') ? this.user.mobile.split('-')[1] : this.user.mobile : ''),
      phoneISDCode: new FormControl(mobileisd),
      mobileISDCode: new FormControl(this.userDetails?.mobileISDCode ? this.userDetails?.mobileISDCode : ''),
    })

    this.setStates(this.interviewerFormGroup.value.countryID)

    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === this.interviewerFormGroup.value.stateID)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));

    mobileisd = this.user.mobile.split("-")[0];
    this.interviewerFormGroup.patchValue({ phoneISDCode: mobileisd })

    this.interviewerFormGroup.patchValue({ phoneISDCode: mobileisd })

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

    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl(this.userDetails?.gender ? this.userDetails?.gender : '', { nonNullable: true, validators: [Validators.required] }),
      dateOfBirth: new FormControl(this.userDetails?.dateOfBirth ? new Date(this.userDetails?.dateOfBirth) : '', { nonNullable: true, validators: [Validators.required] }),
      language: new FormControl(this.userDetails?.language ? this.userDetails?.language.split(',') : [], { nonNullable: true, validators: [Validators.required] }),
    })

    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: new FormArray([this.createKeySkillFormArray()])
    })


    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([this.createxperienceFormArray()])
    })


    this.educationalQualificationFormGroup = new FormGroup({
      educationalArrayData: new FormArray([this.createEducationalQualificationArray()])
    })

    ///////////////////////////////////////////// Educational qualification Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Work Permit Form Group  //////////////////////////////////////////////////////////
    this.workPermitFromGroup = new FormGroup({
      workPermitData: new FormArray([this.createWorkPermitArray()])
    })
    ///////////////////////////////////////////// Work Permit Form Group  //////////////////////////////////////////////////////////

    /////////////////////////////////////////////Interview Preferance Form Group  //////////////////////////////////////////////////////////
    this.interviewPreferanceFormGroup = new FormGroup({
      interviewPreferanceData: new FormArray([])
    })
    /////////////////////////////////////////////Interview Preferance Form Group  //////////////////////////////////////////////////////////

    this.bankDetailsFromGroup = new FormGroup({
      bankDetailsData: new FormArray([])
    })

  }

  updateTelValue(e: any) {
    this.interviewerFormGroup?.get('phone')?.setValue(e.number)
    this.interviewerFormGroup?.get('phoneISDCode')?.setValue(e.countryCode?.substring(1))
    this.isTelValid = e.validNumber
  }

  setStates(countryId: any): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);


  }

  onCountryChange() {
    this.interviewerFormGroup.controls.postalCode?.setValue('')
  }

  setCities(stateId: any): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  toggleFresher(e: any) {
    this.interviewerFormGroup.get('overallExperience')?.setValue(0)
  }


  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray
  }

  createKeySkillFormArray(data?: any) {
    return new FormGroup({
      skillID: new FormControl(data?.skillID ? data?.skillID : '', { nonNullable: true, validators: [Validators.required] }),
      userSkillID: new FormControl(data?.userSkillID ? data?.userSkillID : 0),
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID),
      yearsOfExperience: new FormControl(data?.yearsOfExperience ? data?.yearsOfExperience : 0, { nonNullable: true, validators: [Validators.required] }),
      monthsOfExperience: new FormControl(data?.monthsOfExperience ? data?.monthsOfExperience : 0),
      isPrimary: new FormControl(data?.isPrimary ? data?.isPrimary : true),
    })
  }

  addKeySkill(data?: any) {
    this.keySkillsFormArray.push(this.createKeySkillFormArray(data))
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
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
     this.newSkillAdd(search, index).then(() => {
       this.searchTerm = ''; // Clear search
     }).catch(() => {
       this.toastService.add({
         severity: 'error',
         summary: 'Error',
         detail: 'Failed to add skill.',
         life: 3000
       });
     });
   }
 }
 
 
 newSkillAdd(searchedSkill: string, formIndex: number): Promise<void> {
   return new Promise((resolve, reject) => {
     if (!searchedSkill?.trim()) return resolve();
     const payload = {
       skillName: searchedSkill,
       skillCategoryID: 0,
       createdBy: this.loginData?.email || 'system',
     };
     this.loadingService.showLoading();
     this.jobPostService.getAddSkill(payload).subscribe({
       next: (response) => {
         if (response?.success) {
           this.commonService.getMasterData().subscribe({
             next: (masterData) => {
               this.store.dispatch(loadMasterDataAction({ masterData }));
               this.loadingService.hideLoading();
               setTimeout(() => {
                 let localState: any = localStorage.getItem('hiperbrains-state');
                 if (localState) {
                   localState = JSON.parse(localState);
                 }
 
                 const updatedSkills = localState?.core?.masterData?.skills || [];
                
                 const matchedSkill = updatedSkills.find(
                   (e: any) =>
                     e?.skillName?.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                 );
 
                 if (!matchedSkill) {
                   this.toastService.add({
                     severity: 'error',
                     summary: 'Error',
                     detail: 'Skill not found in updated master data.',
                   });
                   return reject();
                 }
                 const newSkill: ISkill = {
                   skillID: matchedSkill.skillID,
                   skillName: matchedSkill.skillName,
                   createdBy: this.loginData?.email || 'system',
                   createdDate: new Date().toISOString(),
                   modifiedBy: this.loginData?.email || 'system',
                   modifiedDate: new Date().toISOString(),
                   isActive: true,
                   isDeleted: false,
                 };
                
                 
                 const formGroup = this.keySkillsFormGroup.controls.keySkillData as FormArray;
                 const formControlGroup = formGroup.at(formIndex) as FormGroup;
 
                 if (formControlGroup) {
                   formControlGroup.get('skillID')?.setValue(newSkill.skillID);
                   formControlGroup.get('userSkillID')?.setValue(0);
                   formControlGroup.get('userProfileID')?.setValue(this.loginData?.userDetail?.userProfileID);
                   formControlGroup.get('isPrimary')?.setValue(true);
                  
                 }
                //  this.toastService.add({
                //    severity: 'success',
                //    summary: 'Skill Added',
                //    detail: `"${newSkill.skillName}" added successfully.`,
                //    life: 2500,
                //  });
                 resolve();
               }, 300);
             },
             error: () => {
               this.loadingService.hideLoading();
               this.toastService.add({
                 severity: 'error',
                 summary: 'Error',
                 detail: 'Failed to refresh master data.',
               });
               reject();
             },
           });
         } else {
           this.loadingService.hideLoading();
           this.toastService.add({
             severity: 'error',
             summary: 'Error',
             detail: 'Add skill failed.',
           });
           reject();
         }
       },
       error: (error) => {
         this.loadingService.hideLoading();
         this.toastService.add({
           severity: 'error',
           summary: 'Error',
           detail: error?.error?.message || 'Failed to add skill.',
         });
         reject();
       },
     });  
     resolve();
   });
 }
 
  
 
  ///////////////////////////////////////////// Key Skill Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// Employment Form Group functions  //////////////////////////////////////////////////////////

  get experienceFormArray() {
    return this.experienceFormGroup.get('experienceData') as FormArray
  }

  createxperienceFormArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userEmploymentID: new FormControl(data?.userEmploymentID ? data?.userEmploymentID : 0),
      companyName: new FormControl(data?.companyName ? data?.companyName : '', { nonNullable: true, validators: [Validators.required] }),
      industryID: new FormControl(data?.industryID ? data?.industryID : '', { nonNullable: true, validators: [Validators.required] }),
      jobDescription: new FormControl(data?.jobDescription ? data?.jobDescription : ''),
      cityID: new FormControl(data?.cityID ? data?.cityID : ''),
      startDateMonth: new FormControl(data?.startDateMonth ? data?.startDateMonth : '', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl(data?.startDateYear ? data?.startDateYear : '', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl(data?.endDateMonth ? data?.endDateMonth : '', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl(data?.endDateYear ? data?.endDateYear : '', { nonNullable: true, validators: [] }),
      endDate: new FormControl(data?.endDate && data?.endDate != '0001-01-01T00:00:00' ? new Date(data?.endDate) : ''),
      jobTitle: new FormControl(data?.jobTitle ? data?.jobTitle : '', { nonNullable: true, validators: [Validators.required] }),
      employmentType: new FormControl(data?.employmentType ? data?.employmentType : ''),
      startDate: new FormControl(data?.startDate ? new Date(data?.startDate) : '', { nonNullable: true, validators: [Validators.required] }),
      isWorkingCurrently: new FormControl(data?.isWorkingCurrently ? data?.isWorkingCurrently : true),
      noticePeriod: new FormControl(data?.noticePeriod ? data?.noticePeriod : ''),
      media: new FormControl(''),
    })
  }

  addexperience(data?: any) {
    this.experienceFormArray.push(this.createxperienceFormArray(data))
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


  get ProjectArray() {
    return this.ProjectFormGroup.get('projectData') as FormArray
  }

  getProjectsFormArray(index: number): FormArray {
    return this.experienceFormArray
      .at(index)
      .get('userProjects') as FormArray;
  }

  createProjectArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userProjectID: new FormControl(data?.userProjectID ? data?.userProjectID : 0),
      userEmploymentID: new FormControl(data?.userEmploymentID ? data?.userEmploymentID : 0),
      projectTitle: new FormControl(data?.projectTitle ? data?.projectTitle : '', { nonNullable: true, validators: [Validators.required] }),
      status: new FormControl(data?.status ? data?.status : '', { nonNullable: true, validators: [Validators.required] }),
      role: new FormControl(data?.role ? data?.role : '', { nonNullable: true, validators: [Validators.required] }),
      teamSize: new FormControl(data?.teamSize ? data?.teamSize : ''),
      duration: new FormControl(data?.duration ? data?.duration : ''),
      skills: new FormControl(data?.skills ? data?.skills.split(',') : '', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl(data?.description ? data?.description : ''),
    })
  }

  addProject(index: any, data?: any) {
    this.getProjectsFormArray(index).push(this.createProjectArray(data));
  }

  removProjectData(index: any, nestedIndex: any) {
    this.getProjectsFormArray(index).removeAt(nestedIndex)
  }

  get EducationalQualificationArray() {
    return this.educationalQualificationFormGroup.get('educationalArrayData') as FormArray
  }

  createEducationalQualificationArray(data?: any) {

    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID),
      userEducationID: new FormControl(data?.userEducationID ? data?.userEducationID : 0),
      school: new FormControl(data?.school ? data?.school : '', { nonNullable: true, validators: [Validators.required] }),
      degreeID: new FormControl(data?.degreeID ? data?.degreeID : '', { validators: [Validators.required] }),
      fieldofStudy: new FormControl(data?.fieldofStudy ? data?.fieldofStudy : ''),
      startDateMonth: new FormControl(data?.startDateMonth ? data?.startDateMonth : '', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl(data?.startDateYear ? data?.startDateYear : '', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl(data?.endDateMonth ? data?.endDateMonth : '', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl(data?.endDateYear ? data?.endDateYear : '', { nonNullable: true, validators: [] }),
      startDate: new FormControl(data?.startDate ? new Date(data?.startDate) : '', { nonNullable: true, validators: [Validators.required] }),
      endDate: new FormControl(data?.endDate && data?.endDate != '0001-01-01T00:00:00' ? new Date(data?.endDate) : '', { nonNullable: true, validators: [Validators.required] }),
      grade: new FormControl(data?.grade ? data?.grade : ''),
      gradingsystemID: new FormControl(data?.gradingsystemID ? data?.gradingsystemID : 1),
      activities: new FormControl(data?.activities ? data?.activities.split(',') : ''),
      description: new FormControl(data?.description ? data?.description : ''),
    })
  }

  addEducationalQualification(data?: any) {
    this.EducationalQualificationArray.push(this.createEducationalQualificationArray(data))
  }

  removEducationalQualificationData(index: any) {
    this.EducationalQualificationArray.removeAt(index)
  }

  get WorkPermitArray() {
    return this.workPermitFromGroup.get('workPermitData') as FormArray
  }

  createWorkPermitArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData?.userDetail?.userProfileID),
      userWorkPermitID: new FormControl(data?.userWorkPermitID ? data?.userWorkPermitID : 0),
      workPermitType: new FormControl(data?.workPermitType ? data?.workPermitType : '', { nonNullable: true, validators: [Validators.required] }),
      countryID: new FormControl(data?.countryID ? data?.countryID : '', { nonNullable: true, validators: [Validators.required] }),
      expiryDate: new FormControl(data?.expiryDate ? new Date(data?.expiryDate) : '', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl(data?.description ? data?.description : ''),
    })
  }

  addWorkPermit(data?: any) {
    this.WorkPermitArray.push(this.createWorkPermitArray(data))
  }

  removWorkPermitData(index: any) {
    this.WorkPermitArray.removeAt(index)
  }

  get interviewPreferanceArray() {
    return this.interviewPreferanceFormGroup.get('interviewPreferanceData') as FormArray
  }

  createinterviewPreferanceArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(this.interviewerDetails?.data?.userProfileID ? this.interviewerDetails?.data?.userProfileID : this.loginData.userDetail.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      interviewPreferenceID: new FormControl(data?.interviewPreferenceID ? data?.interviewPreferenceID : 0),
      hourlyRate: new FormControl(data?.hourlyRate ? data?.hourlyRate : '', { nonNullable: true, validators: [Validators.required] }),
      currency: new FormControl(data?.currency ? data?.currency : '', { nonNullable: true, validators: [Validators.required] }),
      interviewPreferenceType: new FormControl(data?.interviewPreferenceType ? data?.interviewPreferenceType : ''),
      openToWork: new FormControl(data?.openToWork ? data?.openToWork : true),
    })


  }

  addInterviewPreference(data?: any) {
    this.interviewPreferanceArray.push(this.createinterviewPreferanceArray(data))
  }

  removeInterviewPreferenceData(index: any) {
    this.interviewPreferanceArray.removeAt(index)
  }

  get bankDetailsArray() {
    return this.bankDetailsFromGroup.get('bankDetailsData') as FormArray
  }

  createbankDetailsArray(data?: any) {
    return new FormGroup({
      userID: new FormControl(this.loginData.userID),
      createdBy: new FormControl(this.loginData.userDetail.createdBy),
      interviewerBankDetailID: new FormControl(data ? data?.interviewerBankDetailID : 0),
      otherInformation: new FormControl(data ? data?.otherInformation : ''),
      accountHolderName: new FormControl(data ? data?.accountHolderName : '', { nonNullable: true, validators: [Validators.required, Validators.minLength(9), Validators.maxLength(34)] }),
      accountNumber: new FormControl(data ? data?.accountNumber : '', { nonNullable: true, validators: [Validators.required] }),
      bankName: new FormControl(data ? data?.bankName : '', { nonNullable: true, validators: [Validators.required] }),
      bankAddress: new FormControl(data ? data?.bankAddress : '', { nonNullable: true, validators: [Validators.required] }),
      branch: new FormControl(data ? data?.branch : '', { nonNullable: true, validators: [Validators.required] }),
      ifscCode: new FormControl(data ? data?.ifscCode : '', { nonNullable: true, validators: [Validators.required, Validators.minLength(9)] }),
    })
  }

  addBankDetails(data?: any) {
    this.bankDetailsArray.push(this.createbankDetailsArray(data))
  }

  removbankDetailsData(index: any) {
    this.bankDetailsArray.removeAt(index)
  }

  verifyExperience(e: any, formGrading?: any, index?: any) {
    if (e.target.value.endsWith('.0')) {
      this.EducationalQualificationArray.controls[index].get('grade')?.setValue(e.target.value.split('.')[0])
    }
    else if (e.target.value.split('.')[1]?.endsWith('0')) {
      this.EducationalQualificationArray.controls[index].get('grade')?.setValue(Number(e.target.value).toFixed(1))
    }
  }

  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
    }, 100)
  }

  saveData(type: any) {
    this.spinnerService.showLoading();

    if (type == 'skills') {

      let updateObject: any = []
      let createObject: any = []

      this.keySkillsFormGroup.value.keySkillData.forEach((data: any) => {
        if (data.userSkillID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })

      const transformSkills = (skills:any) => {
        return skills.map((skill:any) => ({
          skillID: skill.skillID,
          userSkillID: skill.userSkillID,
          userProfileID: skill.userProfileID,
          yearsOfExperience: (skill.yearsOfExperience * 12) + (typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : 0),
          isPrimary: skill.isPrimary
        }));
      };
      this.keySkillsFormGroup.value.keySkillData = transformSkills(this.keySkillsFormGroup.value.keySkillData)

      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerSkills(this.keySkillsFormGroup.value.keySkillData).subscribe({
          next: (data: any) => {

            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Skills added',
              detail: 'Skills added successfully.',
              life: 2500
            });
            this.showModal = false;
            this.ngOnInit();
            // window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding skills',
              detail: error.error.message,
              life: 2500
            });
            this.deleteModal = false;
            this.ngOnInit();
          }
        })
      }
      else {
        this.candidateService.putInterviewerSkills(this.keySkillsFormGroup.value.keySkillData).subscribe({
          next: (data: any) => {

            // if (createObject.length > 0) {
            //   this.candidateService.postInterviewerSkills(createObject).subscribe({
            //     next: (data: any) => {

            //       this.spinnerService.hideLoading();
            //       this.toastService.add({
            //         severity: 'success',
            //         summary: 'Skills added',
            //         detail: data.message,
            //         life: 2500
            //       });
            //       window.location.reload();
            //     },
            //     error: (error: any) => {
            //       this.spinnerService.hideLoading();
            //       this.toastService.add({
            //         severity: 'error',
            //         summary: 'Error adding skills',
            //         detail: error.error.message,
            //         life: 2500
            //       });
            //     }
            //   })
            // } 
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Skills update',
              detail: data.message,
              life: 2500
            });
            this.ngOnInit();
            this.showModal = false;
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating skills',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }

    }

    if (type == 'Employment') {

      let formObject: any = [...this.experienceFormGroup.value.experienceData]

      let updateObject: any = []
      let createObject: any = []

      formObject.forEach((data: any) => {
        if (data.userEmploymentID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })

      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerEmployment(formObject).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Employment added',
              detail: 'Employment added successfully.',
              life: 2500
            });
            this.showModal = false
            this.ngOnInit();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding employment',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
      else {
        this.candidateService.putInterviewerEmployment(updateObject).subscribe({
          next: (data: any) => {
            if (createObject.length > 0) {
              this.candidateService.postInterviewerEmployment(createObject).subscribe({
                next: (data: any) => {
                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'success',
                    summary: 'Employment added',
                    detail: data.message,
                    life: 2500
                  });
                  this.showModal = false
                  this.ngOnInit();

                },
                error: (error: any) => {
                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error adding employment',
                    detail: error.error.message,
                    life: 2500
                  });
                }
              })
            } else {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Employment update',
                detail: data.message,
                life: 2500
              });
              this.showModal = false
              this.ngOnInit();
            }

          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating employment',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }

    }

    if (type == 'Interview Preferance') {
      let updateObject: any = []
      let createObject: any = []

      this.interviewPreferanceFormGroup.value.interviewPreferanceData.forEach((data: any) => {
        if (data.userJobPreferenceID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })

      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerjobpreference(this.interviewPreferanceFormGroup.value.interviewPreferanceData[0]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Interview Preferance',
              detail: 'Interview preferance added successfully.',
              life: 2500
            });
            this.ngOnInit();
            this.showModal = false
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding Interview Preferance',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
      else {
        this.candidateService.putInterviewerjobpreference(updateObject[0]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Interview Preferance',
              detail: 'Interview preferance updated successfully.',
              life: 2500
            });
            this.ngOnInit();
            this.showModal = false
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating Interview Preferance',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }

    }

    if (type == 'Bank Details') {
      let updateObject: any = []
      let createObject: any = []

      this.bankDetailsFromGroup.value.bankDetailsData.forEach((data: any) => {
        if (data.interviewerBankDetailID == 0) {
          createObject.push(data)
        }
        else {
          updateObject.push(data)
        }
      })

      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerBankingDetails(this.bankDetailsFromGroup.value.bankDetailsData[0]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Bank Details added',
              detail: data.message,
              life: 2500
            });
            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding Bank Details',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }
      else {
        this.candidateService.putInterviewerBankingDetails(updateObject[0]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Bank Details update',
              detail: data.message,
              life: 2500
            });
            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating Bank Details',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      }

    }

  }


  deleteCanddiateData() {
    this.spinnerService.showLoading();

    if (this.modalType == 'skills') {
      this.candidateService.deleteInterviewerSkills(this.dataToBeDeleted.userSkillID, this.interviewerDetails?.data?.userProfileID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete skills',
            detail: data.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting skills',
            detail: error.error.message,
            life: 2500
          });
          this.deleteModal = false;
        }
      })
    }

    if (this.modalType == 'Employment') {
      this.candidateService.deleteInterviewerEmployment(this.dataToBeDeleted.userEmploymentID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete employment',
            detail: data.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting employment',
            detail: error.error.message,
            life: 2500
          });
        }
      })
    }

    if (this.modalType == 'Interview Preferance') {
      this.candidateService.deleteInterviewerjobpreference(this.dataToBeDeleted.interviewPreferenceID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete Interview Preferance',
            detail: data.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting Interview Preferance',
            detail: error.error.message,
            life: 2500
          });
          this.deleteModal = false;
          this.ngOnInit();
        }
      })
    }

    if (this.modalType == 'Bank Details') {
      this.candidateService.deleteInterviewerBankingDetails(this.dataToBeDeleted.interviewerBankDetailID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete Bank Details',
            detail: data.message,
            life: 2500
          });
          window.location.reload();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting Bank Details',
            detail: error.error.message,
            life: 2500
          });
        }
      })
    }
  }

  updateMenuItems() {
    this.items = [
      {
        label: 'Add ' + this.modalType,
        command: () => {
          this.modalFunctionality = 'add'
          this.showModal = true
        },
        disabled: false
      },
      {
        label: 'Update ' + this.modalType,
        command: () => {
          this.modalFunctionality = 'update'
          this.setupUpdateFromGroup()
          this.showModal = true
        },
        disabled: this.getList(this.modalType)
      }
    ];

    this.jobSeekerItems = [
      {
        label: this.userJobPreferences?.length >= 1 ? 'Update Interview Preferance' : 'Add Interview Preferance',
        command: () => {
          this.modalFunctionality = this.userJobPreferences?.length >= 1 ? 'update' : 'add'
          if (this.userJobPreferences?.length >= 1) this.setupUpdateFromGroup()
          this.showModal = true
        },
      }
    ];

    this.BankingItems = [
      {
        label: this.userBankingDetails?.length >= 1 ? 'Update Banking  Details' : 'Add Banking  Details',
        command: () => {
          this.modalFunctionality = this.userBankingDetails?.length >= 1 ? 'update' : 'add'
          if (this.userBankingDetails?.length >= 1) this.setupUpdateFromGroup()
          this.showModal = true
        },
      }
    ];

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
  }

  jobSeekerItems: any = [
    {
      label: this.userJobPreferences?.length >= 1 ? 'Update Interview Preferance' : 'Add Interview Preferance',
      command: () => {
        this.modalFunctionality = this.userJobPreferences?.length >= 1 ? 'update' : 'add'
        if (this.userJobPreferences?.length >= 1) this.setupUpdateFromGroup()
        this.showModal = true
      },
    }
  ];

  BankingItems: any = [
    {
      label: this.userBankingDetails?.length >= 1 ? 'Update Banking  Details' : 'Add Bank Details',
      command: () => {
        this.modalFunctionality = this.userBankingDetails?.length >= 1 ? 'update' : 'add'
        if (this.userBankingDetails?.length >= 1) this.setupUpdateFromGroup()
        this.showModal = true
      },
    }
  ];

  getList(modalType: any) {
    if (modalType == 'skills') {
      if (this.userSkills.length == 0) return true
    }

    if (modalType == 'Bank Details') {
      if (this.userBankingDetails.length == 0) return true
    }

    if (modalType == 'Employment') {
      if (this.userEmployments.length == 0) return true
    }

    if (modalType == 'Education Qualification') {
      if (this.userEducations.length == 0) return true
    }

    if (modalType == 'Work Permit') {
      if (this.userWorkPermits.length == 0) return true
    }

    if (modalType == 'Interview Preferance') {
      if (this.userJobPreferences.length == 0) return true
    }

    return false
  }

  closeModal() {
    this.initializeDialogueFormGroups()
  }

  setupUpdateFromGroup() {


    if (this.modalType == 'skills') {
      this.removekeySkillData(0)
      this.userSkills.forEach((skData: any) => {
        this.addKeySkill(skData)
      })
    }

    if (this.modalType == 'Employment') {
      this.removexperienceData(0)
      this.userEmployments.forEach((skData: any, index: any) => {
        this.addexperience(skData)
      })
    }

    if (this.modalType == 'Education Qualification') {
      this.removEducationalQualificationData(0)
      this.userEducations.forEach((skData: any) => {
        this.addEducationalQualification(skData)
      })
    }

    if (this.modalType == 'Work Permit') {
      this.removWorkPermitData(0)
      this.userWorkPermits.forEach((skData: any) => {
        this.addWorkPermit(skData)
      })
    }

    if (this.modalType == 'Interview Preferance') {
      this.removeInterviewPreferenceData(0)
      if (this.userJobPreferences.length > 0) {
        this.userJobPreferences.forEach((skData: any) => {
          this.addInterviewPreference(skData)
        })
      } else {
        this.addInterviewPreference()
      }

    }

    if (this.modalType == 'Bank Details') {
      this.removeInterviewPreferenceData(0)
      if (this.userBankingDetails.length > 0) {
        this.userBankingDetails.forEach((skData: any) => {
          this.addBankDetails(skData)
        })
      } else {
        this.addBankDetails()
      }

    }

  }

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

  showBasicUpdateData = false

  updateBasicDetails() {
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
    this.spinnerService.showLoading()

    let formObject = {
      ...this.interviewerFormGroup.value,
      mobile: `+${this.selectedCountry}-${this.interviewerFormGroup.value.mobile}`,
      phone: `+${this.selectedCountry}-${this.interviewerFormGroup.value.phone}`,
      ...this.professionalDetailsFormGroup.value
    }
    formObject.language = formObject?.language?.toString()

    if (this.imageData) {
      this.candidateService.updateCompanyUserProfile(this.imageData, formObject.userID).subscribe((data: any) => {
        formObject.profilePhoto = data.data
        let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
        userData.user.profilePhoto = data.data;
        localStorage.setItem('loginData', JSON.stringify(userData));
        this.headerCompnent.setUserImage();
        this.candidateService.putInterviewerbasicDetails(formObject).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Basic details update',
              detail: 'Basic details updated successfully.',
              life: 2500
            });
            setTimeout(() => {
              this.showBasicUpdateData = false
              this.ngOnInit();
            })
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error basic details',
              detail: error.error.message,
              life: 2500
            });
          }
        })
      })
    } else {
      this.candidateService.putInterviewerbasicDetails(formObject).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Basic details update',
            detail: data.message || 'Your basic details were updated successfully.',
            life: 2500
          });
          setTimeout(() => {
            this.showBasicUpdateData = false
            this.ngOnInit();
          })
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error basic details',
            detail: error.error.message,
            life: 2500
          });
        }
      })
    }
  }

  pdfUrl!: any

  viewResume() {
    if (!this.pdfUrl) return

    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        window.open(url, '_blank');
      }, error: (err: Error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to view resume.',
        });
      }
    })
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
          detail: 'Image uploaded successfully. Please click on Update button to save changes.',
        });
        this.validImage = true;
      };
    }
  }

  getFilteredSkills(index: number) {
    const selectedSkills = this.keySkillsFormArray?.value.map((skill: any) => skill?.skillID);
    const currentSkillID = this.keySkillsFormArray?.at(index)?.get('skillID')?.value;
    const totalSkills = [...new Set([...selectedSkills, ...this.userSkills?.map((skill: any) => skill?.skillID)])];

    let uniqueSkills: any;
    if (this.modalFunctionality == 'add') {
      uniqueSkills = totalSkills;
    } else {
      uniqueSkills = selectedSkills;
    }

    return this.masterData?.skills?.filter(
      (skill: ISkill) => !uniqueSkills?.includes(skill?.skillID) || skill?.skillID === currentSkillID
    );
  }

  updateExperience() {
    this.userSkills.forEach((skill: any) => {
        const months = skill.yearsOfExperience; 
        const years = Math.floor(months / 12);
        const remainingMonths = months % 12;
        
        let result = '';
        if (years > 0) {
          result += `${years} yr${years !== 1 ? 's' : ''}`;
        }
        if (remainingMonths > 0) {
          result += (result ? ' ' : '') + `${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
        }
        skill.yearsOfExperience = years;
        skill.monthsOfExperience = remainingMonths;
        skill.formatedYearsOfExperience = result || '0 yrs 0 months'; // Return a default if both are zero
    });
  }

  verifyProfile(){
    this.spinnerService.showLoading();
    this.commonService.checkKYCVerification(this.loginData?.userDetail?.userProfileID).subscribe({
      next: (data: any) => {
        if(data.data){
          this.spinnerService.hideLoading();
          this.checkPayment();
        } else {
          this.spinnerService.hideLoading();
          let userDetailObject = { ...this.loginData, isKYC: false }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          this.router.navigate(['/interviewer/registration/3'])
        }
      }, error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
        });
      }
    })
    
  }

  goToPayment(){
    this.spinnerService.showLoading();
    let payload = {
      paymentID: 0,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin,
      returnURL: window.location.origin + '/interviewer/view-profile'
  }
    this.paymentService.idVerificationPayment(payload).subscribe({
        next: (res: any) => {
          this.spinnerService.hideLoading();
            window.location.href = res.data;
        }, error: (err: Error) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: this.userService.getErrorMassage()
            });
        }
    })
  }

  checkPayment(){
    this.commonService.getPaymentStatus(this.loginData.userID).subscribe({
      next: (data: any) => {
        this.spinnerService.hideLoading();
        if(!data.data.allowForIDVerification){
          this.confirmationService.confirm({
            message: 'Are you sure you want to verify?',
            header: 'ID Verification',
            icon: 'pi pi-info-circle',
            accept: () => {
              this.goToPayment()
             
            },
            reject: () => {}
            })
        } else {
          this.getPlaidURL();
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error verifying profile',
          detail: error.error.message,
          life: 2500
        });
      }
    })
  }

  handleSuccess() {
    console.log('success', this.paymentId)
    this.spinnerService.showLoading();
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
            setTimeout(() => {
                this.toastService.add({
                  severity: 'success',
                  summary: 'Success',
                  detail: res.message
              });
            })
       this.getPlaidURL();
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
        this.spinnerService.hideLoading();
      }
    })
  }

  handleError() {
    this.spinnerService.hideLoading()
    this.toastService.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Payment failed'
    });
  }

  getPlaidURL(){
    let payload = {
      userID: this.loginData?.user?.userID,
      selfieImage: '',
      documentImage: '',
      createdBy: this.loginData?.user.email,
      userReferences: '',
    };
    this.commonService.getPlaidVerificationLink(payload).subscribe({
      next: (response: any) => {
          this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'KYC verification',
          detail: response?.message,
          life: 3000
        });
        let userDetailObject = { ...this.loginData }
        localStorage.setItem('loginData', JSON.stringify(userDetailObject))
        this.loginData = userDetailObject
        window.open(response.data.shareable_url, '_blank');
        this.spinnerService.hideLoading()
      }, error: (err: any) => {
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'KYC verification error',
          detail: error,
          life: 3000
        });
        this.spinnerService.hideLoading()
      }
    })
  }

  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
  }
}
