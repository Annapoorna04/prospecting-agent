import { Component, HostListener, OnInit } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { ICity, IMasterData, IState } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { environment } from '../../../../environments/environment';
import { DomSanitizer } from '@angular/platform-browser';
import { OtpVerificationService } from '../../../shared/components/otp-verification/otp-verification.service';
import { UserData, UserSkill, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { CommonService } from '../../../shared/services/common.service';
import { debounceTime, lastValueFrom, Subscription } from 'rxjs';
import { CompanyService } from '../../company/services/company.service';

@Component({
  selector: 'hb-interviewer-profile',
  templateUrl: './interviewer-profile.component.html',
  styleUrls: ['./interviewer-profile.component.scss']
})
export class InterviewerProfileComponent implements OnInit {
  isVerified = '';
  otpPopup: boolean = false;
  selectedCountry: any;
  isCanada: boolean = false;
  visible: boolean = false;
  number: string = '';
  isPhoneValid = false;

  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = ['html', 'css', 'java', 'angular'];
  showModal = false
  modalType: any = null
  modalFunctionality: any = null
  user!: UserData;
  userDetails!: any;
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
    dummy: `${environment.imageSrc}/dummy-user.png`,
    nodata: `${environment.imageSrc}/nodata.png`,
    user: `${environment.imageSrc}/userimage-new.png`,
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
    // { name: 'Indian Rupees (IRs.)', symbol: 'RS.', value: "2" },
    // { name: '€ Euro', symbol: '€', value: "3" }
  ]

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


  constructor(private toastService: MessageService,
    private userService: UserService, private candidateService: CandidateService,
    private store: Store<IAppState>,
    private sanitizer: DomSanitizer,
    private otpVerificationService: OtpVerificationService,
    private commonService: CommonService,
    private companyService: CompanyService,
    private spinnerService: LoadingSpinnerService) {
  }

  openBasicUpdateModal() {
    this.showBasicUpdateData = true;
    this.modalType = 'Basic Details';
    if (!!this.loginData?.user?.mobile) {
      const codenmobile = this.loginData?.user?.mobile?.split("-");
      const mblno = codenmobile[1];
      const isdcode = (this.loginData?.user?.mobile?.startsWith('+')) ? (codenmobile[0].slice(1)) : (codenmobile[0]);
      this.selectedCountry = isdcode;
      this.interviewerFormGroup?.patchValue({ mobile: mblno, phoneISDCode: isdcode });
      // this.checkMobileVerified();
    }
  }

  ngOnInit(): void {
    this.spinnerService.showLoading();
    this.loginData = this.userService.getLoginData()
    //console.log('login data', this.loginData);


    this.store.select(selectMasterData)?.subscribe(masterData => {
      this.masterData = masterData
      //   this.masterData?.countries?.forEach((e: any) => {
      //     if (e.countryID == this.loginData?.countryID) {
      //       this.selectedCountry = e.isdCode
      //       if (e.countryName == "Canada") {
      //         this.isCanada = true
      //       }

      //     }
      // });
      this.languages = this.masterData.languages
      this.industry = masterData.industries
      this.masterData?.cities?.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) => {
          return stateData.stateID == cityData.stateID
        })
        let counterTemp: any = this.masterData.countries.filter((countryData: any) => {
          return countryData.countryID == stateTemp[0].countryID
        })
        this.formattedCity.push({ name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`, id: cityData.cityID, city: cityData.cityName })
        // this.filteredFormatedCity = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
        // this.filteredFormatedCityForCareerBreak = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
        // this.filteredFormatedCityForJobPreferance = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
      })
    });
    this.candidateService.getInterviewerData().subscribe({
      next: (interviewerDetails: any) => {
        this.telephoneNumber = interviewerDetails.data.user.phone
        this.userProfile = interviewerDetails.data.user.profilePhoto
        this.containerName = interviewerDetails.data.user.containerName
        this.isImageValid(environment.companyProfileImg + this.containerName + '/' + this.userProfile).then((e: any) => {
          this.validImage = e;
        });
        this.userImageUrl = environment.companyProfileImg + this.containerName + '/' + this.userProfile

        this.pdfUrl = interviewerDetails.data?.user?.resume ? environment.companyProfileImg + this.loginData.user.containerName + '/' + interviewerDetails.data?.user?.resume : null
        this.interviewerDetails = interviewerDetails
        this.user = this.interviewerDetails.data.user;
        console.log({user: this.user});
        this.userDetails = this.interviewerDetails.data.userDetails;

        // this.userProjects = this.interviewerDetails.data.userProjects;
        this.userSkills = this.interviewerDetails.data.userSkills;
        this.userEmployments = this.interviewerDetails.data.userEmployments;
        // this.currentCompanies = this.userEmployments.filter((employment: any) => employment.isWorkingCurrently);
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
        console.log(this.userBankingDetails);

        //console.log('currentCompanies', this.currentCompanies);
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
        console.error('An error occurred:', error);
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Could not load profile',
          detail: this.interviewerDetails?.message,
          life: 2500
        });
      }
    });

  }

  currentSelectedLocation: any


  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data
    //console.log("currentSelectedLocation", data);
    this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
    this.interviewerFormGroup.get('stateID')?.setValue(null)
    this.interviewerFormGroup.get('cityID')?.setValue(null)
    this.interviewerFormGroup.get('postalCode')?.setValue(null)
    let result = await lastValueFrom(this.companyService.getPlaceDetailLocal(this.currentSelectedLocation.place_id))
    this.showSuggestionDropdown = false
    this.currentSelectedLocation = result?.result
    this.interviewerFormGroup.get('address')?.setValue(result?.result?.name)
    //console.log("place details data ", result);


    let temp = result?.result

    console.log('selected place details', temp);


    let countryListTemp: any = this.masterData?.countries
    let selectedCountry: any
    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes("country")) {
        selectedCountry = countryListTemp.filter((daat: any) => {
          return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
        })
        if (selectedCountry.length > 0) {
          this.interviewerFormGroup.get('countryID')?.setValue(selectedCountry[0]?.countryID)
          this.setStates(selectedCountry[0]?.countryID)
        }
      }
    })

    // if (selectedCountry[0].countryID != this.loginData?.user.countryID) {

    //   let originalCountry = this.masterData?.countries
    //   originalCountry = countryListTemp.filter((daat: any) => {
    //     return daat.countryID == this.loginData?.user.countryID
    //   })
    //   this.interviewerFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
    //   this.interviewerFormGroup.get('stateID')?.setValue(null)
    //   this.interviewerFormGroup.get('cityID')?.setValue(null)
    //   this.interviewerFormGroup.get('postalCode')?.setValue(null)

    //   this.toastService.add({
    //     severity: 'error',
    //     summary: 'Location',
    //     detail: `Please select address inside ${originalCountry[0].countryName}`,
    //     life: 3000
    //   });
    //   return
    // }


    let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
      return dat?.countryID == selectedCountry[0]?.countryID
    })

    let selectedState: any
    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes("administrative_area_level_1")) {
        selectedState = stateListTemp.filter((daat: any) => {
          return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
        })
        console.log("selectd selectedState", selectedState);

        if (selectedState.length > 0) {
          this.interviewerFormGroup.get('stateID')?.setValue(selectedState[0].stateID)
          this.setCities(selectedState[0].stateID)
        }
      }
    })

    let cityList: any = this.masterData?.cities?.filter((dat: any) => {
      return dat?.stateID == selectedState[0]?.stateID
    })

    // console.log({cityList});

    let selectedCity: any
    for (const e of temp.address_components) {
      if (e?.types && (e?.types?.includes("administrative_area_level_2") || e?.types?.includes("administrative_area_level_3") || e?.types?.includes("locality"))) {
        selectedCity = cityList.filter((data: any) => {
          return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
        });
        console.log("Selected city:", selectedCity);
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

    console.log('form value', this.interviewerFormGroup.value);


  }

  async serachLocations(data: any) {
    console.log("location data", data);
    if(!data) return
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    console.log("location search result", result);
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

  async validateLocal(data: any) {
    let result = await lastValueFrom(this.companyService.validateAddressLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    console.log(result);
  }





  checkMobileVerified() {

    if (this.interviewerFormGroup?.get('mobile').value && (this.interviewerFormGroup?.get('mobile').value || "").length > 3) {
      // this.spinnerService.showLoading();
      const phoneno = `+${this.selectedCountry}-${this.interviewerFormGroup?.get('mobile')?.value}`
      const phoneNumber = encodeURIComponent(phoneno);
      this.otpVerificationService.ismobileverified(phoneNumber).subscribe(res => {
        if (res.data) {
          this.isVerified = 'verified';
          this.loginData["user"]["mobile"] = phoneno;
          localStorage.setItem("loginData", JSON.stringify(this.loginData));
        }
        else {
          this.isVerified = 'notverified';
        }
        // this.spinnerService.hideLoading();
      }, (error) => {
        // this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Mobile Verification',
          severity: 'error',
          detail: `Error ${this.userService.getErrorMassage()}`,
        });
      });
    }
  }

  isMobileValid = false
  updateMobileValue(e: any) {
    if (!e.validNumber)
      this.isVerified = '';
    const checkPrevSetMobile = this.interviewerFormGroup?.get('mobile')?.value;
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('mobileISDCode')?.setValue(e.countryCode.slice(1));
    this.selectedCountry = e.countryCode.slice(1);
    this.isMobileValid = e.validNumber;
    if (this.isMobileValid && checkPrevSetMobile !== e.number) {
      //uncomment
      // this.checkMobileVerified();
    }
  }

  onVerifyClick() {
    if (this.interviewerFormGroup?.get('mobile')?.value) {
      this.spinnerService.showLoading();
      this.otpVerificationService.sendotp(`+${this.interviewerFormGroup?.get('phoneISDCode').value}-${this.interviewerFormGroup?.get('mobile').value}`).subscribe(res => {
        // console.log(res);
        this.otpPopup = true;
        // this.toastService.add({
        //   severity: 'success',
        //   summary: 'Send OTP',
        //   detail: `OTP has been send successfully.`
        // });
        this.spinnerService.hideLoading();
      }, (error) => {
        this.spinnerService.hideLoading();
        // this.otpPopup = true;
        this.toastService.add({
          summary: 'Send OTP',
          severity: 'error',
          detail: `Error ${error.message}`,
        })
      })
    }
  }

  closingOtpPopup(event: boolean) {
    this.otpPopup = false;
    if (event) {
      // this.checkMobileVerified();
    }
  }

  updateValue(e: any) {
    if (!e.validNumber)
      this.isVerified = '';
    this.interviewerFormGroup?.get('mobile')?.setValue(e.number);
    this.interviewerFormGroup?.get('phoneISDCode')
      ?.setValue(e?.countryCode?.substring(1));
    this.selectedCountry = e?.countryCode?.substring(1);
    this.number = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
    // console.log(this.interviewerFormGroup)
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
    console.log(this.professionalDetailsFormGroup.get('dateOfBirth').value);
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
    console.log("test>>>>>>>>>>>>>>>", this.telephoneNumber)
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
    // let temp = this.telephoneNumber.split('-')[0]

    this.setStates(this.interviewerFormGroup.value.countryID)

    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === this.interviewerFormGroup.value.stateID)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
    // this.selectedCountry = this.interviewerFormGroup.value.phoneISDCode.slice(1);

    mobileisd = this.user.mobile.split("-")[0];
    this.interviewerFormGroup.patchValue({ phoneISDCode: mobileisd })

    this.interviewerFormGroup.patchValue({ phoneISDCode: mobileisd })
    // this.masterData?.countries?.forEach((e: any) => {
    //   if (e.countryID == this.interviewerFormGroup.value.countryID) {

    //     this.selectedCountry = e.isdCode
    //   }
    // })
    // this.selectedCountry = mobileisd;

    this.obs = this.interviewerFormGroup?.controls['address']?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        //console.log("searched data", data);
        //console.log("existed selected data name", this.currentSelectedLocation?.name);

        // if (this.isEditing && this.idEditLoadedFirst) {
        //   this.idEditLoadedFirst = false
        //   return
        // }

        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });

    ///////////////////////////////////////////// Basic Details Form Group  //////////////////////////////////////////////////////////


    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////
    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl(this.userDetails?.gender ? this.userDetails?.gender : '', { nonNullable: true, validators: [Validators.required] }),
      dateOfBirth: new FormControl(this.userDetails?.dateOfBirth ? new Date(this.userDetails?.dateOfBirth) : '', { nonNullable: true, validators: [Validators.required] }),
      language: new FormControl(this.userDetails?.language ? this.userDetails?.language.split(',') : [], { nonNullable: true, validators: [Validators.required] }),
    })

    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: new FormArray([this.createKeySkillFormArray()])
      // this.createKeySkillFormArray()
    })

    //console.log(this.keySkillsFormGroup.value);

    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////

    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([this.createxperienceFormArray()])
    })

    ///////////////////////////////////////////// User Project Form Group  //////////////////////////////////////////////////////////
    // this.ProjectFormGroup = new FormGroup({
    //   projectData: new FormArray([this.createProjectArray()])
    // })
    ///////////////////////////////////////////// User Project Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Educational qualification Form Group  //////////////////////////////////////////////////////////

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
    //console.log(e);
    this.interviewerFormGroup?.get('phone')?.setValue(e.number)
    this.interviewerFormGroup?.get('phoneISDCode')?.setValue(e.countryCode?.substring(1))
    this.isTelValid = e.validNumber
  }

  setStates(countryId: any): void {
    // console.log(countryId);
    
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
    // console.log(this.states);
    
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
      yearsOfExperience: new FormControl(data?.yearsOfExperience ? data?.yearsOfExperience : null, { nonNullable: true, validators: [Validators.required] }),
      isPrimary: new FormControl(data?.isPrimary ? data?.isPrimary : true),
    })
  }

  addKeySkill(data?: any) {
    this.keySkillsFormArray.push(this.createKeySkillFormArray(data))
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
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
      // isBuyoutAvailable: new FormControl(true),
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
    //console.log(event, index);
    if (event.checked) {
      this.experienceFormArray.controls[index].get('endDate')?.disable()
      this.experienceFormArray.controls[index].get('endDate')?.setValue(null)
    } else {
      this.experienceFormArray.controls[index].get('endDate')?.enable()
      this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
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


  ///////////////////////////////////////////// Employment Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Project Form Group functions  //////////////////////////////////////////////////////////


  get ProjectArray() {
    return this.ProjectFormGroup.get('projectData') as FormArray
  }

  // getProjectsFormArray(pointIndex: number): FormArray | null {
  //   const userProjectsArray = this.experienceFormArray.controls[pointIndex]?.get('userProjects') as FormArray;
  //   return userProjectsArray || null;
  // }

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
    // const userProjectsArray = this.experienceFormArray.controls[index]?.get('userProjects') as FormArray;
    // userProjectsArray.push(this.createProjectArray());
    this.getProjectsFormArray(index).push(this.createProjectArray(data));
    // this.ProjectArray.push(this.createProjectArray())
  }

  removProjectData(index: any, nestedIndex: any) {
    this.getProjectsFormArray(index).removeAt(nestedIndex)
    // this.ProjectArray.removeAt(index)
  }

  ///////////////////////////////////////////// Project Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Educational Qualification Form Group functions  //////////////////////////////////////////////////////////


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

  ///////////////////////////////////////////// Educational Qualification Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// WrokPermit Form Group functions  //////////////////////////////////////////////////////////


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

  ///////////////////////////////////////////// WrokPermit Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// Interview Preferance Form Group functions  //////////////////////////////////////////////////////////


  get interviewPreferanceArray() {
    return this.interviewPreferanceFormGroup.get('interviewPreferanceData') as FormArray
  }

  createinterviewPreferanceArray(data?: any) {
    console.log("here-------------->", data);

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


  ///////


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



  pSearch(e: any) {
    //console.log('from search', e)
  }

  pKeyup(e: any) {
    //console.log('from key up', e)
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

      if (this.modalFunctionality == 'add') {
        this.candidateService.postInterviewerSkills(this.keySkillsFormGroup.value.keySkillData).subscribe({
          next: (data: any) => {

            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Skills added',
              detail: data.message,
              life: 2500
            });
            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding skills',
              detail: error.error.message,
              life: 2500
            });
            //console.log(error);
          }
        })
      }
      else {
        this.candidateService.putInterviewerSkills(this.keySkillsFormGroup.value.keySkillData).subscribe({
          next: (data: any) => {

            if (createObject.length > 0) {
              this.candidateService.postInterviewerSkills(createObject).subscribe({
                next: (data: any) => {

                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'success',
                    summary: 'Skills added',
                    detail: data.message,
                    life: 2500
                  });
                  window.location.reload();
                },
                error: (error: any) => {
                  this.spinnerService.hideLoading();
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error adding skills',
                    detail: error.error.message,
                    life: 2500
                  });
                  //console.log(error);
                }
              })
            } else {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Skills update',
                detail: data.message,
                life: 2500
              });
            }

            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating skills',
              detail: error.error.message,
              life: 2500
            });
            //console.log(error);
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
              detail: data.message,
              life: 2500
            });
            // window.location.reload();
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
                  window.location.reload();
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
              window.location.reload();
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
            //console.log(error);
          }
        })
      }

    }

    // if (type == 'Education Qualification') {
    //   let formObject: any = [...this.educationalQualificationFormGroup.value.educationalArrayData]

    //   formObject.forEach((e: any, index: any) => {
    //     formObject[index].activities = formObject[index].activities.toString()
    //   })


    //   let updateObject: any = []
    //   let createObject: any = []

    //   formObject.forEach((data: any) => {
    //     if (data.userEducationID == 0) {
    //       createObject.push(data)
    //     }
    //     else {
    //       updateObject.push(data)
    //     }
    //   })

    //   if (this.modalFunctionality == 'add') {
    //     this.candidateService.postInterviewerEducations(formObject).subscribe({
    //       next: (data: any) => {
    //         this.spinnerService.hideLoading();
    //         this.toastService.add({
    //           severity: 'success',
    //           summary: 'Education added',
    //           detail: data.message,
    //           life: 2500
    //         });
    //         // window.location.reload();
    //       },
    //       error: (error: any) => {
    //         this.spinnerService.hideLoading();
    //         this.toastService.add({
    //           severity: 'error',
    //           summary: 'Error adding education',
    //           detail: error.error.message,
    //           life: 2500
    //         });
    //         //console.log(error);
    //       }
    //     })
    //   }
    //   else {
    //     this.candidateService.putInterviewerEducations(formObject).subscribe({
    //       next: (data: any) => {

    //         if (createObject.length > 0) {
    //           this.candidateService.postInterviewerEducations(createObject).subscribe({
    //             next: (data: any) => {
    //               this.spinnerService.hideLoading();
    //               this.toastService.add({
    //                 severity: 'success',
    //                 summary: 'Education added',
    //                 detail: data.message,
    //                 life: 2500
    //               });
    //               // window.location.reload();
    //             },
    //             error: (error: any) => {
    //               this.spinnerService.hideLoading();
    //               this.toastService.add({
    //                 severity: 'error',
    //                 summary: 'Error adding education',
    //                 detail: error.error.message,
    //                 life: 2500
    //               });
    //               //console.log(error);
    //             }
    //           })
    //         }
    //         else {
    //           this.spinnerService.hideLoading();
    //           this.toastService.add({
    //             severity: 'success',
    //             summary: 'Education update',
    //             detail: data.message,
    //             life: 2500
    //           });
    //         }


    //         window.location.reload();
    //       },
    //       error: (error: any) => {
    //         this.spinnerService.hideLoading();
    //         this.toastService.add({
    //           severity: 'error',
    //           summary: 'Error updating education',
    //           detail: error.error.message,
    //           life: 2500
    //         });
    //         //console.log(error);
    //       }
    //     })
    //   }

    // }

    // if (type == 'Work Permit') {
    //   //console.log(this.workPermitFromGroup.value);


    //   let updateObject: any = []
    //   let createObject: any = []

    //   this.workPermitFromGroup.value.workPermitData.forEach((data: any) => {
    //     if (data.userWorkPermitID == 0) {
    //       createObject.push(data)
    //     }
    //     else {
    //       updateObject.push(data)
    //     }
    //   })

    //   if (this.modalFunctionality == 'add') {
    //     this.candidateService.postInterviewerWorkpermits(this.workPermitFromGroup.value.workPermitData).subscribe({
    //       next: (data: any) => {
    //         this.spinnerService.hideLoading();
    //         this.toastService.add({
    //           severity: 'success',
    //           summary: 'Permit added',
    //           detail: data.message,
    //           life: 2500
    //         });
    //         window.location.reload();
    //       },
    //       error: (error: any) => {
    //         this.spinnerService.hideLoading();
    //         this.toastService.add({
    //           severity: 'error',
    //           summary: 'Error adding permit',
    //           detail: error.error.message,
    //           life: 2500
    //         });
    //         //console.log(error);
    //       }
    //     })
    //   }
    //   else {
    //     this.candidateService.putInterviewerWorkpermits(updateObject).subscribe({
    //       next: (data: any) => {

    //         if (createObject.length > 0) {
    //           this.candidateService.postInterviewerWorkpermits(createObject).subscribe({
    //             next: (data: any) => {
    //               this.spinnerService.hideLoading();
    //               this.toastService.add({
    //                 severity: 'success',
    //                 summary: 'Permit added',
    //                 detail: data.message,
    //                 life: 2500
    //               });
    //               window.location.reload();
    //             },
    //             error: (error: any) => {
    //               this.spinnerService.hideLoading();
    //               this.toastService.add({
    //                 severity: 'error',
    //                 summary: 'Error adding permit',
    //                 detail: error.error.message,
    //                 life: 2500
    //               });
    //               //console.log(error);
    //             }
    //           })
    //         } else {
    //           this.spinnerService.hideLoading();
    //           this.toastService.add({
    //             severity: 'success',
    //             summary: 'Permit update',
    //             detail: data.message,
    //             life: 2500
    //           });
    //         }


    //         window.location.reload();
    //       },
    //       error: (error: any) => {
    //         this.spinnerService.hideLoading();
    //         this.toastService.add({
    //           severity: 'error',
    //           summary: 'Error updating permit',
    //           detail: error.error.message,
    //           life: 2500
    //         });
    //         //console.log(error);
    //       }
    //     })
    //   }

    // }

    if (type == 'Interview Preferance') {
      //console.log(this.jobPreferanceFormGroup.value);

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
              summary: 'Interview Preferance added',
              detail: data.message,
              life: 2500
            });
            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding Interview Preferance',
              detail: error.error.message,
              life: 2500
            });
            //console.log(error);
          }
        })
      }
      else {
        this.candidateService.putInterviewerjobpreference(updateObject[0]).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Interview Preferance update',
              detail: data.message,
              life: 2500
            });
            window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating Interview Preferance',
              detail: error.error.message,
              life: 2500
            });
            //console.log(error);
          }
        })
      }

    }

    if (type == 'Bank Details') {
      //console.log(this.jobPreferanceFormGroup.value);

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
            //console.log(error);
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
            //console.log(error);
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
          window.location.reload();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting skills',
            detail: error.error.message,
            life: 2500
          });
          //console.log(error);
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
          window.location.reload();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting employment',
            detail: error.error.message,
            life: 2500
          });
          //console.log(error);
        }
      })
    }

    // if (this.modalType == 'Education Qualification') {
    //   this.candidateService.deleteInterviewerEducations(this.dataToBeDeleted.userEducationID).subscribe({
    //     next: (data: any) => {
    //       this.spinnerService.hideLoading();
    //       this.toastService.add({
    //         severity: 'success',
    //         summary: 'Delete education',
    //         detail: data.message,
    //         life: 2500
    //       });
    //       window.location.reload();
    //     },
    //     error: (error: any) => {
    //       this.spinnerService.hideLoading();
    //       this.toastService.add({
    //         severity: 'error',
    //         summary: 'Error deleting education',
    //         detail: error.error.message,
    //         life: 2500
    //       });
    //       //console.log(error);
    //     }
    //   })
    // }

    // if (this.modalType == 'Work Permit') {
    //   this.candidateService.deleteInterviewerWorkpermits(this.dataToBeDeleted.userWorkPermitID).subscribe({
    //     next: (data: any) => {
    //       this.spinnerService.hideLoading();
    //       this.toastService.add({
    //         severity: 'success',
    //         summary: 'Delete permit',
    //         detail: data.message,
    //         life: 2500
    //       });
    //       window.location.reload();
    //     },
    //     error: (error: any) => {
    //       this.spinnerService.hideLoading();
    //       this.toastService.add({
    //         severity: 'error',
    //         summary: 'Error deleting permit',
    //         detail: error.error.message,
    //         life: 2500
    //       });
    //       //console.log(error);
    //     }
    //   })
    // }

    if (this.modalType == 'Interview Preferance') {
      //console.log(this.dataToBeDeleted);
      //console.log(this.userJobPreferences);


      this.candidateService.deleteInterviewerjobpreference(this.dataToBeDeleted.interviewPreferenceID).subscribe({
        next: (data: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Delete Interview Preferance',
            detail: data.message,
            life: 2500
          });
          window.location.reload();
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error deleting Interview Preferance',
            detail: error.error.message,
            life: 2500
          });
          //console.log(error);
        }
      })
    }

    if (this.modalType == 'Bank Details') {
      //console.log(this.dataToBeDeleted);
      //console.log(this.userJobPreferences);

      console.log(this.dataToBeDeleted);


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
          //console.log(error);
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
    //console.log(this.jobSeekerItems)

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
      } else {
        this.experienceFormArray.controls[index].get('endDate')?.enable()
        this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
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

  // userProjects: any

  setupUpdateFromGroup() {


    if (this.modalType == 'skills') {
      this.removekeySkillData(0)
      this.userSkills.forEach((skData: any) => {
        this.addKeySkill(skData)
      })
    }

    if (this.modalType == 'Employment') {
      // let projectTemp = []
      this.removexperienceData(0)
      this.userEmployments.forEach((skData: any, index: any) => {

        // if (this.userProjects) {
        //   projectTemp = this.userProjects.filter((project: any) => {
        //     return project.userEmploymentID == skData.userEmploymentID
        //   })
        //   projectTemp.forEach((insideProject: any, innerIndex: any) => {
        //     this.addProject(index, insideProject)
        //   })
        // }
        this.addexperience(skData)
        // this.removProjectData(index, 0)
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


  flterPreferedLocation(e: any) {
    // this.filteredFormatedCityForJobPreferance = JSON.parse(JSON.stringify(this.formattedCity));
    // this.filteredFormatedCityForJobPreferance = this.formattedCity.filter((item: any, index: number) => {
    //   return item.name.toLowerCase().includes(e?.filter?.toLowerCase() || '');
    // }).slice(0, 100);  
  }

  Languageitemss: any[] = [];

  filterLanguage(event: AutoCompleteCompleteEvent) {
    let temp: any = this.languages
    //console.log(temp);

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
    // if (this.isVerified !== 'verified') {
    //   this.toastService.add({
    //     severity: 'error',
    //     summary: 'Verification',
    //     detail: 'Please verify your Mobile number before proceeding further.',
    //     life: 3000
    //   });
    //   return
    // }
    this.spinnerService.showLoading()

    let formObject = { ...this.interviewerFormGroup.value, ...this.professionalDetailsFormGroup.value }
    formObject.language = formObject?.language?.toString()
    // formObject.phone = `${formObject.phoneISDCode}-${formObject.phone}`
    // console.log("nepal",{formObject})
    // return 

    if (this.imageData) {
      this.candidateService.updateCompanyUserProfile(this.imageData, formObject.userID).subscribe((data: any) => {
        formObject.profilePhoto = data.data
        this.candidateService.putInterviewerbasicDetails(formObject).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Basic details update',
              detail: data.message,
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
            //console.log(error);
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
            detail: data.message,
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
          //console.log(error);
        }
      })
    }


  }


  pdfUrl!: any


  viewResume() {
    if (!this.pdfUrl) return
    //console.log(this.pdfUrl);

    window.open(this.pdfUrl, '_blank');
    // this.pdfUrl = this.sanitizer.bypassSecurityTrustUrl(environment.companyProfileImg + this.loginData.user.containerName + '/' + this.pdfUrl);
  }

  handleFileUpload(event: any) {
    //console.log('Test File Upload Event:', event);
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
        //console.log("company logo", this.userProfile)
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail: 'Image updated successfully. Please click on Save button to update changes.',
        });
        this.validImage = true;
      };
    }
  }


}
