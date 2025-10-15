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
  activeSection: string = 'Basic details';
  modalType: any = null;
  modalFunctionality: any = null;
  user!: UserData;
  userDetails!: any;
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
  showBasicDetailsModal = false;
  showCertificateModal = false;
  private isAddingSkill = false;
  loginData: any;
  languages: any[] = [];
  industry: any[] = [];
  formattedCity: any[] = [];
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
  todayDate = new Date();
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

  activity: any[] = [
    { name: 'Singing', value: 'Singing' },
    { name: 'Dancing', value: 'Dancing' },
    { name: 'Reading', value: 'Reading' },
    { name: 'Football', value: 'Football' },
  ];

  permitType: any[] = [
    { name: 'Work Permit', value: 'Work Permit' },
    { name: 'Permanent Residency', value: 'Permanent Residency' },
  ];

  candidateFormGroup: any;
  professionalDetailsFormGroup: any;
  isTelValid = false;
  states?: IState[] = [];
  cities?: ICity[] = [];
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
          console.log('Verification status retrieved successfully');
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
      this.languages = this.masterData.languages;
      this.industry = masterData.industries;
      this.masterData?.cities?.forEach((cityData: any) => {
        let stateTemp: any = this.masterData.states.filter((stateData: any) =>
          stateData.stateID === cityData.stateID
        );
        let counterTemp: any = this.masterData.countries.filter((countryData: any) =>
          countryData.countryID === stateTemp[0]?.countryID
        );

        this.formattedCity.push({
          name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`,
          id: cityData.cityID,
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
        this.userQualifications = candidatePayload.data.userQualifications;
        this.initializeDialogueFormGroups();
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

  onScroll(event: any) {
    const scrollTop = event.target.scrollTop;
    const sections = [
      { id: 'basic-details', title: 'Basic details' },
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
    console.log('Scrolling to section:', sectionId);
    
    // Add a small delay to ensure DOM elements are rendered
    setTimeout(() => {
      const element = document.getElementById(sectionId);
      const container = document.querySelector('.scrollable-content');
      
      console.log('Element found:', element);
      console.log('Container found:', container);
      
      if (element && container) {
        const containerRect = container.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        const scrollTop = container.scrollTop + (elementRect.top - containerRect.top) - 20; // 20px offset
        
        console.log('Scrolling to position:', scrollTop);
        
        container.scrollTo({
          top: scrollTop,
          behavior: 'smooth'
        });
      } else {
        console.log('Element or container not found');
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
        { nonNullable: true, validators: [Validators.required] }
      ),
      cityID: new FormControl(
        this.userDetails?.cityID ? this.userDetails?.cityID : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      stateID: new FormControl(
        this.userDetails?.stateID ? this.userDetails?.stateID : '',
        { nonNullable: true, validators: [Validators.required] }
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
      email: new FormControl(
        this.userDetails?.email
          ? this.userDetails?.email
          : this.loginData?.user?.email,
        { nonNullable: true, validators: [Validators.required] }
      ),
      countryID: new FormControl(
        this.userDetails?.countryID
          ? this.userDetails?.countryID
          : this.loginData?.user.countryID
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
        this.userDetails?.overallExperience
          ? this.userDetails?.overallExperience
          : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      openToWork: new FormControl(this.userDetails?.openToWork ? this.userDetails?.openToWork : true),
    });

    if (this.candidateFormGroup.value.isFresher) {
      this.candidateFormGroup.get('overallExperience').clearValidators();
    } else {
      this.candidateFormGroup.get('overallExperience').setValidators([Validators.required]);
    }

    this.setStates(this.candidateFormGroup.value.countryID);

    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === this.candidateFormGroup.value.stateID)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));

    mobileisd = this.user.mobile.split('-')[0];
    this.candidateFormGroup.patchValue({ phoneISDCode: mobileisd });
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
        this.userDetails?.gender ? this.userDetails?.gender : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      dateOfBirth: new FormControl(
        this.userDetails?.dateOfBirth
          ? new Date(this.userDetails?.dateOfBirth)
          : '',
        { nonNullable: true, validators: [Validators.required] }
      ),
      language: new FormControl(
        this.userDetails?.language ? this.userDetails?.language.split(',') : [],
        { nonNullable: true, validators: [Validators.required] }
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
  }

  setStates(countryId: any): void {
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) {
      this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
    }
  }

  onCountryChange(): void {
    const controls = this.candidateFormGroup.controls;

    // Clear postal code and city when country changes
    controls.postalCode.setValue('');
    controls.postalCode.markAsPristine();
    controls.postalCode.markAsUntouched();
    controls.postalCode.updateValueAndValidity();

    controls.cityID.setValue(null);
    this.cities = [];

    const countryId = controls['countryID'].value;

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
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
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
      cityIDs: new FormControl(data?.cityIDs ? data?.cityIDs : '', {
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
        this.candidateService
          .postCandidatejobpreference(
            this.jobPreferanceFormGroup.value.jobPreferanceData[0]
          )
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
        this.candidateService
          .putCandidatejobpreference(updateObject[0])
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

  updateBasicDetails() {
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

    const formObject = {
      ...this.candidateFormGroup.value,
      ...this.professionalDetailsFormGroup.value,
      mobile: `+${this.selectedCountry}-${this.candidateFormGroup.value.mobile}`,
      language: this.professionalDetailsFormGroup.value.language?.toString(),
    };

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
        this.showBasicUpdateData = false;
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
            this.candidateFormGroup
              .get('countryID')
              ?.setValue(selectedCountry[0]?.countryID);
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
            message: 'If your ID is verified, you will be added to the preferred list of all companies and receive priority consideration. To proceed with ID Verification, a fee of $5 will be charged. Do you want to proceed?',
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
    this.showCertificateModal = true;
  }

  closeCertificateModal(): void {
    this.showCertificateModal = false;
  }

  onCertificateSubmitted(certificateData: any): void {
    this.spinnerService.showLoading();
    
    // Create FormData for file upload
    const formData = new FormData();
    formData.append('name', certificateData.name);
    formData.append('issuingOrganization', certificateData.issuingOrganization);
    formData.append('profileId', certificateData.profileId);
    formData.append('userId', certificateData.userId);
    
    if (certificateData.issueDate) {
      formData.append('issueDate', certificateData.issueDate);
    }
    if (certificateData.expirationDate) {
      formData.append('expirationDate', certificateData.expirationDate);
    }
    if (certificateData.credentialId) {
      formData.append('credentialId', certificateData.credentialId);
    }
    if (certificateData.credentialUrl) {
      formData.append('credentialUrl', certificateData.credentialUrl);
    }
    if (certificateData.media) {
      formData.append('media', certificateData.media);
    }

    this.commonService.getUserCreateCertificate(formData).subscribe({
      next: (response: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Certificate added successfully!'
        });
        this.loadUserCertificates();
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to add certificate. Please try again.'
        });
      }
    });
  }

  loadUserCertificates(): void {
    if (this.loginData?.user?.userID) {
      this.candidateService.getUserCertificates(this.loginData.user.userID).subscribe({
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
        this.candidateService.deleteCertificate(certificateId).subscribe({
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

}
