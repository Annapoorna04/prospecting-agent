import { Component, OnInit, AfterViewInit, HostListener, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem, MessageService } from 'primeng/api';
import { Observable, Subscription, debounceTime, lastValueFrom } from 'rxjs';
import { IAppState } from '../../../../core/store/core.state';
import { selectLoggedInUserName } from '../../../../core/store/core.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ICity, ISkill, IState } from '../../../../shared/models/master-data.model';
import { UserService } from '../../../../shared/services/user.service';
import { CompanyService } from '../../services/company.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { CommonService } from '../../../../shared/services/common.service';
import { PostJobService } from '../../job-post/post-job.service';
import { loadMasterDataAction } from '../../../../core/store/master-data/master-data.actions';
import { NewSkillUtilService } from '../../../../shared/new-skill-util.service';
import { getDefaultMasterData } from '../../../../core/store/master-data/master-data.state';
// import { OtpVerificationService } from '../../../../shared/components/otp-verification/otp-verification.service';

@Component({
  selector: 'hb-create-profile-second-screen',
  templateUrl: './create-profile-second-screen.component.html',
  styleUrls: ['./create-profile-second-screen.component.scss'],
})
export class CreateProfileSecondScreenComponent implements OnInit, AfterViewInit {
  isVerified: string = '';
  selectedCountry: any;
  selectedStep = 0;
  isCanada: boolean = false;
  steps: MenuItem[] = [{ label: 'User Details' }];
  loggedInUserName$?: Observable<string>; // = of('');
  masterData: any;
  states?: IState[] = [];
  cities?: ICity[] = [];
  filter: boolean = true;
  imageFile: any;
  maxDate: Date = new Date();
  createCompanyUserForm = new FormGroup({
    userLogo: new FormControl(''),
    phoneNumber: new FormControl('', [Validators.required]),
    jobTitle: new FormControl(''),
    departmentID: new FormControl(''),
    phoneISDCode: new FormControl(''),
    gender: new FormControl(''),
    countryID: new FormControl(null, [Validators.required]),
    stateID: new FormControl(null, [Validators.required]),
    cityID: new FormControl(null, [Validators.required]),
    address: new FormControl('', []),
    zipCode: new FormControl(''),
    postalCode: new FormControl('', [
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
    professionalSummary: new FormControl(''),
    executiveSummary: new FormControl(''),
    industryRoleID: new FormControl(''),
    userID: new FormControl(''),
    phone: new FormControl(''),
    mobile: new FormControl(''),
    userSkills: new FormControl(''),
    createdBy: new FormControl(''),
    createdDate: new FormControl(''),
    modifiedBy: new FormControl(''),
    modifiedDate: new FormControl(''),
    isActive: new FormControl(''),
    dateOfBirth: new FormControl('', [Validators.required]),
    overallExperience: new FormControl(0, [Validators.required]),
    yearsOfExperience: new FormControl(0),
    monthsOfExperience: new FormControl(0)
  });
  userUploadImage: string = '';
  images = {
    nodata: `/assets/app-images/nodata.png`,
    dummy: `/assets/app-images/dummy-user.png`,
  };
  number: string = '';
  gender = [
    {
      genderName: 'Male',
    },
    {
      genderName: 'Female',
    },
  ];
  loggedInUser: any;
  userSkills: any[] = [];
  duplicateSkillIndices: number[] = [];
  experienceOptions = Array.from({ length: 99 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  monthOptions = Array.from({ length: 12 }, (_, i) => ({ label: i.toString(), value: i }));
  isPhoneValid = false;
  loginData: any;
  selectedCountryName: string = '';
  selectedCountryNameInput: string = '';
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;
  dropdownOpen = false;
  searchTerm: string = '';
  isMasterDataLoaded = false;
  overallExperience: any = null;
  // OTP dialog state
  otpDialogVisible = false;
  otpPhoneNumber = '';
  otpCountryCode = '';
  otpCountryName = '';
  otpVerified = false;
  submitted = false;
  dialCode: string = '';
  countryName: string = '';
  selectedCountryObj: any;

  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userService: UserService,
    private companyService: CompanyService,
    private toastService: MessageService,
    private commonService: CommonService,
    private jobPostService: PostJobService,
    private newSkillUtilService: NewSkillUtilService,
    private loadingService: LoadingSpinnerService,
    private cdr: ChangeDetectorRef,
    // private otpVerificationService: OtpVerificationService
  ) { }
  ngAfterViewInit(): void {
    this.createCompanyUserForm.controls.yearsOfExperience.setValue(0);
    this.createCompanyUserForm.controls.monthsOfExperience.setValue(0);
  }

  ngOnInit() {
    this.obs = this.createCompanyUserForm?.controls['address']?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false
          return
        }
        let temp = data
        this.serachLocations(temp)
      });

    this.loginData = this.userService.getLoginData();
    this.loggedInUserName$ = this.store.pipe(select(selectLoggedInUserName));

    // Initialize master data
    this.initializeMasterData();

    this.loggedInUser = this.userService.getLoginData();
    if (this.userSkills.length === 0) {
      this.addSkillsRow();
    } else {
      // Ensure existing skills have default values if they don't have years/months set
      this.userSkills.forEach(skill => {
        if (!skill.years) {
          skill.years = { label: '1', value: 1 };
        }
        if (!skill.months) {
          skill.months = { label: '0', value: 0 };
        }
        // Recalculate yearsOfExperience
        skill.yearsOfExperience = this.calculateYearsOfExpInMonths(skill.years.value, skill.months.value);
      });
    }
    if (this.otpVerified) {
      this.createCompanyUserForm.get('phoneNumber')?.disable();
    }
  }

  private initializeMasterData(): void {
    // Check if master data exists in localStorage first
    let data: any = localStorage.getItem('hiperbrains-state');
    if (data) {
      data = JSON.parse(data);
    }

    if (!data?.core?.masterData) {
      // Load master data from API if not available
      this.loadingService.showLoading();
      this.commonService.getMasterData().subscribe({
        next: (masterData) => {
          this.store.dispatch(loadMasterDataAction({ masterData }));
          this.loadingService.hideLoading();
          this.setupMasterData(masterData);
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to load master data',
            life: 3000
          });
          // Fallback to default master data
          this.store.dispatch(loadMasterDataAction({ masterData: getDefaultMasterData() }));
          this.setupMasterData(getDefaultMasterData());
        }
      });
    } else {
      // Use existing master data from store
      this.store.select(selectMasterData).subscribe((masterData) => {
        if (masterData && Object.keys(masterData).length > 0) {
          this.setupMasterData(masterData);
        } else {
          // If store is empty, dispatch the data from localStorage
          this.store.dispatch(loadMasterDataAction({ masterData: data.core.masterData }));
          this.setupMasterData(data.core.masterData);
        }
      });
    }
  }

  private setupMasterData(masterData: any): void {
    this.masterData = {
      ...masterData,
      industryRoles: (masterData?.industryRoles || []).map((item: any) => ({ label: item.industryRoleName, value: item.industryRoleID })),
      departments: (masterData?.departments || []).map((item: any) => ({ label: item.departmentName, value: item.departmentID })),
      countries: (masterData?.countries || []).map((item: any) => ({ label: item.countryName, value: item.countryID })),
      states: (masterData?.states || []).map((item: any) => ({ label: item.stateName, value: item.stateID, countryID: item.countryID })),
      statesRaw: masterData?.states || [],
      cities: (masterData?.cities || []).map((item: any) => ({ label: item.cityName, value: item.cityID, stateID: item.stateID })),
      citiesRaw: masterData?.cities || [],
      skills: (masterData?.skills || []).map((item: any) => ({ label: item.skillName, value: item.skillID })),
    };
    this.isMasterDataLoaded = !!masterData;

    // Setup phone number if available
    if (!!this.loginData?.mobile) {
      const codenmobile = this.loginData?.mobile?.split("-");
      const mblno = codenmobile[1];
      let isdcode = codenmobile[0];
      if (!isdcode.startsWith("+")) {
        isdcode = "+" + isdcode;
      }
      // Try to get country name from masterData, fallback for +1
      let countryName = '';
      if (this.loginData?.user?.countryID && this.masterData?.countries) {
        const foundCountry = this.masterData.countries.find((c: any) =>
          c.value == this.loginData.user.countryID ||
          c.countryID == this.loginData.user.countryID ||
          (c.label && this.loginData?.user?.countryName && c.label.toLowerCase() === this.loginData.user.countryName.toLowerCase())
        );
        if (foundCountry) {
          countryName = foundCountry.label || foundCountry.countryName;
        }
      }
      // Fallback for +1
      if (!countryName && isdcode === '+1') {
        countryName = 'United States'; // or 'Canada' if needed
      }

      this.selectedCountry = isdcode.replace('+', '');
      this.selectedCountryNameInput = countryName;
      this.createCompanyUserForm?.patchValue({ phoneNumber: mblno, phoneISDCode: isdcode.replace('+', '') });
      if (this.otpVerified) {
        this.createCompanyUserForm.get('phoneNumber')?.disable();
      }

      this.cdr.detectChanges();

      setTimeout(() => {
        this.cdr.detectChanges();
      }, 100);
    } else {
      this.selectedCountry = '1';
      this.selectedCountryNameInput = 'United States';
      this.createCompanyUserForm?.patchValue({ phoneISDCode: '1' });
      this.cdr.detectChanges();
    }
  }

  addSkills() {
    let skills: any = [];
    const index = this.userSkills.findIndex(
      (skill) =>
        skill.skillID === this.createCompanyUserForm.controls.userSkills.value
    );
    if (index !== -1) {
      this.userSkills[index].yearsOfExperience =
        this.calculateYearsOfExpInMonths(this.createCompanyUserForm.controls.yearsOfExperience.value, this.createCompanyUserForm.controls.monthsOfExperience.value);
    } else {
      skills = {
        userProfileID: 0,
        skillID: this.createCompanyUserForm.controls.userSkills.value,
        yearsOfExperience:
          this.calculateYearsOfExpInMonths(this.createCompanyUserForm.controls.yearsOfExperience.value, this.createCompanyUserForm.controls.monthsOfExperience.value),
        modifiedBy: null,
        modifiedDate: null,
        isActive: true,
      };
      this.userSkills.push(skills);
    }
    this.createCompanyUserForm.controls.userSkills.reset();
    this.createCompanyUserForm.controls.yearsOfExperience.setValue(0);
    this.createCompanyUserForm.controls.monthsOfExperience.setValue(0);
  }

  removeSkill(skill: any) {
    const skillIndex = this.userSkills.indexOf(skill);
    this.userSkills = this.userSkills.filter(s => s !== skill);

    this.duplicateSkillIndices = this.duplicateSkillIndices.filter(index => index !== skillIndex);
    this.userSkills.forEach((_, index) => {
      this.checkDuplicateSkill(index);
    });

    if (this.userSkills.length === 0) {
      this.addSkillsRow();
    }
  }

  onSkillChange(event: any, i: number) {
    if (event && event.isNew) {
      this.saveNewSkill(event.label).then((newSkill: any) => {
        if (newSkill) {
          this.masterData.skills.push(newSkill);
          this.userSkills[i].skillID = newSkill;
          this.checkDuplicateSkill(i);
        }
      });
    } else if (event && event.label && event.value) {
      this.userSkills[i].skillID = event;
      this.checkDuplicateSkill(i);
    } else {
      const found = this.masterData.skills.find((s: any) => s.value === event);
      this.userSkills[i].skillID = found || { label: event, value: event };
      this.checkDuplicateSkill(i);
    }
  }

  onYearsChange(event: any, i: number) {
    if (event && event.label && event.value !== undefined) {
      this.userSkills[i].years = event;
    } else if (event && typeof event === 'string') {
      const numValue = parseInt(event, 10);
      if (!isNaN(numValue) && numValue >= 0 && numValue <= 100) {
        this.userSkills[i].years = { label: numValue.toString(), value: numValue };
      } else {
        this.userSkills[i].years = null;
      }
    } else {
      const found = this.experienceOptions.find((opt: any) => opt.value === event);
      this.userSkills[i].years = found || { label: event?.toString(), value: event };
    }
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(this.userSkills[i].years?.value, this.userSkills[i].months?.value);
  }

  onMonthsChange(event: any, i: number) {
    if (event && event.label && event.value !== undefined) {
      this.userSkills[i].months = event;
    } else if (event && typeof event === 'string') {
      const numValue = parseInt(event, 10);
      if (!isNaN(numValue) && numValue >= 0 && numValue <= 11) {
        this.userSkills[i].months = { label: numValue.toString(), value: numValue };
      } else {
        this.userSkills[i].months = null;
      }
    } else {
      const found = this.monthOptions.find((opt: any) => opt.value === event);
      this.userSkills[i].months = found || { label: event?.toString(), value: event };
    }
    this.userSkills[i].yearsOfExperience = this.calculateYearsOfExpInMonths(this.userSkills[i].years?.value, this.userSkills[i].months?.value);
  }

  async saveNewSkill(label: string): Promise<any> {
    const result = await this.newSkillUtilService.addSkillAndUpdateMasterData(label, this.loginData);
    if (result) {
      return { label: result.skillName, value: result.skillID };
    }
    return null;
  }

  onSave() {
    if (this.isVerified == 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000
      });
      return;
    }
    this.loadingService.showLoading();

    // If no image file is selected, proceed with null
    const uploadObservable = this.imageFile ?
      this.companyService.uploadUserProfilePhoto(this.loggedInUser.userID, this.imageFile) :
      new Observable(subscriber => {
        subscriber.next({ statusCode: 200, data: null });
        subscriber.complete();
      });

    uploadObservable.subscribe({
      next: (imgres: any) => {
        if (imgres.statusCode === 200) {
          this.companyService
            .createuserprofileview(this.preparePayload(imgres.data))
            .subscribe({
              next: (response) => {
                if (response.statusCode === 200) {
                  this.loadingService.hideLoading();
                  this.toastService.add({
                    summary: 'Create User Profile',
                    severity: 'success',
                    detail: response.message,
                  });
                  let loginData: any = localStorage.getItem('loginData');
                  if (loginData) {
                    loginData = JSON.parse(loginData);
                    loginData.userProfileID = 1;
                    localStorage.setItem(
                      'loginData',
                      JSON.stringify(loginData)
                    );
                  }
                  this.router.navigate(['/company/dashboard']);
                } else {
                  this.loadingService.hideLoading();
                  this.toastService.add({
                    summary: 'Create User Profile',
                    severity: 'error',
                    detail: response.message,
                  });
                }
              },
              error: (error: any) => {
                this.loadingService.hideLoading();
                this.toastService.add({
                  summary: 'Create User Profile',
                  severity: 'error',
                  detail: `Error ${this.userService.getErrorMassage()}`,
                });
              },
            });
        } else {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Create User Profile',
            severity: 'error',
            detail: imgres.message,
          });
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Create User Profile',
          severity: 'error',
          detail: `Error ${this.userService.getErrorMassage()}`,
        });
      }
    });
  }

  preparePayload(image: string | null) {
    const extractValue = (val: any) => (val && typeof val === 'object' && 'value' in val ? val.value : val);

    const dateOfBirth = this.createCompanyUserForm.controls.dateOfBirth.value
      ? new Date(this.createCompanyUserForm.controls.dateOfBirth.value).toISOString()
      : null;

    const nowISOString = new Date().toISOString();

    const userSkills = (this.userSkills || []).map((skill: any) => ({
      userProfileID: skill.userProfileID ?? 0,
      skillID: extractValue(skill.skillID),
      yearsOfExperience: skill.yearsOfExperience ?? 0,
      modifiedBy: skill.modifiedBy ?? null,
      modifiedDate: skill.modifiedDate ?? null,
      isActive: skill.isActive ?? true,
    }));

    return {
      gender: this.createCompanyUserForm.controls.gender.value,
      maritalStatus: null,
      dateOfBirth: dateOfBirth,
      language: null,
      address: this.createCompanyUserForm.controls.address.value,
      stateID: extractValue(this.createCompanyUserForm.controls.stateID.value),
      cityID: extractValue(this.createCompanyUserForm.controls.cityID.value),
      postalCode: this.createCompanyUserForm.controls.postalCode.value,
      professionalSummary: '',
      executiveSummary: null,
      industryRoleID: extractValue(this.createCompanyUserForm.controls.industryRoleID.value),
      departmentID: extractValue(this.createCompanyUserForm.controls.departmentID.value),
      userID: this.loggedInUser.userID,
      phone: '',
      profilePhoto: image ?? null,
      mobile: this.number,
      countryID: extractValue(this.createCompanyUserForm.controls.countryID.value),
      userSkills: userSkills,
      overallExperience: this.createCompanyUserForm.controls.overallExperience.value,
      createdBy: null,
      createdDate: nowISOString,
      modifiedBy: null,
      modifiedDate: nowISOString,
      isActive: true,
      detailID: 0,
      userprofileID: 0,
    };
  }

  setStates(countryId: number | { label: string, value: number } | null): void {
    const countryIdValue = typeof countryId === 'object' && countryId !== null ? countryId.value : countryId;
    if (!countryIdValue) {
      this.states = [];
      this.cities = [];
      this.createCompanyUserForm.get('stateID')?.setValue(null);
      this.createCompanyUserForm.get('cityID')?.setValue(null);
      return;
    }
    this.states = (this.masterData?.statesRaw || this.masterData?.states || [])
      .filter((s: any) => s.countryID === countryIdValue)
      .map((s: any) => ({ label: s.stateName, value: s.stateID, countryID: s.countryID }))
      .sort((a: any, b: any) => a.label.localeCompare(b.label));
    this.createCompanyUserForm.get('stateID')?.setValue(null);
    this.createCompanyUserForm.get('cityID')?.setValue(null);
    this.cities = [];
  }

  setCities(stateId: number | { label: string, value: number } | null): void {
    const stateIdValue = typeof stateId === 'object' && stateId !== null ? stateId.value : stateId;
    if (!stateIdValue) {
      this.cities = [];
      this.createCompanyUserForm.get('cityID')?.setValue(null);
      return;
    }
    this.cities = (this.masterData?.citiesRaw || this.masterData?.cities || [])
      .filter((c: any) => c.stateID === stateIdValue)
      .map((c: any) => ({ label: c.cityName, value: c.cityID, stateID: c.stateID }))
      .sort((a: any, b: any) => a.label.localeCompare(b.label));
    this.createCompanyUserForm.get('cityID')?.setValue(null);
  }

  updateValue(e: any) {
    if (!e.countryCode) {
      return;
    }
    this.selectedCountryName = e?.countryName;
    this.selectedCountryObj = e?.countryDetail;
    // Clean phone number
    const cleanNumber = e && e.number ? e.number.replace(/[^0-9]/g, '') : '';
    this.createCompanyUserForm.get('phoneNumber')?.setValue(cleanNumber);
    this.createCompanyUserForm.get('phoneISDCode')?.setValue(e && e.countryCode ? e.countryCode.replace('+', '') : '');
    this.selectedCountry = e && e.countryCode ? e.countryCode.replace('+', '') : '';
    this.dialCode = e && e.countryCode ? e.countryCode : '';
    this.countryName = e && e.countryName ? e.countryName : '';
    this.isPhoneValid = e && e.validNumber ? e.validNumber : false;
    // Optionally sync dropdown
    const countryObj = (this.masterData?.countries || []).find((c: any) => c.countryName === (e && e.countryName ? e.countryName : ''));
    if (countryObj) {
      this.createCompanyUserForm.get('countryID')?.setValue(countryObj.countryID);
    }
    if (e && e.countryName === "Canada") {
      this.isCanada = true;
    } else {
      this.isCanada = false;
    }
  }

  handleFileUpload(event: any) {
    const mime = event.target?.files[0]?.type;
    const imageSize = event.target?.files[0]?.size;
    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp'];
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
    } else if (
      !this.isValidFileExtension(event.target.files[0].name, allowedExtensions)
    ) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Invalid file type. Please select a valid image file.',
      });
    } else {
      let reader = new FileReader();
      this.imageFile = event.target.files;
      reader.readAsDataURL(event.target.files[0]);
      reader.onload = (e) => {
        this.userUploadImage = e.target?.result as string;
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail:
            'Image updated successfully. Please click on Save button to save changes.',
        });
      };
    }
  }

  isValidFileExtension(
    fileName: string | undefined,
    allowedExtensions: string[]
  ): boolean {
    if (!fileName) {
      return false;
    }

    const fileExtension = fileName.split('.').pop()?.toLowerCase();
    return !!fileExtension && allowedExtensions.includes('.' + fileExtension);
  }

  onDOBChange() {
    if (this.createCompanyUserForm.get('dateOfBirth')?.value) {
      if (!this.commonService.isEighteenOrOlder(this.createCompanyUserForm.get('dateOfBirth')?.value || '')) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Age should be atleast 18 years.',
          life: 3000
        });
        this.createCompanyUserForm.get('dateOfBirth')?.setValue(null);
      }
    }
  }

  currentSelectedLocation: any

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data;
    this.createCompanyUserForm.get('countryID')?.setValue(null);
    this.createCompanyUserForm.get('stateID')?.setValue(null);
    this.createCompanyUserForm.get('cityID')?.setValue(null);
    this.createCompanyUserForm.get('postalCode')?.setValue(null);
    this.loadingService.showLoading();
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(
          this.currentSelectedLocation.place_id
        )
      );
      this.showSuggestionDropdown = false;
      this.currentSelectedLocation = result?.result;
      this.createCompanyUserForm.get('address')?.setValue(result?.result?.name);

      let temp = result?.result;
      let countryListTemp: any = this.masterData?.countries;
      let selectedCountry: any;

      temp.address_components.forEach((e: any) => {
        if (e?.types?.includes('country')) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.label.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCountry.length > 0) {
            this.createCompanyUserForm.get('countryID')?.setValue(selectedCountry[0]);
            this.setStates(selectedCountry[0]);
          }
        }
      });

      let stateListTemp: any = (this.masterData?.states || []).filter((dat: any) => {
        return dat?.countryID == selectedCountry[0]?.value;
      });

      let selectedState: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('administrative_area_level_1')) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.label.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedState.length > 0) {
            this.createCompanyUserForm.get('stateID')?.setValue(selectedState[0]);
            this.setCities(selectedState[0]);
          }
        }
      });

      let cityList: any = (this.masterData?.cities || []).filter((dat: any) => {
        return dat?.stateID == selectedState[0]?.value;
      });

      let selectedCity: any;
      for (const e of temp.address_components) {
        if (
          e?.types &&
          (e?.types?.includes('administrative_area_level_2') ||
            e?.types?.includes('administrative_area_level_3') ||
            e?.types?.includes('locality'))
        ) {
          selectedCity = cityList.filter((data: any) => {
            return data.label.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCity.length > 0) {
            this.createCompanyUserForm.get('cityID')?.setValue(selectedCity[0]);
            break;
          }
        }
      }

      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('postal_code')) {
          this.createCompanyUserForm.get('postalCode')?.setValue(e?.long_name);
        }
      });
    } catch { }
    finally {
      this.loadingService.hideLoading();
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
  calculateYearsOfExpInMonths(years: any, months: any) {
    if (years === undefined) {
      return '';
    }
    return (years * 12) + months;
  }
  applyMonthsToYearAndMonths(year: any): string {
    if (year === undefined) {
      return '';
    }
    if (typeof year === 'string' && (year.includes('yr') || year.includes('month'))) {
      return year;
    }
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
    return year;
  }

  onOverallExperienceChange(event: any) {
    if (event && event.label && event.value !== undefined) {
      this.overallExperience = event;
    } else {
      const found = this.experienceOptions.find((opt: any) => opt.value === event);
      this.overallExperience = found || { label: event?.toString(), value: event };
    }
    this.createCompanyUserForm.controls['overallExperience'].setValue(this.overallExperience.value);
  }

  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
    if (status) {
      this.otpVerified = true;
      this.createCompanyUserForm.get('phoneNumber')?.disable();
    }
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
      !!targetElement.closest('p-dropdown') || !!targetElement.closest('p-dropdown-panel');

    if (!isInsideDropdown && this.dropdownOpen) {
      this.dropdownOpen = false;
      await this.onDropdownClose(this.createCompanyUserForm);
    }
  }
  onDropdownClose(targetFormGroup: FormGroup): void {
    const search = (this.searchTerm || '').trim();
    if (!search) return;

    const alreadyExists = this.masterData.skills?.some(
      (s: ISkill) => s.skillName.trim().toLowerCase() === search.toLowerCase()
    );

    if (!alreadyExists) {
      this.newSkillUtilService
        .addSkillAndUpdateMasterData(search, this.loginData)
        .then((skill) => {
          if (skill) {
            const newSkillObj = { label: skill.skillName, value: skill.skillID };
            this.masterData.skills.push(newSkillObj);
            targetFormGroup.get('userSkills')?.setValue(newSkillObj);
            this.searchTerm = '';
          }
        })
        .catch(() => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add skill.',
          });
        });
    }
  }

  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const selectedCountryId = this.createCompanyUserForm.controls['countryID'].value;

    if (selectedCountryId !== 39) { // If not Canada
      const isDigit = /^[0-9]$/.test(event.key);
      if (!isDigit) {
        event.preventDefault();
      }
    } else { // For Canada
      const isValidChar = /^[A-Za-z0-9\s\-]$/.test(event.key);
      if (!isValidChar) {
        event.preventDefault();
      }
    }
  }

  addSkillsRow() {
    this.userSkills.push({
      skillID: null,
      years: { label: '1', value: 1 },
      months: { label: '0', value: 0 },
      yearsOfExperience: 12, // 1 year * 12 months
      primary: false
    });
  }

  // Replace Next button logic with OTP gating
  nextStep() {
    this.submitted = true;
    if (this.selectedStep === 0) {
      if (this.createCompanyUserForm.valid &&
        this.createCompanyUserForm.get('stateID')?.value &&
        this.createCompanyUserForm.get('cityID')?.value) {
        const phoneNumber = this.createCompanyUserForm.get('phoneNumber')?.value || '';
        const countryName = this.countryName || '';
        // OTP VERIFICATION - TEMPORARILY DISABLED
        // Since OTP is disabled, always proceed to next step
        this.selectedStep = 1;
        this.submitted = false;
      }
    }
  }

  onOtpDialogClose(verified: boolean) {
    this.otpDialogVisible = false;
    if (verified) {
      this.otpVerified = true;
      this.createCompanyUserForm.get('phoneNumber')?.disable();
      this.selectedStep = 1;
      this.submitted = false;
    }
  }

  isSecondStepValid(): boolean {
    if (!this.overallExperience) {
      return false;
    }

    if (!this.userSkills || this.userSkills.length === 0) {
      return false;
    }

    if (this.duplicateSkillIndices.length > 0) {
      return false;
    }

    for (const skill of this.userSkills) {
      if (!skill.skillID || (skill.skillID === '' || skill.skillID === null) ||
        ((!skill.years || skill.years === '' || skill.years === null) &&
          (!skill.months || skill.months === '' || skill.months === null))) {
        return false;
      }

      if (skill.years && typeof skill.years === 'object' && skill.years.value !== undefined) {
        const yearsValue = skill.years.value;
        if (isNaN(yearsValue) || yearsValue < 0 || yearsValue > 100) {
          return false;
        }
      }

      if (skill.months && typeof skill.months === 'object' && skill.months.value !== undefined) {
        const monthsValue = skill.months.value;
        if (isNaN(monthsValue) || monthsValue < 0 || monthsValue > 11) {
          return false;
        }
      }
    }

    return true;
  }

  hasValidSkills(): boolean {
    if (!this.userSkills || this.userSkills.length === 0) {
      return false;
    }

    for (const skill of this.userSkills) {
      if (!skill.skillID || (skill.skillID === '' || skill.skillID === null) ||
        ((!skill.years || skill.years === '' || skill.years === null) &&
          (!skill.months || skill.months === '' || skill.months === null))) {
        return false;
      }

      if (skill.years && typeof skill.years === 'object' && skill.years.value !== undefined) {
        const yearsValue = skill.years.value;
        if (isNaN(yearsValue) || yearsValue < 0 || yearsValue > 100) {
          return false;
        }
      }

      if (skill.months && typeof skill.months === 'object' && skill.months.value !== undefined) {
        const monthsValue = skill.months.value;
        if (isNaN(monthsValue) || monthsValue < 0 || monthsValue > 11) {
          return false;
        }
      }
    }

    return true;
  }

  checkDuplicateSkill(currentIndex: number): void {
    const currentSkill = this.userSkills[currentIndex];
    if (!currentSkill || !currentSkill.skillID) {
      this.duplicateSkillIndices = this.duplicateSkillIndices.filter(index => index !== currentIndex);
      return;
    }

    const currentSkillValue = typeof currentSkill.skillID === 'object' ? currentSkill.skillID.value : currentSkill.skillID;

    const isDuplicate = this.userSkills.some((skill, index) => {
      if (index === currentIndex) return false;
      if (!skill.skillID) return false;

      const skillValue = typeof skill.skillID === 'object' ? skill.skillID.value : skill.skillID;
      return skillValue === currentSkillValue;
    });

    if (isDuplicate) {
      if (!this.duplicateSkillIndices.includes(currentIndex)) {
        this.duplicateSkillIndices.push(currentIndex);
      }
    } else {
      this.duplicateSkillIndices = this.duplicateSkillIndices.filter(index => index !== currentIndex);
    }
  }

  isSkillDuplicate(index: number): boolean {
    return this.duplicateSkillIndices.includes(index);
  }
}
