import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { MenuItem, MessageService, PrimeNGConfig } from 'primeng/api';
import { Subscription, combineLatest, debounceTime, lastValueFrom, take } from 'rxjs';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { selectCurrentCompany } from '../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { userRoleConstants } from '../../../shared/constants/shared.constants';
import { ISignUpFormGroup } from '../../../shared/models/signup-model';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { ICity, IMasterData, IState } from '../../../shared/models/master-data.model';
import { IMasterDataState, getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { CandidateSharedService } from '../../../shared/services/candidate.service';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { ActivatedRoute, Router } from '@angular/router';
import { Menu } from 'primeng/menu';
import { QuillEditorComponent } from 'ngx-quill';
import { CandidateService } from '../candidate.service';
import { CompanyService } from '../../company/services/company.service';
import { OtpVerificationService } from '../../../shared/components/otp-verification/otp-verification.service';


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

  otpPopup: boolean = false;
  isOtpSuccess: boolean = false;

  isVerified: string = ''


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
  isTelValid = false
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

  maritialArray: any[] = [
    { name: 'Single', value: 'single' },
    { name: 'Married', value: 'married' },
    { name: 'Divorced', value: 'divorced' },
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

  permitType: any[] = [
    { name: 'Work Permit', value: 'Work Permit' },
    { name: 'Permanent Residency', value: 'Permanent Residency' },
    { name: 'Temporary Residency', value: 'Temporary Residency' }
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
  locationSuggestionList: any = []
  showSuggestionDropdown = false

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
  filteredFormatedCityForCareerBreak: any[] = []
  filteredFormatedCityForJobPreferance: any[] = []

  ngOnInit() {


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
        // this.filteredFormatedCity = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
        // this.filteredFormatedCityForCareerBreak = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
        // this.filteredFormatedCityForJobPreferance = JSON.parse(JSON.stringify(this.formattedCity)).slice(0, 100);
      })
    });
    this.generateYears()

    this.route.params.subscribe((params: any) => {


      if (params?.id) {
        this.activeSection = params.id
        if (this.activeSection == 1) {
          this.buildFristPageData()
        }
        else if (this.activeSection == 2) {
          this.buildSecondPageData()
        }
        else {
          this.buildThirdPageData()
        }
      }
    })

    if (this.editorComponent && this.editorComponent.quillEditor) {
      this.editorComponent.quillEditor.format('color', '#000000');
    }

    if (this.activeSection == 2) {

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

    this.obs = this.candidateFormGroup?.controls['address']?.valueChanges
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
    // this.checkMobileVerified();

  }

  currentSelectedLocation: any

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data
    //console.log("currentSelectedLocation", data);
    this.candidateFormGroup.get('countryID')?.setValue(this.loginData?.user.countryID)
    this.candidateFormGroup.get('stateID')?.setValue(null)
    this.candidateFormGroup.get('cityID')?.setValue(null)
    this.candidateFormGroup.get('postalCode')?.setValue(null)
    let result = await lastValueFrom(this.companyService.getPlaceDetailLocal(this.currentSelectedLocation.place_id))
    this.showSuggestionDropdown = false
    this.currentSelectedLocation = result?.result
    this.candidateFormGroup.get('address')?.setValue(result?.result?.name)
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
          this.candidateFormGroup.get('countryID')?.setValue(selectedCountry[0]?.countryID)
          this.setStates(selectedCountry[0]?.countryID)
        }
      }
    })

    if (selectedCountry[0].countryID != this.loginData?.user.countryID) {

      let originalCountry = this.masterData?.countries
      originalCountry = countryListTemp.filter((daat: any) => {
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
      return
    }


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
          this.candidateFormGroup.get('stateID')?.setValue(selectedState[0].stateID)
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

    console.log('form value', this.candidateFormGroup.value);


  }

  async serachLocations(data: any) {
    //console.log("location data", data);
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    //console.log("location search result", result);
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }

  obs: Subscription = new Subscription


  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false
    }, 200)
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(this.companyService.validateAddressLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    //console.log(result);
  }

  isCanada = false
  ////////////////////// first page group list///////////////////
  buildFristPageData() {

    ///////////////////////////////////////////// Basic Details Form Group  //////////////////////////////////////////////////////////
    this.candidateFormGroup = new FormGroup({
      userID: new FormControl(this.loginData?.user.userID),
      phone: new FormControl(''),
      userProfileID: new FormControl(0),
      detailID: new FormControl(0),
      address: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      cityID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      stateID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      postalCode: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5), Validators.maxLength(10)] }),
      professionalSummary: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      executiveSummary: new FormControl(''),
      email: new FormControl(this.loginData?.user?.email),
      countryID: new FormControl(this.loginData?.user.countryID, Validators.required),
      mobile: new FormControl(this.loginData?.user.mobile.startsWith('+') ? this.loginData?.user.mobile.split('-')[1] : this.loginData?.user.mobile),
      phoneISDCode: new FormControl(''),
      isFresher: new FormControl(false),
      overallExperience: new FormControl('', { nonNullable: true, validators: [Validators.required] }),

    })
    this.setStates(this.candidateFormGroup.value.countryID)
    this.masterData?.countries?.forEach((e: any) => {
      if (e.countryID == this.loginData?.user.countryID) {
        this.selectedCountry = e.isdCode
        if (e.countryName == "Canada") {
          this.isCanada = true
        }
      }
    })

    ///////////////////////////////////////////// Basic Details Form Group  //////////////////////////////////////////////////////////


    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////
    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      maritalStatus: new FormControl(''),
      dateOfBirth: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      language: new FormControl([], { nonNullable: true, validators: [Validators.required] }),

    })
    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////
  }
  //////////////////// first page group list ///////////



  /////////////second page group list //////////////////////////////////////////////////
  buildSecondPageData() {
    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: this.loginData?.userDetail?.overallExperience > 0 ? new FormArray([this.createKeySkillFormArray()]) : new FormArray([])
      // this.createKeySkillFormArray()
    })
    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////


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
  //////////////second page group list //////////////////////////////////////////////////


  /////////// third page group list //////////////////////////////////////////////////////////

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
    ///////////////////////////////////////////// Verification Form Group  //////////////////////////////////////////////////////////

    /////////////////////////////////////////// Refrence Verification /////////////////////////////// 
    this.RefrenceVerificationFromGroup = new FormGroup({
      refrenceVerificationData: new FormArray([])
    })
    /////////////////////////////////////////// Refrence Verification /////////////////////////////// 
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
      yearsOfExperience: new FormControl(null, { nonNullable: true, validators: [Validators.required] }),
      isPrimary: new FormControl(true),
    })
  }

  addKeySkill() {
    this.keySkillsFormArray.push(this.createKeySkillFormArray())
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index)
  }

  ///////////////////////////////////////////// Key Skill Form Group functions ends  //////////////////////////////////////////////////////////



  ///////////////////////////////////////////// Employment Form Group functions  //////////////////////////////////////////////////////////


  get experienceFormArray() {
    return this.experienceFormGroup?.get('experienceData') as FormArray
  }

  createxperienceFormArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userEmploymentID: new FormControl(0),
      companyName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      industryID: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      // isBuyoutAvailable: new FormControl(true),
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
      media: new FormControl(''),
      userProjects: new FormArray([this.createProjectArray()])
    })
  }

  addexperience() {
    this.experienceFormArray.push(this.createxperienceFormArray())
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

  createProjectArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userProjectID: new FormControl(0),
      userEmploymentID: new FormControl(0),
      projectTitle: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      status: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      role: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      teamSize: new FormControl(''),
      duration: new FormControl(''),
      skills: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      description: new FormControl(''),
    })
  }

  addProject(index: any) {
    // const userProjectsArray = this.experienceFormArray.controls[index]?.get('userProjects') as FormArray;
    // userProjectsArray.push(this.createProjectArray());
    this.getProjectsFormArray(index).push(this.createProjectArray());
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

  createEducationalQualificationArray() {

    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID),
      userEducationID: new FormControl(0),
      school: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      degreeID: new FormControl('', { validators: [Validators.required] }),
      fieldOfStudy: new FormControl(''),
      startDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      startDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      endDateMonth: new FormControl('', { nonNullable: true, validators: [] }),
      endDateYear: new FormControl('', { nonNullable: true, validators: [] }),
      startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      grade: new FormControl(''),
      gradingsystemID: new FormControl(1),
      activities: new FormControl(''),
      description: new FormControl(''),
    })
  }

  addEducationalQualification() {
    this.EducationalQualificationArray.push(this.createEducationalQualificationArray())
  }

  removEducationalQualificationData(index: any) {
    this.EducationalQualificationArray.removeAt(index)
  }

  ///////////////////////////////////////////// Educational Qualification Form Group functions ends  //////////////////////////////////////////////////////////


  ///////////////////////////////////////////// Career break Form Group functions  //////////////////////////////////////////////////////////


  get careerBreakFormArray() {
    return this.careerBreakFormGroup.get('careerBreakData') as FormArray
  }

  createcareerBreakFormArray() {
    return new FormGroup({
      userProfileID: new FormControl(this.loginData?.userDetail?.userProfileID, { nonNullable: true, validators: [Validators.required] }),
      userCareerBreakID: new FormControl(0),
      haveTakenCareerBreak: new FormControl(true, { nonNullable: true, validators: [Validators.required] }),
      careerBreakType: new FormControl(''),
      cityID: new FormControl(''),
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

  ///////////////////////////////////////////// Career break Form Group functions ends  //////////////////////////////////////////////////////////




  ///////////////////////////////////////////// WrokPermit Form Group functions  //////////////////////////////////////////////////////////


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

  ///////////////////////////////////////////// WrokPermit Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Job Preferance Form Group functions  //////////////////////////////////////////////////////////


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
      openToWork: new FormControl(true),
    })
  }

  addJobPreferance() {
    this.JobPreferanceArray.push(this.createJobPreferanceArray())
  }

  removJobPreferanceData(index: any) {
    this.JobPreferanceArray.removeAt(index)
  }

  ///////////////////////////////////////////// Job Preferance Form Group functions ends  //////////////////////////////////////////////////////////



  ///////////////////////////////////////////// Refrence Verification Form Group functions  //////////////////////////////////////////////////////////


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

  ///////////////////////////////////////////// Refrence Verification Form Group functions ends  //////////////////////////////////////////////////////////


  updateCandidateDetails(): void {
    this.activeSection = this.activeSection + 1
  }

  async submitCandidateDetails() {
    if (this.activeSection == 1) {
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

      this.markAllAsTouched(this.candidateFormGroup)
      this.markAllAsTouched(this.professionalDetailsFormGroup)

      if (this.candidateFormGroup.invalid || this.professionalDetailsFormGroup.invalid) return
      this.loadingService.showLoading()
      // this.loadingService.hideLoading();

      let formObject = { ...this.candidateFormGroup.value, ...this.professionalDetailsFormGroup.value }
      formObject.language = formObject?.language?.toString()
      // formObject.phone = `${formObject.phoneISDCode}-${formObject.phone}`
      // console.log({formObject})
      // return 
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
          this.loginData = userDetailObject
          this.activeSection = 2
          this.loadingService.hideLoading()
          this.buildSecondPageData()
          this.experienceFormArray.controls.forEach((data, index) => {
            if (this.experienceFormArray.controls[index].get('isWorkingCurrently')) {
              this.experienceFormArray.controls[index].get('endDate')?.disable()
              this.experienceFormArray.controls[index].get('endDate')?.setValue(null)
            } else {
              this.experienceFormArray.controls[index].get('endDate')?.enable()
              this.experienceFormArray.controls[index].get('noticePeriod')?.setValue(null)
            }
          })

        },
        error: (err: any) => {
          this.loadingService.hideLoading()
          //console.log(err);
        }
      })


    }
    else if (this.activeSection == 2) {

      this.keySkillsFormGroup.markAllAsTouched()
      this.experienceFormGroup.markAllAsTouched()
      this.careerBreakFormGroup.markAllAsTouched()
      this.educationalQualificationFormGroup.markAllAsTouched()
      this.workPermitFromGroup.markAllAsTouched()
      this.jobPreferanceFormGroup.markAllAsTouched()
      if (this.careerBreakFormGroup.invalid || this.keySkillsFormGroup.invalid || this.experienceFormGroup.invalid || this.educationalQualificationFormGroup.invalid || this.jobPreferanceFormGroup.invalid || this.workPermitFromGroup.invalid) return

      this.loadingService.showLoading()

      let formObject: any = { 'userQualifications': null, 'userSkills': [...this.keySkillsFormGroup.value.keySkillData], 'userEmployments': [...this.experienceFormGroup.value.experienceData], 'userCareerBreak': [...this.careerBreakFormGroup.value.careerBreakData], 'userProjects': [...this.ProjectFormGroup.value.projectData], 'userEducation': [...this.educationalQualificationFormGroup.value.educationalArrayData], 'userWorkPermits': [...this.workPermitFromGroup.value.workPermitData], 'userJobPreferences': [...this.jobPreferanceFormGroup.value.jobPreferanceData] }

      Object.keys(formObject).forEach((key: string) => {
        if (formObject[key]) {
          let temp = formObject[key]
          if (temp?.length >= 1) {
            ////// Used Only when month and year in dropdown value //////////////////////
            // temp.forEach((keyValue: any, index: any) => {
            //   //console.log(keyValue, index)
            //   Object.keys(keyValue).forEach((childKeyValues: any) => {
            //     if (childKeyValues == 'startDate' || childKeyValues == 'endDate') {
            //       if (childKeyValues == 'startDate') {
            //         //console.log(formObject[key])
            //         //console.log(formObject[key][index])
            //         //console.log(formObject[key][index].startDateMonth)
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

      if (formObject.userProjects?.length > 0) {
        formObject.userProjects.forEach((projectData: any, index: any) => {
          formObject.userProjects[index].skills = formObject.userProjects[index].skills.toString()
        })
      }

      if (formObject.userEducation?.length > 0) {
        formObject.userEducation.forEach((educationData: any, index: any) => {
          formObject.userEducation[index].activities = formObject.userEducation[index].activities.toString()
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

      //console.log(formObject)

      // return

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
          //console.log(err);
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
                this.router.navigateByUrl('/jobseeker/candidate-dashboard')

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
    //console.log(e);
    if (!e.validNumber)
      this.isVerified = '';
    const checkPrevSetMobile = this.candidateFormGroup?.get('mobile')?.value;
    this.candidateFormGroup?.get('mobile')?.setValue(e.number);
    // this.selectedCountry = e.number;
    this.candidateFormGroup?.get('mobileISDCode')?.setValue(e.countryCode)
    this.isMobileValid = e.validNumber
    if (this.isMobileValid && checkPrevSetMobile !== e.number) {
      //uncomment
      // this.checkMobileVerified();
    }
  }

  updateRefrenceValue(e: any, index: any) {
    this.RefrenceVerificationArray?.controls[index]?.get('mobileNumber')?.setValue(e.number)
    this.RefrenceVerificationArray?.controls[index]?.get('mobileISDCode')?.setValue(e.countryCode)
    this.RefrenceVerificationArray?.controls[index]?.get('isMobileValid')?.setValue(e.validNumber)
  }

  updateTelValue(e: any) {
    //console.log(e);
    this.candidateFormGroup?.get('phone')?.setValue(e.number)
    this.candidateFormGroup?.get('phoneISDCode')?.setValue(e.countryCode)
    this.isTelValid = e.validNumber
  }

  setStates(countryId: any): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
  }

  setCities(stateId: any): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  pSearch(e: any) {
    //console.log('from search', e)
  }

  pKeyup(e: any) {
    //console.log('from key up', e)
  }


  selectedItems: any[] | undefined;

  Languageitemss: any = ["Nepali", "English", "Spanish"];

  clearValue() {
    this.Languageitemss = null;
  }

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
    console.log(this.Languageitemss);

  }

  generateYears() {
    const years = [];
    for (let year = 1990; year <= 2030; year++) {
      years.push({ name: year, value: year });
    }
    //console.log(years);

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
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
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
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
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

  searchCity(e: any, isCareerBreak: boolean) {
    // //console.log(e);

    // if(isCareerBreak)
    // {
    //   this.filteredFormatedCityForCareerBreak = JSON.parse(JSON.stringify(this.formattedCity));
    //   this.filteredFormatedCityForCareerBreak = this.formattedCity.filter((item: any, index: number) => {
    //     return item.name.toLowerCase().includes(e?.filter?.toLowerCase() || '');
    //   }).slice(0, 100);  
    // }
    // else{
    // this.filteredFormatedCity = JSON.parse(JSON.stringify(this.formattedCity));
    // this.filteredFormatedCity = this.formattedCity.filter((item: any, index: number) => {
    //   return item.name.toLowerCase().includes(e?.filter?.toLowerCase() || '');
    // }).slice(0, 100);  
    // }


  }

  flterPreferedLocation(e: any) {
    // this.filteredFormatedCityForJobPreferance = JSON.parse(JSON.stringify(this.formattedCity));
    // this.filteredFormatedCityForJobPreferance = this.formattedCity.filter((item: any, index: number) => {
    //   return item.name.toLowerCase().includes(e?.filter?.toLowerCase() || '');
    // }).slice(0, 100);  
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
    let userDetailObject = { ...this.loginData, isKYC: true }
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
    this.candidateFormGroup.get('overallExperience')?.setValue(0)
  }

  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber)
    }, 100)
  }


  onVerifyClick() {
    if (this.candidateFormGroup?.value?.mobile) {
      this.loadingService.showLoading();
      this.otpVerificationService.sendotp(`+${this.selectedCountry}-${this.candidateFormGroup.value.mobile}`).subscribe(res => {
        // console.log(res);
        this.otpPopup = true;
        // this.toastService.add({
        //   severity: 'success',
        //   summary: 'Send OTP',
        //   detail: `OTP has been send successfully.`
        // });
        this.loadingService.hideLoading();
      }, (error) => {
        this.loadingService.hideLoading();
        // this.otpPopup = true;
        this.toastService.add({
          summary: 'Send OTP',
          severity: 'error',
          detail: `Error ${error.message}`,
        })
      })
    }
  }



  checkMobileVerified() {

    if (this.candidateFormGroup?.value?.mobile && this.candidateFormGroup?.value?.mobile.length > 3) {
      // this.loadingService.showLoading();

      const phoneNumber = encodeURIComponent(`+${this.selectedCountry}-${this.candidateFormGroup.value.mobile}`);
      this.otpVerificationService.ismobileverified(phoneNumber).subscribe(res => {
        if (res.data) {
          this.isVerified = 'verified';
        }
        else {
          this.isVerified = 'notverified';
        }
        // this.loadingService.hideLoading();
      }, (error) => {
        // this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Mobile Verification',
          severity: 'error',
          detail: `Error ${this.userService.getErrorMassage()}`,
        });
      });
    }
    // this.isVerified = 'notverified'
  }

  closingOtpPopup(event: boolean) {
    this.otpPopup = false;
    if (event)
      this.checkMobileVerified();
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

}

