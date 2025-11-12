import { ChangeDetectorRef, Component, ElementRef, HostListener, inject, InjectionToken, OnInit, ViewChild } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import {
  CandidatePayload,
  UserData,
  UserEducation,
  UserLocationPreference,
  UserQualification,
  UserSkill,
  UserWorkPermit,
} from '../candidate';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import {
  ICity,
  IMasterData,
  ISkill,
  IState,
} from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { environment } from '../../../../environments/environment';
import { debounceTime, lastValueFrom, Subscription } from 'rxjs';
import { CompanyService } from '../../company/services/company.service';
import { CommonService } from '../../../shared/services/common.service';
import { HeaderNavbarComponent } from '../../../shared/components/layout/header-navbar/header-navbar.component';
import { PaymentService } from '../../company/services/payment.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { PostJobService } from '../../company/job-post/post-job.service';
import { NewSkillUtilService } from '../../../shared/new-skill-util.service';



// #region Window Object
export const WINDOW = new InjectionToken<Window>('Window', {
  factory: () => {
    const { defaultView } = inject(DOCUMENT);
    if (!defaultView) {
      throw new Error('window is not defined');
    }
    return defaultView;
  },
});
// #endregion


@Component({
  selector: 'hb-candidate-profile',
  templateUrl: './candidate-profile.component.html',
  styleUrls: ['./candidate-profile.component.scss'],
})
export class CandidateProfileComponent implements OnInit {
  verificationStatus: string = '';
  private window = inject(WINDOW);;
  isWorkingCurrently: boolean = false;
  isVerified = '';
  selectedCountry: any;
  isCanada: boolean = false;
  visible: boolean = false;
  number: string = '';
  isPhoneValid = false;
  dropdownOpen = false;
  currentIndex: number | null = null;
  isScreenSizeGreaterThan500: boolean = this.window.innerWidth > 500;
  skills = ['html', 'css', 'java', 'angular'];
  showModal = false;
  showBasicDetailsModal = false;
  showPersonalInfoModal = false;
  showProfileEditModal = false;
  showProfilePhotoModal = false;
  showEditIcon = false;
  showEducationEditModal = false;
  showEducationAddModal = false;
  showEmploymentEditModal = false;
  showEmploymentAddModal = false;
  showWorkPermitEditModal = false;
  showWorkPermitAddModal = false;
  
  // Skills modal
  showSkillsEditModal = false;
  showSkillsAddModal = false;
  isAddingNewSkill: boolean = false; // Loading state for adding new skills
  
  // Custom validation properties for job title
  jobTitleValue: string = '';
  jobTitleTouched: boolean = false;
  
  // Custom validation properties for headline
  headlineValue: string = '';
  headlineTouched: boolean = false;
  
  // Custom validation properties for summary
  summaryValue: string = '';
  summaryTouched: boolean = false;
  activeSection: string = 'Basic details';
  modalType: any = null;
  modalFunctionality: any = null;
  selectedEducation: any = null;
  selectedEmployment: any = null;
  selectedWorkPermit: any = null;
  todayDate = new Date();
  user!: UserData;
  userDetails!: any;
  originalLocationValue: any = null;
  userSkills!: UserSkill[];
  userEmployments!: any;
  currentCompanies!: any;
  userJobPreferences!: any;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  userQualifications!: UserQualification[];
  userCertificates: any[] = [];
  candidatePayload!: CandidatePayload;
  basicDetailsForm: any;
  showCertificateModal = false;
  selectedCertificate: any = null;
  private isAddingSkill = false;
  loginData: any;
  languages: any[] = [];
  industry: any[] = [];
  formattedCity: any[] = [];
  currentLocationSelection: string | null = null;
  filteredFormatedCity: any[] = [];
  filteredFormatedCityForCareerBreak: any[] = [];
  filteredFormatedCityForJobPreferance: any[] = [];
  filter = true;
  masterData: IMasterData = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();
  imageData: any;
  searchTerm: string = '';
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;
  @ViewChild('menu', { static: false }) menu: any;
  userProfile = {
    userProfile: 'dGVzdA==',
    userProfileFileType: 'png',
  };
  userImageUrl: any;
  validImage = false;
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };

  isExpiring: {
    isExpiringSoon: boolean,
    daysUntilExpiration: string
  } = {
      isExpiringSoon: false,
      daysUntilExpiration: ''
    };

  keySkillsFormGroup: any;
  experienceFormGroup: any;
  ProjectFormGroup: any;
  routeData: any
  transactionStatus: any
  paymentId: any;

  employmentType: any[] = [
    { name: 'Part Time', value: 'Part Time' },
    { name: 'Full Time', value: 'Full Time' },
    { name: 'Skill Rental', value: 'Skill Rental' },
  ];

  noticePeriod: any[] = [
    { name: '1 Month', value: 1 },
    { name: '3 Month', value: 3 },
    { name: '6 Month', value: 6 },
    { name: 'One Year', value: 12 },
  ];

  quillConfig = {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline', 'strike'], // toggled buttons
        ['code-block'],
        [{ header: 1 }, { header: 2 }], // custom button values
        [{ list: 'ordered' }, { list: 'bullet' }],
        ['clean'], // remove formatting button
        [
          {
            color: [
              '#000000',
              '#e60000',
              '#ff9900',
              '#ffff00',
              '#008a00',
              '#006699',
              '#9933ff',
              '#ffffff',
              '#facccc',
              '#ffebcc',
              '#ffffcc',
              '#cce8cc',
              '#cce0f5',
              '#ebd6ff',
              '#bbbbbb',
              '#f06666',
              '#ffc266',
              '#ffff66',
              '#66b966',
              '#66a3e0',
              '#c285ff',
              '#888888',
              '#a10000',
              '#b26b00',
              '#b2b200',
              '#006100',
              '#0047b2',
              '#6b24b2',
              '#444444',
              '#5c0000',
              '#663d00',
              '#666600',
              '#003700',
              '#002966',
              '#3d1466',
            ],
          },
        ], // dropdown with color picker
      ],
    },
  };

  projectStatus: any[] = [
    { name: 'Completed', value: 'Completed' },
    { name: 'Ongoing', value: 'Ongoing' },
  ];

  RoleType: any[] = [
    { name: 'Team Lead', value: 'Team Lead' },
    { name: 'Senior Developer', value: 'Senior Developer' },
    { name: 'Junior Developer', value: 'Junior Developer' },
    { name: 'Intern', value: 'Intern' },
  ];

  educationalQualificationFormGroup: any;
  jobPreferanceFormGroup: any;
  workPermitFromGroup: any;
  educationForm: any;
  newEducationForm: any;
  employmentForm: any;
  newEmploymentForm: any;
  workPermitForm: any;
  newWorkPermitForm: any;
  degrees: any[] = [];
  fieldsOfStudy: any[] = [];
  workPermitTypes: any[] = [];
  countries: any[] = [];

  activity: any[] = [
    { name: 'Singing', value: 'Singing' },
    { name: 'Dancing', value: 'Dancing' },
    { name: 'Reading', value: 'Reading' },
    { name: 'Football', value: 'Football' },
  ];

  maritalStatus: any[] = [
    { name: 'Single', value: 'Single' },
    { name: 'Married', value: 'Married' },
    { name: 'Divorced', value: 'Divorced' },
    { name: 'Widowed', value: 'Widowed' },
    { name: 'Separated', value: 'Separated' },
  ];

  permitType: any[] = [
    { name: 'Work Permit', value: 'Work Permit' },
    { name: 'Permanent Residency', value: 'Permanent Residency' },
  ];

  candidateFormGroup: any;
  professionalDetailsFormGroup: any;
  isTelValid = false;
  states: IState[] = [];
  cities: ICity[] = [];
  gender: any[] = [
    { name: 'Male', value: 'male' },
    { name: 'Female', value: 'female' },
    { name: 'Others', value: 'others' },
  ];

  items = [
    {
      label: 'Add' + this.modalType,
      command: () => { },
      disabled: false,
    },
    {
      label: 'Update' + this.modalType,
      command: () => { },
      disabled: false,
    },
  ];

  noticeTypeData = [
    { label: 'Weeks', value: 'weeks' },
    { label: 'Months', value: 'months' }
  ];

  dataToBeDeleted: any;
  deleteModal = false;
  message = "You wont't be able to revert this.";
  containerName: any;
  selectedCountryName: string = '';

  constructor(
    private toastService: MessageService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private newSkillUtilService: NewSkillUtilService,
    private candidateService: CandidateService,
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private spinnerService: LoadingSpinnerService,
    private commonService: CommonService,
    private paymentService: PaymentService,
    private confirmationService: ConfirmationService,
    private route: ActivatedRoute,
    private router: Router,
    private jobPostService: PostJobService
  ) { }

  // Profile completion percentage calculation
  calculateProfileCompletion(): number {
    if (!this.userDetails) return 0;
    
    const sections = [
      // Basic Info
      { hasData: !!(this.user?.firstName && this.user?.lastname), weight: 1 },
      { hasData: !!(this.user?.email), weight: 1 },
      { hasData: !!(this.user?.mobile), weight: 1 },
      { hasData: !!(this.userDetails?.address), weight: 1 },
      { hasData: !!(this.userDetails?.cityID), weight: 1 },
      { hasData: !!(this.userDetails?.stateID), weight: 1 },
      { hasData: !!(this.userDetails?.countryID), weight: 1 },
      { hasData: !!(this.userDetails?.postalCode), weight: 1 },
      
      // Professional Info
      { hasData: !!(this.userDetails?.professionalSummary), weight: 1 },
      { hasData: !!(this.userDetails?.jobTitle), weight: 1 },
      { hasData: !!(this.userDetails?.headline), weight: 1 },
      { hasData: !!(this.userDetails?.overallExperience), weight: 1 },
      
      // Skills
      { hasData: !!(this.userSkills && this.userSkills.length > 0), weight: 1 },
      
      // Education
      { hasData: !!(this.userEducations && this.userEducations.length > 0), weight: 1 },
      
      // Employment
      { hasData: !!(this.userEmployments && this.userEmployments.length > 0), weight: 1 },
      
      // Work Permit
      { hasData: !!(this.userWorkPermits && this.userWorkPermits.length > 0), weight: 1 },
      
      // Job Preferences
      { hasData: !!(this.userLocationPreferences && this.userLocationPreferences.length > 0), weight: 1 },
      
      // Resume
      { hasData: !!(this.pdfUrl), weight: 1 },
      
      // Profile Photo
      { hasData: !!(this.userProfile && this.userProfile.userProfile), weight: 1 }
    ];
    
    const totalWeight = sections.reduce((sum, section) => sum + section.weight, 0);
    const completedWeight = sections.reduce((sum, section) => sum + (section.hasData ? section.weight : 0), 0);
    
    return Math.round((completedWeight / totalWeight) * 100);
  }

  openBasicUpdateModal() {
    this.ngOnInit();
    this.showBasicUpdateData = true;
    this.modalType = 'Basic Details';
    if (!!this.loginData?.user?.mobile) {
      const codenmobile = this.loginData?.user?.mobile?.split('-');
      const mblno = codenmobile[1];
      const isdcode = this.loginData?.user?.mobile?.startsWith('+')
        ? codenmobile[0].slice(1)
        : codenmobile[0];
      this.selectedCountry = isdcode;
      this.candidateFormGroup?.patchValue({
        mobile: mblno,
        phoneISDCode: isdcode,
      });
      if (this.candidateFormGroup.value.isFresher)  //fresher
      {
        this.candidateFormGroup.get('overallExperience').clearValidators();
      }
      else {
        this.candidateFormGroup.get('overallExperience').setValidators([Validators.required]);
      }

    }
  }


  ngOnInit(): void {
    this.spinnerService.showLoading();
    this.loginData = this.userService.getLoginData();

    this.route.queryParamMap.subscribe((e: any) => {
      this.transactionStatus = e.params.payment_status;
      this.paymentId = e.params.paymentid;
       const userID = this.loginData?.user?.userID;
     if (userID) {
      this.candidateService.retrieveIDVerificationStatus({ userID }).subscribe({
        next: (res: any) => {
        },
        error: (err: any) => {
          console.error('Failed to retrieve verification status');
        }
      });
      }
      if (this.transactionStatus === 'success') {
        let userDetailObject = { ...this.loginData };
        userDetailObject.isPaymentDoneForIDVerification = true;
        localStorage.setItem('loginData', JSON.stringify(userDetailObject));
        this.loginData = userDetailObject;
        this.handleSuccess();
      } else if (this.transactionStatus === 'error') {
        this.handleError();
      }
    });

    this.store.select(selectMasterData)?.subscribe((masterData) => {
      this.masterData = masterData;
      // Transform languages array to match dropdown format
      this.languages = this.masterData.languages?.map((lang) => ({
        name: lang,
        value: lang.toLowerCase()
      })) || [];
      this.industry = masterData.industries;
        this.degrees = this.masterData.degrees || [];
        this.fieldsOfStudy = this.masterData.specializations || [];
        this.workPermitTypes = this.permitType || [];
        this.countries = this.masterData.countries || [];
      this.masterData?.cities?.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) =>
          stateData.stateID === cityData.stateID
        );
        let counterTemp: any = this.masterData.countries.filter((countryData: any) =>
          countryData.countryID === stateTemp[0]?.countryID
        );

        this.formattedCity.push({
          name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`,
          id: `${cityData.cityID}-${stateTemp[0].stateID}-${counterTemp[0].countryID}`,
          city: cityData.cityName,
        });
      });
    });
    this.candidateService.getCandidateData().subscribe({
      next: (candidatePayload: any) => {
        this.candidatePayload = candidatePayload;
        this.user = candidatePayload.data.user;
         this.userDetails = candidatePayload.data.userDetails;
         this.userProfile = candidatePayload.data.user.profilePhoto;
         this.containerName = candidatePayload.data.user.containerName;
        this.isExpiring = this.checkExpiringSoon(candidatePayload.data?.candidateIDVerifications?.idExpirationDate);
        if (candidatePayload.data.user.profilePhoto) {
          this.commonService.getFiles(candidatePayload.data.user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.userImageUrl = url;
                this.validImage = true;
              };
              img.onerror = () => {
                this.validImage = false;
                URL.revokeObjectURL(url);
              };
            },
            error: () => {
              this.validImage = false;
              console.error('Error loading image');
            },
          });
        } else {
          this.validImage = false;
        }

        this.pdfUrl = candidatePayload.data?.user?.resume
        if (!this.userDetails?.professionalSummary && this.userDetails?.executiveSummary) {
          this.userDetails.professionalSummary = this.userDetails.executiveSummary;
        }

        this.userProjects = candidatePayload.data.userProjects;
        this.userSkills = candidatePayload.data.userSkills;
        this.updateExperience();
        this.userEmployments = candidatePayload.data.userEmployments;

        this.currentCompanies = this.userEmployments
          // .filter((emp: any) => emp.isWorkingCurrently)
          .map((dat: any) => {
            let employmentWithProjects = { ...dat, project: [] };
            this.userProjects.forEach((proj: any) => {
              if (proj.userEmploymentID === dat.userEmploymentID) {
                employmentWithProjects.project.push(proj);
              }
            });
            return employmentWithProjects;
          });
        this.userJobPreferences = candidatePayload.data?.userJobPreferences
          ? [candidatePayload.data?.userJobPreferences]
          : [];
        this.userEducations = candidatePayload.data.userEducations;
        this.userWorkPermits = candidatePayload.data.userWorkPermits;
        this.userLocationPreferences = candidatePayload.data.userLocationPreferences;
        this.currentLocationSelection = null;
        this.userQualifications = candidatePayload.data.userQualifications;
         
        // Persist API-provided job title and headline values
        this.jobTitleValue = this.userDetails.jobTitle || '';
         this.headlineValue = this.userDetails.headline || '';
         this.summaryValue = this.userDetails.professionalSummary || '';
         // Set headline from executiveSummary only if headline doesn't exist
         if (!this.userDetails.headline && this.userDetails.executiveSummary) {
           this.userDetails.headline = this.userDetails.executiveSummary;
         }
         
         this.initializeDialogueFormGroups();
         // Cache profile completion percentage for other screens (e.g., welcome-section)
         try {
           const completion = this.calculateProfileCompletion();
           localStorage.setItem('profileCompletionPercent', String(completion));
         } catch {}
         this.loadUserCertificates();
        if (this.user?.mobile) {
          this.loginData['user']['mobile'] = this.user.mobile;
          localStorage.setItem('loginData', JSON.stringify(this.loginData));
        }

        if (!!this.loginData?.user?.mobile) {
          const codenmobile = this.loginData.user.mobile.split('-');
          const mblno = codenmobile[1];
          const isdcode = this.loginData.user.mobile.startsWith('+')
            ? codenmobile[0].slice(1)
            : codenmobile[0];
          this.selectedCountry = isdcode;
          this.candidateFormGroup?.patchValue({
            mobile: mblno,
            phoneISDCode: isdcode,
          });
        }
        this.spinnerService.hideLoading();
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Could not load profile',
          detail: this.candidatePayload?.message,
          life: 2500,
        });
      },
    });
  }

  private profileEditRequiredControls: string[] = [
    'firstName',
    'lastName',
    'mobile',
    'overallExperience',
    'locationID'
  ];

  isProfileEditUpdateDisabled(): boolean {
    if (!this.candidateFormGroup) {
      return true;
    }

    const hasInvalidCandidateControl = this.profileEditRequiredControls.some(
      controlName => this.candidateFormGroup?.get(controlName)?.invalid
    );

    return hasInvalidCandidateControl || !this.isPhoneValid;
  }

  onScroll(event: any) {
    const scrollTop = event.target.scrollTop;
    const sections = [
      { id: 'basic-details', title: 'Basic details' },
      { id: 'resume-update', title: 'Resume Update' },
      { id: 'personal-details', title: 'Personal Details' },
      { id: 'key-skills', title: 'key Skills' },
      { id: 'employment', title: 'Work Experience' },
      { id: 'education', title: 'Education' },
      { id: 'certificates', title: 'Certificates' },
      { id: 'job-preference', title: 'Job Preference' },
      { id: 'work-permits', title: 'Work Permits' }
    ];

    let currentSection = 'Basic details'; // Default to Basic details
    
    for (const section of sections) {
      const element = document.getElementById(section.id);
      if (element) {
        const rect = element.getBoundingClientRect();
        const containerRect = event.target.getBoundingClientRect();
        const relativeTop = rect.top - containerRect.top;
        
        if (relativeTop <= 100) { // 100px offset from top
          currentSection = section.title;
        }
      }
    }
    
    this.activeSection = currentSection;
  }

  scrollToSection(sectionId: string) {
    
    // Add a small delay to ensure DOM elements are rendered
    setTimeout(() => {
      const element = document.getElementById(sectionId);
      const container = document.querySelector('.scrollable-content');
      
      if (element && container) {
        const containerRect = container.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        const scrollTop = container.scrollTop + (elementRect.top - containerRect.top) - 20; // 20px offset
        
        
        container.scrollTo({
          top: scrollTop,
          behavior: 'smooth'
        });
      } else {
      }
    }, 100); // 100ms delay
  }

  updateValue(e: any) {
    if (!e.validNumber) {
      this.isVerified = '';
    }
    this.selectedCountryName = e?.countryName;

    const checkPrevSetMobile = this.candidateFormGroup?.get('mobile')?.value;
    this.candidateFormGroup?.get('mobile')?.setValue(e.number);
    this.candidateFormGroup
      ?.get('mobileISDCode')
      ?.setValue(e?.countryCode);
    this.selectedCountry = e?.countryCode?.substring(1);
    this.number = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
    if (e.countryCode == '+91') {
      this.isVerified = ''
      this.isCanada = false;
    } else if (this.selectedCountryName !== "United States") {
      this.isCanada = true;
    } else {
      this.isCanada = false;
    }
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
    this.showBasicUpdateData = false;
    if (!!this.loginData?.user?.mobile) {
      const codenmobile = this.loginData?.user?.mobile?.split('-');
      const mblno = codenmobile[1];
      const isdcode = this.loginData?.user?.mobile?.startsWith('+')
        ? codenmobile[0].slice(1)
        : codenmobile[0];
      this.selectedCountry = isdcode;
      this.candidateFormGroup?.patchValue({
        mobile: mblno,
        phoneISDCode: isdcode,
      });
    }
  }

  shouldBasicDetailsDisable(): boolean {
    return false;
  }

  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset();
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
    if (!search || this.isAddingSkill) return;
    const alreadyExists = this.masterData.skills?.some(
      (s: ISkill) => s.skillName.toLowerCase() === search.toLowerCase()
    );

    if (alreadyExists) {
      this.searchTerm = '';
      return;
    }
    const formArray = this.keySkillsFormGroup.controls.keySkillData as FormArray;
    this.isAddingSkill = true;
    this.newSkillUtilService.addNewSkill(search, index, formArray, this.loginData)
      .then(() => {
        this.searchTerm = '';
      })
      .catch(() => {
      })
      .finally(() => {
        this.isAddingSkill = false;
      });
  }

  ///////////////////////////////////////////// Key Skill Form Group functions //////////////////////////////////////////////////////////

  fetchState(): Promise<IState[]> {
    // Assuming State is the type of your state objects
    return new Promise((resolve, reject) => {
      if (
        !this.masterData?.states ||
        !this.candidateFormGroup.value?.countryID
      ) {
        reject('Invalid data or country ID'); // Error handling for invalid data or country ID
      } else {
        const filteredStates = this.masterData.states
          .filter(
            (s) => s.countryID === this.candidateFormGroup.value.countryID
          )
          .sort((a, b) => a.stateName.localeCompare(b.stateName));
        resolve(filteredStates); // Fulfill the promise with the filtered and sorted states
      }
    });
  }

  async initializeDialogueFormGroups() {
    let mobileisd = this.user.mobile.split('-')[0];
    
    this.candidateFormGroup = new FormGroup({
      userID: new FormControl(
        this.userDetails?.userID
          ? this.userDetails?.userID
          : this.loginData?.user.userID
      ),
      userProfileID: new FormControl(
        this.userDetails?.userProfileID ? this.userDetails?.userProfileID : 0
      ),
      detailID: new FormControl(
        this.userDetails?.detailID ? this.userDetails?.detailID : 0
      ),
      address: new FormControl(
        this.userDetails?.address ? this.userDetails?.address : '',
        { nonNullable: true }
      ),
      locationID: new FormControl<string | null>(
        this.resolveLocationId()
      ),
      postalCode: new FormControl(
        this.userDetails?.postalCode ? this.userDetails?.postalCode : '',
        {
          nonNullable: true,
          validators: [
            Validators.required,
            Validators.minLength(5),
            Validators.maxLength(10),
          ],
        }
      ),
      professionalSummary: new FormControl(
        this.userDetails?.professionalSummary || ''
      ),
      jobTitle: new FormControl(
        this.userDetails?.jobTitle || ''
      ),
      headline: new FormControl(
        this.userDetails?.headline || ''
      ),
      firstName: new FormControl(
        this.user?.firstName || '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      lastName: new FormControl(
        this.user?.lastname || '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      email: new FormControl(
        this.userDetails?.email
          ? this.userDetails?.email
          : this.loginData?.user?.email,
        { nonNullable: true, validators: [Validators.required] }
      ),
      mobile: new FormControl(
        this.user?.mobile
          ? this.user.mobile.startsWith('+')
            ? this.user.mobile.split('-')[1]
            : this.user.mobile
          : ''
        , { nonNullable: true, validators: [Validators.required] }
      ),
      phoneISDCode: new FormControl(mobileisd),
      mobileISDCode: new FormControl(
        this.userDetails?.mobileISDCode ? this.userDetails?.mobileISDCode : ''
      ),
      isFresher: new FormControl(
        this.userDetails?.overallExperience > 0 ? false : true
      ),
      overallExperience: new FormControl(
        this.userDetails?.overallExperience || 0,
        { nonNullable: true, validators: [Validators.required, Validators.min(0)] }
      ),
      openToWork: new FormControl(this.userDetails?.openToWork ? this.userDetails?.openToWork : true),
      cityIDs: new FormControl(
        this.userLocationPreferences?.map(pref => pref.cityID) || [],
        { nonNullable: true, validators: [Validators.required, Validators.minLength(1)] }
      ),
    });

    if (this.candidateFormGroup.value.isFresher) {
      this.candidateFormGroup.get('overallExperience').clearValidators();
    } else {
      this.candidateFormGroup.get('overallExperience').setValidators([Validators.required]);
    }

    this.setStates(this.userDetails?.countryID);

    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === this.userDetails?.stateID)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName)) || [];

    mobileisd = this.user.mobile.split('-')[0];
    this.candidateFormGroup.patchValue({ phoneISDCode: mobileisd });

    // Pre-populate phone validity when a stored mobile number exists
    const existingMobileNumber = this.candidateFormGroup.get('mobile')?.value;
    this.isPhoneValid = !!existingMobileNumber;

    this.obs = this.candidateFormGroup?.controls['address']?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {

        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false;
          return;
        }
        let temp = data;
        this.serachLocations(temp);
      });

    ///////////////////////////////////////////// Basic Details Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Profesisonal Summary Form Group  //////////////////////////////////////////////////////////
    this.professionalDetailsFormGroup = new FormGroup({
      gender: new FormControl(
        this.userDetails?.gender ? this.userDetails?.gender : null,
        [Validators.required]
      ),
      dateOfBirth: new FormControl(
        this.userDetails?.dateOfBirth
          ? new Date(this.userDetails?.dateOfBirth)
          : null,
        [Validators.required]
      ),
      language: new FormControl(
        this.userDetails?.language ? this.userDetails?.language : null
      ),
      maritalStatus: new FormControl(
        this.userDetails?.maritalStatus ? this.userDetails?.maritalStatus : null
      ),
    });

    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////
    this.keySkillsFormGroup = new FormGroup({
      keySkillData: new FormArray([this.createKeySkillFormArray()]),
    });


    ///////////////////////////////////////////// Key Skill Form Group  //////////////////////////////////////////////////////////

    this.experienceFormGroup = new FormGroup({
      experienceData: new FormArray([this.createxperienceFormArray()]),
    });

    ///////////////////////////////////////////// User Project Form Group  //////////////////////////////////////////////////////////
    this.ProjectFormGroup = new FormGroup({
      projectData: new FormArray([this.createProjectArray()]),
    });
    ///////////////////////////////////////////// User Project Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Educational qualification Form Group  //////////////////////////////////////////////////////////

    this.educationalQualificationFormGroup = new FormGroup({
      educationalArrayData: new FormArray([
        this.createEducationalQualificationArray(),
      ]),
    });

    ///////////////////////////////////////////// Educational qualification Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Work Permit Form Group  //////////////////////////////////////////////////////////
    this.workPermitFromGroup = new FormGroup({
      workPermitData: new FormArray([this.createWorkPermitArray()]),
    });
    ///////////////////////////////////////////// Work Permit Form Group  //////////////////////////////////////////////////////////

    /////////////////////////////////////////////Job preferance Form Group  //////////////////////////////////////////////////////////
    this.jobPreferanceFormGroup = new FormGroup({
      jobPreferanceData: new FormArray([this.createJobPreferanceArray()]),
    });
    /////////////////////////////////////////////Job preferance Form Group  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Education Modal Form Groups  //////////////////////////////////////////////////////////
    this.educationForm = new FormGroup({
      institute: new FormControl('', [Validators.required]),
      degreeID: new FormControl('', [Validators.required]),
      fieldOfStudy: new FormControl('', [Validators.required]),
      startYear: new FormControl('', [Validators.required]),
      endYear: new FormControl('', [Validators.required])
    });

    this.newEducationForm = new FormGroup({
      institute: new FormControl('', [Validators.required]),
      degreeID: new FormControl('', [Validators.required]),
      fieldOfStudy: new FormControl('', [Validators.required]),
      startYear: new FormControl('', [Validators.required]),
      endYear: new FormControl('', [Validators.required])
    });
    ///////////////////////////////////////////// Education Modal Form Groups  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Employment Modal Form Groups  //////////////////////////////////////////////////////////
    this.employmentForm = new FormGroup({
      companyName: new FormControl('', [Validators.required]),
      jobTitle: new FormControl('', [Validators.required]),
      industryID: new FormControl('', [Validators.required]),
      cityID: new FormControl('', [Validators.required]),
      employmentType: new FormControl(''),
      startDate: new FormControl('', [Validators.required]),
      endDate: new FormControl(''),
      isWorkingCurrently: new FormControl(false),
      noticePeriod: new FormControl(''),
      jobDescription: new FormControl('')
    });

    this.newEmploymentForm = new FormGroup({
      companyName: new FormControl('', [Validators.required]),
      jobTitle: new FormControl('', [Validators.required]),
      industryID: new FormControl('', [Validators.required]),
      cityID: new FormControl('', [Validators.required]),
      employmentType: new FormControl(''),
      startDate: new FormControl('', [Validators.required]),
      endDate: new FormControl(''),
      isWorkingCurrently: new FormControl(false),
      noticePeriod: new FormControl(''),
      jobDescription: new FormControl('')
    });
    ///////////////////////////////////////////// Employment Modal Form Groups  //////////////////////////////////////////////////////////

    ///////////////////////////////////////////// Work Permit Modal Form Groups  //////////////////////////////////////////////////////////
    this.workPermitForm = new FormGroup({
      workPermitType: new FormControl('', [Validators.required]),
      countryID: new FormControl('', [Validators.required]),
      expiryDate: new FormControl('', [Validators.required]),
      description: new FormControl('')
    });

    this.newWorkPermitForm = new FormGroup({
      workPermitType: new FormControl('', [Validators.required]),
      countryID: new FormControl('', [Validators.required]),
      expiryDate: new FormControl('', [Validators.required]),
      description: new FormControl('')
    });
    ///////////////////////////////////////////// Work Permit Modal Form Groups  //////////////////////////////////////////////////////////
  }

  constructLocationID(cityID?: number | null, stateID?: number | null, countryID?: number | null): string | null {
    let resolvedCity = cityID ?? null;
    let resolvedState = stateID ?? null;
    let resolvedCountry = countryID ?? null;

    if (resolvedCity && (!resolvedState || !resolvedCountry) && this.masterData?.cities?.length) {
      const cityData = this.masterData.cities.find((city: any) => city.cityID === resolvedCity);
      if (cityData) {
        resolvedState = resolvedState ?? cityData.stateID;
        if (!resolvedCountry && this.masterData?.states?.length) {
          const stateData = this.masterData.states.find((state: any) => state.stateID === (resolvedState ?? cityData.stateID));
          if (stateData) {
            resolvedCountry = stateData.countryID;
          }
        }
      }
    }

    if (resolvedState && !resolvedCountry && this.masterData?.states?.length) {
      const stateData = this.masterData.states.find((state: any) => state.stateID === resolvedState);
      if (stateData) {
        resolvedCountry = stateData.countryID;
      }
    }

    if (resolvedCity && resolvedState && resolvedCountry) {
      return `${resolvedCity}-${resolvedState}-${resolvedCountry}`;
    }

    return null;
  }

  private resolveLocationId(): string | null {
    if (this.currentLocationSelection) {
      return this.currentLocationSelection;
    }

    const detailsLocationId = this.constructLocationID(
      this.userDetails?.cityID,
      this.userDetails?.stateID,
      this.userDetails?.countryID
    );

    if (detailsLocationId) {
      this.currentLocationSelection = detailsLocationId;
      return detailsLocationId;
    }

    if (this.userLocationPreferences?.length) {
      const primaryPreference = this.userLocationPreferences[0];
      const locationFromPreference = this.getLocationIdFromCity(primaryPreference?.cityID);
      if (locationFromPreference) {
        this.currentLocationSelection = locationFromPreference;
        return locationFromPreference;
      }
    }

    return null;
  }

  private getLocationIdFromCity(cityID?: number): string | null {
    if (!cityID || !this.masterData?.cities?.length) {
      return null;
    }

    const cityData = this.masterData.cities.find((city: any) => city.cityID === cityID);
    if (!cityData) {
      return null;
    }

    const stateID = cityData.stateID;
    if (!stateID || !this.masterData?.states?.length) {
      return null;
    }

    const stateData = this.masterData.states.find((state: any) => state.stateID === stateID);
    if (!stateData?.countryID) {
      return null;
    }

    return this.constructLocationID(cityData.cityID, stateID, stateData.countryID);
  }

  onLocationFocus(event: Event): void {
    // Add keydown listener to the dropdown input for editable functionality
    const dropdownElement = event.target as HTMLElement;
    const inputElement = dropdownElement.querySelector('input') as HTMLInputElement;
    
    if (inputElement) {
      // Store the original value for comparison
      this.originalLocationValue = this.candidateFormGroup.get('locationID')?.value;
      
      inputElement.addEventListener('keydown', this.handleLocationKeydown.bind(this));
      inputElement.addEventListener('input', this.handleLocationInput.bind(this));
    }
  }

  onLocationBlur(event: Event): void {
    // Remove keydown listener when dropdown loses focus
    const dropdownElement = event.target as HTMLElement;
    const inputElement = dropdownElement.querySelector('input') as HTMLInputElement;
    
    if (inputElement) {
      inputElement.removeEventListener('keydown', this.handleLocationKeydown.bind(this));
      inputElement.removeEventListener('input', this.handleLocationInput.bind(this));
    }
  }

  handleLocationInput(event: Event): void {
    // Handle typing in the editable dropdown
    const inputElement = event.target as HTMLInputElement;
    const typedValue = inputElement.value;
    
    // If user clears the input completely, clear the selection
    if (!typedValue || typedValue.trim() === '') {
      this.candidateFormGroup.get('locationID')?.setValue(null);
      this.clearLocationData();
    }
  }

  handleLocationKeydown(event: KeyboardEvent): void {
    // Check if backspace key is pressed
    if (event.key === 'Backspace' || event.keyCode === 8) {
      const inputElement = event.target as HTMLInputElement;
      
      // If input is empty or cursor is at the beginning, clear the selection
      if (!inputElement.value || inputElement.selectionStart === 0) {
        this.candidateFormGroup.get('locationID')?.setValue(null);
        this.clearLocationData();
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }

  private clearLocationData(): void {
    // Clear related form controls if they exist
    if (this.candidateFormGroup.get('cityID')) {
      this.candidateFormGroup.patchValue({
        cityID: null,
        stateID: null,
        countryID: null
      });
    }
    
    // Clear states and cities
    this.states = [];
    this.cities = [];
  }

  onLocationChange(selectedOption: any): void {
    // Extract the locationID from the selected option
    const locationID = selectedOption?.id || selectedOption;
    if (locationID) {
      this.currentLocationSelection = locationID;
    }
    
    if (locationID && typeof locationID === 'string' && locationID.includes('-')) {
      const locationParts = locationID.split('-');
      if (locationParts.length === 3) {
        const cityID = parseInt(locationParts[0]);
        const stateID = parseInt(locationParts[1]);
        const countryID = parseInt(locationParts[2]);
        
        // Update individual form controls if they exist
        if (this.candidateFormGroup.get('cityID')) {
          this.candidateFormGroup.patchValue({
            cityID: cityID,
            stateID: stateID,
            countryID: countryID
          });
        }
        
        // Update states and cities based on the selected location
        this.setStates(countryID);
        this.setCities(stateID);
      }
    }
  }

  setStates(countryId: any): void {
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      ?.sort((a, b) => a.stateName.localeCompare(b.stateName)) || [];
    if (this.states?.length) {
      this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
    }
  }

  onCountryChange(): void {
    const controls = this.candidateFormGroup.controls;

    // Clear postal code when country changes
    controls.postalCode.setValue('');
    controls.postalCode.markAsPristine();
    controls.postalCode.markAsUntouched();
    controls.postalCode.updateValueAndValidity();

    // Clear locationID when country changes
    controls.locationID.setValue(null);
    this.cities = [];

    // Get country ID from the locationID if it exists
    const locationID = controls['locationID'].value;
    let countryId = null;
    
    if (locationID && typeof locationID === 'string' && locationID.includes('-')) {
      const locationParts = locationID.split('-');
      if (locationParts.length === 3) {
        countryId = parseInt(locationParts[2]);
      }
    }

    // Trigger validator logic
    if (countryId != null) {
      this.updatePostalCodeValidators(countryId);
    }
  }

  // Set validators based on country
  updatePostalCodeValidators(countryId: number): void {
    const postalControl = this.candidateFormGroup.controls.postalCode;
    postalControl.clearValidators();

    if (countryId === 39) {
      // Canada: allow alphanumeric
      postalControl.setValidators([
        Validators.required,
        Validators.pattern(/^[A-Za-z0-9\s\-]{5,10}$/)
      ]);
    } else {
      // Other countries: digits only
      postalControl.setValidators([
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(10),
        Validators.pattern(/^\d+$/)
      ]);
    }

    postalControl.updateValueAndValidity();
  }

  // Prevent typing letters if not Canada
  onPostalCodeKeyPress(event: KeyboardEvent): void {
    const selectedCountryId = this.candidateFormGroup.controls['countryID'].value;

    // Allow alphanumeric for Canada
    if (selectedCountryId !== 39) {
      const isDigit = /^[0-9]$/.test(event.key);
      if (!isDigit) {
        event.preventDefault();
      }
    }
  }

  setCities(stateId: any): void {
    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName)) || [];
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

  get keySkillsFormArray() {
    return this.keySkillsFormGroup.get('keySkillData') as FormArray;
  }

  createKeySkillFormArray(data?: any) {
    return new FormGroup({
      skillID: new FormControl(data?.skillID ? data?.skillID : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      userSkillID: new FormControl(data?.userSkillID ? data?.userSkillID : 0),
      userProfileID: new FormControl(
        data?.userProfileID
          ? data?.userProfileID
          : this.loginData?.userDetail?.userProfileID
      ),
      yearsOfExperience: new FormControl(
        data?.yearsOfExperience != null ? data?.yearsOfExperience : null,
        { nonNullable: true, validators: [Validators.required] }
      ),
      monthsOfExperience: new FormControl(
        data?.monthsOfExperience != null ? data?.monthsOfExperience : null),
      isPrimary: new FormControl(data?.isPrimary ? data?.isPrimary : true),
    });
  }

  addKeySkill(data?: any) {
    this.keySkillsFormArray.push(this.createKeySkillFormArray(data));
  }

  removekeySkillData(index: any) {
    this.keySkillsFormArray.removeAt(index);
  }
  ///////////////////////////////////////////// Key Skill Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Employment Form Group functions  //////////////////////////////////////////////////////////

  get experienceFormArray() {
    return this.experienceFormGroup.get('experienceData') as FormArray;
  }

  createxperienceFormArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(
        data?.userProfileID
          ? data?.userProfileID
          : this.loginData?.userDetail?.userProfileID,
        { nonNullable: true, validators: [Validators.required] }
      ),
      userEmploymentID: new FormControl(
        data?.userEmploymentID ? data?.userEmploymentID : 0
      ),
      companyName: new FormControl(data?.companyName ? data?.companyName : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      industryID: new FormControl(data?.industryID ? data?.industryID : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      // isBuyoutAvailable: new FormControl(true),
      jobDescription: new FormControl(
        data?.jobDescription ? data?.jobDescription : ''
      ),
      cityID: new FormControl(data?.cityID ? data?.cityID : ''),
      startDateMonth: new FormControl(
        data?.startDateMonth ? data?.startDateMonth : '',
        { nonNullable: true, validators: [] }
      ),
      startDateYear: new FormControl(
        data?.startDateYear ? data?.startDateYear : '',
        { nonNullable: true, validators: [] }
      ),
      endDateMonth: new FormControl(
        data?.endDateMonth ? data?.endDateMonth : '',
        { nonNullable: true, validators: [] }
      ),
      endDateYear: new FormControl(data?.endDateYear ? data?.endDateYear : '', {
        nonNullable: true,
        validators: [],
      }),
      endDate: new FormControl(
        data?.endDate && data?.endDate != '0001-01-01T00:00:00'
          ? new Date(data?.endDate)
          : ''
      ),
      jobTitle: new FormControl(data?.jobTitle ? data?.jobTitle : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      employmentType: new FormControl(
        data?.employmentType ? data?.employmentType : ''
      ),
      startDate: new FormControl(
        data?.startDate ? new Date(data?.startDate) : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      isWorkingCurrently: new FormControl(
        data?.isWorkingCurrently ? data?.isWorkingCurrently : true
      ),
      noticePeriod: new FormControl(
        data?.noticePeriod ? data?.noticePeriod : ''
      ),
      noticeType: new FormControl(
        data?.noticeType ? data?.noticeType : 'weeks'
      ),
      media: new FormControl(''),
      userProjects: new FormArray([]),
    });
  }

  addexperience(data?: any) {
    this.experienceFormArray.push(this.createxperienceFormArray(data));
    this.experienceFormArray.controls[this.experienceFormArray.value.length - 1]
      .get('endDate')
      ?.disable();
  }

  experienceWorkingToggled(event: any, index: any) {
    if (event.checked) {
      this.experienceFormArray.controls[index].get('endDate')?.disable();
      this.experienceFormArray.controls[index].get('endDate')?.setValue(null);
    } else {
      this.experienceFormArray.controls[index].get('endDate')?.enable();
      this.experienceFormArray.controls[index]
        .get('noticePeriod')
        ?.setValue(null);
    }
  }

  removexperienceData(index: any) {
    this.experienceFormArray.removeAt(index);
  }

  employmentDateChanged(index: any) {
    this.experienceFormArray.controls[index]
      .get('isWorkingCurrently')
      ?.setValue(
        this.compareDate(
          this.experienceFormArray.controls[index].get('endDate')?.value
        )
      );
  }

  compareDate(date: any) {
    if (date) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const compareDate = new Date(date);
      const isGreaterOrEqual = compareDate >= today;
      return isGreaterOrEqual;
    } else {
      return false;
    }
  }

  ///////////////////////////////////////////// Employment Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Project Form Group functions  //////////////////////////////////////////////////////////

  get ProjectArray() {
    return this.ProjectFormGroup.get('projectData') as FormArray;
  }

  // getProjectsFormArray(pointIndex: number): FormArray | null {
  //   const userProjectsArray = this.experienceFormArray.controls[pointIndex]?.get('userProjects') as FormArray;
  //   return userProjectsArray || null;
  // }

  getProjectsFormArray(index: number): FormArray {
    return this.experienceFormArray.at(index).get('userProjects') as FormArray;
  }

  createProjectArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(
        data?.userProfileID
          ? data?.userProfileID
          : this.loginData?.userDetail?.userProfileID,
        { nonNullable: true, validators: [Validators.required] }
      ),
      userProjectID: new FormControl(
        data?.userProjectID ? data?.userProjectID : 0
      ),
      userEmploymentID: new FormControl(
        data?.userEmploymentID ? data?.userEmploymentID : 0
      ),
      projectTitle: new FormControl(
        data?.projectTitle ? data?.projectTitle : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      status: new FormControl(data?.status ? data?.status : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      role: new FormControl(data?.role ? data?.role : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      teamSize: new FormControl(data?.teamSize ? data?.teamSize : ''),
      duration: new FormControl(data?.duration ? this.collectYearsFromMonthData(data?.duration) : ''),
      monthDuration: new FormControl(data?.duration ? this.collectMonthsFromMonthData(data?.duration) : ''),
      skills: new FormControl(data?.skills ? data?.skills.split(',') : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      description: new FormControl(data?.description ? data?.description : ''),
    });
  }

  addProject(index: any, data?: any) {
    // const userProjectsArray = this.experienceFormArray.controls[index]?.get('userProjects') as FormArray;
    // userProjectsArray.push(this.createProjectArray());
    this.getProjectsFormArray(index).push(this.createProjectArray(data));
    // this.ProjectArray.push(this.createProjectArray())
  }

  removProjectData(index: any, nestedIndex: any) {
    this.getProjectsFormArray(index).removeAt(nestedIndex);
    // this.ProjectArray.removeAt(index)
  }

  ///////////////////////////////////////////// Project Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Educational Qualification Form Group functions  //////////////////////////////////////////////////////////

  get EducationalQualificationArray() {
    return this.educationalQualificationFormGroup.get(
      'educationalArrayData'
    ) as FormArray;
  }

  createEducationalQualificationArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(
        data?.userProfileID
          ? data?.userProfileID
          : this.loginData?.userDetail?.userProfileID
      ),
      userEducationID: new FormControl(
        data?.userEducationID ? data?.userEducationID : 0
      ),
      school: new FormControl(data?.school ? data?.school : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      degreeID: new FormControl(data?.degreeID ? data?.degreeID : '', {
        validators: [Validators.required],
      }),
      fieldofStudy: new FormControl(
        data?.fieldofStudy ? data?.fieldofStudy : ''
      ),
      startDateMonth: new FormControl(
        data?.startDateMonth ? data?.startDateMonth : '',
        { nonNullable: true, validators: [] }
      ),
      startDateYear: new FormControl(
        data?.startDateYear ? data?.startDateYear : '',
        { nonNullable: true, validators: [] }
      ),
      endDateMonth: new FormControl(
        data?.endDateMonth ? data?.endDateMonth : '',
        { nonNullable: true, validators: [] }
      ),
      endDateYear: new FormControl(data?.endDateYear ? data?.endDateYear : '', {
        nonNullable: true,
        validators: [],
      }),
      startDate: new FormControl(
        data?.startDate ? new Date(data?.startDate) : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      endDate: new FormControl(
        data?.endDate && data?.endDate != '0001-01-01T00:00:00'
          ? new Date(data?.endDate)
          : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      grade: new FormControl(data?.grade ? data?.grade : ''),
      gradingsystemID: new FormControl(
        data?.gradingsystemID ? data?.gradingsystemID : 1
      ),
    });
  }

  addEducationalQualification(data?: any) {
    this.EducationalQualificationArray.push(
      this.createEducationalQualificationArray(data)
    );
  }

  removEducationalQualificationData(index: any) {
    this.EducationalQualificationArray.removeAt(index);
  }

  ///////////////////////////////////////////// Educational Qualification Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// WrokPermit Form Group functions  //////////////////////////////////////////////////////////

  get WorkPermitArray() {
    return this.workPermitFromGroup.get('workPermitData') as FormArray;
  }

  createWorkPermitArray(data?: any) {
    return new FormGroup({
      userProfileID: new FormControl(
        data?.userProfileID
          ? data?.userProfileID
          : this.loginData?.userDetail?.userProfileID
      ),
      userWorkPermitID: new FormControl(
        data?.userWorkPermitID ? data?.userWorkPermitID : 0
      ),
      workPermitType: new FormControl(
        data?.workPermitType ? data?.workPermitType : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      countryID: new FormControl(data?.countryID ? data?.countryID : '', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      expiryDate: new FormControl(
        data?.expiryDate ? new Date(data?.expiryDate) : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      description: new FormControl(data?.description ? data?.description : ''),
    });
  }

  addWorkPermit(data?: any) {
    this.WorkPermitArray.push(this.createWorkPermitArray(data));
  }

  removWorkPermitData(index: any) {
    this.WorkPermitArray.removeAt(index);
  }

  ///////////////////////////////////////////// WrokPermit Form Group functions ends  //////////////////////////////////////////////////////////

  ///////////////////////////////////////////// Job Preferance Form Group functions  //////////////////////////////////////////////////////////

  get JobPreferanceArray() {
    return this.jobPreferanceFormGroup.get('jobPreferanceData') as FormArray;
  }

  createJobPreferanceArray(data?: any) {
    // Convert numeric cityIDs to composite format for dropdown display
    let cityIDsForForm = data?.cityIDs || '';
    if (data?.cityIDs && Array.isArray(data.cityIDs) && data.cityIDs.length > 0) {
      cityIDsForForm = data.cityIDs.map((numericCityId: number) => {
        // Find the city in master data
        const city = this.masterData?.cities?.find((c: any) => c.cityID === numericCityId);
        if (city) {
          // Get state to find countryID
          const state = this.masterData?.states?.find((s: any) => s.stateID === city.stateID);
          if (state) {
            // Return composite format: "cityID-stateID-countryID"
            return `${city.cityID}-${city.stateID}-${state.countryID}`;
          }
        }
        return numericCityId; // fallback to numeric if not found
      });
    }
    
    return new FormGroup({
      userProfileID: new FormControl(
        data?.userProfileID
          ? data?.userProfileID
          : this.loginData?.userDetail?.userProfileID,
        { nonNullable: true, validators: [Validators.required] }
      ),
      userJobPreferenceID: new FormControl(
        data?.userJobPreferenceID ? data?.userJobPreferenceID : 0
      ),
      expectedSalary: new FormControl(
        data?.expectedSalary ? data?.expectedSalary : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      preferredJobType: new FormControl(
        data?.preferredJobType ? data?.preferredJobType : ''
      ),
      preferredEmploymentType: new FormControl(
        data?.preferredEmploymentType ? data?.preferredEmploymentType : ''
      ),
      cityIDs: new FormControl(cityIDsForForm, {
        nonNullable: true,
        validators: [Validators.required],
      }),
    });
  }

  addJobPreferance(data?: any) {
    this.JobPreferanceArray.push(this.createJobPreferanceArray(data));
  }

  removJobPreferanceData(index: any) {
    this.JobPreferanceArray.removeAt(index);
  }

  verifyExperience(e: any, formGrading?: any, index?: any) {
    if (e.target.value.endsWith('.0')) {
      this.EducationalQualificationArray.controls[index]
        .get('grade')
        ?.setValue(e.target.value.split('.')[0]);
    } else if (e.target.value.split('.')[1]?.endsWith('0')) {
      this.EducationalQualificationArray.controls[index]
        .get('grade')
        ?.setValue(Number(e.target.value).toFixed(1));
    }
  }

  setValue(e: any, formControl: AbstractControl, index?: any) {
    setTimeout(() => {
      formControl?.setValue(e.target.valueAsNumber);
    }, 100);
  }

  saveData(type: any) {
    this.spinnerService.showLoading();

    if (type === 'skills') {
      let payload: any[] = [];

      this.keySkillsFormGroup.value.keySkillData.forEach((skill: any) => {
        const totalExperienceInMonths = (skill.yearsOfExperience * 12) + (typeof skill.monthsOfExperience === 'number' ? skill.monthsOfExperience : 0);

        payload.push({
          skillId: skill.skillID,
          userProfileId: this.loginData?.userDetail?.userProfileID || 0,
          yearsOfExperience: totalExperienceInMonths,
          createdBy: this.loginData?.email,
          createdDate: new Date().toISOString(),
          isActive: true
        });
      });

      if (this.modalFunctionality === 'add') {
        this.candidateService.postCandidateSkills(payload).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Skills added',
              detail: data.message,
              life: 2500,
            });
            this.showModal = false;
            this.ngOnInit();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding skills',
              detail: error.error.message,
              life: 2500,
            });
          },
        });

      } else {
        this.candidateService
          .putCandidateSkills(payload)
          .subscribe({
            next: (data: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Skills update',
                detail: data.message,
                life: 2500,
              });
              this.showModal = false;
              this.ngOnInit();

            },
            error: (error: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'error',
                summary: 'Error updating skills',
                detail: error.error.message,
                life: 2500,
              });
            },
          });
      }
    }

    if (type == 'Employment') {
      this.experienceFormGroup.value.experienceData = this.experienceFormGroup.value.experienceData.map((item: any) => ({
        ...item,
        //noticePeriod: item.noticePeriod ? `${item.noticePeriod} ${item.noticeType}` : '',
        userProjects: item.userProjects.map((project: any) => ({
          ...project,
          duration: (project.duration * 12) + project.monthDuration,
        })),
      }));
      let formObject: any = [...this.experienceFormGroup.value.experienceData];

      let updateObject: any = [];
      let createObject: any = [];

      formObject.forEach((data: any) => {
        if (data.userEmploymentID == 0) {
          createObject.push(data);
        } else {
          updateObject.push(data);
        }
      });

      formObject.forEach((e: any, ind: any) => {
        if (e.userProjects.length > 0) {
          e.userProjects.forEach((proj: any, index: any) => {
            formObject[ind].userProjects[index].skills =
              formObject[ind].userProjects[index].skills.toString();
          });
        }
        return e;
      });

      if (this.modalFunctionality == 'add') {
        this.candidateService.postCandidateEmployment(formObject).subscribe({
          next: (data: any) => {
            this.showModal = false;
            this.ngOnInit();
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Employment',
              detail: 'Employment added successfully.',
              life: 2500,
            });
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding employment',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
      } else {
        this.candidateService.putCandidateEmployment(updateObject).subscribe({
          next: (data: any) => {
            if (createObject.length > 0) {
              this.candidateService
                .postCandidateEmployment(createObject)
                .subscribe({
                  next: (data: any) => {
                    this.spinnerService.hideLoading();
                    this.showModal = false;
                    this.ngOnInit();
                    this.toastService.add({
                      severity: 'success',
                      summary: 'Employment',
                      detail: 'Employment added successfully.',
                      life: 2500,
                    });
                  },
                  error: (error: any) => {
                    this.spinnerService.hideLoading();
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Error adding employment',
                      detail: error.error.message,
                      life: 2500,
                    });
                  },
                });
            } else {
              this.spinnerService.hideLoading();
              this.showModal = false;
              this.ngOnInit();
              this.toastService.add({
                severity: 'success',
                summary: 'Employment',
                detail: 'Employment updated successfully.',
                life: 2500,
              });
            }
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating employment',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
      }
    }

    if (type == 'Education Qualification') {
      let formObject: any = [
        ...this.educationalQualificationFormGroup.value.educationalArrayData,
      ];

      formObject.forEach((entry: any, index: number) => {
        if (entry) {
          formObject[index].activities = entry.activities?.toString() ?? '';
        }
      });

      let updateObject: any = [];
      let createObject: any = [];

      formObject.forEach((data: any) => {
        if (data.userEducationID == 0) {
          createObject.push(data);
        } else {
          updateObject.push(data);
        }
      });

      if (this.modalFunctionality == 'add') {
        this.candidateService.postCandidateEducations(formObject).subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.showModal = false;
            this.ngOnInit();
            this.toastService.add({
              severity: 'success',
              summary: 'Education',
              detail: 'Education added successfully.',
              life: 2500,
            });
            // window.location.reload();
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error adding education',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
      } else {
        this.candidateService.putCandidateEducations(formObject).subscribe({
          next: (data: any) => {
            if (createObject.length > 0) {
              this.candidateService
                .postCandidateEducations(createObject)
                .subscribe({
                  next: (data: any) => {
                    this.showModal = false;
                    this.ngOnInit();
                    this.spinnerService.hideLoading();
                    this.toastService.add({
                      severity: 'success',
                      summary: 'Education',
                      detail: 'Education added successfully.',
                      life: 2500,
                    });
                    this.showModal = false;
                    this.ngOnInit();
                  },
                  error: (error: any) => {
                    this.spinnerService.hideLoading();
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Error adding education',
                      detail: error.error.message,
                      life: 2500,
                    });
                  },
                });
            } else {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Education',
                detail: 'Education updated successfully.',
                life: 2500,
              });
              this.showModal = false;
              this.ngOnInit();
            }
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating education',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
      }
    }

    if (type == 'Work Permit') {
      let updateObject: any = [];
      let createObject: any = [];

      this.workPermitFromGroup.value.workPermitData.forEach((data: any) => {
        if (data.userWorkPermitID == 0) {
          createObject.push(data);
        } else {
          updateObject.push(data);
        }
      });

      if (this.modalFunctionality == 'add') {
        this.candidateService
          .postCandidateWorkpermits(
            this.workPermitFromGroup.value.workPermitData
          )
          .subscribe({
            next: (data: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Work Permit',
                detail: 'Work permit added successfully',
                life: 2500,
              });
              this.showModal = false;
              this.ngOnInit();
            },
            error: (error: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'error',
                summary: 'Error adding permit',
                detail: error.error.message,
                life: 2500,
              });
            },
          });
      } else {
        this.candidateService.putCandidateWorkpermits(updateObject).subscribe({
          next: (data: any) => {
            if (createObject.length > 0) {
              this.candidateService
                .postCandidateWorkpermits(createObject)
                .subscribe({
                  next: (data: any) => {
                    this.spinnerService.hideLoading();
                    this.toastService.add({
                      severity: 'success',
                      summary: 'Work Permit',
                      detail: 'Work permit updated successfully',
                      life: 2500,
                    });
                    this.showModal = false;
                    this.ngOnInit();
                  },
                  error: (error: any) => {
                    this.spinnerService.hideLoading();
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Error adding permit',
                      detail: error.error.message,
                      life: 2500,
                    });
                  },
                });
            } else {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Work Permit',
                detail: 'Work permit updated successfully.',
                life: 2500,
              });
              this.showModal = false;
              this.ngOnInit();
            }
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error updating permit',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
      }
    }

    if (type == 'Job Preferance') {
      let updateObject: any = [];
      let createObject: any = [];

      this.jobPreferanceFormGroup.value.jobPreferanceData.forEach(
        (data: any) => {
          if (data.userJobPreferenceID == 0) {
            createObject.push(data);
          } else {
            updateObject.push(data);
          }
        }
      );

      if (this.modalFunctionality == 'add') {
        const payload = {
          ...this.jobPreferanceFormGroup.value.jobPreferanceData[0],
          cityIDs: this.jobPreferanceFormGroup.value.jobPreferanceData[0].cityIDs.map((cityId: any) => {
            // Extract numeric cityID from format "cityID-stateID-countryID"
            const cityIdStr = String(cityId);
            if (cityIdStr.includes('-')) {
              return parseInt(cityIdStr.split('-')[0]);
            }
            return typeof cityId === 'number' ? cityId : parseInt(cityId);
          })
        };
        
        this.candidateService
          .postCandidatejobpreference(payload)
          .subscribe({
            next: (data: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Job Preferance added',
                detail: data.message,
                life: 2500,
              });
              this.showModal = false;
              this.ngOnInit();
            },
            error: (error: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'error',
                summary: 'Error adding Job Preferance',
                detail: error.error.message,
                life: 2500,
              });
            },
          });
      } else {
        const updatePayload = {
          ...updateObject[0],
          cityIDs: updateObject[0].cityIDs.map((cityId: any) => {
            // Extract numeric cityID from format "cityID-stateID-countryID"
            const cityIdStr = String(cityId);
            if (cityIdStr.includes('-')) {
              return parseInt(cityIdStr.split('-')[0]);
            }
            return typeof cityId === 'number' ? cityId : parseInt(cityId);
          })
        };
        
        this.candidateService
          .putCandidatejobpreference(updatePayload)
          .subscribe({
            next: (data: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Job Preferance update',
                detail: data.message,
                life: 2500,
              });
              this.showModal = false;
              this.ngOnInit();
            },
            error: (error: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'error',
                summary: 'Error updating Job Preferance',
                detail: error.error.message,
                life: 2500,
              });
            },
          });
      }
    }
  }

  deleteCanddiateData() {
    this.spinnerService.showLoading();

    if (this.modalType == 'skills') {
      this.candidateService
        .deleteCandidateSkills(this.dataToBeDeleted.userSkillID)
        .subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Delete skills',
              detail: data.message,
              life: 2500,
            });
            this.ngOnInit()
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error deleting skills',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
    }

    if (this.modalType == 'Employment') {
      this.candidateService
        .deleteCandidateEmployment(this.dataToBeDeleted.userEmploymentID)
        .subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Delete employment',
              detail: data.message,
              life: 2500,
            });
            this.ngOnInit()
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error deleting employment',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
    }

    if (this.modalType == 'Education Qualification') {
      this.candidateService
        .deleteCandidateEducations(this.dataToBeDeleted.userEducationID)
        .subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Delete education',
              detail: data.message,
              life: 2500,
            });
            this.ngOnInit()
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error deleting education',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
    }

    if (this.modalType == 'Work Permit') {
      this.candidateService
        .deleteCandidateWorkpermits(this.dataToBeDeleted.userWorkPermitID)
        .subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Delete permit',
              detail: data.message,
              life: 2500,
            });
            this.ngOnInit()
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error deleting permit',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
    }

    if (this.modalType == 'Job Preferance') {
      this.candidateService
        .deleteCandidatejobpreference(this.dataToBeDeleted.userJobPreferenceID)
        .subscribe({
          next: (data: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Delete Job Preferance',
              detail: data.message,
              life: 2500,
            });
            this.ngOnInit()
          },
          error: (error: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error deleting Job Preferance',
              detail: error.error.message,
              life: 2500,
            });
          },
        });
    }
    this.deleteModal = false;
  }

  updateMenuItems() {
    this.items = [
      {
        label: 'Add ' + this.modalType,
        command: () => {
          this.modalFunctionality = 'add';
          this.showModal = true;
        },
        disabled: false,
      },
      {
        label: 'Update ' + this.modalType,
        command: () => {
          this.modalFunctionality = 'update';
          this.setupUpdateFromGroup();
          this.showModal = true;
        },
        disabled: this.getList(this.modalType),
      },
    ];
    this.jobSeekerItems = [
      {
        label:
          this.userJobPreferences?.length >= 1
            ? 'Update Job Preferance'
            : 'Add Job Preferance',
        command: () => {
          this.modalFunctionality =
            this.userJobPreferences?.length >= 1 ? 'update' : 'add';
          if (this.userJobPreferences?.length >= 1) this.setupUpdateFromGroup();
          this.showModal = true;
        },
      },
    ];

    this.experienceFormArray.controls.forEach((data, index) => {
      if (this.experienceFormArray.controls[index].get('isWorkingCurrently')) {
        this.experienceFormArray.controls[index].get('endDate')?.disable();
        this.experienceFormArray.controls[index].get('endDate')?.setValue(null);
      } else {
        this.experienceFormArray.controls[index].get('endDate')?.enable();
        this.experienceFormArray.controls[index]
          .get('noticePeriod')
          ?.setValue(null);
      }
    });
  }

  jobSeekerItems: any = [
    {
      label:
        this.userJobPreferences?.length >= 1
          ? 'Update Job Preferance'
          : 'Add Job Preferance',
      command: () => {
        this.modalFunctionality =
          this.userJobPreferences?.length >= 1 ? 'update' : 'add';
        if (this.userJobPreferences?.length >= 1) this.setupUpdateFromGroup();
        this.showModal = true;
      },
    },
  ];

  getList(modalType: any) {
    if (modalType == 'skills') {
      if (this.userSkills.length == 0) return true;
    }

    if (modalType == 'Employment') {
      if (this.currentCompanies.length == 0) return true;
    }

    if (modalType == 'Education Qualification') {
      if (this.userEducations.length == 0) return true;
    }

    if (modalType == 'Work Permit') {
      if (this.userWorkPermits.length == 0) return true;
    }

    if (modalType == 'Job Preferance') {
      if (this.userJobPreferences.length == 0) return true;
    }

    return false;
  }

  closeModal() {
    this.initializeDialogueFormGroups();
  }

  userProjects: any;

  setupUpdateFromGroup() {
    if (this.modalType == 'skills') {
      this.removekeySkillData(0);
      this.userSkills.forEach((skData: any) => {
        this.addKeySkill(skData);
      });
    }

    if (this.modalType == 'Employment') {
      let projectTemp = [];
      this.removexperienceData(0);
      this.currentCompanies.forEach((skData: any, index: any) => {
        projectTemp = this.userProjects.filter((project: any) => {
          return project.userEmploymentID == skData.userEmploymentID;
        });
        this.addexperience(skData);
        this.removProjectData(index, 0);
        projectTemp.forEach((insideProject: any, innerIndex: any) => {
          this.addProject(index, insideProject);
        });
      });
    }

    if (this.modalType == 'Education Qualification') {
      this.removEducationalQualificationData(0);
      this.userEducations.forEach((skData: any) => {
        this.addEducationalQualification(skData);
      });
    }

    if (this.modalType == 'Work Permit') {
      this.removWorkPermitData(0);
      this.userWorkPermits.forEach((skData: any) => {
        this.addWorkPermit(skData);
      });
    }

    if (this.modalType == 'Job Preferance') {
      this.removJobPreferanceData(0);
      if (this.userJobPreferences.length > 0) {
        this.userJobPreferences.forEach((skData: any) => {
          this.addJobPreferance(skData);
        });
      } else {
        this.addJobPreferance();
      }
    }
  }

  Languageitemss: any[] = [];

  filterLanguage(event: AutoCompleteCompleteEvent) {
    let temp: any = this.languages;
    this.Languageitemss = [];
    let matchFound = 0;

    temp.forEach((data: any) => {
      if (data.toLowerCase().startsWith(event.query.toLowerCase())) {
        matchFound++;
        this.Languageitemss.push(data);
      }
    });
    if (matchFound == 0) {
      this.Languageitemss = [];
      this.toastService.add({
        severity: 'warn',
        summary: 'Input error',
        detail: `Language not available`,
      });
    }
  }

  showBasicUpdateData = false;

  updateBasicDetails(skipProfessionalDetails: boolean = false) {
    if (this.isVerified === 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000,
      });
      return;
    }

    this.spinnerService.showLoading();

    // Create userLocationPreferences from locationID if available
    let userLocationPreferences: any[] = [];
    
    // Parse locationID to get cityID for userLocationPreferences
    const formLocationID = this.candidateFormGroup.value.locationID;
    if (formLocationID && typeof formLocationID === 'string' && formLocationID.includes('-')) {
      const locationParts = formLocationID.split('-');
      if (locationParts.length === 3) {
        const cityID = parseInt(locationParts[0]);
        userLocationPreferences = [{
          locationPreferenceID: 0,
          cityID: cityID,
          userProfileID: this.loginData?.userDetail?.userProfileID || 0
        }];
      }
    }

    // Parse locationID to extract individual IDs
    let cityID: number | null = null;
    let stateID: number | null = null;
    let countryID: number | null = null;
    
    const locationID = this.candidateFormGroup.value.locationID;
    
    // Handle single selection format
    let locationIDString = null;
    if (typeof locationID === 'string') {
      locationIDString = locationID;
    }
    
    if (locationIDString && typeof locationIDString === 'string' && locationIDString.includes('-')) {
      const locationParts = locationIDString.split('-');
      if (locationParts.length === 3) {
        cityID = parseInt(locationParts[0]);
        stateID = parseInt(locationParts[1]);
        countryID = parseInt(locationParts[2]);
      }
    }
    
    // Fallback: If locationID parsing failed, try to get from master data
    if (!cityID || !stateID || !countryID) {
      // Try to get from existing userDetails
      if (this.userDetails?.cityID && this.userDetails?.stateID && this.userDetails?.countryID) {
        cityID = this.userDetails.cityID;
        stateID = this.userDetails.stateID;
        countryID = this.userDetails.countryID;
      } else {
        // Try to get from userLocationPreferences if available
        if (this.userLocationPreferences && this.userLocationPreferences.length > 0) {
          const firstLocation = this.userLocationPreferences[0];
          cityID = firstLocation.cityID;
          
          // Find state and country from master data using cityID
          if (this.masterData?.cities) {
            const cityData = this.masterData.cities.find(city => city.cityID === cityID);
            if (cityData) {
              stateID = cityData.stateID;
              
              // Find country from state data
              if (this.masterData?.states) {
                const stateData = this.masterData.states.find(state => state.stateID === stateID);
                if (stateData) {
                  countryID = stateData.countryID;
                }
              }
            }
          }
        }
      }
    }
    

    // Spread form values and remove unwanted fields
    const { locationID: _, ...candidateFormData } = this.candidateFormGroup.value;
                                    
    // Transform cityIDs to extract numeric values
    const transformedCityIDs = candidateFormData.cityIDs && candidateFormData.cityIDs.length
      ? candidateFormData.cityIDs.map((cityId: any) => {
          const cityIdStr = String(cityId);
          if (cityIdStr.includes('-')) {
            return parseInt(cityIdStr.split('-')[0]);
          }
          return typeof cityId === 'number' ? cityId : parseInt(cityId);
        })
      : (
          this.userLocationPreferences?.map(pref => pref.cityID) ??
          (cityID ? [cityID] : [])
        );

    const professionalFormValue = !skipProfessionalDetails ? this.professionalDetailsFormGroup.value : {};
    const resolvedGender = skipProfessionalDetails
      ? this.userDetails?.gender ?? null
      : professionalFormValue.gender ?? this.userDetails?.gender ?? null;
    const resolvedDateOfBirth = skipProfessionalDetails
      ? this.userDetails?.dateOfBirth ?? null
      : professionalFormValue.dateOfBirth
      ? (professionalFormValue.dateOfBirth instanceof Date
          ? professionalFormValue.dateOfBirth.toISOString()
          : professionalFormValue.dateOfBirth)
      : this.userDetails?.dateOfBirth ?? null;
    const resolvedLanguage = skipProfessionalDetails
      ? this.userDetails?.language ?? ''
      : professionalFormValue.language ?? this.userDetails?.language ?? '';
    const resolvedMaritalStatus = skipProfessionalDetails
      ? this.userDetails?.maritalStatus ?? null
      : professionalFormValue.maritalStatus ?? this.userDetails?.maritalStatus ?? null;
    
    const summaryFromForm = this.candidateFormGroup.get('professionalSummary')?.value;
    const finalSummary = summaryFromForm || this.summaryValue || this.userDetails?.professionalSummary || '';
    
    const mobileCountryCode = this.selectedCountry || (
      this.user?.mobile?.startsWith('+')
        ? this.user.mobile.split('-')[0].replace('+', '')
        : (this.user?.mobile?.split('-')[0] || '')
    );
    const mobileNumberFromForm = this.candidateFormGroup.value.mobile || '';
    const existingMobileNumber = this.user?.mobile?.includes('-')
      ? this.user.mobile.split('-')[1]
      : this.user?.mobile || '';
    const resolvedMobileNumber = mobileNumberFromForm || existingMobileNumber || '';

    if (!userLocationPreferences.length && this.userLocationPreferences?.length) {
      userLocationPreferences = [...this.userLocationPreferences];
    }

    const headlineValue = this.candidateFormGroup.get('headline')?.value;
    const titleValue = this.candidateFormGroup.get('jobTitle')?.value;
    
    const formObject = {
      ...candidateFormData,
      gender: resolvedGender,
      dateOfBirth: resolvedDateOfBirth,
      language: resolvedLanguage,
      maritalStatus: resolvedMaritalStatus,
      mobile: mobileCountryCode
        ? `+${mobileCountryCode}-${resolvedMobileNumber}`
        : this.user?.mobile || '',
      address: '',
      cityID: cityID,
      stateID: stateID,
      countryID: countryID,
      cityIDs: transformedCityIDs,
      userLocationPreferences: userLocationPreferences,
      summary: finalSummary,
      jobTitle: titleValue || this.userDetails?.jobTitle || '',
      executiveSummary: headlineValue || this.userDetails?.executiveSummary || ''
    };

    delete formObject.professionalSummary;
    delete formObject.headline;

    if (this.imageData) {
      this.candidateService
        .updateCompanyUserProfile(this.imageData, formObject.userID)
        .subscribe({
          next: (data: any) => {
            formObject.profilePhoto = data.data;

            const userData = JSON.parse(localStorage.getItem('loginData') || '{}');
            userData.user.profilePhoto = data.data;
            localStorage.setItem('loginData', JSON.stringify(userData));

            this.submitBasicDetails(formObject);
          },
          error: () => {
            this.spinnerService.hideLoading();
          },
        });
    } else {
      this.submitBasicDetails(formObject);
    }
  }


  submitBasicDetails(formObject: any) {
    this.candidateService.putCandidatebasicDetails(formObject).subscribe({
      next: (data: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Basic details update',
          detail: 'Basic details updated successfully!',
          life: 2500,
        });
        if (formObject.firstName) {
          this.user.firstName = formObject.firstName;
        }
        if (formObject.lastName) {
          this.user.lastname = formObject.lastName;
        }
        if (formObject.mobile) {
          this.user.mobile = formObject.mobile;
        }
        if (formObject.summary) {
          this.userDetails.professionalSummary = formObject.summary;
        }
        if (formObject.jobTitle) {
          this.userDetails.jobTitle = formObject.jobTitle;
        }
        if (formObject.executiveSummary) {
          this.userDetails.executiveSummary = formObject.executiveSummary;
          this.userDetails.headline = formObject.executiveSummary;
        }
        if (formObject.overallExperience) {
          this.userDetails.overallExperience = formObject.overallExperience;
        }
        if (formObject.userLocationPreferences && formObject.userLocationPreferences.length > 0) {
          this.userLocationPreferences = formObject.userLocationPreferences;
        }

        const updatedLocationId = this.constructLocationID(
          formObject.cityID,
          formObject.stateID,
          formObject.countryID
        );
        if (updatedLocationId) {
          this.currentLocationSelection = updatedLocationId;
          this.candidateFormGroup.get('locationID')?.setValue(updatedLocationId);
        }
        
        // Close all modals
        this.showBasicUpdateData = false;
        this.showBasicDetailsModal = false;
        this.showProfileEditModal = false;
        this.showPersonalInfoModal = false;
        
        this.ngOnInit();
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error updating details',
          detail: error.error.message,
          life: 2500,
        });
      },
    });
  }



  pdfUrl!: any;
  resumeFileSize!: number; // Store the file size in bytes

  viewResume() {
    if (!this.pdfUrl) return;

    // window.open(this.pdfUrl, '_blank');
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

  deleteResume() {
    // Add confirmation dialog
    if (confirm('Are you sure you want to delete your resume?')) {
      // For now, just clear the local data - you can implement the actual API call later
      this.pdfUrl = null;
      this.resumeFileSize = 0; // Clear stored file size
      if (this.userDetails) {
        this.userDetails.resumeFileSize = null;
      }
      if (this.user) {
        (this.user as any).resumeFileSize = null;
      }
      this.toastService.add({
        summary: 'Success',
        severity: 'success',
        detail: 'Resume deleted successfully.',
        life: 2500,
      });
      
      // TODO: Implement actual API call when the deleteResume endpoint is available
      // this.commonService.deleteResume().subscribe({
      //   next: (res: any) => {
      //     this.pdfUrl = null;
      //     if (this.userDetails) {
      //       this.userDetails.resumeFileSize = null;
      //     }
      //     if (this.user) {
      //       (this.user as any).resumeFileSize = null;
      //     }
      //     this.toastService.add({
      //       summary: 'Success',
      //       severity: 'success',
      //       detail: 'Resume deleted successfully.',
      //       life: 2500,
      //     });
      //   },
      //   error: (err: any) => {
      //     this.toastService.add({
      //       summary: 'Error',
      //       severity: 'error',
      //       detail: 'Failed to delete resume.',
      //       life: 2500,
      //     });
      //   }
      // });
    }
  }

  getDaysAgo(dateString: string): number {
    if (!dateString) return 0;
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  getResumeFileName(): string {
    if (!this.pdfUrl) return 'Resume';
    
    // Extract filename from path like "dev/candidate/harsha1186222/User-documents/ABCD_Resume_DotNet.docx"
    const pathParts = this.pdfUrl.split('/');
    const fileName = pathParts[pathParts.length - 1]; // Get the last part (filename with extension)
    
    // Remove file extension
    const nameWithoutExtension = fileName.replace(/\.[^/.]+$/, '');
    
    return nameWithoutExtension || 'Resume';
  }

  getResumeFileSize(): string {
    // Check if we have file size data from upload or from API
    const fileSize = this.resumeFileSize || this.userDetails?.resumeFileSize || (this.user as any)?.resumeFileSize;
    
    if (!fileSize) {
      // If no file size is available, return a default
      return '1.2 MB'; // Default fallback
    }
    
    const sizeInBytes = fileSize;
    
    // Convert bytes to appropriate unit
    if (sizeInBytes < 1024) {
      return `${sizeInBytes} B`;
    } else if (sizeInBytes < 1024 * 1024) {
      return `${(sizeInBytes / 1024).toFixed(1)} KB`;
    } else {
      return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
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

      this.imageData = event.target.files;
      reader.onload = (e) => {
        this.userImageUrl = e.target?.result as string;
        this.userProfile = {
          userProfile: this.userImageUrl.split(',')[1],
          userProfileFileType: mime.split('/')[1],
        };
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail:
            'Image uploaded successfully. Please click on Update button to save changes.',
        });
        this.validImage = true;
      };
    }
  }

  handleResumeUpload(event: any) {
    const file = event.target?.files[0];
    const imageSize = file?.size;
    const mime = file?.type;
    this.spinnerService.showLoading();

    // Store the file size for display
    if (imageSize) {
      this.resumeFileSize = imageSize;
    }

    if (imageSize && imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'File Upload',
        severity: 'error',
        detail: 'File size should be less than 2MB',
      });
      this.spinnerService.hideLoading();
    }
    else if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)) {
      this.toastService.add({
        summary: 'File Upload',
        severity: 'error',
        detail: 'The file format is not supported. Please upload PDF, DOC or DOCX files.',
      });
      this.spinnerService.hideLoading();
    } else {
      this.candidateService.uploadCanddiateResume(this.loginData.user.userID, file).subscribe({
        next: (data: any) => {
          this.toastService.add({
            summary: 'File Upload',
            severity: 'success',
            detail: data.message || 'Resume uploaded successfully',
          });
          this.spinnerService.hideLoading();
          // Refresh the page to show updated resume
          this.ngOnInit();
        }, 
        error: (err: any) => {
          this.toastService.add({
            summary: 'File Upload',
            severity: 'error',
            detail: 'Error uploading resume',
          });
          this.spinnerService.hideLoading();
        }
      });
      event.target.value = null;
    }
  }

  // Extract job title from employment experience (most recent or current)
  extractJobTitleFromEmployment(): string {
    if (this.currentCompanies && this.currentCompanies.length > 0) {
      // First, prioritize jobs with "Present" end date (current jobs)
      const currentJobs = this.currentCompanies.filter((emp: any) => 
        !emp.endDate || emp.endDate === '0001-01-01T00:00:00' || emp.isWorkingCurrently
      );
      
      if (currentJobs.length > 0) {
        // Sort current jobs by start date (most recent first)
        const sortedCurrentJobs = currentJobs.sort((a: any, b: any) => 
          new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
        );
        return sortedCurrentJobs[0]?.jobTitle || '';
      }
      
      // If no current jobs, get the most recent past job
      const sortedCompanies = this.currentCompanies.sort((a: any, b: any) => 
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
      );
      return sortedCompanies[0]?.jobTitle || '';
    }
    return '';
  }

  // Generate headline from skills and project skills
  generateHeadlineFromSkills(): string {
    const allSkills = new Set<string>();
    
    // Add skills from userSkills
    if (this.userSkills && this.userSkills.length > 0) {
      this.userSkills.forEach((skill: any) => {
        // Try to get skill name from master data
        const skillData = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
        if (skillData) {
          allSkills.add(skillData.skillName);
        }
      });
    }
    
    // Add skills from projects
    if (this.userProjects && this.userProjects.length > 0) {
      this.userProjects.forEach((project: any) => {
        if (project.skillsUsed) {
          const projectSkills = project.skillsUsed.split(',').map((s: string) => s.trim());
          projectSkills.forEach((skill: string) => {
            if (skill) allSkills.add(skill);
          });
        }
      });
    }
    
    return Array.from(allSkills).join(' | ');
  }

  currentSelectedLocation: any;

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data;
    this.candidateFormGroup
      .get('countryID')
      ?.setValue(this.loginData?.user.countryID);
    this.candidateFormGroup.get('stateID')?.setValue(null);
    this.candidateFormGroup.get('cityID')?.setValue(null);
    this.candidateFormGroup.get('postalCode')?.setValue(null);
    this.spinnerService.showLoading();
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(
          this.currentSelectedLocation.place_id
        )
      );
      this.showSuggestionDropdown = false;
      this.currentSelectedLocation = result?.result;
      this.candidateFormGroup.get('address')?.setValue(result?.result?.name);

      let temp = result?.result;
      let countryListTemp: any = this.masterData?.countries;
      let selectedCountry: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('country')) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCountry.length > 0) {
            // Update locationID with the new country
            const currentLocationID = this.candidateFormGroup.get('locationID')?.value;
            if (currentLocationID && typeof currentLocationID === 'string' && currentLocationID.includes('-')) {
              const locationParts = currentLocationID.split('-');
              if (locationParts.length === 3) {
                const newLocationID = `${locationParts[0]}-${locationParts[1]}-${selectedCountry[0]?.countryID}`;
                this.candidateFormGroup.get('locationID')?.setValue(newLocationID);
              }
            }
            this.setStates(selectedCountry[0]?.countryID);
          }
        }
      });

      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountry[0]?.countryID;
      });

      let selectedState: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('administrative_area_level_1')) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.stateName.toLowerCase() == e?.long_name.toLowerCase();
          });

          if (selectedState.length > 0) {
            this.candidateFormGroup
              .get('stateID')
              ?.setValue(selectedState[0].stateID);
            this.setCities(selectedState[0].stateID);
          }
        }
      });

      let cityList: any = this.masterData?.cities?.filter((dat: any) => {
        return dat?.stateID == selectedState[0]?.stateID;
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
            return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCity.length > 0) {
            this.candidateFormGroup
              .get('cityID')
              ?.setValue(selectedCity[0].cityID);
            break; // Exit the loop once the condition is met
          }
        }
      }

      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('postal_code')) {
          this.candidateFormGroup.get('postalCode')?.setValue(e?.long_name);
        }
      });
    } catch { }
    finally {
      this.spinnerService.hideLoading();
    }
  }

  async serachLocations(data: any) {
    if (!data) return;
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    this.showSuggestionDropdown = true;
    this.locationSuggestionList = result.predictions;
  }

  obs: Subscription = new Subscription();

  locationSuggestionList: any = [];
  showSuggestionDropdown = false;

  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false;
    }, 200);
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(
      this.companyService.validateAddressLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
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
    this.userSkills.forEach(skill => {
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

  collectYearsFromMonthData(monthData: any) {
    const years = Math.floor(monthData / 12);
    return years;
  }

  collectMonthsFromMonthData(monthData: any) {
    const remainingMonths = monthData % 12;
    return remainingMonths;
  }

  verifyProfile() {
    this.spinnerService.showLoading();
    this.commonService.checkKYCVerification(this.loginData?.userDetail?.userProfileID).subscribe({
      next: (data: any) => {
        if (data.data) {
          this.router.navigate(['/id-verification']);
           this.checkPayment();
        } else {
          this.spinnerService.hideLoading();
          let userDetailObject = { ...this.loginData, isKYC: false }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          this.router.navigate(['/user-idverification'])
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

  goToPayment() {
    this.spinnerService.showLoading();
    let payload = {
      paymentID: 0,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin,
      returnURL: window.location.origin + '/jobseeker/view-profile'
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

  checkPayment() {
    this.commonService.getPaymentStatus(this.loginData.user.userID).subscribe({
      next: (data: any) => {
        this.spinnerService.hideLoading();
        if (!data.data.allowForIDVerification) {
          this.confirmationService.confirm({
            message: 'If your ID is verified, you will be added to the preferred list of all companies and receive priority consideration.<br><br>To proceed with ID Verification, a fee of $5 will be charged. Do you want to proceed?',
            header: 'ID Verification',
            icon: 'pi pi-info-circle',
            accept: () => {
              this.goToPayment()

            },
            reject: () => { }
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
          // this.verificationStatus = 'success';
          this.user.isIDVerified = true;
          let userDetailObject = {
            ...this.loginData,
            user: {
              ...this.loginData.user,
              isIDVerified: true
            }
          };
          localStorage.setItem('loginData', JSON.stringify(userDetailObject));
          this.loginData = userDetailObject;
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

  getPlaidURL() {
    const origin = window.location.origin;
    const redirectUrl = this.loginData?.user?.role === 'Interviewer'
      ? `${origin}/interviewer/view-profile`
      : `${origin}/jobseeker/view-profile`;
    let payload = {
      userID: this.loginData?.user?.userID,
      selfieImage: '',
      documentImage: '',
      createdBy: this.loginData?.user.email,
      userReferences: '',
      redirect_url: redirectUrl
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
        // window.open(response.data.shareable_url, '_blank');
        window.location.href = response.data.shareable_url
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



  checkExpiringSoon(idExpirationDate: any) {
    const expirationDate: any = new Date(idExpirationDate);
    const today: any = new Date();

    const timeDifference = expirationDate - today;
    const daysUntilExpiration = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));

    const isExpiringSoon = daysUntilExpiration <= 7;

    return {
      isExpiringSoon,
      daysUntilExpiration: daysUntilExpiration > 0 ? `Expires in ${daysUntilExpiration} days` : "Expired"
    };
  }

  // Certificate methods
  openCertificateModal(): void {
    this.selectedCertificate = null;
    this.showCertificateModal = true;
  }

  editCertificate(certificate: any): void {
    this.selectedCertificate = certificate;
    this.showCertificateModal = true;
  }

  openAddModal(modalType: string): void {
    this.modalType = modalType;
    this.modalFunctionality = 'add';
    this.showModal = true;
  }

  openUpdateModal(modalType: string): void {
    this.modalType = modalType;
    this.modalFunctionality = 'update';
    this.setupUpdateFromGroup();
    this.showModal = true;
  }

  // Education Modal Methods
  openEducationEditModal(education: any): void {
    this.selectedEducation = education;
    this.educationForm.patchValue({
      institute: education.school,
      degreeID: education.degreeID,
      fieldOfStudy: education.fieldofStudy,
      startYear: education.startDate ? new Date(education.startDate) : null,
      endYear: education.endDate ? new Date(education.endDate) : null
    });
    this.showEducationEditModal = true;
  }

  closeEducationEditModal(): void {
    this.showEducationEditModal = false;
    this.selectedEducation = null;
    this.educationForm.reset();
  }

  openEducationAddModal(): void {
    this.newEducationForm.reset();
    this.showEducationAddModal = true;
  }

  closeEducationAddModal(): void {
    this.showEducationAddModal = false;
    this.newEducationForm.reset();
  }

  getEducationIndex(): number {
    if (!this.selectedEducation || !this.userEducations) return 0;
    return this.userEducations.findIndex(edu => edu.userEducationID === this.selectedEducation.userEducationID);
  }

  updateEducation(): void {
    if (this.educationForm.valid && this.selectedEducation) {
      const formValue = this.educationForm.value;
      const updatedEducation = {
        ...this.selectedEducation,
        school: formValue.institute,
        degreeID: formValue.degreeID,
        fieldofStudy: formValue.fieldOfStudy,
        startDate: formValue.startYear,
        endDate: formValue.endYear,
        startDateMonth: formValue.startYear ? new Date(formValue.startYear).getMonth() + 1 : this.selectedEducation.startDateMonth,
        endDateMonth: formValue.endYear ? new Date(formValue.endYear).getMonth() + 1 : this.selectedEducation.endDateMonth,
        startDateYear: formValue.startYear ? new Date(formValue.startYear).getFullYear() : this.selectedEducation.startDateYear,
        endDateYear: formValue.endYear ? new Date(formValue.endYear).getFullYear() : this.selectedEducation.endDateYear
      };

      // Call service to update education - send as array
      this.candidateService.putCandidateEducations([updatedEducation]).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Education updated successfully'
          });
          this.closeEducationEditModal();
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to update education'
          });
        }
      });
    }
  }

  addEducation(): void {
    if (this.newEducationForm.valid) {
      const formValue = this.newEducationForm.value;
      const newEducation = {
        userProfileID: this.loginData?.userDetail?.userProfileID,
        school: formValue.institute,
        degreeID: formValue.degreeID,
        fieldofStudy: formValue.fieldOfStudy,
        startDate: formValue.startYear,
        endDate: formValue.endYear,
        userEducationID: 0, // Set to 0 for new education
        activities: '', // Add required field
        grade: '', // Add required field
        startDateMonth: formValue.startYear ? new Date(formValue.startYear).getMonth() + 1 : '',
        endDateMonth: formValue.endYear ? new Date(formValue.endYear).getMonth() + 1 : '',
        startDateYear: formValue.startYear ? new Date(formValue.startYear).getFullYear() : '',
        endDateYear: formValue.endYear ? new Date(formValue.endYear).getFullYear() : '',
        gradingsystemID: 1 // Default grading system
      };

      // Call service to add education - send as array
      this.candidateService.postCandidateEducations([newEducation]).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Education added successfully'
          });
          this.closeEducationAddModal();
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add education'
          });
        }
      });
    }
  }

  deleteEducation(education?: any): void {
    const educationToDelete = education || this.selectedEducation;
    if (educationToDelete) {
      this.selectedEducation = educationToDelete;
      const shouldCloseModal = this.showEducationEditModal;
      this.candidateService.deleteCandidateEducations(educationToDelete.userEducationID).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Education deleted successfully'
          });
          if (shouldCloseModal) {
            this.closeEducationEditModal();
          } else {
            this.selectedEducation = null;
          }
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to delete education'
          });
        }
      });
    }
  }

  // Employment Modal Methods
  openEmploymentEditModal(employment: any): void {
    this.selectedEmployment = employment;
    this.employmentForm.patchValue({
      companyName: employment.companyName,
      jobTitle: employment.jobTitle,
      industryID: employment.industryID,
      cityID: employment.cityID,
      employmentType: employment.employmentType,
      startDate: employment.startDate ? new Date(employment.startDate) : null,
      endDate: employment.endDate ? new Date(employment.endDate) : null,
      isWorkingCurrently: employment.isWorkingCurrently,
      noticePeriod: employment.noticePeriod,
      jobDescription: employment.jobDescription
    });
    this.showEmploymentEditModal = true;
  }

  closeEmploymentEditModal(): void {
    this.showEmploymentEditModal = false;
    this.selectedEmployment = null;
    this.employmentForm.reset();
  }

  openEmploymentAddModal(): void {
    this.newEmploymentForm.reset();
    this.showEmploymentAddModal = true;
  }

  closeEmploymentAddModal(): void {
    this.showEmploymentAddModal = false;
    this.newEmploymentForm.reset();
  }

  getEmploymentIndex(): number {
    if (!this.selectedEmployment || !this.currentCompanies) return 0;
    return this.currentCompanies.findIndex((emp: any) => emp.userEmploymentID === this.selectedEmployment.userEmploymentID);
  }

  updateEmployment(): void {
    if (this.employmentForm.valid && this.selectedEmployment) {
      const formValue = this.employmentForm.value;
      const updatedEmployment = {
        ...this.selectedEmployment,
        companyName: formValue.companyName,
        jobTitle: formValue.jobTitle,
        industryID: formValue.industryID,
        cityID: formValue.cityID,
        employmentType: formValue.employmentType,
        startDate: formValue.startDate,
        endDate: formValue.isWorkingCurrently ? null : formValue.endDate,
        isWorkingCurrently: formValue.isWorkingCurrently,
        noticePeriod: formValue.noticePeriod,
        jobDescription: formValue.jobDescription,
        startDateMonth: formValue.startDate ? new Date(formValue.startDate).getMonth() + 1 : this.selectedEmployment.startDateMonth,
        endDateMonth: formValue.endDate ? new Date(formValue.endDate).getMonth() + 1 : this.selectedEmployment.endDateMonth,
        startDateYear: formValue.startDate ? new Date(formValue.startDate).getFullYear() : this.selectedEmployment.startDateYear,
        endDateYear: formValue.endDate ? new Date(formValue.endDate).getFullYear() : this.selectedEmployment.endDateYear
      };

      // Call service to update employment - send as array
      this.candidateService.putCandidateEmployment([updatedEmployment]).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Employment updated successfully'
          });
          this.closeEmploymentEditModal();
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to update employment'
          });
        }
      });
    }
  }

  addEmployment(): void {
    if (this.newEmploymentForm.valid) {
      const formValue = this.newEmploymentForm.value;
      const newEmployment = {
        userProfileID: this.loginData?.userDetail?.userProfileID,
        companyName: formValue.companyName,
        jobTitle: formValue.jobTitle,
        industryID: formValue.industryID,
        cityID: formValue.cityID,
        employmentType: formValue.employmentType,
        startDate: formValue.startDate,
        endDate: formValue.isWorkingCurrently ? null : formValue.endDate,
        isWorkingCurrently: formValue.isWorkingCurrently,
        noticePeriod: formValue.noticePeriod,
        jobDescription: formValue.jobDescription,
        userEmploymentID: 0, // Set to 0 for new employment
        startDateMonth: formValue.startDate ? new Date(formValue.startDate).getMonth() + 1 : '',
        endDateMonth: formValue.endDate ? new Date(formValue.endDate).getMonth() + 1 : '',
        startDateYear: formValue.startDate ? new Date(formValue.startDate).getFullYear() : '',
        endDateYear: formValue.endDate ? new Date(formValue.endDate).getFullYear() : '',
        noticeType: 'weeks', // Default notice type
        media: '' // Default media
      };

      // Call service to add employment - send as array
      this.candidateService.postCandidateEmployment([newEmployment]).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Employment added successfully'
          });
          this.closeEmploymentAddModal();
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add employment'
          });
        }
      });
    }
  }

  deleteEmployment(employment?: any): void {
    const employmentToDelete = employment || this.selectedEmployment;
    if (employmentToDelete) {
      this.selectedEmployment = employmentToDelete;
      const shouldCloseModal = this.showEmploymentEditModal;
      this.candidateService.deleteCandidateEmployment(employmentToDelete.userEmploymentID).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Employment deleted successfully'
          });
          if (shouldCloseModal) {
            this.closeEmploymentEditModal();
          } else {
            this.selectedEmployment = null;
          }
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to delete employment'
          });
        }
      });
    }
  }

  // Work Permit Modal Methods
  openWorkPermitEditModal(workPermit: any): void {
    this.selectedWorkPermit = workPermit;
    this.workPermitForm.patchValue({
      workPermitType: workPermit.workPermitType,
      countryID: workPermit.countryID,
      expiryDate: workPermit.expiryDate ? new Date(workPermit.expiryDate) : null,
      description: workPermit.description
    });
    this.showWorkPermitEditModal = true;
  }

  closeWorkPermitEditModal(): void {
    this.showWorkPermitEditModal = false;
    this.selectedWorkPermit = null;
    this.workPermitForm.reset();
  }

  openWorkPermitAddModal(): void {
    this.newWorkPermitForm.reset();
    this.showWorkPermitAddModal = true;
  }

  closeWorkPermitAddModal(): void {
    this.showWorkPermitAddModal = false;
    this.newWorkPermitForm.reset();
  }

  getWorkPermitIndex(): number {
    if (!this.selectedWorkPermit || !this.userWorkPermits) return 0;
    return this.userWorkPermits.findIndex((wp: any) => wp.userWorkPermitID === this.selectedWorkPermit.userWorkPermitID);
  }

  updateWorkPermit(): void {
    if (this.workPermitForm.valid && this.selectedWorkPermit) {
      const formValue = this.workPermitForm.value;
      const updatedWorkPermit = {
        ...this.selectedWorkPermit,
        workPermitType: formValue.workPermitType,
        countryID: formValue.countryID,
        expiryDate: formValue.expiryDate,
        description: formValue.description
      };

      // Call service to update work permit - send as array
      this.candidateService.putCandidateWorkpermits([updatedWorkPermit]).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Work permit updated successfully'
          });
          this.closeWorkPermitEditModal();
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to update work permit'
          });
        }
      });
    }
  }

  addNewWorkPermit(): void {
    if (this.newWorkPermitForm.valid) {
      const formValue = this.newWorkPermitForm.value;
      const newWorkPermit = {
        userProfileID: this.loginData?.userDetail?.userProfileID,
        workPermitType: formValue.workPermitType,
        countryID: formValue.countryID,
        expiryDate: formValue.expiryDate,
        description: formValue.description,
        userWorkPermitID: 0 // Set to 0 for new work permit
      };

      // Call service to add work permit - send as array
      this.candidateService.postCandidateWorkpermits([newWorkPermit]).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Work permit added successfully'
          });
          this.closeWorkPermitAddModal();
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add work permit'
          });
        }
      });
    }
  }

  deleteWorkPermit(workPermit?: any): void {
    const workPermitToDelete = workPermit || this.selectedWorkPermit;
    if (workPermitToDelete) {
      this.selectedWorkPermit = workPermitToDelete;
      const shouldCloseModal = this.showWorkPermitEditModal;
      this.candidateService.deleteCandidateWorkpermits(workPermitToDelete.userWorkPermitID).subscribe({
        next: (response: any) => {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Work permit deleted successfully'
          });
          if (shouldCloseModal) {
            this.closeWorkPermitEditModal();
          } else {
            this.selectedWorkPermit = null;
          }
          this.ngOnInit(); // Reload user data
        },
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to delete work permit'
          });
        }
      });
    }
  }

  deleteJobPreference(): void {
    if (this.userJobPreferences && this.userJobPreferences.length > 0) {
      const jobPreference = this.userJobPreferences[0];
      this.confirmationService.confirm({
        message: 'Are you sure you want to delete this job preference?',
        header: 'Confirm Delete',
        icon: 'pi pi-exclamation-triangle',
        accept: () => {
          this.spinnerService.showLoading();
          this.candidateService.deleteCandidatejobpreference(jobPreference.userJobPreferenceID).subscribe({
            next: (response: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'Success',
                detail: 'Job preference deleted successfully'
              });
              this.showModal = false;
              this.ngOnInit(); // Reload user data
            },
            error: (error: any) => {
              this.spinnerService.hideLoading();
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: 'Failed to delete job preference'
              });
            }
          });
        }
      });
    }
  }

  getLocationDisplayName(cityID: number): string {
    const location = this.formattedCity.find(city => city.id === cityID);
    return location ? location.name : '';
  }
  
  // Get city name from numeric cityID using master data
  getCityNameFromId(cityID: number): string {
    const city = this.masterData?.cities?.find((c: any) => c.cityID === cityID);
    if (city) {
      const state = this.masterData?.states?.find((s: any) => s.stateID === city.stateID);
      if (state) {
        const country = this.masterData?.countries?.find((c: any) => c.countryID === state.countryID);
        return `${city.cityName}${state ? '-' + state.stateName : ''}${country ? '-' + country.countryName : ''}`;
      }
    }
    return '';
  }

  openBasicDetailsModal(): void {
    const currentJobTitle = this.userDetails?.jobTitle || '';
    const currentHeadline = this.userDetails?.headline || '';
    const currentSummary = this.userDetails?.professionalSummary || '';
    
    console.log('Opening modal with values:', { currentJobTitle, currentHeadline, currentSummary });
    
    this.candidateFormGroup.get('jobTitle')?.enable();
    this.candidateFormGroup.get('headline')?.enable();
    
    this.candidateFormGroup.get('jobTitle')?.setValue(currentJobTitle);
    this.candidateFormGroup.get('headline')?.setValue(currentHeadline);
    this.candidateFormGroup.get('professionalSummary')?.setValue(currentSummary);
    
    this.candidateFormGroup.get('professionalSummary')?.setValidators([Validators.required]);
    this.candidateFormGroup.get('professionalSummary')?.updateValueAndValidity();
    this.showBasicDetailsModal = true;
    this.jobTitleValue = currentJobTitle;
    this.headlineValue = currentHeadline;
    this.summaryValue = currentSummary;
  }

  closeBasicDetailsModal(): void {
    this.candidateFormGroup.get('professionalSummary')?.clearValidators();
    this.candidateFormGroup.get('professionalSummary')?.updateValueAndValidity();
    this.showBasicDetailsModal = false;
  }

  onJobTitleInput(event: any): void {
    const value = event.target.value;
    this.jobTitleValue = value;
    this.jobTitleTouched = true;
    this.candidateFormGroup.get('jobTitle')?.setValue(value);
    if (this.userDetails) {
      this.userDetails.jobTitle = value;
    }
  }

  onHeadlineInput(event: any): void {
    const value = event.target.value;
    this.headlineValue = value;
    this.headlineTouched = true;
    this.candidateFormGroup.get('headline')?.setValue(value);
    if (this.userDetails) {
      this.userDetails.headline = value;
    }
  }

  onSummaryInput(event: any): void {
    const value = event.target.value;
    this.summaryValue = value;
    this.summaryTouched = true;
    this.candidateFormGroup.get('professionalSummary')?.setValue(value);
    if (this.userDetails) {
      this.userDetails.professionalSummary = value;
    }
  }

  private personalInfoSubscription: any;

  openPersonalInfoModal(): void {
    if (this.personalInfoSubscription) {
      this.personalInfoSubscription.unsubscribe();
    }

    if (this.userDetails) {
      this.professionalDetailsFormGroup.patchValue({
        dateOfBirth: this.userDetails.dateOfBirth ? new Date(this.userDetails.dateOfBirth) : null,
        gender: this.userDetails.gender || null,
        language: this.userDetails.language || null,
        maritalStatus: this.userDetails.maritalStatus || null
      }, { emitEvent: false });
      
      this.professionalDetailsFormGroup.markAsUntouched();
      this.professionalDetailsFormGroup.markAsPristine();
    }
    
    this.professionalDetailsFormGroup.updateValueAndValidity();
    
    this.showPersonalInfoModal = true;
  }

  closePersonalInfoModal(): void {
    if (this.personalInfoSubscription) {
      this.personalInfoSubscription.unsubscribe();
      this.personalInfoSubscription = null;
    }
    this.showPersonalInfoModal = false;
  }

  getFormControlKeys(formGroup: any): string[] {
    return formGroup ? Object.keys(formGroup.controls) : [];
  }

  onDateSelect(event: any): void {
    const dateControl = this.professionalDetailsFormGroup.get('dateOfBirth');
    if (dateControl) {
      dateControl.setValue(event, { emitEvent: true });
      dateControl.markAsTouched();
      dateControl.markAsDirty();
      dateControl.updateValueAndValidity();
      this.professionalDetailsFormGroup.updateValueAndValidity();
    }
  }

  onDateInput(event: any): void {
    const dateControl = this.professionalDetailsFormGroup.get('dateOfBirth');
    if (dateControl) {
      dateControl.updateValueAndValidity();
    }
  }

  openProfileEditModal(): void {
    this.candidateFormGroup.get('professionalSummary')?.clearValidators();
    this.candidateFormGroup.get('professionalSummary')?.updateValueAndValidity();
    
    // Ensure selectedCountry is properly initialized
    if (this.user?.mobile && this.user.mobile.includes('-')) {
      const mobileParts = this.user.mobile.split('-');
      this.selectedCountry = mobileParts[0].startsWith('+') ? mobileParts[0].substring(1) : mobileParts[0];
    }
    
    // Ensure form values are up to date before opening modal
    this.candidateFormGroup.patchValue({
      firstName: this.user?.firstName || '',
      lastName: this.user?.lastname || '',
      email: this.loginData?.user?.email || '',
      mobile: this.user?.mobile ? (this.user.mobile.startsWith('+') ? this.user.mobile.split('-')[1] : this.user.mobile) : '',
      overallExperience: this.userDetails?.overallExperience || 0,
      cityIDs: this.userLocationPreferences?.map(pref => pref.cityID) || []
    });

    const resolvedLocationId = this.resolveLocationId();
    if (resolvedLocationId) {
      this.candidateFormGroup.get('locationID')?.setValue(resolvedLocationId);
    }
    
    // Check individual field validity
    Object.keys(this.candidateFormGroup.controls).forEach(key => {
      const control = this.candidateFormGroup.get(key);
      if (control && control.invalid) {
      }
    });
    
    // Mark form as touched to trigger validation
    this.candidateFormGroup.markAllAsTouched();
    
    this.showProfileEditModal = true;
  }

  closeProfileEditModal(): void {
    this.showProfileEditModal = false;
  }

  // Helper method for debug template
  getFormControlNames(): string[] {
    return Object.keys(this.candidateFormGroup.controls);
  }

  openProfilePhotoModal(): void {
    this.showProfilePhotoModal = true;
  }

  closeProfilePhotoModal(): void {
    this.showProfilePhotoModal = false;
  }

  triggerPhotoUpload(): void {
    const fileInput = document.querySelector('#profilePhotoInput') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  handleProfilePhotoUpload(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Use existing file upload logic
      this.handleFileUpload(event);
      
      // Call the existing update API after file upload
      this.updateBasicDetails();
      
      // Close the modal
      this.closeProfilePhotoModal();
    }
  }

  deleteProfilePhoto(): void {
    // Reset profile photo to default
    this.userImageUrl = this.images.dummy;
    this.validImage = false;
    this.userProfile = { userProfile: '', userProfileFileType: '' };
    
    // Call the existing update API after deletion
    this.updateBasicDetails();
    
    // Close the modal
    this.closeProfilePhotoModal();
  }

  updateProfile(): void {
    if (this.isProfileEditUpdateDisabled()) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Incomplete information',
        detail: 'Please make sure the visible profile fields are filled correctly.',
        life: 2500,
      });
      return;
    }

    this.updateBasicDetails(true);
  }

  closeCertificateModal(): void {
    this.showCertificateModal = false;
  }

  onCertificateSubmitted(certificateData: any): void {
    this.spinnerService.showLoading();
    
    const formData = new FormData();
    formData.append('Name', certificateData.name);
    formData.append('IssuingOrganization', certificateData.issuingOrganization);
    formData.append('UserProfileID', certificateData.profileId);
    formData.append('UserID', certificateData.userId);
    
    // If editing, add certificate ID
    if (certificateData.certificateId) {
      formData.append('CertificateID', certificateData.certificateId.toString());
    }

    if (certificateData.issueDate) {
      formData.append('IssueDate', certificateData.issueDate);
    }
    if (certificateData.expirationDate) {
      formData.append('ExpirationDate', certificateData.expirationDate);
    }
    if (certificateData.credentialId) {
      formData.append('CredentialId', certificateData.credentialId);
    }
    if (certificateData.credentialUrl) {
      formData.append('CredentialUrl', certificateData.credentialUrl);
    }
    if (certificateData.media) {
      formData.append('Media', certificateData.media);
    }

    // Use update or create based on whether we have a certificateId
    const serviceCall = certificateData.certificateId
      ? this.candidateService.updateCertificate(formData)
      : this.commonService.getUserCreateCertificate(formData);

    serviceCall.subscribe({
      next: (response: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: certificateData.certificateId 
            ? 'Certificate updated successfully!' 
            : 'Certificate added successfully!'
        });
        this.loadUserCertificates();
        this.selectedCertificate = null;
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: certificateData.certificateId
            ? 'Failed to update certificate. Please try again.'
            : 'Failed to add certificate. Please try again.'
        });
      }
    });
  }

  loadUserCertificates(): void {
    if (this.loginData?.user?.userID) {
      this.commonService.getUserCertificates(this.loginData.user.userID).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.userCertificates = response.data;
          }
        },
        error: (error) => {
          // Handle error silently or show a message
        }
      });
    }
  }

  deleteCertificate(certificateId: number): void {
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this certificate?',
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.spinnerService.showLoading();
        const userId = this.loginData?.user?.userID;
        this.candidateService.deleteCertificate(certificateId, userId).subscribe({
          next: (response) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Certificate deleted successfully!'
            });
            this.loadUserCertificates();
          },
          error: (error) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to delete certificate. Please try again.'
            });
          }
        });
      }
    });
  }

  // Helper method to get favicon URL from credential URL
  getFaviconUrl(credentialUrl: string): string {
    if (!credentialUrl) return '';
    
    try {
      const url = new URL(credentialUrl);
      const hostname = url.hostname.toLowerCase();
      
      // Use Google's favicon service - most reliable and widely used
      return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
    } catch (error) {
      return '';
    }
  }

  // Cache for storing extracted colors to avoid repeated API calls
  private colorCache: { [domain: string]: string } = {};

  // Helper method to get brand color dynamically from favicon
  getBrandColor(credentialUrl: string): string {
    if (!credentialUrl) return '#3B82F6';
    
    try {
      const url = new URL(credentialUrl);
      const hostname = url.hostname.toLowerCase();
      
      // Check cache first
      if (this.colorCache[hostname]) {
        return this.colorCache[hostname];
      }
      
      // Return default color initially, will be updated when favicon loads
      return '#3B82F6';
    } catch (error) {
      return '#3B82F6';
    }
  }

  // Method to extract dominant color from favicon using Canvas API
  extractColorFromFavicon(credentialUrl: string, callback: (color: string) => void): void {
    if (!credentialUrl) {
      callback('#3B82F6');
      return;
    }
    
    try {
      const url = new URL(credentialUrl);
      const hostname = url.hostname.toLowerCase();
      
      // Check cache first
      if (this.colorCache[hostname]) {
        callback(this.colorCache[hostname]);
        return;
      }
      
      const faviconUrl = this.getFaviconUrl(credentialUrl);
      if (!faviconUrl) {
        callback('#3B82F6');
        return;
      }
      
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            callback('#3B82F6');
            return;
          }
          
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;
          
          // Calculate dominant color by averaging RGB values
          let r = 0, g = 0, b = 0, count = 0;
          
          for (let i = 0; i < data.length; i += 4) {
            const alpha = data[i + 3];
            if (alpha > 0) { // Skip transparent pixels
              r += data[i];
              g += data[i + 1];
              b += data[i + 2];
              count++;
            }
          }
          
          if (count > 0) {
            r = Math.floor(r / count);
            g = Math.floor(g / count);
            b = Math.floor(b / count);
            
            // Convert to hex
            const hexColor = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
            
            // Cache the color
            this.colorCache[hostname] = hexColor;
            
            callback(hexColor);
          } else {
            callback('#3B82F6');
          }
        } catch (error) {
          callback('#3B82F6');
        }
      };
      
      img.onerror = () => {
        callback('#3B82F6');
      };
      
      img.src = faviconUrl;
    } catch (error) {
      callback('#3B82F6');
    }
  }

  // Helper method to extract logo text as fallback
  getLogoText(credentialUrl: string): string {
    if (!credentialUrl) return 'C';
    
    try {
      const url = new URL(credentialUrl);
      const hostname = url.hostname.toLowerCase();
      
      // Extract domain name and get first letter
      const domainParts = hostname.split('.');
      const mainDomain = domainParts[0];
      
      // Handle common certificate platforms
      if (mainDomain.includes('coursera')) return 'C';
      if (mainDomain.includes('progate')) return 'P';
      if (mainDomain.includes('udemy')) return 'U';
      if (mainDomain.includes('edx')) return 'E';
      if (mainDomain.includes('linkedin')) return 'L';
      if (mainDomain.includes('google')) return 'G';
      if (mainDomain.includes('microsoft')) return 'M';
      if (mainDomain.includes('aws')) return 'A';
      if (mainDomain.includes('ibm')) return 'I';
      
      // Default to first letter of domain
      return mainDomain.charAt(0).toUpperCase();
    } catch (error) {
      return 'C';
    }
  }

  // Helper method to handle favicon load success
  onFaviconLoad(event: any, credentialUrl: string, logoCircle: HTMLElement): void {
    // Extract color from favicon and update background
    this.extractColorFromFavicon(credentialUrl, (color: string) => {
      logoCircle.style.backgroundColor = color;
    });
  }

  // Helper method to handle favicon load error
  onFaviconError(event: any, credentialUrl: string): void {
    // Hide the image and show fallback text
    event.target.style.display = 'none';
    const logoCircle = event.target.parentElement;
    const logoText = logoCircle.querySelector('.logo-text');
    if (logoText) {
      logoText.style.display = 'flex';
    }
  }

  // Helper method to download certificate
  downloadCertificate(mediaURL: string): void {
    if (!mediaURL) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Certificate file not available for download.'
      });
      return;
    }

    this.commonService.getFiles(mediaURL).subscribe({
      next: (res: Blob) => {
        // Create download link
        const url = URL.createObjectURL(res);
        const link = document.createElement('a');
        link.href = url;
        
        // Extract filename from mediaURL or use default name
        const fileName = mediaURL.split('/').pop() || 'certificate';
        link.download = fileName;
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Clean up
        URL.revokeObjectURL(url);
        
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: 'Certificate downloaded successfully!'
        });
      },
      error: (err: Error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to download certificate. Please try again.'
        });
      }
    });
  }

  // Helper method to format issue date
  formatIssueDate(issueDate: string): string {
    if (!issueDate) return '';
    
    try {
      const date = new Date(issueDate);
      const month = date.toLocaleDateString('en-US', { month: 'long' });
      const year = date.getFullYear();
      return `Issued ${month} ${year}`;
    } catch (error) {
      return '';
    }
  }

  // Skills Modal Methods
  openSkillsEditModal(): void {
    // Initialize form with current skills
    this.removekeySkillData(0); // Remove the default empty skill
    this.userSkills.forEach((skill: any) => {
      this.addKeySkill(skill);
    });
    this.showSkillsEditModal = true;
  }

  closeSkillsEditModal(): void {
    this.showSkillsEditModal = false;
    // Reset to initial skills state
    this.initializeDialogueFormGroups();
  }

  openSkillsAddModal(): void {
    // Reset form array to empty
    while (this.keySkillsFormArray.length > 0) {
      this.keySkillsFormArray.removeAt(0);
    }
    // Add one empty skill form
    this.addKeySkill();
    this.showSkillsAddModal = true;
  }

  closeSkillsAddModal(): void {
    this.showSkillsAddModal = false;
    // Reset form
    this.initializeDialogueFormGroups();
  }

  // Handle skill change for dynamic skill addition
  onSkillChangeInModal(event: any, index: number): void {
    if (event && event.isNew) {
      // Handle new skill creation
      this.handleNewSkillCreationInModal(event.label, index);
    } else if (event && event.skillID) {
      // Handle existing skill selection
      const formArray = this.keySkillsFormArray;
      if (formArray && formArray.at(index)) {
        const skillControl = formArray.at(index);
        skillControl.get('skillID')?.setValue(event.skillID);
      }
    }
  }

  // Handle new skill creation in modal
  private handleNewSkillCreationInModal(skillName: string, index: number): void {
    const search = skillName.trim();
    
    if (!search) {
      return;
    }
    
    // Check if skill already exists in master data
    const alreadyExists = this.masterData?.skills?.some(
      (s: ISkill) => s.skillName?.toLowerCase() === search.toLowerCase()
    );
    
    // Check if skill already exists in form array to prevent duplicates
    const alreadyInFormArray = this.keySkillsFormArray.controls.some((control, i) => {
      if (i === index) return false; // Skip current index
      const skillID = control.get('skillID')?.value;
      if (skillID) {
        const skill = this.masterData?.skills?.find((s: ISkill) => s.skillID === skillID);
        return skill?.skillName?.toLowerCase() === search.toLowerCase();
      }
      return false;
    });
    
    if (alreadyInFormArray) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Duplicate Skill',
        detail: `Skill "${search}" is already added. Please select a different skill.`,
        life: 3000
      });
      return;
    }
    
    if (!alreadyExists) {
      // Show loading indicator
      this.isAddingNewSkill = true;
      
      // Add the new skill via API
      this.newSkillUtilService.addNewSkill(search, index, this.keySkillsFormArray, this.loginData)
        .then(() => {
          this.isAddingNewSkill = false;
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: `Skill "${search}" has been added successfully.`,
            life: 3000
          });
        })
        .catch(() => {
          this.isAddingNewSkill = false;
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add skill.',
            life: 3000
          });
        });
    } else {
      // Skill already exists, just select it
      const existingSkill = this.masterData?.skills?.find(
        (s: ISkill) => s.skillName?.toLowerCase() === search.toLowerCase()
      );
      
      if (existingSkill) {
        const skillControl = this.keySkillsFormArray.at(index);
        if (skillControl) {
          skillControl.get('skillID')?.setValue(existingSkill.skillID);
        }
      }
    }
  }

  // Save skills from edit modal
  saveSkillsFromEditModal(): void {
    if (this.keySkillsFormGroup.valid) {
      this.saveData('skills');
      this.closeSkillsEditModal();
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields for skills.',
        life: 3000
      });
    }
  }

  // Save skills from add modal
  saveSkillsFromAddModal(): void {
    if (this.keySkillsFormGroup.valid) {
      this.saveData('skills');
      this.closeSkillsAddModal();
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields for skills.',
        life: 3000
      });
    }
  }


  // Helper method to get skill form control
  getSkillFormControl(data: AbstractControl, controlName: string): FormControl {
    const control = data.get(controlName);
    return control as FormControl;
  }

  getSkillTooltip(index: number): string {
    const control = this.keySkillsFormArray?.at(index);
    if (!control) {
      return '';
    }

    const skillId = control.get('skillID')?.value;
    if (!skillId) {
      return '';
    }

    const masterSkill = this.masterData?.skills?.find((skill: ISkill) => skill.skillID === skillId);
    if (masterSkill?.skillName) {
      return masterSkill.skillName;
    }

    const userSkill = this.userSkills?.find((skill: any) => skill?.skillID === skillId);
    return userSkill?.skillName ?? '';
  }

  // Helper method to get display experience for skills
  getDisplayExperience(skill: any): string {
    const years = skill.yearsOfExperience || 0;
    const months = skill.monthsOfExperience || 0;
    
    if (years === 0 && months === 0) {
      return '0y';
    }
    
    let result = '';
    if (years > 0) {
      result += `${years}y`;
    }
    if (months > 0) {
      result += result ? ` ${months}m` : `${months}m`;
    }
    
    return result;
  }

}



