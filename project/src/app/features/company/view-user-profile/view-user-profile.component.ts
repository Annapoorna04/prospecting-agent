import { Component, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { CompanyService } from '../services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ICity, ISkill, IState } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { NavigationExtras, NavigationStart, Router, Event, ActivatedRoute } from '@angular/router';
import { debounceTime, lastValueFrom, Subscription } from 'rxjs';
import { PostJobService } from '../job-post/post-job.service';
import { OtpVerificationService } from '../../../shared/components/otp-verification/otp-verification.service';
import { CommonService } from '../../../shared/services/common.service';
import { HeaderNavbarComponent } from '../../../shared/components/layout/header-navbar/header-navbar.component';
import { Renderer2, ElementRef, AfterViewInit } from '@angular/core';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';

@Component({
  selector: 'hb-view-user-profile',
  templateUrl: './view-user-profile.component.html',
  styleUrl: './view-user-profile.component.scss',
})
export class ViewUserProfileComponent implements AfterViewInit {
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!: HeaderNavbarComponent;
  activeTabIndex = 0;

  @Input() candidateID!: any;
  @Input() fromInnerTab = false
  @Input() isSpecial = false


  isVerified = '';
  selectedCountry: any;
  isCanada: boolean = false;
  selectedCountryName: string = '';
  masterData: any;
  visible: boolean = false;
  gender = [
    {
      genderName: 'Male',
    },
    {
      genderName: 'Female',
    },
  ];
  maxDate: Date = new Date();
  basicDetailsFormGroup = new FormGroup({
    role: new FormControl(null),
    department: new FormControl(null, [Validators.required]),
    gender: new FormControl(null, [Validators.required]),
    dob: new FormControl<null | any>(null, [Validators.required]),
    countryID: new FormControl(null, [Validators.required]),
    stateID: new FormControl(null, [Validators.required]),
    cityID: new FormControl(null, [Validators.required]),
    address: new FormControl('', [Validators.required]),
    zipCode: new FormControl(''),
    postalCode: new FormControl('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
    userSkills: new FormControl(''),
    yearsOfExperience: new FormControl(0, [Validators.required]),
    monthsOfExperience: new FormControl(0, [Validators.required]),
    isPrimary: new FormControl(false, [Validators.required]),
    phoneNumber: new FormControl(''),
    phoneISDCode: new FormControl(''),
    overallExperience: new FormControl(0, [Validators.required]),
  });
  number: string = '';
  isPhoneValid = false;
  loginData: any;
  filter: boolean = true;
  dropdownOpen = false;
  currentIndex: number | null = null;
  searchTerm: string = '';
  keySkillsFormGroup: any;
  states?: IState[] = [];
  cities?: ICity[] = [];
  fetchedData: any;
  userSkills: any[] = [];
  validImage = false;
  initialSkillsArray: any[] = []

  userImageUrl: any;
  userProfile = {
    userProfile: "dGVzdA==",
    userProfileFileType: "png",
  }
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };

  filterForm: FormGroup = new FormGroup({})

  paginationArray: any[] = []
  interviewsList: any = []
  totalRecords: number = 0;
  
  clonedFetchedData: any;
  private routerSubscription?: Subscription;
  interviewTypeList: any = []
  interviewRounds: any[] = []
  isImageChanged: boolean = false;
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;

  interviewStatusList = [
    { name: 'AppShortlisted', value: 'AppShortlisted' },
    { name: 'AppNotShortlisted', value: 'AppNotShortlisted' },
    { name: 'Canceled', value: 'Canceled' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackRemaining', value: 'FeedbackRemaining' },
  ]

  sortByList = [
    { name: 'Total experience asc', value: true },
    { name: 'Total experience desc', value: false }
  ]

  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]

  fethedUser: any
  previewMode = false
  initialMonthsOfExperience: number = 0;
  initialYearsOfExperience: number = 1;
  
  constructor(
    private store: Store<IAppState>,
    private service: CompanyService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private router: Router,
    private route: ActivatedRoute,
    private jobPostService: PostJobService,
    private fb: FormBuilder,
    private otpVerificationService: OtpVerificationService,
    private CommonService: CommonService,
    private commonService: CommonService,
    private renderer: Renderer2, private el: ElementRef
  ) {
    this.userImageUrl = this.images.dummy;

    this.route.queryParams.subscribe((params: any) => {

      if (params?.userId) {
        this.fethedUser = params?.userId
        this.previewMode = true
      } else {
        this.toastService.add({
          severity: 'error',
          summary: 'User Profile',
          detail: `Company user profile not available.`
        });
      }
    })

  }

  focusStreet(){
    this.obs = this.basicDetailsFormGroup?.controls['address']?.valueChanges
      .pipe( 
        debounceTime(500))
      .subscribe((data: any) => {

        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });
  }

  ngOnInit() {
    this.loginData = this.userService.getLoginData();
    this.store.select(selectMasterData).subscribe((masterData) => {
      this.masterData = masterData;
      if (!!this.loginData?.mobile) {
        this.phoneNumAndISDCode();
      }

    });
    this.interviewTypeList = JSON.parse(JSON.stringify(this.masterData?.interviewTypes))

    this.fetchUserData(this.fethedUser);

    this.routerSubscription = this.router.events.subscribe((event: Event) => {
      if ((event as any).url != '/company/view-user' && event instanceof NavigationStart) {
        // Handle navigation start event

        if (!this.disableSaveButton()) {
          alert('Unsaved changes detected! Please save changes before proceeding.');
          const extras: NavigationExtras = {
            skipLocationChange: true // Prevents the URL from updating
          };
          this.router.navigate([], extras);
        }
      }
    })
    this.buildForm();
    this.fetchAllInterviews();
    this.interviewRounds = this.generateArray();
    if (!!this.loginData?.mobile) {
      this.phoneNumAndISDCode();
    }
  }


  cancelModalEdit() {
    this.visible = false;
    if (!!this.loginData?.mobile) {
      this.phoneNumAndISDCode();
    }
  }
  
  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
  }
  
  fetchUserData(userId?: any) {
    this.loadingService.showLoading();
    this.service.getCompanyUser(userId ? userId : this.loginData.userID).subscribe({
      next: (data: any) => {

        this.loadingService.hideLoading();
        this.fetchedData = data.data;

        if (data.data.dateOfBirth) {
          this.fetchedData.dateOfBirth = new Date(data.data.dateOfBirth)
        }
        this.clonedFetchedData = JSON.parse(JSON.stringify(this.fetchedData))
        this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills))

        this.userProfile = this.fetchedData.profilePhoto
        if (this.fetchedData?.profilePhoto) {
          this.CommonService.getFiles(this.fetchedData?.profilePhoto).subscribe({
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
            }, error: (err: Error) => {
              this.validImage = false;
            }
          })
        }

        this.basicDetailsFormGroup.patchValue({
          role: this.fetchedData?.industryRoleID,
          department: this.fetchedData?.departmentID,
          gender: this.fetchedData?.gender,
          dob: this.fetchedData.dateOfBirth ? new Date(this.fetchedData.dateOfBirth) : '',
          countryID: this.fetchedData?.countryID,
          stateID: this.fetchedData?.stateID,
          cityID: this.fetchedData?.cityID,
          address: this.fetchedData?.address,
          postalCode: this.fetchedData?.postalCode,
          overallExperience: this.fetchedData?.overallExperience,
        });
        this.userSkills = this.fetchedData?.userSkills;
        this.setStates(this.fetchedData?.countryID);
        this.setCities(this.fetchedData?.stateID);
        this.setPhoneNumber();
        this.loginData.mobile = this.fetchedData?.mobile;
        this.phoneNumAndISDCode();
        if(this.selectedCountry === ""){
          this.selectedCountry = this.getIsdCodeByCountryId(this.fetchedData?.countryID)
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      },
    });
  }

  showDialog() {
    this.ngOnInit()
    this.visible = true;
    this.setPhoneNumber();
    if (!!this.loginData?.mobile) {
      this.phoneNumAndISDCode();
    }
    setTimeout(()=>{this.ngAfterViewInit()},200)
  }


  onUpdate() {
    // this.visible = false;
    //uncomment
    if (this.isVerified === 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000
      });
      return
    }  
    this.basicDetailsFormGroup.markAllAsTouched()
    if (this.basicDetailsFormGroup.invalid) {
      return
    }
    this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
    this.fetchedData.mobile = this.number;
    this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
    this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
    this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
    this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
    this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
    this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
    this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
    this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
    this.fetchedData.userSkills = this.userSkills;
    this.visible = false

    this.toastService.add({
      summary: 'Basic Details',
      severity: 'success',
      detail: 'Details updated successfully. Please click on Save button to save changes.',
    });
  }
  imageData: any

  updateUserProfile() {
    this.loadingService.showLoading()
    let temp = this.preparePayload()


    temp.userSkills.forEach((e: any, index: any) => {
      temp.userSkills[index]['userProfileID'] = temp.userProfileID
    })

    if (this.imageData) {
      this.service.updateCompanyUserProfile(this.imageData, this.fetchedData.userID).subscribe((data: any) => {
        temp.profilePhoto = data.data
        let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
        userData.profilePhoto = data.data;
        localStorage.setItem('loginData', JSON.stringify(userData));
        this.headerCompnent.setUserImage();
        this.isImageChanged = false;
        this.service.updateCompanyUserNew(temp).subscribe({
          next: (data: any) => {
            this.toastService.add({
              severity: 'success',
              summary: 'Company user update',
              detail: 'Company details saved successfully.',
              life: 3000
            });
            this.fetchUserData();
            this.loadingService.hideLoading()
          },
          error: (err: any) => {
            this.toastService.add({
              severity: 'error',
              summary: 'Company user update',
              detail: err?.message,
            });
            this.loadingService.hideLoading()
          }
        })

      }, error => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Company user update',
          detail: this.userService.getErrorMassage()
        });
      })

    } else {
      this.service.updateCompanyUserNew(temp).subscribe({
        next: (data: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Company user update',
            detail: 'Company details saved successfully.',
            life: 3000
          });
          this.fetchUserData();
          this.loadingService.hideLoading()
        },
        error: (err: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Company user update',
            detail: err?.message,
          });
          this.loadingService.hideLoading()
        }
      })

    }



  }

  getSkills(data: any) {
    let temp: any = [];
    if (data?.length >= 1) {
      data.forEach((dat: any) => {
        let transformedValue =
          this.masterData?.skills?.find((c: any) => c.skillID === dat.skillID)
            ?.skillName ?? '';
        let yearsAndMonths = this.applyMonthsToYearAndMonths(dat.yearsOfExperience);
        temp.push(` ${transformedValue} [${yearsAndMonths}]`);
      });
    }
    return temp.toString();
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

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter((s: any) => s.countryID === countryId)
      .sort((a: any, b: any) => a.stateName.localeCompare(b.stateName));
    this.setCities(this.basicDetailsFormGroup.controls.stateID.value);

  }

  onCountryChange() {
    this.basicDetailsFormGroup.controls.zipCode.setValue('');
    this.basicDetailsFormGroup.controls.postalCode.setValue('');
    this.basicDetailsFormGroup.controls.cityID.setValue(null);
    this.cities = [];
  }

  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter((s: any) => s.stateID === stateId)
      ?.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
  }

  addSkills() {
    let skills: any = [];
    const index = this.userSkills.findIndex(
      (skill) =>
        skill.skillID === this.basicDetailsFormGroup.controls.userSkills.value
    );
    if (index !== -1) {
      this.userSkills[index].yearsOfExperience =
      (this.basicDetailsFormGroup.controls.yearsOfExperience.value !== null ?  (this.basicDetailsFormGroup.controls.yearsOfExperience.value * 12) + (this.basicDetailsFormGroup.controls.monthsOfExperience.value !== null? this.basicDetailsFormGroup.controls.monthsOfExperience.value : 0) : 0);
    } else {
      skills = {
        userProfileID: this.fetchedData.userprofileID,
        userSkillID: 0,
        isPrimary: this.basicDetailsFormGroup.controls.isPrimary.value,
        skillID: this.basicDetailsFormGroup.controls.userSkills.value,
        yearsOfExperience:
        (this.basicDetailsFormGroup.controls.yearsOfExperience.value !== null ?  (this.basicDetailsFormGroup.controls.yearsOfExperience.value * 12) + (this.basicDetailsFormGroup.controls.monthsOfExperience.value !== null? this.basicDetailsFormGroup.controls.monthsOfExperience.value : 0) : 0),
        modifiedBy: null,
        modifiedDate: null,
        isActive: true,
      };
      this.userSkills.push(skills);

    }


    this.basicDetailsFormGroup.controls.userSkills.reset();
    this.basicDetailsFormGroup.controls.yearsOfExperience.setValue(0);
    this.basicDetailsFormGroup.controls.monthsOfExperience.setValue(0);
  }

  removeSkill(skill: any) {
    this.userSkills = this.userSkills.filter(
      (skills) => skills.skillID !== skill.skillID
    );
  }

  updateValue(e: any) {
    this.selectedCountryName = e?.countryName ?? '';
      if (!e.validNumber)
        this.isVerified = '';
      const checkPrevSetMobile = this.basicDetailsFormGroup?.get('phoneNumber')?.value;
      this.basicDetailsFormGroup?.get('phoneNumber')?.setValue(e.number);
      this.basicDetailsFormGroup
        ?.get('phoneISDCode')
        ?.setValue(e.countryCode.substring(1));
      this.selectedCountry = e.countryCode.substring(1);
      this.number = e.countryCode + '-' + e.number;
      this.isPhoneValid = e.validNumber;
      if(e.countryCode == '+91'){
        this.isVerified = ''
        this.isCanada = false;
      }else if(this.selectedCountryName !== "United States"){
        this.isCanada = true;
      }else{
        this.isCanada = false;
      }
    }

  preparePayload() {


    let formObject = {
      ...this.fetchedData,
      ...{
        gender: this.basicDetailsFormGroup.value.gender,
        maritalStatus: '',
        dateOfBirth: this.basicDetailsFormGroup.controls.dob.value,
        language: '',
        address: this.basicDetailsFormGroup.controls.address.value,
        stateID: this.basicDetailsFormGroup.controls.stateID.value,
        cityID: this.basicDetailsFormGroup.controls.cityID.value,
        postalCode: this.basicDetailsFormGroup.controls.postalCode.value,
        professionalSummary: '',
        executiveSummary: '',
        industryRoleID: this.basicDetailsFormGroup.controls.role.value,
        departmentID: this.basicDetailsFormGroup.controls.department.value,
        userID: this.loginData.userID,
        phone: '',
        profilePhoto: this.userProfile,
        mobile: this.number,
        countryID: this.basicDetailsFormGroup.controls.countryID.value,
        userSkills: this.updateSkillPayload(),
        createdBy: null,
        createdDate: new Date(),
        modifiedBy: null,
        modifiedDate: new Date(),
        isActive: true,
        detailID: this.fetchedData.detailID,
        userprofileID: this.fetchedData.userprofileID,
        overallExperience: this.basicDetailsFormGroup.controls.overallExperience.value,
      }
    }
    return formObject
  }

  updateSkillPayload() {
    let initialTemp = [...JSON.parse(JSON.stringify(this.initialSkillsArray))]
    let currentTemp = [...JSON.parse(JSON.stringify(this.userSkills))]
    let newArray: any[] = []
    currentTemp.forEach((initialData: any) => {
      let findTemp = initialTemp.find((dat: any) => dat.skillID == initialData.skillID)
      let formObject = { ...initialData }

      if (findTemp && (findTemp.yearsOfExperience != initialData.yearsOfExperience)) {
        formObject.action = 'UPDATE'
        newArray.push(formObject)
      }
      else if (!findTemp && initialData.userSkillID == 0) {
        formObject.action = 'CREATE'
        newArray.push(formObject)
      }
    })

    initialTemp.forEach((currentData: any) => {
      let findTemp = currentTemp.find((dat: any) => dat.skillID == currentData.skillID)
      if (!findTemp) {
        let formObject = { ...currentData }
        formObject.action = 'DELETE'
        newArray.push(formObject)
      }
    })
    return newArray
  }


  setPhoneNumber() {
    let match = this.fetchedData?.mobile?.match(/\+(\d+)-(\d+)/);
    if (match) {
      const currentCountryIsd = match[1];
      const remainingNumbers = match[2];
      this.basicDetailsFormGroup
        .get('phoneISDCode')
        ?.setValue(currentCountryIsd);
      this.basicDetailsFormGroup.get('phoneNumber')?.setValue(remainingNumbers);
    }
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
          detail: 'Image updated successfully. Please click on Save button to update changes.',
        });
        this.isImageChanged = true;
        this.validImage = true;
      };
    }
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();
    reader.readAsDataURL(file); // read file as data url
    reader.onload = (event) => { // called once readAsDataURL is completed
      this.userImageUrl = event.target?.result;
    }
  }

  disableSaveButton(): boolean {
    if (this.deepValueEqual(this.clonedFetchedData, this.fetchedData) && !this.isImageChanged) {
      return true;
    } else return false
  }

  deepValueEqual(obj1: any, obj2: any): boolean {
    const stringifiedObj1 = JSON.stringify(obj1);
    const stringifiedObj2 = JSON.stringify(obj2);

    return stringifiedObj1 === stringifiedObj2;
  }


  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [1],
      pageSize: [10],
      interviewStatus: [null],
      interviewType: [null],
      interviewRound: [null],
      sortBy: [true],
      searchParameter: [null],
      jobPostID: [null],
      companyID: [null]
    })
  }

  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }

  fetchAllInterviews() {
    this.loadingService.showLoading()

    let formObject = { ...this.filterForm.value }
    formObject.interviewType = this.filterForm.value.interviewType == "" || this.filterForm.value.interviewType == null ? [] : [this.filterForm.value.interviewType]
    formObject.interviewRound = this.filterForm.value.interviewRound == "" || this.filterForm.value.interviewRound == null ? [] : [this.filterForm.value.interviewRound]
    formObject.interviewStatus = this.filterForm.value.interviewStatus == "" || this.filterForm.value.interviewStatus == null ? [] : [this.filterForm.value.interviewStatus]
    formObject.userID = this.loginData.userID

    this.jobPostService.getInterviews(formObject).subscribe({
      next: (data: any) => {

        this.paginationArray = []
        this.interviewsList = data.data.interviewSearchData;
        this.totalRecords = data.data.totalRecords;
        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }


        this.loadingService.hideLoading()
      },
      error: (err: any) => {
        this.loadingService.hideLoading()
      }
    })
  }

  generateArray() {
    let array = [];
    for (let i = 1; i <= 10; i++) {
      array.push({ interviewRound: 'Round' + i, value: i });
    }
    return array;
  }

  redirectTo(data: any) {
    this.router.navigateByUrl(`company/interviewer-profile/${data.userID}`)
  }

  redirectToCandidate(data: any) {
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${data.candidateID}?activeTab=0`)
  }

  redirectToJob(data: any) {
    this.router.navigateByUrl(`company/jobs/view-jobs/${data.jobPostID}?activeTab=0`)
  }

  getColor(text: string): string {
    switch (text) {
      case 'Scheduled':
        return '#1BA80F';
      case 'Cancel':
        return '#E0656B';
      case 'Reject':
        return '#E0656B';
      case 'Not Shortlisted':
        return '#0465CB';
      case 'Re-Scheduled':
        return '#0465CB';
      default:
        return '#1BA80F';
    }
  }
  currentSelectedLocation: any
  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data

    this.basicDetailsFormGroup.get('countryID')?.setValue(this.loginData?.countryID)
    this.basicDetailsFormGroup.get('stateID')?.setValue(null)
    this.basicDetailsFormGroup.get('cityID')?.setValue(null)
    this.basicDetailsFormGroup.get('postalCode')?.setValue(null)
    this.loadingService.showLoading();
    try {
      let result = await lastValueFrom(this.service.getPlaceDetailLocal(this.currentSelectedLocation.place_id))
      this.showSuggestionDropdown = false
      this.currentSelectedLocation = result?.result
      this.basicDetailsFormGroup.get('address')?.setValue(result?.result?.name)

      let temp = result?.result
      let countryListTemp: any = this.masterData?.countries
      let selectedCountry: any
      temp.address_components.forEach((e: any) => {
        if (e?.types?.includes("country")) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
          })
          if (selectedCountry.length > 0) {
            this.basicDetailsFormGroup.get('countryID')?.setValue(selectedCountry[0]?.countryID)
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
            this.basicDetailsFormGroup.get('stateID')?.setValue(selectedState[0].stateID)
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
            this.basicDetailsFormGroup.get('cityID')?.setValue(selectedCity[0].cityID);
            break; // Exit the loop once the condition is met
          }
        }
      }

      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes("postal_code")) {
          this.basicDetailsFormGroup.get('postalCode')?.setValue(e?.long_name)
        }
      })
    }
    catch {
    } finally {
      this.loadingService.hideLoading()
    }
  }

  async serachLocations(data: any) {
    if (!data) return
    let result = await lastValueFrom(this.service.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }

  obs: Subscription = new Subscription
  locationSuggestionList: any = []
  showSuggestionDropdown = false

  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false
      this.obs?.unsubscribe();
    }, 200)
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(this.service.validateAddressLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))

  }

  applyMonthsToYearAndMonths(year: number): string {
    if (year !== null) {
      const months = year;
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;

      let result = '';
      if (years > 0) {
        result += `${years} yr${years !== 1 ? 's' : ''}`;
      }
      if (remainingMonths > 0) {
        result += (result ? ' ' : '') + `${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
      }
      return result || '0 yrs 0 months';
    }
    return '0 yrs 0 months';
  }

  setValue(e: any, formControl: AbstractControl | any, index?: any) {
      setTimeout(() => {
        formControl?.setValue(e.target.valueAsNumber)
      }, 100)
    }

    changeIndex(index: any) {
      this.activeTabIndex = index.index
      this.router.navigateByUrl(`company/interviews?activeTab=${index.index}`)
    }

    ngAfterViewInit() {
      const spans = this.el.nativeElement.querySelectorAll('span.ng-value-label');
      spans.forEach((span: HTMLElement) => {
        const itemLabel = span.getAttribute('ng-reflect-ng-item-label');
        if (itemLabel === '1') {
          this.renderer.setStyle(span, 'color', 'white');
        }
      });
    }

    getIsdCodeByCountryId(countryId: number): string | null {
      const country = this.masterData.countries.find((c:any) => c.countryID === countryId);
      return country ? country.isdCode : "";
    }
    
    phoneNumAndISDCode() {
      const codenmobile = this.loginData?.mobile?.split("-");
      const mblno = codenmobile?.[1];
      const isdcode = (this.loginData?.mobile?.startsWith('+')) ? (codenmobile?.[0].slice(1)) : (codenmobile?.[0]);
      this.selectedCountry = isdcode;
      this.basicDetailsFormGroup.patchValue({ phoneNumber: mblno, phoneISDCode: isdcode });
    }
    onDropdownOpen(): void {
      setTimeout(() => {
        this.dropdownOpen = true;
      }, 0);
    }

    onFilter(event: any): void {
      this.searchTerm = event?.filter || '';
    }
  

    @HostListener('document:click', ['$event'])
    async onOutsideClick(event: MouseEvent): Promise<void> {
      const targetElement = event.target as HTMLElement;
    
      const isInsideDropdown =
        this.newskilladdedRef?.nativeElement.contains(targetElement) ||
        !!targetElement.closest('.p-dropdown') ||         
        !!targetElement.closest('.p-dropdown-panel') ||
        !!targetElement.closest('p-dropdown');            

      if (!isInsideDropdown && this.dropdownOpen) {
        this.dropdownOpen = false;
        await this.onDropdownClose(this.basicDetailsFormGroup);
      }
    }
    
    
  
    onDropdownClose(targetFormGroup: FormGroup): void {
      const search = (this.searchTerm || '').trim();
      if (!search) return;
    
      const alreadyExists = this.masterData.skills?.some(
        (s: ISkill) => s.skillName.toLowerCase() === search.toLowerCase()
      );
    
      if (!alreadyExists) {
        this.addNewSkill(search, targetFormGroup).then(() => {
          this.searchTerm = '';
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
    

    addNewSkill(searchedSkill: string, targetFormGroup: FormGroup): Promise<void> {
      return new Promise((resolve, reject) => {
        if (!searchedSkill || !searchedSkill.trim()) return resolve();
    
        const lowerSearched = searchedSkill.trim().toLowerCase();
        const alreadyExists = this.masterData?.skills?.some(
          (skill: ISkill) => skill.skillName.trim().toLowerCase() === lowerSearched
        );
    
        if (alreadyExists) return resolve();
    
        this.loadingService.showLoading();
    
        const payload = {
          skillName: searchedSkill,
          skillCategoryID: 0,
          createdBy: this.loginData?.email || 'system',
        };
    
        this.jobPostService.getAddSkill(payload).subscribe({
          next: (response) => {
            if (response?.success) {
              this.commonService.getMasterData().subscribe({
                next: (masterData: any) => {
                  this.store.dispatch(loadMasterDataAction({ masterData }));
                  this.loadingService.hideLoading();
    
                  setTimeout(() => {
                    const matchedSkill = masterData?.skills?.find(
                      (e: any) =>
                        e.skillName.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                    );
    
                    if (!matchedSkill) {
                      this.toastService.add({
                        severity: 'error',
                        summary: 'Error',
                        detail: 'Skill not found in updated master data.',
                      });
                      return reject();
                    }
    
                    targetFormGroup.get('userSkills')?.setValue(matchedSkill.skillID);
    
                    // this.toastService.add({
                    //   severity: 'success',
                    //   summary: 'Skill Added',
                    //   detail: `"${matchedSkill.skillName}" added successfully.`,
                    //   life: 2500,
                    // });
    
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
                detail: response?.message || 'Add skill failed.',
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
      });
    }
    
    
    

}
