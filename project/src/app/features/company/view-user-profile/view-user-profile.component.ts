import { Component, EventEmitter, HostListener, Input, Output, ViewChild, ChangeDetectorRef } from '@angular/core';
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
import { CommonService } from '../../../shared/services/common.service';
import { HeaderNavbarComponent } from '../../../shared/components/layout/header-navbar/header-navbar.component';
import { Renderer2, ElementRef, AfterViewInit } from '@angular/core';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { NewSkillUtilService } from '../../../shared/new-skill-util.service';
import { TimezoneService } from '../../../shared/services/timezone.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { DateTime } from 'luxon';
@Component({
  selector: 'hb-view-user-profile',
  templateUrl: './view-user-profile.component.html',
  styleUrl: './view-user-profile.component.scss',
})
export class ViewUserProfileComponent implements AfterViewInit {
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!: HeaderNavbarComponent;
  @ViewChild('skillsListScroll', { static: false }) skillsListScroll!: ElementRef<HTMLElement>;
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
    firstName: new FormControl('', [ Validators.required ]),
    lastName: new FormControl('', [ Validators.required ]),
    email: new FormControl('', [ Validators.required, Validators.email ]),
    role: new FormControl(null),
    department: new FormControl(null),
    gender: new FormControl(null),
    dob: new FormControl<null | any>(null),
    countryID: new FormControl<number | null>(null),
    stateID: new FormControl<number | null>(null),
    cityID: new FormControl<number | null>(null),
    locationID: new FormControl<string | null>(null),
    address: new FormControl(''),
    zipCode: new FormControl(''),
    postalCode: new FormControl('', [
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
    userSkills: new FormControl(''),
    yearsOfExperience: new FormControl(0),
    monthsOfExperience: new FormControl(0),
    isPrimary: new FormControl(false),
    phoneNumber: new FormControl('', [ Validators.required ]),
    phoneISDCode: new FormControl(''),
    overallExperience: new FormControl(0),
  });
  skillsFormGroup = new FormGroup({
    keySkillData: new FormArray([])
  });
  number: string = '';
  isPhoneValid = true;
  loginData: any;
  filter: boolean = true;
  currentIndex: number | null = null;
  keySkillsFormGroup: any;
  states?: IState[] = [];
  cities?: ICity[] = [];
  fetchedData: any;
  userSkills: any[] = [];
  validImage = false;
  initialSkillsArray: any[] = []
  formattedCity: any[] = []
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
  currentPage: number = 1;
  pageSize: number = 10;
  totalPages: number = 1;
  jobCodeList: any[] = [];
  jobSeekerList: any[] = [];
  clonedFetchedData: any;
  private routerSubscription?: Subscription;
  interviewTypeList: any = []
  interviewRounds: any[] = []
  isImageChanged: boolean = false;
  imageData: any;
  interviewStatusList = [
    { name: 'Shortlisted', value: 'Shortlisted' },
    { name: 'Not Shortlisted', value: 'NotShortlisted' },
    { name: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
    { name: 'Cancelled By Interviewer', value: 'CancelledByInterviewer' },
    { name: 'Cancelled By Company', value: 'CancelledByCompany' },
    { name: 'Interview Scheduled', value: 'InterviewScheduled' },
    { name: 'Special Interview Scheduled', value: 'SpecialInterviewScheduled' },
    { name: 'Interview Completed', value: 'InterviewCompleted' },
    { name: 'Feedback Pending', value: 'FeedbackPending' },
    { name: 'Rescheduled', value: 'Rescheduled' },
    { name: 'Pending', value: 'Pending' },
    { name: 'Email Sent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'On Hold', value: 'OnHold' },
    { name: 'Final Review', value: 'FinalReview' },
    { name: 'No Show', value: 'NoShow' },
    { name: 'In Progress', value: 'Inprogress' },
    { name: 'Position Cancelled', value: 'PositionCancelled' },
    { name: 'Action Needed', value: 'ActionNeeded' },
    { name: 'Link Resent', value: 'LinkResent' },
    { name: 'Reschedule Triggered', value: 'RescheduleTriggered' },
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
  private uploadedPhotoKey: string | null = null;
  locationModalVisible: boolean = false;
  genderModalVisible: boolean = false;
  dobModalVisible: boolean = false;
  skillsModalVisible: boolean = false;
  private interviewsLoaded: boolean = false;
  locationFormGroup: FormGroup;
  genderFormGroup: FormGroup;
  dobFormGroup: FormGroup;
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
    private CommonService: CommonService,
    private commonService: CommonService,
    private newSkillUtilService: NewSkillUtilService,
    private renderer: Renderer2, private el: ElementRef,
    private timezoneService: TimezoneService,
    private changeDetectorRef: ChangeDetectorRef,
    private http: HttpClient
  ) {
    this.userImageUrl = this.images.dummy;
    this.maxDate.setFullYear(this.maxDate.getFullYear() - 18);
    this.locationFormGroup = this.fb.group({
      locationID: [ null, [ Validators.required ] ]
    });
    this.genderFormGroup = this.fb.group({
      gender: [ null, [ Validators.required ] ]
    });
    this.dobFormGroup = this.fb.group({
      dob: [ null ]
    });
    this.filterForm = this.fb.group({
      pageOffSet: [ 1 ],
      pageSize: [ 10 ],
      interviewStatus: [ null ],
      interviewType: [ null ],
      interviewRound: [ null ],
      sortBy: [ false ],
      searchParameter: [ null ],
      jobPostID: [ null ],
      companyID: [ null ],
      interviewSearch: [ true ],
      candidateID: [ null ]
    });
    this.route.queryParams.subscribe((params: any) => {
      if (params?.userId) {
        this.fethedUser = params?.userId;
        this.previewMode = true;
      } else {
        this.fethedUser = null;
        this.previewMode = false;
      }
    });
  }
  private skillsChanged(): boolean {
    const a = JSON.stringify(this.initialSkillsArray || []);
    const b = JSON.stringify(this.userSkills || []);
    return a !== b;
  }
  private hasPendingChanges(): boolean {
    return !!this.visible && (
      this.basicDetailsFormGroup.dirty ||
      this.skillsChanged() ||
      this.isImageChanged === true
    );
  }
  focusStreet() {
    this.obs = this.basicDetailsFormGroup?.controls[ 'address' ]?.valueChanges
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
    if (this.loginData?.userID) {
      this.fetchUserData(undefined, true);
    }
    this.store.select(selectMasterData).subscribe((masterData) => {
      this.masterData = masterData;
      this.buildFormattedCity();
      if (!!this.loginData?.mobile) {
        this.phoneNumAndISDCode();
      }
      this.interviewTypeList = JSON.parse(JSON.stringify(this.masterData?.interviewTypes || []));
      this.interviewRounds = this.generateArray();
    });
    this.routerSubscription = this.router.events.subscribe((event: Event) => {
      if (event instanceof NavigationStart && (event as any).url !== '/company/view-user') {
        if (this.hasPendingChanges()) {
          alert('Unsaved changes detected! Please save changes before proceeding.');
          this.router.navigateByUrl(this.router.url);
        }
      }
    });
    this.buildForm();
    this.interviewRounds = this.generateArray();
    if (!!this.loginData?.mobile) {
      this.phoneNumAndISDCode();
    }
    if (!this.userSkills) {
      this.userSkills = [];
    }
  }
  ngOnDestroy() {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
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
  fetchUserData(userId?: any, clearCache: boolean = false) {
    this.loadingService.showLoading();
    const targetUserId = userId || this.fethedUser || this.loginData.userID;
    const apiCall = clearCache
      ? this.http.get(`${environment.aggBaseUrl}/Company/getusercompany?UserID=${targetUserId}`)
      : this.service.getCompanyUser(targetUserId);
    apiCall.subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        this.fetchedData = data.data;
        if (data.data.dateOfBirth) {
          this.fetchedData.dateOfBirth = new Date(data.data.dateOfBirth)
        }
        this.fetchedData.userSkills = (data.data.userSkills || []).map((s: any) => {
          const { years, months } = this.fromTotalMonths(s.yearsOfExperience || 0);
          return {
            ...s,
            yearsOfExperience: years,
            monthsOfExperience: months,
            skillName: s.skillName || ''
          };
        });
        this.clonedFetchedData = JSON.parse(JSON.stringify(this.fetchedData))
        this.initialSkillsArray = [ ...this.fetchedData.userSkills ];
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
          firstName: this.fetchedData?.firstName,
          lastName: this.fetchedData?.lastname,
          email: this.fetchedData?.email,
          role: this.fetchedData?.industryRoleID,
          department: this.fetchedData?.departmentID,
          gender: this.fetchedData?.gender,
          dob: this.fetchedData.dateOfBirth ? new Date(this.fetchedData.dateOfBirth) : '',
          countryID: this.fetchedData?.countryID,
          stateID: this.fetchedData?.stateID,
          cityID: this.fetchedData?.cityID,
          locationID: this.constructLocationID(this.fetchedData?.cityID, this.fetchedData?.stateID, this.fetchedData?.countryID),
          address: this.fetchedData?.address,
          postalCode: this.fetchedData?.postalCode,
          overallExperience: this.fetchedData?.overallExperience,
        });
        this.initializeSkillsFormArray();
        this.userSkills = this.fetchedData?.userSkills || [];
        this.setStates(this.fetchedData?.countryID);
        this.setCities(this.fetchedData?.stateID);
        this.setPhoneNumber();
        this.loginData.mobile = this.fetchedData?.mobile;
        this.phoneNumAndISDCode();
        if (this.selectedCountry === "") {
          this.selectedCountry = this.getIsdCodeByCountryId(this.fetchedData?.countryID)
        }
        try {
          if (this.fetchedData?.utcOffset) {
            const rawOffset = String(this.fetchedData.utcOffset).trim();
            const hasGmt = /GMT$/i.test(rawOffset);
            const normalizedOffset = hasGmt ? rawOffset : `${rawOffset} GMT`;
            this.fetchedData.timezone = normalizedOffset;
          } else if (this.fetchedData?.countryID) {
            this.fetchedData.timezone = this.timezoneService.getTimezoneOffsetByCountryId(this.fetchedData.countryID);
          } else {
            this.fetchedData.timezone = null;
          }
        } catch (error) {
          console.warn('Could not set timezone for user profile, falling back to null. Data:', {
            countryID: this.fetchedData?.countryID,
            timeZoneName: this.fetchedData?.timeZoneName,
            utcOffset: this.fetchedData?.utcOffset
          });
          this.fetchedData.timezone = null;
        }
        this.basicDetailsFormGroup.markAsPristine();
        this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData?.userSkills || []));
        this.clonedFetchedData = JSON.parse(JSON.stringify(this.fetchedData));
        if (this.skillsFormArray) {
          this.skillsFormArray.markAsPristine();
        }
        this.changeDetectorRef.detectChanges();
        if (this.loginData?.companyID && !this.interviewsLoaded) {
          this.interviewsLoaded = true;
          this.fetchAllInterviews();
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      },
    });
  }
  showDialog() {
    this.initializeFormWithCurrentData();
    this.visible = true;
    setTimeout(() => {
      this.setPhoneNumber();
      if (!!this.loginData?.mobile) {
        this.phoneNumAndISDCode();
      }
      this.initializeSkillsFormArray();
      if (this.skillsFormArray) {
        this.skillsFormArray.markAsPristine();
      }
    }, 50);
  }
  initializeFormWithCurrentData() {
    try {
      if (this.fetchedData) {
        this.basicDetailsFormGroup.patchValue({
          firstName: this.fetchedData?.firstName || '',
          lastName: this.fetchedData?.lastname || '',
          email: this.fetchedData?.email || '',
          role: this.fetchedData?.industryRoleID || null,
          department: this.fetchedData?.departmentID || null,
          gender: this.fetchedData?.gender || null,
          dob: this.fetchedData?.dateOfBirth || null,
          countryID: this.fetchedData?.countryID || null,
          stateID: this.fetchedData?.stateID || null,
          cityID: this.fetchedData?.cityID || null,
          locationID: this.constructLocationID(this.fetchedData?.cityID, this.fetchedData?.stateID, this.fetchedData?.countryID),
          address: this.fetchedData?.address || '',
          zipCode: this.fetchedData?.zipCode || '',
          postalCode: this.fetchedData?.postalCode || '',
          overallExperience: this.fetchedData?.overallExperience || 0,
          phoneNumber: this.fetchedData?.mobile || '',
          phoneISDCode: this.fetchedData?.phoneISDCode || ''
        });
      }
    } catch (error) {
      console.error('Error initializing form data:', error);
      this.basicDetailsFormGroup.patchValue({
        firstName: '',
        lastName: '',
        email: '',
        role: null,
        department: null,
        gender: null,
        dob: null,
        countryID: null,
        stateID: null,
        cityID: null,
        locationID: null,
        address: '',
        zipCode: '',
        postalCode: '',
        overallExperience: 0,
        phoneNumber: '',
        phoneISDCode: ''
      });
    }
  }
  private toTotalMonths(years?: number, months?: number): number {
    const y = Number(years ?? 0);
    const m = Number(months ?? 0);
    return (isNaN(y) ? 0 : y) * 12 + (isNaN(m) ? 0 : m);
  }
  private fromTotalMonths(totalMonths: number): { years: number; months: number } {
    const total = Number(totalMonths ?? 0);
    const years = Math.floor(total / 12);
    const months = total % 12;
    return { years, months };
  }
  getDisplayExperience(skill: any): string {
    if (skill.monthsOfExperience !== undefined && skill.monthsOfExperience !== null) {
      return this.applyMonthsToYearAndMonths(skill.yearsOfExperience || 0, skill.monthsOfExperience || 0);
    } else {
      const { years, months } = this.fromTotalMonths(skill.yearsOfExperience || 0);
      return this.applyMonthsToYearAndMonths(years, months);
    }
  }
  private buildSkillDiff(): any[] {
    const userProfileID = this.fetchedData?.userProfileID ?? 0;
    const originalSkills = this.initialSkillsArray || [];
    const formSkills = this.getSkillsFromFormArray();
    const result: any[] = [];
    const current = formSkills.map((s: any) => ({
      userSkillID: Number(s.userSkillID || 0),
      skillID: String(s.skillID),
      skillName: s.skillName || '',
      yearsOfExperience: this.toTotalMonths(s.yearsOfExperience, s.monthsOfExperience),
      monthsOfExperience: 0,
      isPrimary: !!s.isPrimary,
    }));
    const deduplicatedCurrent = new Map();
    current.forEach((skill: any) => {
      if (skill.skillID) {
        deduplicatedCurrent.set(skill.skillID, skill);
      }
    });
    const skillsToProcess = Array.from(deduplicatedCurrent.values());
    if (skillsToProcess.length > 0 && skillsToProcess[ 0 ].skillID) {
      if (!this.validateSkills(skillsToProcess)) {
        return [];
      }
      skillsToProcess.forEach((skill: any) => {
        result.push({
          ...skill,
          userProfileID,
          Action: skill.userSkillID && skill.userSkillID > 0 ? 'UPDATE' : 'CREATE'
        });
      });
    }
    const currentSkillIDs = new Set(skillsToProcess.map(s => s.skillID));
    const deletedSkills = originalSkills.filter((originalSkill: any) => {
      return originalSkill.userSkillID && originalSkill.userSkillID > 0 &&
        !currentSkillIDs.has(String(originalSkill.skillID));
    });
    deletedSkills.forEach((skill: any) => {
      result.push({
        userProfileID: skill.userProfileID || userProfileID,
        userSkillID: skill.userSkillID,
        skillID: skill.skillID,
        skillName: skill.skillName || '',
        yearsOfExperience: skill.yearsOfExperience || 0,
        monthsOfExperience: skill.monthsOfExperience || 0,
        isPrimary: skill.isPrimary || false,
        Action: 'DELETE'
      });
    });
    return result;
  }
  private getSkillsForProfileUpdate(): any[] {
    return this.fetchedData?.userSkills || [];
  }
  private validateSkills(skills: any[]): boolean {
    for (const skill of skills) {
      const totalMonths = this.toTotalMonths(skill.yearsOfExperience, skill.monthsOfExperience);
      const totalYears = totalMonths / 12;
      if (totalYears > 80) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid Experience',
          detail: `Experience for ${skill.skillID} cannot exceed 80 years. Current: ${totalYears.toFixed(1)} years.`,
          life: 5000
        });
        return false;
      }
    }
    return true;
  }
  private buildSavePayload(): any {
    const sID = this.basicDetailsFormGroup.value.stateID ?? undefined;
    const cID = this.basicDetailsFormGroup.value.cityID ?? undefined;
    const countryID = this.basicDetailsFormGroup.value.countryID ?? undefined;
    const payload = {
      ...this.fetchedData,
      firstName: this.basicDetailsFormGroup.value.firstName,
      lastName: this.basicDetailsFormGroup.value.lastName,
      email: this.basicDetailsFormGroup.value.email,
      gender: this.basicDetailsFormGroup.value.gender,
      maritalStatus: '',
      dateOfBirth: this.basicDetailsFormGroup.controls.dob.value ?? null,
      address: this.basicDetailsFormGroup.controls.address.value ?? '',
      stateID: sID,
      cityID: cID,
      postalCode: this.basicDetailsFormGroup.controls.postalCode.value ?? '',
      industryRoleID: this.basicDetailsFormGroup.controls.role.value ?? undefined,
      departmentID: this.basicDetailsFormGroup.controls.department.value ?? undefined,
      userID: this.loginData.userID,
      phone: '',
      profilePhoto: this.uploadedPhotoKey ?? this.fetchedData?.profilePhoto ?? '',
      mobile: this.number,
      countryID,
      userSkills: this.skillsFormArray?.dirty ? this.buildSkillDiff() : this.getSkillsForProfileUpdate(),
      createdBy: null,
      createdDate: new Date(),
      modifiedBy: null,
      modifiedDate: new Date(),
      isActive: true,
      detailID: this.fetchedData.detailID ?? 0,
      userProfileID: this.fetchedData.userProfileID ?? 0,
      overallExperience: this.basicDetailsFormGroup.controls.overallExperience.value ?? 0,
    };
    payload.profilePercentage = this.calculateProfilePercentageForPayload(payload);
    return payload;
  }
  onSave(): void {
    if (this.disableSaveButton()) { return; }
    const locVal: unknown = this.locationFormGroup?.get('locationID')?.value;
    if (typeof locVal === 'string' && locVal.includes('-')) {
      const parts = locVal.split('-');
      if (parts.length >= 3) {
        const city = parseInt(parts[ 0 ], 10);
        const state = parseInt(parts[ 1 ], 10);
        const country = parseInt(parts[ 2 ], 10);
        (this.basicDetailsFormGroup.controls.cityID as FormControl<number | null>).setValue(isNaN(city) ? null : city);
        (this.basicDetailsFormGroup.controls.stateID as FormControl<number | null>).setValue(isNaN(state) ? null : state);
        (this.basicDetailsFormGroup.controls.countryID as FormControl<number | null>).setValue(isNaN(country) ? null : country);
      }
    }
    const payload = this.buildSavePayload();
    this.loadingService.showLoading();
    this.service.updateCompanyUserNew(payload).subscribe({
      next: (res) => {
        if (res?.success) {
          const currentCityID = this.basicDetailsFormGroup.value.cityID;
          const currentStateID = this.basicDetailsFormGroup.value.stateID;
          const currentCountryID = this.basicDetailsFormGroup.value.countryID;
          const wasLocationChanged = (
            currentCityID !== this.fetchedData?.cityID ||
            currentStateID !== this.fetchedData?.stateID ||
            currentCountryID !== this.fetchedData?.countryID
          );

          // Update fetchedData with saved form values so profile percentage displays correctly immediately
          if (this.fetchedData) {
            this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value ?? null;
            this.fetchedData.profilePercentage = payload.profilePercentage;
          }
          if (this.skillsFormArray?.dirty) {
            const currentSkills = this.getSkillsFromFormArray();
            this.initialSkillsArray = JSON.parse(JSON.stringify(currentSkills));
            this.fetchedData.userSkills = currentSkills;
            this.userSkills = currentSkills;
          } else {
            this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills || []));
            this.userSkills = this.fetchedData.userSkills || [];
          }

          this.loadingService.hideLoading();
          // Always refetch to ensure we have latest data from server (profile % etc.)
          this.fetchUserData(undefined, true);
          // Notify company-users list to refresh so profile % stays in sync
          this.service.notifyProfileUpdated();

          this.basicDetailsFormGroup.markAsPristine();
          this.skillsFormArray?.markAsPristine();
          this.isImageChanged = false;
          this.uploadedPhotoKey = null;
          this.toastService.add({
            severity: 'success',
            summary: 'Saved',
            detail: 'Profile saved successfully.',
            life: 3000
          });
          this.visible = false;
        } else {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Save failed',
            detail: res?.message || 'Save failed',
            life: 3000
          });
        }
      },
      error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Save failed',
          detail: err?.error?.message || err?.message || 'Something went wrong',
          life: 3000
        });
      }
    });
  }
  validateMandatoryFields(): boolean {
    const mandatoryFields = [
      'firstName',
      'lastName',
      'email',
      'phoneNumber'
    ];
    let isValid = true;
    mandatoryFields.forEach(fieldName => {
      const control = this.basicDetailsFormGroup.get(fieldName);
      if (!control?.value || control.value.trim() === '') {
        isValid = false;
        control?.markAsTouched();
      }
    });
    return isValid;
  }
  shouldHighlightField(fieldName: string): boolean {
    const control = this.basicDetailsFormGroup.get(fieldName);
    return !!(control?.touched && (!control.value || control.value.trim() === ''));
  }
  disableSaveButton(): boolean {
    return !this.validateMandatoryFields();
  }

  isSaveButtonEnabled(): boolean {
    const hasBasicDetailsChanges = this.basicDetailsFormGroup?.dirty ?? false;
    const hasSkillsChanges = !!this.skillsFormGroup && this.skillsFormArray?.dirty;
    const hasImageChanges = this.isImageChanged === true;

    return (hasImageChanges || hasBasicDetailsChanges || hasSkillsChanges) && !this.disableSaveButton();
  }
  onUpdate() {
    if (this.isVerified === 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000
      });
      return;
    }
    if (!this.validateMandatoryFields()) {
      return;
    }
    if (!this.isPhoneValid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Invalid Phone Number',
        detail: 'UAE numbers must be 9 digits (or 10 starting with 0). Other countries must be 10 digits.',
        life: 3000
      });
      return;
    }
    const locationID = this.basicDetailsFormGroup.get('locationID')?.value;
    const originalCityID = this.fetchedData?.cityID;
    const originalStateID = this.fetchedData?.stateID;
    const originalCountryID = this.fetchedData?.countryID;
    if (locationID && typeof locationID === 'string' && locationID.includes('-')) {
      this.onLocationChange(locationID);
    } else if (locationID && typeof locationID === 'object' && (locationID as any).id) {
      this.onLocationChange(locationID);
    }
    this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
    this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
    this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
    this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
    this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
    this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
    this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
    this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
    this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
    this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
    this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
    this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
    this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
    if (this.skillsFormArray?.dirty) {
      this.fetchedData.userSkills = this.getSkillsFromFormArray();
    }
    const wasLocationChanged = (
      this.fetchedData.cityID !== originalCityID ||
      this.fetchedData.stateID !== originalStateID ||
      this.fetchedData.countryID !== originalCountryID
    );
    this.visible = false;
    this.loadingService.showLoading();
    let temp = this.preparePayload();
    this.service.updateCompanyUserNew(temp).subscribe({
      next: (data: any) => {
        if (wasLocationChanged) {
          this.loadingService.hideLoading();
          this.fetchUserData(undefined, true);
        } else {
          this.loadingService.hideLoading();
        }
        this.service.notifyProfileUpdated();
        this.toastService.add({
          severity: 'success',
          summary: 'Profile Update',
          detail: 'Profile details saved successfully.',
          life: 3000
        });
        this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
        this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
        this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
        this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
        this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
        this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
        this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
        this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
        this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
        this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
        this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
          this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
          this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
          if (this.skillsFormArray?.dirty) {
            this.fetchedData.userSkills = this.getSkillsFromFormArray();
          }
          this.fetchedData.profilePercentage = temp.profilePercentage;
          this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
          this.changeDetectorRef.detectChanges();
          this.skillsFormArray?.markAsPristine();
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Profile Update',
          detail: err?.message || 'Failed to save profile details.',
          life: 3000
        });
      }
    });
  }
  updateUserProfile() {
    this.loadingService.showLoading()
    let temp = this.preparePayload()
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
            this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
            this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
            this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
            this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
            this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
            this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
            this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
            this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
            this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
            this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
            this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
            this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
            this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
            if (this.skillsFormArray?.dirty) {
              this.fetchedData.userSkills = this.getSkillsFromFormArray();
            }
            this.fetchedData.profilePercentage = temp.profilePercentage;
            this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
            this.changeDetectorRef.detectChanges();
            this.skillsFormArray?.markAsPristine();
            this.loadingService.hideLoading();
            this.service.notifyProfileUpdated();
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
          this.fetchedData.firstName = this.basicDetailsFormGroup.get('firstName')?.value;
          this.fetchedData.lastname = this.basicDetailsFormGroup.get('lastName')?.value;
          this.fetchedData.email = this.basicDetailsFormGroup.get('email')?.value;
          this.fetchedData.mobile = this.basicDetailsFormGroup.get('phoneNumber')?.value;
          this.fetchedData.departmentID = this.basicDetailsFormGroup.get('department')?.value;
          this.fetchedData.gender = this.basicDetailsFormGroup.get('gender')?.value;
          this.fetchedData.address = this.basicDetailsFormGroup.get('address')?.value;
          this.fetchedData.postalCode = this.basicDetailsFormGroup.get('postalCode')?.value;
          this.fetchedData.cityID = this.basicDetailsFormGroup.get('cityID')?.value;
          this.fetchedData.stateID = this.basicDetailsFormGroup.get('stateID')?.value;
          this.fetchedData.countryID = this.basicDetailsFormGroup.get('countryID')?.value;
          this.fetchedData.dateOfBirth = this.basicDetailsFormGroup.get('dob')?.value;
          this.fetchedData.overallExperience = this.basicDetailsFormGroup.get('overallExperience')?.value;
          if (this.skillsFormArray?.dirty) {
            this.fetchedData.userSkills = this.getSkillsFromFormArray();
          }
          this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
          this.changeDetectorRef.detectChanges();
          this.skillsFormArray?.markAsPristine();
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
        let transformedValue = dat.skillName || '';
        let yearsAndMonths: string;
        if (dat.monthsOfExperience !== undefined && dat.monthsOfExperience !== null) {
          yearsAndMonths = this.applyMonthsToYearAndMonths(dat.yearsOfExperience || 0, dat.monthsOfExperience || 0);
        } else {
          const { years, months } = this.fromTotalMonths(dat.yearsOfExperience || 0);
          yearsAndMonths = this.applyMonthsToYearAndMonths(years, months);
        }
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
  onCountryChange(): void {
    this.basicDetailsFormGroup.controls.zipCode.setValue('');
    this.basicDetailsFormGroup.controls.postalCode.setValue('');
    this.basicDetailsFormGroup.controls.cityID.setValue(null);
    this.cities = [];
    const countryId = this.basicDetailsFormGroup.controls[ 'countryID' ].value;
    if (countryId != null) {
      this.updatePostalCodeValidators(countryId);
    }
  }
  updatePostalCodeValidators(countryId: number): void {
    const postalControl = this.basicDetailsFormGroup.controls.postalCode;
    postalControl.clearValidators();
    if (countryId === 39) {
      postalControl.setValidators([
        Validators.required,
        Validators.pattern(/^[A-Za-z0-9\s\-]{5,10}$/)
      ]);
    } else {
      postalControl.setValidators([
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(10),
        Validators.pattern(/^\d+$/)
      ]);
    }
    postalControl.updateValueAndValidity();
  }
  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const selectedCountryId = this.basicDetailsFormGroup.controls[ 'countryID' ].value;
    if (selectedCountryId !== 39) {
      const isDigit = /^[0-9]$/.test(event.key);
      if (!isDigit) {
        event.preventDefault();
      }
    }
  }
  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter((s: any) => s.stateID === stateId)
      ?.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
  }
  addSkills() {
    if (!this.userSkills) {
      this.userSkills = [];
    }
    let skills: any = [];
    const index = this.userSkills.findIndex(
      (skill) =>
        skill.skillID === this.basicDetailsFormGroup.controls.userSkills.value
    );
    if (index !== -1) {
      this.userSkills[ index ].yearsOfExperience =
        (this.basicDetailsFormGroup.controls.yearsOfExperience.value !== null ? (this.basicDetailsFormGroup.controls.yearsOfExperience.value * 12) + (this.basicDetailsFormGroup.controls.monthsOfExperience.value !== null ? this.basicDetailsFormGroup.controls.monthsOfExperience.value : 0) : 0);
    } else {
      skills = {
        userProfileID: this.fetchedData.userProfileID,
        userSkillID: 0,
        isPrimary: this.basicDetailsFormGroup.controls.isPrimary.value,
        skillID: this.basicDetailsFormGroup.controls.userSkills.value,
        yearsOfExperience:
          (this.basicDetailsFormGroup.controls.yearsOfExperience.value !== null ? (this.basicDetailsFormGroup.controls.yearsOfExperience.value * 12) + (this.basicDetailsFormGroup.controls.monthsOfExperience.value !== null ? this.basicDetailsFormGroup.controls.monthsOfExperience.value : 0) : 0),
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
    if (!this.userSkills) {
      this.userSkills = [];
      return;
    }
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
    const digits = (e.number ?? '').replace(/\D/g, '');
    this.isPhoneValid = e.countryCode === '+971'
      ? (digits.length === 9 || (digits.length === 10 && digits.startsWith('0')))
      : digits.length === 10;
    if (e.countryCode == '+91') {
      this.isVerified = ''
      this.isCanada = false;
    } else if (this.selectedCountryName !== "United States") {
      this.isCanada = true;
    } else {
      this.isCanada = false;
    }
  }
  constructLocationID(cityID: number, stateID: number, countryID: number): string | null {
    if (cityID && stateID && countryID) {
      return `${cityID}-${stateID}-${countryID}`;
    }
    return null;
  }
  onLocationChange(selectedOption: any): void {
    const locationID = selectedOption?.id || selectedOption;
    if (locationID && typeof locationID === 'string' && locationID.includes('-')) {
      const locationParts = locationID.split('-');
      if (locationParts.length === 3) {
        const cityID = parseInt(locationParts[ 0 ]);
        const stateID = parseInt(locationParts[ 1 ]);
        const countryID = parseInt(locationParts[ 2 ]);
        this.basicDetailsFormGroup.patchValue({
          cityID: cityID,
          stateID: stateID,
          countryID: countryID
        });
      }
    }
  }
  preparePayload() {
    let sID: number | undefined = this.basicDetailsFormGroup.value.stateID ?? undefined;
    let cID: number | undefined = this.basicDetailsFormGroup.value.cityID ?? undefined;
    let countryID: number | undefined = this.basicDetailsFormGroup.value.countryID ?? undefined;
    const locationID = this.basicDetailsFormGroup.value.locationID;
    let locationIDString = locationID;
    if (locationID && typeof locationID === 'object' && (locationID as any).id) {
      locationIDString = (locationID as any).id;
    }
    if (locationIDString && typeof locationIDString === 'string' && locationIDString.includes('-')) {
      const locationParts = locationIDString.split('-');
      if (locationParts.length === 3) {
        cID = parseInt(locationParts[ 0 ]);
        sID = parseInt(locationParts[ 1 ]);
        countryID = parseInt(locationParts[ 2 ]);
      }
    }
    const payload = {
      ...this.fetchedData,
      firstName: this.basicDetailsFormGroup.value.firstName,
      lastName: this.basicDetailsFormGroup.value.lastName,
      email: this.basicDetailsFormGroup.value.email,
      gender: this.basicDetailsFormGroup.value.gender,
      maritalStatus: '',
      dateOfBirth: this.basicDetailsFormGroup.controls.dob.value ?? null,
      address: this.basicDetailsFormGroup.controls.address.value ?? '',
      stateID: sID,
      cityID: cID,
      postalCode: this.basicDetailsFormGroup.controls.postalCode.value ?? '',
      industryRoleID: this.basicDetailsFormGroup.controls.role.value ?? undefined,
      departmentID: this.basicDetailsFormGroup.controls.department.value ?? undefined,
      userID: this.loginData.userID,
      phone: '',
      profilePhoto: this.uploadedPhotoKey ?? this.fetchedData?.profilePhoto ?? '',
      mobile: this.number,
      countryID: countryID,
      userSkills: this.skillsFormArray?.dirty ? this.buildSkillDiff() : this.getSkillsForProfileUpdate(),
      createdBy: null,
      createdDate: new Date(),
      modifiedBy: null,
      modifiedDate: new Date(),
      isActive: true,
      detailID: this.fetchedData.detailID ?? 0,
      userProfileID: this.fetchedData.userProfileID ?? 0,
      overallExperience: this.basicDetailsFormGroup.controls.overallExperience.value ?? 0,
    };
    payload.profilePercentage = this.calculateProfilePercentageForPayload(payload);
    return payload;
  }
  setPhoneNumber() {
    let match = this.fetchedData?.mobile?.match(/\+(\d+)-(\d+)/);
    if (match) {
      const currentCountryIsd = match[ 1 ];
      const remainingNumbers = match[ 2 ];
      this.basicDetailsFormGroup
        .get('phoneISDCode')
        ?.setValue(currentCountryIsd);
      this.basicDetailsFormGroup.get('phoneNumber')?.setValue(remainingNumbers);
    }
  }
  handleFileUpload(event: any) {
    const file = event.target?.files[ 0 ];
    if (!file) return;
    const mime = file.type;
    const imageSize = file.size;
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
      return;
    }
    let reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      this.userImageUrl = e.target?.result as string;
      this.validImage = true;
    };
    this.loadingService.showLoading();
    this.service.uploadUserProfilePhoto(this.fetchedData?.userID || this.loginData?.userID, [ file ]).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.uploadedPhotoKey = res?.data ?? null;
        if (this.uploadedPhotoKey) {
          this.toastService.add({
            summary: 'Upload Logo',
            severity: 'success',
            detail: 'Image uploaded successfully. Please click Save to update profile.',
          });
          this.isImageChanged = true;
        } else {
          this.toastService.add({
            summary: 'Upload Logo',
            severity: 'error',
            detail: 'Failed to get upload key from server.',
          });
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.uploadedPhotoKey = null;
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'error',
          detail: 'Image upload failed. Please try again.',
        });
        console.error('Upload error:', err);
      }
    });
  }
  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      this.userImageUrl = event.target?.result;
    }
  }
  deepValueEqual(obj1: any, obj2: any): boolean {
    const stringifiedObj1 = JSON.stringify(obj1);
    const stringifiedObj2 = JSON.stringify(obj2);
    return stringifiedObj1 === stringifiedObj2;
  }
  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [ 1 ],
      pageSize: [ 10 ],
      interviewStatus: [ null ],
      interviewType: [ null ],
      interviewRound: [ null ],
      sortBy: [ false ],
      searchParameter: [ null ],
      jobPostID: [ null ],
      companyID: [ null ]
    })
  }
  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }
  private getFilterValue(val: any, valueKey: string): any {
    if (val == null || val === '') return null;
    return typeof val === 'object' && val !== null && valueKey in val ? val[ valueKey ] : val;
  }
  fetchAllInterviews() {
    this.loadingService.showLoading()
    let formObject = { ...this.filterForm.value }
    const interviewTypeVal = this.getFilterValue(this.filterForm.value.interviewType, 'interviewTypeID');
    const interviewRoundVal = this.getFilterValue(this.filterForm.value.interviewRound, 'value');
    const interviewStatusVal = this.getFilterValue(this.filterForm.value.interviewStatus, 'value');
    const sortByVal = this.getFilterValue(this.filterForm.value.sortBy, 'value');
    formObject.interviewType = interviewTypeVal == null ? [] : [ interviewTypeVal ]
    formObject.interviewRound = interviewRoundVal == null ? [] : [ interviewRoundVal ]
    formObject.interviewStatus = interviewStatusVal == null ? [] : [ interviewStatusVal ]
    formObject.sortBy = sortByVal !== undefined && sortByVal !== null ? sortByVal : false
    formObject.userID = this.loginData.userID
    this.jobPostService.getInterviews(formObject).subscribe({
      next: (data: any) => {
        this.paginationArray = []
        let allInterviews = data.data.interviewSearchData || [];
        if (formObject.interviewStatus && formObject.interviewStatus.length > 0 &&
          formObject.interviewStatus[ 0 ] === 'Rescheduled' && allInterviews.length === 0) {
          const allDataPayload = { ...formObject, interviewStatus: [] };
          this.jobPostService.getInterviews(allDataPayload).subscribe({
            next: (allData: any) => {
              const allInterviewsData = allData.data.interviewSearchData || [];
              this.interviewsList = allInterviewsData.filter((interview: any) => {
                const status = String(interview?.status || '').trim();
                return status === 'Rescheduled' || status === 'Reschedule' ||
                  status.toLowerCase() === 'rescheduled' || status.toLowerCase() === 'reschedule';
              });
              this.totalRecords = this.interviewsList.length;
              const totalPages = Math.ceil(this.totalRecords / (formObject.pageSize || 10));
              for (let i = 1; i <= totalPages; i++) {
                this.paginationArray.push(i);
              }
              this.loadingService.hideLoading();
            },
            error: (err: any) => {
              this.interviewsList = [];
              this.totalRecords = 0;
              this.paginationArray = [];
              this.loadingService.hideLoading();
            }
          });
          return;
        }
        this.interviewsList = allInterviews;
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
        return '#22BD52';
      case 'Cancel':
        return '#E0656B';
      case 'Reject':
        return '#E0656B';
      case 'Not Shortlisted':
        return '#0465CB';
      case 'Re-Scheduled':
        return '#0465CB';
      default:
        return '#22BD52';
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
            this.basicDetailsFormGroup.get('countryID')?.setValue(selectedCountry[ 0 ]?.countryID)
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
            this.basicDetailsFormGroup.get('stateID')?.setValue(selectedState[ 0 ].stateID)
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
            this.basicDetailsFormGroup.get('cityID')?.setValue(selectedCity[ 0 ].cityID);
            break;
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
  applyMonthsToYearAndMonths(years: number, months: number = 0): string {
    if (years === null && months === null) {
      return '';
    }
    const totalMonths = (years || 0) * 12 + (months || 0);
    const totalYears = Math.floor(totalMonths / 12);
    const remainingMonths = totalMonths % 12;
    if (remainingMonths === 0) {
      return `${totalYears} yrs`;
    } else {
      const decimal = +(totalYears + remainingMonths / 12).toFixed(1);
      return `${decimal} yrs`;
    }
  }
  calculateTotalMonths(years: number, months: number = 0): number {
    return (years || 0) * 12 + (months || 0);
  }
  setValue(e: any, formControl: AbstractControl | any, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber);
      this.changeDetectorRef.detectChanges();
    }, 100);
  }
  onExperienceInputChange(skillIndex: number, field: 'yearsOfExperience' | 'monthsOfExperience') {
    setTimeout(() => {
      this.changeDetectorRef.detectChanges();
    }, 150);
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
    const country = this.masterData.countries.find((c: any) => c.countryID === countryId);
    return country ? country.isdCode : "";
  }
  phoneNumAndISDCode() {
    const codenmobile = this.loginData?.mobile?.split("-");
    const mblno = codenmobile?.[ 1 ];
    const isdcode = (this.loginData?.mobile?.startsWith('+')) ? (codenmobile?.[ 0 ].slice(1)) : (codenmobile?.[ 0 ]);
    this.selectedCountry = isdcode;
    this.basicDetailsFormGroup.patchValue({ phoneNumber: mblno, phoneISDCode: isdcode });
  }
  get safeUserSkills(): any[] {
    return this.userSkills || [];
  }
  getProfileCompletionPercentage(): number {
    let completedFields = 0;
    let totalFields = 0;
    if (this.fetchedData) {
      totalFields += 7;
      if (this.fetchedData.firstName) completedFields++;
      if (this.fetchedData.lastname) completedFields++;
      if (this.fetchedData.email) completedFields++;
      if (this.fetchedData.mobile) completedFields++;
      if (this.fetchedData.userRoles && this.fetchedData.userRoles.length > 0) completedFields++;
      if (this.fetchedData.gender) completedFields++;
      if (this.fetchedData.dateOfBirth) completedFields++;
    }
    totalFields += 1;
    if (this.userSkills && this.userSkills.length > 0) completedFields++;
    totalFields += 1;
    if (this.fetchedData?.profilePhoto) completedFields++;
    totalFields += 3;
    if (this.fetchedData?.cityID) completedFields++;
    if (this.fetchedData?.stateID) completedFields++;
    if (this.fetchedData?.countryID) completedFields++;
    return totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;
  }
  private calculateProfilePercentageForPayload(payload: any): number {
    let completedFields = 0;
    let totalFields = 0;
    if (payload) {
      totalFields += 7;
      if (payload.firstName) completedFields++;
      if (payload.lastName || payload.lastname) completedFields++;
      if (payload.email) completedFields++;
      if (payload.mobile) completedFields++;
      if (payload.userRoles && payload.userRoles.length > 0) completedFields++;
      if (payload.gender) completedFields++;
      if (payload.dateOfBirth) completedFields++;
    }
    totalFields += 1;
    if (payload.userSkills && payload.userSkills.length > 0) completedFields++;
    totalFields += 1;
    if (payload.profilePhoto) completedFields++;
    totalFields += 3;
    if (payload.cityID) completedFields++;
    if (payload.stateID) completedFields++;
    if (payload.countryID) completedFields++;
    return totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;
  }
  getProgressOffset(): number {
    const percentage = this.getProfileCompletionPercentage();
    const circumference = 2 * Math.PI * 54;
    return circumference - (circumference * percentage / 100);
  }
  getStrokeDasharray(): string {
    const circumference = 2 * Math.PI * 54;
    return circumference.toString();
  }
  getStrokeDashoffset(): string {
    const percentage = this.getProfileCompletionPercentage();
    const circumference = 2 * Math.PI * 54;
    const offset = circumference - (circumference * percentage / 100);
    return offset.toString();
  }
  getStatusClass(status: string): string {
    if (!status) return '';
    const statusLower = status.toLowerCase().replace(/\s+/g, '').replace(/-/g, '');
    if (statusLower.includes('shortlisted')) return 'shortlisted';
    if (statusLower.includes('complete')) return 'interview-complete';
    if (statusLower.includes('hold')) return 'on-hold';
    if (statusLower.includes('rejected')) return 'rejected';
    if (statusLower.includes('rescheduled') || statusLower.includes('reschedule')) return 'rescheduled';
    if (statusLower.includes('open')) return 'open';
    if (statusLower.includes('closed')) return 'closed';
    return 'open';
  }
  getStatusDisplayName(statusName: any): string {
    if (!statusName) return '';
    const statusStr = String(statusName).trim();
    if (statusStr === 'Rescheduled' || statusStr === 'Reschedule') {
      return 'Rescheduled';
    }
    const statusLower = statusStr.toLowerCase().replace(/\s+/g, '').replace(/-/g, '');
    if (statusLower === 'rescheduled' || statusLower === 'reschedule' || statusStr.toLowerCase().includes('reschedule')) {
      return 'Rescheduled';
    }
    switch (statusStr) {
      case 'AppShortlisted':
      case 'Shortlisted':
        return 'Shortlisted';
      case 'AppNotShortlisted':
      case 'NotShortlisted':
        return 'Not Shortlisted';
      case 'CancelledByCandidate':
        return 'Cancelled By Candidate';
      case 'CancelledByInterviewer':
        return 'Cancelled By Interviewer';
      case 'CancelledByCompany':
        return 'Cancelled By Company';
      case 'InterviewScheduled':
        return 'Interview Scheduled';
      case 'SpecialInterviewScheduled':
        return 'Special Interview Scheduled';
      case 'InterviewCompleted':
        return 'Interview Completed';
      case 'FeedbackPending':
      case 'FeedbackRemaining':
        return 'Feedback Pending';
      case 'Pending':
        return 'Pending';
      case 'EmailSent':
        return 'Email Sent';
      case 'Selected':
        return 'Selected';
      case 'Rejected':
        return 'Rejected';
      case 'OnHold':
        return 'On Hold';
      case 'FinalReview':
      case 'DecisionPending':
        return 'Final Review';
      case 'Inprogress':
        return 'In Progress';
      case 'NoShow':
        return 'No Show';
      case 'ActionNeeded':
        return 'Action Needed';
      case 'LinkResent':
        return 'Link Resent';
      case 'RescheduleTriggered':
        return 'Reschedule Triggered';
      case 'PositionCancelled':
        return 'Position Cancelled';
      case 'Canceled':
        return 'Cancelled';
      default:
        return statusName;
    }
  }
  getInterviewTypeIcon(interviewType: number): string {
    if (!interviewType) return '';
    switch (interviewType) {
      case 1: return 'bot-interview';
      case 2: return 'group-interview';
      case 3: return 'virtual-interview';
      default: return 'virtual-interview';
    }
  }
  isCompanyUser(): boolean {
    return this.loginData?.userType?.includes('COMPANY_USER') ||
      this.loginData?.userType?.includes('COMPANY_ADMIN') ||
      false;
  }
  verifyProfile(): void {
    console.log('Profile verification requested');
  }
  showEditOverlay(element: HTMLElement): void {
    if (element) {
      element.style.opacity = '1';
    }
  }
  hideEditOverlay(element: HTMLElement): void {
    if (element) {
      element.style.opacity = '0';
    }
  }
  buildFormattedCity() {
    this.formattedCity = [];
    if (this.masterData?.cities) {
      this.masterData.cities.forEach((cityData: any) => {
        let stateTemp: any = this.masterData?.states?.filter((stateData: any) => stateData.stateID == cityData.stateID);
        let counterTemp: any = this.masterData?.countries?.filter((countryData: any) => countryData.countryID == stateTemp?.[ 0 ]?.countryID);
        if (stateTemp?.[ 0 ] && counterTemp?.[ 0 ]) {
          const locationOption = {
            name: `${cityData.cityName}-${stateTemp[ 0 ].stateName}-${counterTemp[ 0 ].countryName}`,
            id: `${cityData.cityID}-${stateTemp[ 0 ].stateID}-${counterTemp[ 0 ].countryID}`,
            city: cityData.cityName
          };
          this.formattedCity.push(locationOption);
          if (this.formattedCity.length <= 3) {
            console.log('Location option created:', locationOption);
          }
        }
      });
    }
  }
  get skillsFormArray(): FormArray {
    if (!this.skillsFormGroup) {
      this.skillsFormGroup = new FormGroup({
        keySkillData: new FormArray([])
      });
    }
    const formArray = this.skillsFormGroup.get('keySkillData') as FormArray;
    if (formArray && formArray.length === 0) {
      formArray.push(this.createSkillFormArray());
    }
    return formArray;
  }
  createSkillFormArray() {
    return new FormGroup({
      skillID: new FormControl<string>('', {
        nonNullable: true,
        validators: [ Validators.required ]
      }),
      skillName: new FormControl<string>('', {
        nonNullable: true,
        validators: [ Validators.required ]
      }),
      userSkillID: new FormControl<number | null>(0),
      userProfileID: new FormControl<number | null>(this.fetchedData?.userProfileID ?? null),
      yearsOfExperience: new FormControl<number>(0, {
        nonNullable: true,
        validators: [ Validators.required ]
      }),
      monthsOfExperience: new FormControl<number>(0, {
        nonNullable: true
      }),
      isPrimary: new FormControl<boolean>(true, {
        nonNullable: true
      }),
    });
  }
  getSkillFormControl(data: AbstractControl, controlName: string): FormControl {
    const control = data.get(controlName);
    return control as FormControl;
  }
  addSkill() {
    const formArray = this.skillsFormArray;
    if (formArray) {
      const lastControl = formArray.at(formArray.length - 1);
      if (lastControl && !lastControl.get('skillID')?.value) {
        return;
      }
      formArray.push(this.createSkillFormArray());
      this.changeDetectorRef.detectChanges();
      setTimeout(() => this.scrollSkillsListToBottom(), 100);
    }
  }

  private scrollSkillsListToBottom(): void {
    const el = this.skillsListScroll?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }
  removeSkillFromForm(index: number) {
    const formArray = this.skillsFormArray;
    if (formArray) {
      formArray.removeAt(index);
      if (formArray.length === 0) {
        formArray.push(this.createSkillFormArray());
      }
    }
  }
  onSkillChange(event: any, index: number) {
    if (event && event.skillID) {
      const formArray = this.skillsFormArray;
      if (formArray && formArray.at(index)) {
        const skillControl = formArray.at(index);
        skillControl.get('skillID')?.setValue(event.skillID.toString());
        skillControl.get('skillName')?.setValue(event.skillName || '');
        this.changeDetectorRef.detectChanges();
      }
    }
  }
  initializeSkillsFormArray() {
    const formArray = this.skillsFormArray;
    formArray.clear();
    if (this.fetchedData?.userSkills && this.fetchedData.userSkills.length > 0) {
      this.fetchedData.userSkills.forEach((skill: any) => {
        const skillName = skill.skillName || '';
        formArray.push(new FormGroup({
          skillID: new FormControl<string>(skill.skillID.toString(), {
            nonNullable: true,
            validators: [ Validators.required ]
          }),
          skillName: new FormControl<string>(skillName, {
            nonNullable: true,
            validators: [ Validators.required ]
          }),
          userSkillID: new FormControl<number | null>(skill.userSkillID || 0),
          userProfileID: new FormControl<number | null>((skill.userProfileID || this.fetchedData?.userProfileID) ?? null),
          yearsOfExperience: new FormControl<number>(skill.yearsOfExperience || 0, {
            nonNullable: true,
            validators: [ Validators.required ]
          }),
          monthsOfExperience: new FormControl<number>(skill.monthsOfExperience || 0, {
            nonNullable: true
          }),
          isPrimary: new FormControl<boolean>(skill.isPrimary || false, {
            nonNullable: true
          }),
        }));
      });
    } else {
      formArray.push(this.createSkillFormArray());
    }
    formArray.markAsPristine();
  }
  getSkillsFromFormArray(): any[] {
    const formArray = this.skillsFormArray;
    const skills: any[] = [];
    const seenSkills = new Set<string>();
    for (const skillGroup of formArray.controls) {
      const skillFormGroup = skillGroup as FormGroup;
      const skillID = skillFormGroup.get('skillID')?.value;
      const skillName = skillFormGroup.get('skillName')?.value;
      const userSkillID = skillFormGroup.get('userSkillID')?.value;
      const userProfileID = skillFormGroup.get('userProfileID')?.value;
      const yearsOfExperience = skillFormGroup.get('yearsOfExperience')?.value;
      const monthsOfExperience = skillFormGroup.get('monthsOfExperience')?.value;
      const isPrimary = skillFormGroup.get('isPrimary')?.value;
      if (skillID && !seenSkills.has(skillID)) {
        const totalMonths = this.toTotalMonths(yearsOfExperience, monthsOfExperience);
        const totalYears = totalMonths / 12;
        if (totalYears > 80) {
          this.toastService.add({
            severity: 'error',
            summary: 'Invalid Experience',
            detail: `Experience for ${skillName || skillID} cannot exceed 80 years. Current: ${totalYears.toFixed(1)} years.`,
            life: 5000
          });
          return [];
        }
        seenSkills.add(skillID);
        const skillData = {
          userProfileID: userProfileID,
          userSkillID: userSkillID,
          isPrimary: isPrimary,
          skillID: skillID,
          skillName: skillName,
          yearsOfExperience: yearsOfExperience,
          monthsOfExperience: monthsOfExperience,
          modifiedBy: null,
          modifiedDate: null,
          isActive: true,
        };
        skills.push(skillData);
      }
    }
    return skills;
  }
  openLocationModal(): void {
    this.locationModalVisible = true;
    this.locationFormGroup.reset();
  }
  closeLocationModal(): void {
    this.locationModalVisible = false;
    this.locationFormGroup.reset();
  }
  saveLocation(): void {
    if (this.locationFormGroup.valid) {
      const locationID = this.locationFormGroup.get('locationID')?.value;
      if (locationID) {
        if (typeof locationID === 'string' && locationID.includes('-')) {
          const locationParts = locationID.split('-');
          if (locationParts.length === 3) {
            const cityID = parseInt(locationParts[ 0 ]);
            const stateID = parseInt(locationParts[ 1 ]);
            const countryID = parseInt(locationParts[ 2 ]);
            this.fetchedData.cityID = cityID;
            this.fetchedData.stateID = stateID;
            this.fetchedData.countryID = countryID;
            this.basicDetailsFormGroup.patchValue({
              cityID: cityID,
              stateID: stateID,
              countryID: countryID,
              locationID: locationID
            });
            this.updateProfileField('location', locationID);
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Location Error',
              detail: 'Invalid location format. Please try again.',
              life: 3000
            });
            return;
          }
        } else if (typeof locationID === 'object' && locationID.cityID) {
          this.fetchedData.cityID = locationID.cityID;
          this.fetchedData.stateID = locationID.stateID;
          this.fetchedData.countryID = locationID.countryID;
          this.updateProfileField('location', locationID);
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Location Error',
            detail: 'Unexpected location value. Please try again.',
            life: 3000
          });
          return;
        }
        this.refreshLocationDisplay();
        this.closeLocationModal();
        this.toastService.add({
          severity: 'success',
          summary: 'Location Updated',
          detail: 'Location has been saved successfully.',
          life: 3000
        });
      } else {
        this.toastService.add({
          severity: 'error',
          summary: 'Location Required',
          detail: 'Please select a location before saving.',
          life: 3000
        });
      }
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill in the required fields.',
        life: 3000
      });
    }
  }
  openGenderModal(): void {
    this.genderModalVisible = true;
    this.genderFormGroup.reset();
  }
  closeGenderModal(): void {
    this.genderModalVisible = false;
    this.genderFormGroup.reset();
  }
  saveGender(): void {
    if (this.genderFormGroup.valid) {
      const gender = this.genderFormGroup.get('gender')?.value;
      if (gender) {
        const genderName = typeof gender === 'object' ? gender.genderName : gender;
        this.fetchedData.gender = genderName;
        this.updateProfileField('gender', genderName);
        this.changeDetectorRef.detectChanges();
      }
      this.closeGenderModal();
    }
  }
  onCalendarShow(): void {
  }
  onCalendarHide(): void {
  }
  openDobModal(): void {
    this.dobModalVisible = true;
    let currentDob = this.fetchedData?.dateOfBirth || this.fetchedData?.dob || null;
    if (!currentDob) {
      const defaultDate = new Date();
      defaultDate.setFullYear(defaultDate.getFullYear() - 18);
      currentDob = defaultDate;
    }
    this.dobFormGroup.patchValue({
      dob: currentDob
    });
  }
  closeDobModal(): void {
    this.dobModalVisible = false;
    this.dobFormGroup.reset();
  }
  saveDob(): void {
    if (this.dobFormGroup.valid) {
      const dob = this.dobFormGroup.get('dob')?.value;
      if (dob) {
        this.fetchedData.dateOfBirth = dob;
        this.updateProfileField('dateOfBirth', dob);
        this.changeDetectorRef.detectChanges();
      }
      this.closeDobModal();
    }
  }
  private skillsValueChangesSubscription?: Subscription;
  openSkillsModal(): void {
    this.skillsModalVisible = true;
    this.initializeSkillsFormArray();
    this.removeDuplicateSkillsFromFormArray();
    this.skillsFormArray.markAsPristine();
    if (this.skillsValueChangesSubscription) {
      this.skillsValueChangesSubscription.unsubscribe();
    }
    this.skillsValueChangesSubscription = this.skillsFormArray.valueChanges
      .pipe(debounceTime(200))
      .subscribe(() => {
      });
  }
  closeSkillsModal(): void {
    this.skillsModalVisible = false;
    if (this.skillsValueChangesSubscription) {
      this.skillsValueChangesSubscription.unsubscribe();
      this.skillsValueChangesSubscription = undefined;
    }
    this.skillsFormArray.clear();
    this.skillsFormArray.markAsPristine();
  }
  private removeDuplicateSkillsFromFormArray(): void {
    const formArray = this.skillsFormArray;
    const seenSkills = new Map<string, number>();
    const indicesToRemove: number[] = [];
    for (let i = 0; i < formArray.controls.length; i++) {
      const skillGroup = formArray.controls[ i ] as FormGroup;
      const skillID = skillGroup.get('skillID')?.value;
      if (skillID) {
        if (seenSkills.has(skillID)) {
          indicesToRemove.push(i);
        } else {
          seenSkills.set(skillID, i);
        }
      }
    }
    indicesToRemove.reverse().forEach(index => {
      formArray.removeAt(index);
    });
    if (indicesToRemove.length > 0) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skills Removed',
        detail: `Removed ${indicesToRemove.length} duplicate skill(s) from the form.`,
        life: 3000
      });
    }
  }
  disableSkillsSaveButton(): boolean {
    const formArray = this.skillsFormArray;
    if (!formArray || formArray.length === 0) {
      return true;
    }
    let hasValidRow = false;
    let hasInvalidRow = false;
    let hasEmptyRow = false;
    for (let i = 0; i < formArray.length; i++) {
      const skillGroup = formArray.at(i) as FormGroup;
      const skillID = skillGroup.get('skillID')?.value;
      const skillName = skillGroup.get('skillName')?.value;
      const yearsOfExperience = Number(skillGroup.get('yearsOfExperience')?.value ?? 0);
      const monthsOfExperience = Number(skillGroup.get('monthsOfExperience')?.value ?? 0);
      const hasSkillID = !!(skillID && skillID.toString().trim() !== '');
      const hasSkillName = !!(skillName && skillName.toString().trim() !== '');
      const hasSkill = hasSkillID || hasSkillName;
      if (!hasSkill) {
        hasEmptyRow = true;
      } else {
        if (yearsOfExperience > 0 || monthsOfExperience > 0) {
          hasValidRow = true;
        } else {
          hasInvalidRow = true;
        }
      }
    }
    const shouldDisable = !hasValidRow || hasInvalidRow || hasEmptyRow;
    return shouldDisable;
  }
  shouldHighlightYearsField(skillIndex: number): boolean {
    const formArray = this.skillsFormArray;
    if (!formArray || skillIndex >= formArray.length) {
      return false;
    }
    const skillGroup = formArray.at(skillIndex) as FormGroup;
    const skillID = skillGroup.get('skillID')?.value;
    const skillName = skillGroup.get('skillName')?.value;
    const yearsOfExperience = Number(skillGroup.get('yearsOfExperience')?.value ?? 0);
    const monthsOfExperience = Number(skillGroup.get('monthsOfExperience')?.value ?? 0);
    const hasSkillID = !!(skillID && skillID.toString().trim() !== '');
    const hasSkillName = !!(skillName && skillName.toString().trim() !== '');
    const hasSkill = hasSkillID || hasSkillName;
    const shouldHighlight = hasSkill && yearsOfExperience === 0 && monthsOfExperience === 0;
    return shouldHighlight;
  }
  saveSkills(): void {
    if (this.skillsFormArray.valid) {
      this.removeDuplicateSkillsFromFormArray();
      const skills = this.getSkillsFromFormArray();
      if (skills.length > 0 && skills[ 0 ].skillID) {
        if (!this.validateSkills(skills)) {
          return;
        }
        const skillsWithNames = this.ensureSkillNamesArePopulated(skills);
        this.fetchedData.userSkills = skillsWithNames;
        this.skillsFormArray.markAsDirty();
        this.loadingService.showLoading();
        const payload = this.preparePayload();
        this.service.updateCompanyUserNew(payload).subscribe({
          next: (response: any) => {
            this.loadingService.hideLoading();
            if (response.success) {
              const finalSkills = this.ensureSkillNamesArePopulated(skills);
              this.fetchedData.userSkills = finalSkills;
              this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
              this.changeDetectorRef.detectChanges();
              this.refreshMasterDataIfNeeded();
              this.refreshProfileAfterSkillsUpdate();
              this.skillsFormArray.markAsPristine();
              this.closeSkillsModal();
              this.service.notifyProfileUpdated();
              this.toastService.add({
                severity: 'success',
                summary: 'Skills Updated',
                detail: 'Skills have been updated successfully!',
                life: 3000
              });
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: response.message || 'Failed to update skills',
                life: 3000
              });
            }
          },
          error: (error: any) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to update skills. Please try again.',
              life: 3000
            });
          }
        });
      } else {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Please add at least one skill with experience.'
        });
      }
    }
  }
  private refreshLocationDisplay(): void {
    this.changeDetectorRef.detectChanges();
    setTimeout(() => {
      this.changeDetectorRef.detectChanges();
    }, 100);
  }
  private updateProfileField(fieldName: string, value: any): void {
    this.loadingService.showLoading();
    const payload: any = {
      userProfileID: this.fetchedData.userProfileID,
      userID: this.fetchedData.userID,
      firstName: this.fetchedData.firstName,
      lastName: this.fetchedData.lastname,
      email: this.fetchedData.email,
      mobile: this.fetchedData.mobile,
      phoneISDCode: this.fetchedData.phoneISDCode,
      industryRoleID: this.fetchedData.industryRoleID,
      departmentID: this.fetchedData.departmentID,
      address: this.fetchedData.address,
      postalCode: this.fetchedData.postalCode,
      zipCode: this.fetchedData.zipCode,
      overallExperience: this.fetchedData.overallExperience
    };
    if (fieldName === 'location') {
      payload[ 'cityID' ] = this.fetchedData.cityID;
      payload[ 'stateID' ] = this.fetchedData.stateID;
      payload[ 'countryID' ] = this.fetchedData.countryID;
    } else if (fieldName === 'userSkills') {
      payload[ 'userSkills' ] = value;
    } else if (fieldName === 'gender') {
      payload[ 'gender' ] = value;
    } else if (fieldName === 'dateOfBirth') {
      payload[ 'dateOfBirth' ] = value;
    }
    payload.profilePercentage = this.calculateProfilePercentageForPayload(payload);
    this.service.updateCompanyUserNew(payload).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} updated successfully!`
          });
          if (fieldName === 'userSkills' && response.data) {
            if (response.data.userSkills && Array.isArray(response.data.userSkills)) {
              this.fetchedData.userSkills = response.data.userSkills;
            }
            this.initialSkillsArray = JSON.parse(JSON.stringify(this.fetchedData.userSkills));
          }
          if (fieldName === 'location') {
            this.loadingService.hideLoading();
            this.fetchUserData(undefined, true);
          } else {
            this.loadingService.hideLoading();
          }
          this.fetchedData.profilePercentage = payload.profilePercentage;
          this.service.notifyProfileUpdated();
          this.refreshUIAfterUpdate(fieldName, value);
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: response.message || 'Failed to update profile'
          });
          this.loadingService.hideLoading();
        }
      },
      error: (error: any) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to update profile. Please try again.'
        });
        this.loadingService.hideLoading();
      }
    });
  }
  private refreshUIAfterUpdate(fieldName: string, value: any): void {
    if (fieldName === 'location') {
    } else if (fieldName === 'userSkills') {
      this.refreshSkillsDisplay();
    } else if (fieldName === 'gender') {
    } else if (fieldName === 'dateOfBirth') {
    }
    setTimeout(() => {
      this.changeDetectorRef.detectChanges();
    }, 0);
  }
  private refreshSkillsDisplay(): void {
    this.changeDetectorRef.detectChanges();
    setTimeout(() => {
      this.changeDetectorRef.detectChanges();
    }, 100);
  }
  private refreshProfileAfterSkillsUpdate(): void {
    this.changeDetectorRef.detectChanges();
    setTimeout(() => {
      this.changeDetectorRef.detectChanges();
      if (!this.fetchedData.userSkills || this.fetchedData.userSkills.length === 0) {
      }
    }, 200);
  }
  get locationIDControl() {
    return this.locationFormGroup.get('locationID') as FormControl;
  }
  get genderControl() {
    return this.genderFormGroup.get('gender') as FormControl;
  }
  get dobControl() {
    return this.dobFormGroup.get('dob') as FormControl;
  }
  getGenderDisplay(gender: any): string {
    if (!gender) return '';
    if (typeof gender === 'object' && gender.genderName) {
      return gender.genderName;
    }
    return gender;
  }
  get interviewStatusControl(): FormControl {
    return this.filterForm?.get('interviewStatus') as FormControl;
  }
  get interviewTypeControl(): FormControl {
    return this.filterForm?.get('interviewType') as FormControl;
  }
  get interviewRoundControl(): FormControl {
    return this.filterForm?.get('interviewRound') as FormControl;
  }
  get sortByControl(): FormControl {
    return this.filterForm?.get('sortBy') as FormControl;
  }
  get searchParameterControl(): FormControl {
    return this.filterForm?.get('searchParameter') as FormControl;
  }
  onFilterChange(): void {
    this.currentPage = 1;
    this.filterForm.patchValue({ pageOffSet: 1 });
    const currentValues = this.filterForm.value;
    this.fetchAllInterviews();
  }
  onSortChange(): void {
    this.fetchAllInterviews();
  }
  updateFilterValue(field: string, value: any): void {
    this.filterForm.patchValue({ [ field ]: value });
  }
  getFormattedTimezone(timezoneOffset: string | undefined | null): string {
    return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
  }
  convertUTCToUserTimezone(utcTime: string | null | undefined): string {
    if (!utcTime) {
      return 'N/A';
    }
    if (!this.fetchedData?.timezone) {
      return utcTime;
    }
    try {
      const timezoneOffset = this.fetchedData.timezone;
      const offsetMatch = timezoneOffset.match(/^([+-])(\d{1,2}):(\d{2})\s*GMT$/);
      if (!offsetMatch) {
        return utcTime;
      }
      const sign = offsetMatch[1];
      const hours = offsetMatch[2];
      const minutes = offsetMatch[3];
      const offsetString = `${sign}${hours.padStart(2, '0')}:${minutes}`;
      const timeFormats = ['h:mm a', 'h:mm AM', 'h:mm PM', 'h:mm', 'h a', 'h AM', 'h PM', 'h'];
      let parsedTime: DateTime | null = null;
      for (const format of timeFormats) {
        parsedTime = DateTime.fromFormat(utcTime.trim(), format, { zone: 'UTC' });
        if (parsedTime.isValid) {
          break;
        }
      }
      if (!parsedTime || !parsedTime.isValid) {
        return utcTime;
      }
      const convertedTime = parsedTime.setZone(offsetString);
      return convertedTime.toFormat('h:mm a');
    } catch (error) {
      return utcTime;
    }
  }
  goToPage(page: number): void {
    this.currentPage = page;
    this.filterForm.patchValue({ pageOffSet: page });
    this.fetchAllInterviews();
  }
  private refreshMasterDataIfNeeded(): void {
    this.commonService.getMasterData().subscribe({
      next: (masterData) => {
        this.masterData = masterData;
        this.initializeSkillsFormArray();
      },
      error: (error) => {
        console.error('Error refreshing master data:', error);
      }
    });
  }
  private ensureSkillNamesArePopulated(skills: any[]): any[] {
    return skills.map((skill: any) => {
      if (skill.skillName && skill.skillName.trim() !== '') {
        return skill;
      }
      const masterSkill = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
      if (masterSkill?.skillName) {
        return {
          ...skill,
          skillName: masterSkill.skillName
        };
      }
      return {
        ...skill,
        skillName: skill.skillName || `Unknown Skill (${skill.skillID})`
      };
    });
  }
  onBack() {
    window.history.back();
  }
}
