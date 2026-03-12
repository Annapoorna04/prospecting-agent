import { Component, ElementRef, EventEmitter, HostListener, Inject, OnInit, Output, PLATFORM_ID, ViewChild, ChangeDetectorRef } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../../core/store/core.state';
import { ActivatedRoute, Router } from '@angular/router';
import { JobPostService } from '../job-post.service';
import {
  ICompanyBenefit,
  IJobPostInterviewDetails,
  IJobPostLocationControls,
  IJobPostQualificationControls,
  IJobPostSkill,
  IJoiningPeriod,
  IPayscalePeriod,
} from '../models/job-post.model';
import {
  forkJoin,
  map,
  take,
  switchMap,
  takeUntil,
  Subject,
  tap,
  lastValueFrom,
  Subscription,
  debounceTime,
} from 'rxjs';
import {
  ICity,
  IMasterData,
  IQualification,
  ISpecialization,
  IState,
} from '../../../../shared/models/master-data.model';
import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { EditJobModalTypes } from '../constants/job-post-constants';
import { MessageService } from 'primeng/api';
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import {
  ICompany,
  getDefaultCompany,
} from '../../../../core/interfaces/company';
import { UserService } from '../../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';
import { CompanyService } from '../../services/company.service';
import {
  ICatagories,
  IInterviewTypes,
  IInterviewingRole,
  IInterviewingType,
  IJobPostInterviewDetailsControls,
  IWorkplace,
} from '../models/post-job.model';
import { PostJobService } from '../post-job.service';
import { DomSanitizer } from '@angular/platform-browser';
import { ICompanyUser } from '../../models/company.model';
import { RemoteLocationId } from '../job-post-constants';
import { json } from 'node:stream/consumers';
import { CommonService } from '../../../../shared/services/common.service';
import { NewSkillUtilService } from '../../../../shared/new-skill-util.service';
import { IClientConfiguration } from '../../models/company.model';
import { CurrencyCode } from '../enums/job-masters-enum';
import { ALLOWED_COUNTRIES, COUNTRY_NAME_TO_ID_MAP } from '../../../../shared/constants/shared.constants';
@Component({
  selector: 'hb-edit-jobs',
  templateUrl: './edit-jobs.component.html',
  styleUrls: ['./edit-jobs.component.scss']
})
export class EditJobsComponent implements OnInit {
  private destroy$: Subject<void> = new Subject<void>();
  html: string = '';
  workPlaceTypes: IWorkplace[] = [];
  selectedWorkPlaceType: any;
  companyUsers: ICompanyUser[] = [];
  reorderedCompanyUsers: ICompanyUser[] = [];
  availableWatchers: ICompanyUser[] = [];
  selectedWatcherIDs: number[] = [];
  showAllWatchers: boolean = false;
  selectedPOCIDs: number[] = [];
  showAllPOCs: boolean = false;
  remoteLocationId = RemoteLocationId;
  jobPostFormGroup = new FormGroup({
    industry: new FormControl(0, []),
    jobTitle: new FormControl('', []),
    jobType: new FormControl(0, []),
    compensationMin: new FormControl(0, []),
    compensationMax: new FormControl(0, []),
    interviewRound: new FormControl(0, []),
    payScalePeriod: new FormControl(0, []),
    joiningPeriod: new FormControl(0, []),
    jobDescription: new FormControl('', []),
    workPlace: new FormControl(0, []),
    pointOfContact: new FormControl(0, []),
    departmentID: new FormControl(0, []),
    expiryDate: new FormControl<Date | null>(null, []),
    requirement: new FormControl(0, []),
    requiredSkills: new FormControl(0, []),
    requiredExperience: new FormControl(0, []),
    desiredExperience: new FormControl(0, []),
    requiredExperienceMonths: new FormControl(0, []),
    desiredExperienceMonths: new FormControl(0, []),
    desiredSkills: new FormControl(0, []),
    jobBenefits: new FormControl([], []),
    aboutCompany: new FormControl('', []),
    status: new FormControl('', []),
    POCIDs: new FormControl<Array<number> | null>(null),
    IsVerifiedCandidate: new FormControl(false),
    IsVerifiedExternalInterviewer: new FormControl(false),
    watcherIDs: new FormControl<Array<number>>([], []),
  });
  qualificationFormGroup = new FormGroup({
    qualification: new FormControl(0, []),
    specialization: new FormControl(0, []),
  });
  companyBenefitFormGroup = new FormGroup({
    benefitName: new FormControl('', []),
    description: new FormControl('', []),
    benefitID: new FormControl(0),
  });
  isAutomatic: boolean = false;
  qualificationList: IQualification[] = [];
  specializationList: ISpecialization[] = [];
  mode: string = '';
  selectedIndex: number = 0;
  jobPostData!: any;
  clonedjobDetails: any;
  clonedjobDetailsUpdatingForPayload: any;
  clonedHeaderParts: any;
  latestValueofParticularSection: any;
  updatedHeaderParts: any;
  clonedBasicDetailParts: any;
  placeholderRequired: string = 'Select Skill';
  placeholderDesired: string = 'Select Skill';
  updatedBasicDetailParts: any;
  jobPostInterviewFormGroup!: FormGroup<IJobPostInterviewDetailsControls>;
  @ViewChild('requiredDropdown', { read: ElementRef }) requiredDropdownRef!: ElementRef;
  @ViewChild('desiredDropdown', { read: ElementRef }) desiredDropdownRef!: ElementRef;
  dropdownOpen = true;
  searchTerm: string = '';
  searchTermDesired: string = '';
  noSkillFoundRequired = false;
  noSkillFoundDesired = false;
  showRateMessage = false;
  @Output() onFilter = new EventEmitter<any>();
  masterMapData: any = {};
  masterData!: IMasterData;
  loginData: any;
  testDate: Date | null = null;
  payScalePeriods: IPayscalePeriod[] = [
    { payscaleType: 'Daily', payscaleCode: 1 },
    { payscaleType: 'Hourly', payscaleCode: 2 },
    { payscaleType: 'Weekly', payscaleCode: 3 },
    { payscaleType: 'Monthly', payscaleCode: 4 },
    { payscaleType: 'Annually', payscaleCode: 5 },
  ];
  jobStatus: string = '';
  validationErrors: { [key: string]: boolean } = {};
  fieldErrorMessages: { [key: string]: string } = {};
  joiningPeriods: IJoiningPeriod[] = [
    { joiningType: 'Immediate', joiningCode: 1 },
    { joiningType: '15 days', joiningCode: 2 },
    { joiningType: '1 Month', joiningCode: 3 },
    { joiningType: '2 Month', joiningCode: 4 },
    { joiningType: '3 Month', joiningCode: 5 },
  ];
  byPassSkillSet: boolean = false;
  relatedSkillMode: 'automatic' | 'manual' = 'manual';
  botQuestionMode: 'automatic' | 'manual' = 'manual';
  botAutoLevel: any = null;
  botDifficultyLevelsOptions: any[] = [];
  requiredSkills: any[] = [];
  desiredSkills: any[] = [];
  duplicateSkillErrors: { [key: string]: boolean } = {};
  duplicateSkillMessages: { [key: string]: string } = {};
  jobDataMap: { [key: string]: { [key: number]: string } } = {
    payScalePeriodsMap: {
      1: 'Daily',
      2: 'Hourly',
      3: 'Weekly',
      4: 'Monthly',
      5: 'Annually',
    },
    joiningPeriodsMap: {
      1: 'Immediate',
      2: '15 days',
      3: '1 month',
      4: '2 month',
      5: '3 month',
    },
  };
  editSections = EditJobModalTypes;
  statusList = [
    {
      name: 'Onhold',
      code: 'ONHOLD',
    },
    {
      name: 'Close',
      code: 'CLOSED',
    },
    {
      name: 'Open',
      code: 'ACTIVE',
    },
  ];
  countRound: number = 0;
  isEditing: boolean = false;
  locationControls!: IJobPostLocationControls;
  qualificationControls!: IJobPostQualificationControls;
  qualifications: IJobPostQualificationControls[] = [];
  skillOptions: any = [];
  skillSearchTexts: { [key: string]: string } = {};
  skillSearchResults: { [key: string]: any[] } = {};
  initialSkillsLoaded: boolean = false;
  filteredSkillsDesired: any = [];
  filteredSkillsRequired: any = [];
  jobPostID = 0;
  checkurl: string = '';
  showBasicDetailsModal: boolean = false;
  showHeaderModal: boolean = false;
  showQualificationModal: boolean = false;
  showLocationsModal = false;
  showReqSkillsModal: boolean = false;
  showDesSkillsModal: boolean = false;
  showSkillsModal: boolean = false;
  showBenefitsModal: boolean = false;
  companyLocations: any[] = [];
  formattedCity: any[] = [];
  showAllCities = false;
  companyBenefits: {
    benefitID: number | null;
    benefitName: string | null;
    description: string | null;
  }[] = [];
  interviewModelDisplay: boolean = false;
  interviewerRateModelDisplay: boolean = false;
  interviewerRateResp: any;
  ExternalInterviewer: boolean = false;
  states?: IState[] = [];
  cities?: ICity[] = [];
  showExternalInterviewersDialog: boolean = false;
  allExternalInterviewers: any[] = [];
  filteredInterviewers: any[] = [];
  selectedInterviewers: any[] = [];
  selectedInternalInterviewers: ICompanyUser[] = [];
  selectedLocationFilters: any[] = [];
  selectedSkillFilters: any[] = [];
  selectedRatingFilter: number | null = null;
  selectedExperienceFilter: string | null = null;
  interviewerNameSearchTerm: string = '';
  currentPage: number = 1;
  pageSize: number = 10;
  totalInterviewers: number = 0;
  paginatedInterviewers: any[] = [];
  ratingFilters = [
    { label: 'Select Rating', value: null },
    { label: '5 star', value: 5 },
    { label: '4 star and above', value: 4 },
    { label: '3 star and above', value: 3 },
    { label: '2 star and above', value: 2 },
    { label: '1 star and above', value: 1 },
  ];
  experienceFilters = [
    { label: 'Select Exp.', value: null },
    { label: '0-2 years', value: '0-2' },
    { label: '3-5 years', value: '3-5' },
    { label: '6-10 years', value: '6-10' },
    { label: '10+ years', value: '10+' },
    { label: '15+ years', value: '15+' },
    { label: '20+ years', value: '20+' },
  ];
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, []),
    stateID: new FormControl(0, []),
    cityID: new FormControl(0, []),
    streetAddress: new FormControl('', [Validators.required]),
    zipCode: new FormControl('', [
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
  });
  jobPostInterviewModel: IJobPostInterviewDetails[] = [];
  interviewRoundsLength: number = this.jobPostInterviewModel.length;
  currencyCodeMap: Record<string, CurrencyCode> = {
    [CurrencyCode.USD]: CurrencyCode.USD,
    [CurrencyCode.INR]: CurrencyCode.INR,
    [CurrencyCode.AED]: CurrencyCode.AED,
    '1': CurrencyCode.USD,
    '2': CurrencyCode.INR,
    '3': CurrencyCode.AED,
    usd: CurrencyCode.USD,
    inr: CurrencyCode.INR,
    aed: CurrencyCode.AED,
  };
  readonly CurrencyCode = CurrencyCode;
  locationDisplay: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  selectedCompanyBenefits: ICompanyBenefit[] = [];
  benefits: ICompanyBenefit[] = [];
  currentUpdateData!: any;
  requiredListSkills: any[] = [];
  desiredListSKills: any[] = [];
  selectedCategoryToBeDeleted: string = '';
  selectedDataToBeDeleted: any;
  deleteJobModal: boolean = false;
  selectedDataHeaderForConfirmation: string = '';
  countryId: number = 0;
  filter: boolean = false;
  currentCompany: ICompany | null = getDefaultCompany();
  companyyID: number | null = 0;
  companyyCode: string | null | undefined;
  gridColumns: any = [];
  gridActions: any = [];
  jobInterviewRounds: any[] = [];
  clonedJobInterviewRounds: any = [];
  pureCloneJobInterviewRounds: any = [];
  editCount: number = 0;
  isNotUpdating: boolean = true;
  interviewTypes: IInterviewTypes[] = [];
  interviewingTypes: IInterviewingType[] = [];
  interviewingRoles: IInterviewingRole[] = [];
  categories: ICatagories[] = [];
  jobPostPOCDTOs: { pocId: number; userId: number; fullName: string; email: string }[] = [];
  pocIdPayload: number[] | null = [];
  jobBenfitIDMappingWithBenefitId: Record<string, any> = {};
  interviewIndexSetForEditing: number = 0;
  /** For telephonic round edit: list of { question, answer, timePerQuestion, showAnswerField } (from TelephonicQuestions / telephonicInterviewQuestions). */
  telephonicQuestionsEdit: { question: string; answer: string; timePerQuestion?: number | null; showAnswerField?: boolean }[] = [];
  particularDataForCheckingChange: any = {};
  quillValue: any = '';
  quillConfig = {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline', 'strike'],
        ['blockquote', 'code-block'],
        [{ header: [1, 2, 3, 4] }],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ script: 'sub' }, { script: 'super' }],
        [{ indent: '-1' }, { indent: '+1' }],
        [{ direction: 'rtl' }],
        [{ size: ['small', false, 'large', 'huge'] }],
        [{ color: [] }, { background: [] }],
        [{ font: [] }],
        [{ align: [] }],
        ['clean'],
        ['link'],
        ['image'],
      ],
    },
  };
  DifficultyLevels = [
    { label: 'Beginner', value: 'Easy' },
    { label: 'Intermediate', value: 'Medium' },
    { label: 'Expert', value: 'Hard' }
  ];
  images = {
    nodata: `/assets/app-images/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };
  botInterview: any = {
    beginnerWeightage: 0,
    intermediateWeightage: 0,
    expertWeightage: 0,
    beginnerTimeDuration: 0,
    intermediateTimeDuration: 0,
    expertTimeDuration: 0,
  };
  currentDate: Date = new Date()
  requiredExperienceMonths: number = 0;
  desiredExperienceMonths: number = 0;
  IsVerifiedCandidate: boolean = false;
  IsVerifiedExternalInterviewer: boolean = false;
  skillName: any;
  showDifficultyLevel: boolean = false;
  showEvaluationCriteria = true;
  isDescriptionExpanded: boolean = false;
  readonly MAX_DESCRIPTION_LENGTH: number = 400;
  clientConfigurations: IClientConfiguration[] = [];
  difficultyLevelPassPercentages: { [key: string]: number } = {};
  isLoadingConfigurations = false;
  constructor(
    private sanitizer: DomSanitizer,
    private store: Store<IAppState>,
    private activatedRoute: ActivatedRoute,
    private jobPostService: JobPostService,
    private PostJobService: PostJobService,
    private postJobService: PostJobService,
    private toastService: MessageService,
    private router: Router,
    private newSkillUtilService: NewSkillUtilService,
    private companyService: CompanyService,
    private commonService: CommonService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
      this.companyyID = this.loginData.companyID;
      this.companyyCode = this.loginData.companyCode;
      this.fetchCompanyUsers(this.companyyID);
      if (this.companyyID) {
        this.fetchClientConfigurations(this.companyyID);
      }
    }
    this.jobPostInterviewFormGroup =
      this.postJobService.getJobPostInterviewDetailsFormGroup();
    if (!this.jobPostInterviewFormGroup.get('relevantSkillsForRound')) {
      (this.jobPostInterviewFormGroup as any).addControl('relevantSkillsForRound', new FormArray([]));
    }
    if (this.relevantSkillsForRoundArray.length === 0) {
      this.addRelevantSkillRow();
    }
  }
  idEditLoadedFirst = false;
  ngOnInit() {
    this.obs = this.locationFormGroup.controls['streetAddress'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        if (this.isEditing && this.idEditLoadedFirst) {
          this.idEditLoadedFirst = false;
          return;
        }
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false;
          return;
        }
        let temp = data;
        this.serachLocations(temp);
      });
    const urlSegments = this.activatedRoute.snapshot.url;
    this.checkurl = urlSegments?.length > 1 ? urlSegments[1].path : '';
    if (this.jobPostData && Object.keys(this.jobPostData).length > 0) {
      this.loadingService.hideLoading();
      return;
    }
    this.loadingService.showLoading();
    this.activatedRoute.params
      .pipe(
        switchMap((params) => {
          this.jobPostID = +params['jobpost_id'];
          return forkJoin({
            jobPosts: this.jobPostService.getJobPostByJobPostId(this.jobPostID),
            masterData: this.store.pipe(select(selectMasterData), take(1)),
            companyData: this.store.pipe(select(selectCurrentCompany), take(1)),
          }).pipe(
            map((resp) => {
              this.jobPostData = resp?.jobPosts?.data || [];
              this.jobStatus = this.jobPostData.status;
              this.masterData = resp?.masterData;
              this.formattedCity = [];
              this.masterData?.cities?.forEach((cityData: any) => {
                let stateTemp: any = this.masterData.states.filter((stateData: any) => stateData.stateID == cityData.stateID);
                let counterTemp: any = this.countries.filter((countryData: any) => countryData.countryID == stateTemp[0].countryID);
                this.formattedCity.push({
                  name: `${cityData.cityName}-${stateTemp[0].stateName}-${counterTemp[0].countryName}`,
                  id: cityData.cityID,
                  city: cityData.cityName
                });
              });
              this.jobPostData.jobPostBenefits.map((benefitData: any) => {
                this.jobBenfitIDMappingWithBenefitId[
                  benefitData.companyBenefit.benefitID
                ] = benefitData.jobPostBenefitID;
              });
              this.jobPostData.jobPostQualifications =
                this.jobPostData.jobPostQualifications.map(
                  (jqualification: any) => {
                    return {
                      ...jqualification,
                      modifiedBy: this.loginData.email,
                      modifiedDate: new Date(),
                      isActive: true,
                      isDeleted: false,
                    };
                  }
                );
              this.bindMasterDataToMap(
                this.masterData.interviewTypes,
                'interviewTypes',
                'interviewTypeID',
                'interviewTypeName'
              );
              this.bindMasterDataToMap(
                this.masterData.interviewerDesignations,
                'interviewerDesignations',
                'interviewerDesignationID',
                'interviewerDesignationName'
              );
              this.fetchBenefits(this.companyyID);
              this.currentCompany = resp?.companyData;
              this.jobPostInterviewModel =
                this.jobPostData?.jobPostInterviewDetails || [];
              this.jobInterviewRounds =
                this.jobPostData?.jobPostInterviewDetails || [];
              if (this.jobPostInterviewModel && Array.isArray(this.jobPostInterviewModel)) {
                this.jobPostInterviewModel.forEach((round: any) => {
                  if (round.internalInterviewerIds !== undefined && round.internalInterviewerIds !== null) {
                    if (Array.isArray(round.internalInterviewerIds)) {
                      round.internalInterviewerIds = round.internalInterviewerIds.map((id: any) => {
                        if (typeof id === 'object' && id !== null && id.userID !== undefined) {
                          return id.userID;
                        }
                        return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
                      }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
                    } else if (typeof round.internalInterviewerIds === 'object' && round.internalInterviewerIds !== null) {
                      const userId = (round.internalInterviewerIds as { userID?: number }).userID;
                      round.internalInterviewerIds = userId !== undefined && userId !== null ? [userId] : [];
                    } else {
                      const userId = typeof round.internalInterviewerIds === 'number'
                        ? round.internalInterviewerIds
                        : (typeof round.internalInterviewerIds === 'string' ? parseInt(round.internalInterviewerIds, 10) : null);
                      round.internalInterviewerIds = userId !== null && !isNaN(userId) ? [userId] : [];
                    }
                  } else {
                    round.internalInterviewerIds = [];
                  }
                  if (round.interviewType === 5) {
                    const questionsArray = round.telephonicQuestions ?? round.TelephonicQuestions ?? (round.telephonicInterviewQuestions && Array.isArray(round.telephonicInterviewQuestions) ? round.telephonicInterviewQuestions : null);
                    if (questionsArray && Array.isArray(questionsArray) && questionsArray.length > 0) {
                      const first = questionsArray[0];
                      if (typeof first === 'string' && first.trim()) {
                        try {
                          const parsed = JSON.parse(first);
                          round.welcomeInterviewMessage = parsed?.welcomeInterviewMessage ?? parsed?.WelcomeInterviewMessage ?? round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
                        } catch {
                          round.welcomeInterviewMessage = round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
                        }
                      } else if (first && typeof first === 'object') {
                        round.welcomeInterviewMessage = (first as any).welcomeInterviewMessage ?? (first as any).WelcomeInterviewMessage ?? round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
                      } else {
                        round.welcomeInterviewMessage = round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
                      }
                    } else {
                      round.welcomeInterviewMessage = round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
                    }
                  }
                });
              }
              this.loadExternalInterviewersForRounds();
              if (this.jobPostData?.jobPostSkills?.length) {
                let skillSet = this.jobPostData?.jobPostSkills.map(
                  (skill: any) => {
                    skill.experience = this.applyMonthsToYearAndMonths(skill.yearsOfExperience);
                    skill.candRelExperience = this.applyMonthsToYearAndMonths(skill.yearsOfExperience);
                    return skill;
                  }
                );
                skillSet.forEach((skillSet: any) => {
                  this.addInterviewRoundArray(
                    skillSet,
                    skillSet.isRequired ? 'required' : ''
                  );
                });
              }
              this.ensureSkillsLoaded(this.jobPostData?.jobPostSkills || []);
              this.requiredListSkills = this.jobPostData?.jobPostSkills
                ?.filter((data: IJobPostSkill) => data?.isRequired === true)
                .map((skill: any) => ({
                  ...skill,
                  skillName: skill.skill?.skillName || skill.skillName || ''
                })) || [];
              this.desiredListSKills = this.jobPostData?.jobPostSkills
                ?.filter((data: IJobPostSkill) => data?.isRequired === false)
                .map((skill: any) => ({
                  ...skill,
                  skillName: skill.skill?.skillName || skill.skillName || ''
                })) || [];
              this.jobInterviewRounds.forEach((jobInterviewRounds: any) => {
                jobInterviewRounds.jobPostInterviewDetailID =
                  jobInterviewRounds?.jobPostInterviewDetailID ?? 0;
                jobInterviewRounds.jobPostID =
                  jobInterviewRounds?.jobPostID ?? this.jobPostID;
                if (jobInterviewRounds.internalInterviewerIds !== undefined && jobInterviewRounds.internalInterviewerIds !== null) {
                  if (Array.isArray(jobInterviewRounds.internalInterviewerIds)) {
                    jobInterviewRounds.internalInterviewerIds = jobInterviewRounds.internalInterviewerIds.map((id: any) => {
                      if (typeof id === 'object' && id !== null && id.userID !== undefined) {
                        return id.userID;
                      }
                      return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
                    }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
                  } else if (typeof jobInterviewRounds.internalInterviewerIds === 'object' && jobInterviewRounds.internalInterviewerIds !== null) {
                    const userId = (jobInterviewRounds.internalInterviewerIds as { userID?: number }).userID;
                    jobInterviewRounds.internalInterviewerIds = userId !== undefined && userId !== null ? [userId] : [];
                  } else {
                    const userId = typeof jobInterviewRounds.internalInterviewerIds === 'number'
                      ? jobInterviewRounds.internalInterviewerIds
                      : (typeof jobInterviewRounds.internalInterviewerIds === 'string' ? parseInt(jobInterviewRounds.internalInterviewerIds, 10) : null);
                    jobInterviewRounds.internalInterviewerIds = userId !== null && !isNaN(userId) ? [userId] : [];
                  }
                } else {
                  jobInterviewRounds.internalInterviewerIds = [];
                }
                if (jobInterviewRounds.interviewType == 1) {
                  jobInterviewRounds.jobPostInterviewRoundSkillDetails = []
                } else if (jobInterviewRounds.interviewType == 5) {
                  jobInterviewRounds.jobPostInterviewRoundSkillDetails = jobInterviewRounds.jobPostInterviewRoundSkillDetails || [];
                  jobInterviewRounds.jobPostBotInterviewRoundSkillDetails = [];
                  const questionsList = jobInterviewRounds.telephonicQuestions ?? jobInterviewRounds.TelephonicQuestions;
                  if (questionsList && Array.isArray(questionsList) && !jobInterviewRounds.telephonicInterviewQuestions) {
                    jobInterviewRounds.telephonicInterviewQuestions = questionsList.map((q: string) => {
                      if (typeof q !== 'string' || !q.trim()) return { questionID: null, question: '', answer: '', isDefault: false, timePerQuestion: null };
                      try {
                        const parsed = JSON.parse(q);
                        const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
                        return {
                          questionID: parsed.questionID ?? null,
                          question: (parsed.question ?? '').trim(),
                          answer: (parsed.answer ?? '').trim(),
                          isDefault: parsed.isDefault ?? false,
                          timePerQuestion: tp != null ? Number(tp) : null
                        };
                      } catch {
                        return { questionID: null, question: q.trim(), answer: '', isDefault: false, timePerQuestion: null };
                      }
                    });
                  }
                } else {
                  jobInterviewRounds.jobPostBotInterviewRoundSkillDetails = []
                }
                jobInterviewRounds['interviewRoundSkills'] =
                  jobInterviewRounds.jobPostInterviewRoundSkillDetails ?? [];
                jobInterviewRounds.Mandatory =
                  jobInterviewRounds.interviewRoundSkills.map(
                    (val: any) => val.isMandatory
                  );
                jobInterviewRounds.interviewerRelevantExperience =
                  jobInterviewRounds.interviewRoundSkills.map(
                    (val: any) =>
                      val.interviewerRelativeExperience
                  );
                jobInterviewRounds.skills =
                  jobInterviewRounds.interviewRoundSkills.map(
                    (val: any) => val.skillID
                  );
                jobInterviewRounds.interviewRoundSkills.forEach((val: any) => {
                  val.intRelExp = val.interviewerRelativeExperience;
                  val.candRelExperience = val.candidateRelativeExperience;
                });
                if (
                  jobInterviewRounds?.jobPostBotInterviewRoundSkillDetails
                    ?.length > 0
                ) {
                  jobInterviewRounds?.jobPostBotInterviewRoundSkillDetails.forEach(
                    (mappingData: any) => {
                      jobInterviewRounds.skills.push(mappingData.skillID);
                      let desInd: any = this.desiredListSKills.findIndex(
                        (x: any) => x.skillID === mappingData.skillID
                      );
                      let reqInd: any = this.requiredListSkills.findIndex(
                        (x: any) => x.skillID === mappingData.skillID
                      );
                      const matchedSkill = this.skillOptions.find(
                        (masterSkill: any) =>
                          masterSkill.skillID === mappingData.skillID
                      );
                      mappingData.checked = true;
                      mappingData.skillName = matchedSkill?.skillName;
                      if (desInd == -1 && reqInd == -1) {
                        jobInterviewRounds.Mandatory.push(false);
                        mappingData.isRequired = false;
                        jobInterviewRounds.interviewerRelevantExperience.push(
                          'null yrs'
                        );
                      } else if (desInd == -1) {
                        jobInterviewRounds.Mandatory.push(true);
                        jobInterviewRounds.interviewerRelevantExperience.push(
                          this.requiredListSkills[reqInd].experience
                        );
                        mappingData.isRequired = true;
                        mappingData.experience =
                          this.requiredListSkills[reqInd].experience;
                        mappingData.yearsOfExperience =
                          this.requiredListSkills[reqInd].experience;
                      } else if (reqInd == -1) {
                        jobInterviewRounds.Mandatory.push(false);
                        mappingData.isRequired = false;
                        mappingData.experience =
                          this.desiredListSKills[desInd].experience;
                        mappingData.yearsOfExperience =
                          this.desiredListSKills[desInd].experience;
                        jobInterviewRounds.interviewerRelevantExperience.push(
                          this.desiredListSKills[desInd].experience
                        );
                      }
                    }
                  );
                  let pairedArray =
                    jobInterviewRounds.interviewerRelevantExperience.map(
                      (exp: any, index: any) => ({
                        experience: exp,
                        skill: jobInterviewRounds.skills[index],
                        Mandatory: jobInterviewRounds.Mandatory[index],
                        jobPostBotInterviewRoundSkillDetails:
                          jobInterviewRounds
                            .jobPostBotInterviewRoundSkillDetails[index],
                      })
                    );
                  pairedArray.sort((a: any, b: any) => {
                    if (a.experience === 'null yrs') return 1;
                    if (b.experience === 'null yrs') return -1;
                    let aYears = parseInt(a.experience);
                    let bYears = parseInt(b.experience);
                    return aYears - bYears;
                  });
                  jobInterviewRounds.interviewerRelevantExperience =
                    pairedArray.map((item: any) => item.experience);
                  jobInterviewRounds.skills = pairedArray.map(
                    (item: any) => item.skill
                  );
                  jobInterviewRounds.Mandatory = pairedArray.map(
                    (item: any) => item.Mandatory
                  );
                  jobInterviewRounds.jobPostBotInterviewRoundSkillDetails =
                    pairedArray.map(
                      (item: any) => item.jobPostBotInterviewRoundSkillDetails
                    );
                }
              });
              this.pureCloneJobInterviewRounds = JSON.parse(
                JSON.stringify(this.jobPostInterviewModel)
              );
              this.clonedJobInterviewRounds = JSON.parse(
                JSON.stringify(this.jobInterviewRounds)
              );
              this.companyLocations = this.jobPostData?.jobPostLocations || [];
              this.companyBenefits = this.jobPostData?.jobPostBenefits?.map(
                (benefitData: any) => {
                  return {
                    ...benefitData.companyBenefit,
                    jobPostBenefitID: benefitData.jobPostBenefitID,
                    jobPostID: benefitData.jobPostID,
                    companyBenefitID: benefitData.companyBenefitID,
                  };
                }
              );
              this.qualificationList = resp?.masterData?.qualifications;
              this.jobPostData.jobPostBenefits =
                this.jobPostData?.jobPostBenefits?.map((dataBenefit: any) => {
                  return dataBenefit?.companyBenefit?.benefitID;
                });
              this.clonedjobDetails = JSON.parse(
                JSON.stringify(this.jobPostData)
              );
              this.clonedjobDetailsUpdatingForPayload = JSON.parse(
                JSON.stringify(this.jobPostData)
              );
              this.clonedjobDetails.jobPostSkills =
                this.clonedjobDetails.jobPostSkills.sort((a: any, b: any) => {
                  if (a.isRequired && !b.isRequired) {
                    return -1;
                  } else if (!a.isRequired && b.isRequired) {
                    return 1;
                  }
                  return a.jobSkillID - b.jobSkillID;
                });
              this.clonedjobDetailsUpdatingForPayload.jobPostSkills = [
                ...this.clonedjobDetails.jobPostSkills,
              ];
              this.clonedHeaderParts = JSON.parse(
                JSON.stringify(this.clonedjobDetails, [
                  'title',
                  'description',
                  'status',
                ])
              );
              this.updatedHeaderParts = JSON.parse(
                JSON.stringify(this.clonedHeaderParts)
              );
              this.latestValueofParticularSection = this.updatedHeaderParts;
              this.clonedBasicDetailParts = JSON.parse(
                JSON.stringify(this.clonedjobDetails, [
                  'industryID',
                  'jobTypeID',
                  'minPay',
                  'maxPay',
                  'rounds',
                  'payScalePeriod',
                  'joiningPeriod',
                  'aboutCompany',
                ])
              );
              this.updatedBasicDetailParts = JSON.parse(
                JSON.stringify(this.clonedBasicDetailParts)
              );
              this.bindMasterDataToMap(
                resp.masterData.countries,
                'countries',
                'countryID',
                'countryName'
              );
              this.bindMasterDataToMap(
                resp.masterData.cities,
                'cities',
                'cityID',
                'cityName'
              );
              this.bindMasterDataToMap(
                resp.masterData.states,
                'states',
                'stateID',
                'stateName'
              );
              this.bindMasterDataToMap(
                resp.masterData.industries,
                'industries',
                'industryID',
                'industryName'
              );
              this.bindMasterDataToMap(
                resp.masterData.jobTypes,
                'jobTypes',
                'jobTypeID',
                'jobTypeName'
              );
              this.bindMasterDataToMap(
                resp.masterData.qualifications,
                'qualifications',
                'qualificationID',
                'qualificationName'
              );
              this.bindMasterDataToMap(
                resp.masterData.specializations,
                'specializations',
                'specializationID',
                'specializationName'
              );
              this.bindMasterDataToMap(
                resp.masterData.departments,
                'departments',
                'departmentID',
                'departmentName'
              );
              this.bindMasterDataToMap(
                this.payScalePeriods,
                'payScaleperiods',
                'payscaleCode',
                'payscaleType'
              );
              this.loadInitialSkills();
              this.filteredSkillsDesired = [];
              this.filteredSkillsRequired = [];
              this.bindMasterDataToMap(
                resp.companyData?.benefits ?? [],
                'benefits',
                'benefitID',
                'benefitName'
              );
              this.bindMasterData();
              this.locationControls = this.jobPostService.getLocationControls(
                this.masterData.countries
              );
              this.qualificationControls =
                this.jobPostService.getQualificationControls(
                  this.masterData.qualifications
                );
              this.IsVerifiedCandidate = this.jobPostData.IsVerifiedCandidate;
              this.IsVerifiedExternalInterviewer = this.jobPostData.IsVerifiedExternalInterviewer;
              this.updateValidators();
            }),
            takeUntil(this.destroy$)
          );
        })
      )
      .subscribe({
        next: () => {
          this.setJobDataObtained();
          this.jobPostFormGroup.patchValue({
            jobBenefits: this.jobPostData?.jobPostBenefits,
          });
          this.updateFiterSkill();
          this.loadingService.hideLoading();
          this.resetBotArray();
        },
        error: (err) => {
          const errorMessage = this.userService.getErrorMassage();
          const result =
            errorMessage === 'undefined' ? 'occurred.' : errorMessage;
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Edit Jobs',
            severity: 'error',
            detail: `Error ${result}`,
          });
          this.loadingService.hideLoading();
        },
      });
    this.gridColumns = [
      {
        title: 'Round',
        field: 'round',
      },
      {
        title: 'Interview Type',
        field: 'interviewType',
      },
      {
        title: 'Interview Round Type',
        field: 'interviewingType',
      },
      {
        title: 'Interviewer Overall Experience',
        field: 'interviewerExperence',
      },
      {
        title: 'Max Canddiates Accept',
        field: 'maxCandidatesAccept',
      },
      {
        title: 'Skills',
        field: 'skills',
      },
      {
        title: 'Interviewer Relevant Experience',
        field: 'interviewerRelevantExperience',
      },
      {
        title: 'Mandatory',
        field: 'Mandatory',
      },
      {
        title: 'External Interviewer',
        field: 'includeExternalInterviewer',
      },
      {
        title: 'Automatic Schedule',
        field: 'isAutomatic',
      },
    ];
    this.gridActions = [
      {
        text: 'Edit',
        action: 'EDIT',
        icon: 'pi pi-pencil',
        classList:
          'schedule-job-action-edit hb-action-icon-edit hb-edit-action action-icon',
        tooltipMsg: 'Edit',
      },
      {
        text: 'Delete',
        action: 'DELETE',
        icon: 'pi pi-trash',
        classList:
          'schedule-action-trash hb-action-icon hb-danger-action action-icon',
        tooltipMsg: 'Delete',
      },
    ];
  }
  getPOC(userId: number | null = null): string | undefined {
    const user = this.companyUsers.find((u) => u.userID === userId);
    return user ? user.poc : '';
  }
  getTruncatedDescription(): string {
    if (!this.jobPostData?.description) {
      return '';
    }
    const description = this.jobPostData.description;
    if (description.length <= this.MAX_DESCRIPTION_LENGTH) {
      return description;
    }
    const plainText = description.replace(/<[^>]*>/g, '');
    if (plainText.length <= this.MAX_DESCRIPTION_LENGTH) {
      return description;
    }
    const truncated = plainText.substring(0, this.MAX_DESCRIPTION_LENGTH) + '...';
    return truncated;
  }
  shouldShowMoreButton(): boolean {
    if (!this.jobPostData?.description) {
      return false;
    }
    const plainText = this.jobPostData.description.replace(/<[^>]*>/g, '');
    return plainText.length > this.MAX_DESCRIPTION_LENGTH;
  }
  toggleDescription(): void {
    this.isDescriptionExpanded = !this.isDescriptionExpanded;
  }
  private stripHtmlTags(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    const withLineBreaks = value
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<li>/gi, '- ')
      .replace(/<\/li>/gi, '\n');
    const withoutTags = withLineBreaks.replace(/<[^>]*>/g, '');
    const decodedText = withoutTags
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'");
    return decodedText.replace(/\n{3,}/g, '\n\n').trim();
  }
  fetchCompanyUsers(companyID: number | null = null): void {
    if (this.companyUsers && this.companyUsers.length > 0) {
      return;
    }
    this.companyService.getCompanyUsersByID(companyID).subscribe({
      next: (res) => {
        this.companyUsers = res.data;
        this.reorderedCompanyUsers = res.data;
        this.availableWatchers = res.data;
        this.mapInternalInterviewerIdsToUsers();
      },
      error: (err) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Get Company Users',
          detail: 'Get CompanyUsers failed...',
          life: 3000,
        });
      },
    });
  }
  mapInternalInterviewerIdsToUsers(): void {
    if (!this.companyUsers || this.companyUsers.length === 0) {
      return;
    }
    this.jobInterviewRounds.forEach((round: any) => {
      if (round.internalInterviewerIds && Array.isArray(round.internalInterviewerIds) && round.internalInterviewerIds.length > 0) {
        const selectedUsers = round.internalInterviewerIds
          .map((id: number) => this.companyUsers.find((user: ICompanyUser) => user.userID === id))
          .filter((user: ICompanyUser | undefined): user is ICompanyUser => user !== undefined);
        (round as any).selectedInternalInterviewers = selectedUsers;
      } else {
        (round as any).selectedInternalInterviewers = [];
      }
    });
    this.jobPostInterviewModel.forEach((round: any) => {
      if (round.internalInterviewerIds && Array.isArray(round.internalInterviewerIds) && round.internalInterviewerIds.length > 0) {
        const selectedUsers = round.internalInterviewerIds
          .map((id: number) => this.companyUsers.find((user: ICompanyUser) => user.userID === id))
          .filter((user: ICompanyUser | undefined): user is ICompanyUser => user !== undefined);
        (round as any).selectedInternalInterviewers = selectedUsers;
      } else {
        (round as any).selectedInternalInterviewers = [];
      }
    });
  }
  fetchClientConfigurations(clientId: number | null): void {
    if (!clientId) return;
    this.isLoadingConfigurations = true;
    this.companyService.getClientConfigurations(clientId).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.clientConfigurations = response.data;
          this.buildDifficultyLevelPassPercentages();
        }
        this.isLoadingConfigurations = false;
      },
      error: (error) => {
        this.isLoadingConfigurations = false;
      }
    });
  }
  private buildDifficultyLevelPassPercentages(): void {
    this.difficultyLevelPassPercentages = {};
    const difficultyConfigs = this.clientConfigurations.filter(
      config => config.paramType === 'DIFFICULTY_LEVEL'
    );
    difficultyConfigs.forEach(config => {
      const difficultyLevel = config.paramDesc;
      const passPercentage = parseInt(config.paramValue, 10);
      if (!isNaN(passPercentage)) {
        this.difficultyLevelPassPercentages[difficultyLevel] = passPercentage;
      }
    });
  }
  handleActionEvents(type: string, data: any, i: number): void {
    let event = {
      action: type,
      data,
      index: i,
    };
    if (event.action.toLowerCase() === 'edit') {
      this.interviewModelDisplay = true;
      this.editParticularData(
        this.jobPostInterviewFormGroup,
        event.data,
        'InterviewDetail',
        event.index
      );
    } else if (event.action.toLowerCase() === 'delete') {
      this.openDeleteConfirmation('removeInterviewDetails', event.data);
    }
  }
  removeInterviewDetails(data: any, index: any): void {
    this.jobInterviewRounds[index].isDeleted = true;
    this.isNotUpdating = false;
    this.getFilteredInterviewRoundes();
    this.toastService.add({
      summary: 'Job Interview details',
      severity: 'success',
      detail:
        'Job Interview details has been removed successfully. Please click on Save button to save changes.',
    });
  }
  addInterviewDetailsModel() {
    this.isEditing = false;
    this.telephonicQuestionsEdit = [];
    this.isAutomatic = true;
    this.byPassSkillSet = false;
    this.isFacialTracking = false;
    this.interviewModelDisplay = true;
    this.jobPostInterviewFormGroup.reset();
    this.jobPostInterviewFormGroup.patchValue({
      jobPostInterviewDetailID: 0,
      round: 1
    });
    setTimeout(() => {
      this.initializeProblemSolvingCheckboxState();
    }, 200);
    this.jobPostInterviewFormGroup.get('isFacialTracking')?.reset();
    this.isCodingTestEnabled = false;
    this.showDifficultyLevel = false;
    this.jobPostInterviewFormGroup.patchValue({
      isCodeTest: false,
      difficultyLevels: null
    });
    let temp = this.jobInterviewRounds.filter((data: any) => {
      if (!data.isDeleted) {
        return data;
      }
    });
    this.countRound = temp.length;
    this.resetRadio();
    this.populateInterviewRoundSkills();
    if (
      this.jobPostInterviewFormGroup.get('interviewType')?.value == 4 &&
      !this.jobPostInterviewFormGroup.get('difficultyLevels')?.value
    ) {
      this.toastService.add({
        severity: 'error',
        summary: 'Validation',
        detail: 'Please select a difficulty level for the Coding Test round.'
      });
      return;
    }
  }
  isCodingTestEnabled: boolean = false;
  isFacialTracking: boolean = false;
  onCodingTestToggleChange(): void {
    const difficultyControl = this.jobPostInterviewFormGroup.get('difficultyLevels');
    this.showDifficultyLevel = this.isCodingTestEnabled;
    this.jobPostInterviewFormGroup.patchValue({
      isCodeTest: this.isCodingTestEnabled
    });
    if (this.isCodingTestEnabled) {
      difficultyControl?.setValidators([Validators.required]);
      if (this.isEditing && difficultyControl?.value) {
      } else {
        difficultyControl?.setValue('Medium');
      }
    } else {
      difficultyControl?.setValue(null);
      difficultyControl?.clearValidators();
    }
    difficultyControl?.updateValueAndValidity();
  }
  onFacialTrackingToggleChange(): void {
    if (this.jobPostInterviewFormGroup) {
      this.jobPostInterviewFormGroup.patchValue({
        isFacialTracking: this.isFacialTracking
      });
    }
  }
  resetRadio() {
    this.jobPostInterviewFormGroup.get('communication')?.setValue(4);
    this.jobPostInterviewFormGroup.get('technicalAbilty')?.setValue(4);
    this.jobPostInterviewFormGroup.get('attitude')?.setValue(4);
    this.jobPostInterviewFormGroup.get('appearance')?.setValue(4);
    this.jobPostInterviewFormGroup.get('presentation')?.setValue(4);
    this.resetBotArray();
  }
  isUpdatingBenefit(event: any) {
    this.isNotUpdating = false;
  }
  addInterviewDetails(isFromAddMore = false) {
    this.isNotUpdating = false;
    const rawValue: any = this.jobPostInterviewFormGroup.getRawValue();
    const data: any = {
      jobPostInterviewDetailID: this.isEditing ? (rawValue.jobPostInterviewDetailID || 0) : 0,
      jobPostID: rawValue.jobPostID ? rawValue.jobPostID : this.jobPostID,
      ...rawValue,
    };
    if (data?.interviewType == 1) {
      data.interviewRoundSkills = []
    } else {
      data.jobPostBotInterviewRoundSkillDetails = []
    }
    if (data.interviewType === 4) {
      data.interviewingType = 'Technical';
      data.isCodeTest = true;
      data.codingInterviewTime = this.jobPostInterviewFormGroup.get('codingInterviewTime')?.value ?? null;
      data.codingTestPassPercentage = this.jobPostInterviewFormGroup.get('codingTestPassPercentage')?.value ?? null;
      data.codingTestAttempts = this.jobPostInterviewFormGroup.get('codingTestAttempts')?.value ?? null;
      data.isFacialTracking = this.jobPostInterviewFormGroup.get('isFacialTracking')?.value ?? false;
    }
    if (data.interviewType === 5) {
      const items = (this.telephonicQuestionsEdit || []).map((qa) => ({
        question: String(qa?.question ?? '').trim(),
        answer: String(qa?.answer ?? '').trim(),
        timePerQuestion: qa?.timePerQuestion != null && qa.timePerQuestion >= 0 ? Number(qa.timePerQuestion) : null
      })).filter((qa) => qa.question !== '');
      data.telephonicInterviewQuestions = items.length ? items.map((qa) => ({ questionID: null, question: qa.question, answer: qa.answer, isDefault: false, timePerQuestion: qa.timePerQuestion })) : [];
      if (!data.interviewingType || data.interviewingType === 'undefined') data.interviewingType = 'HR';
      data.interviewRoundSkills = data.interviewRoundSkills || [];
      data.welcomeInterviewMessage = (this.jobPostInterviewFormGroup.get('welcomeInterviewMessage')?.value ?? '').trim() || null;
    }
    if (
      Number(this.jobPostInterviewFormGroup.get('interviewType')?.value) == 1
    ) {
      let totalPassmark = 0;
      let totalQuestion = 0;
      let beginerMarks = 0;
      let expertmarks = 0;
      let intermediateMarks = 0;
      let botAdditionalDetails = { ...this.botInterview };
      this.botInterviewRoundFromArray.controls.forEach(
        (control: any, index: number) => {
          if (control instanceof FormGroup) {
            control
              .get('beginnerTimeDuration')
              ?.setValue(botAdditionalDetails?.beginnerTimeDuration);
            control
              .get('beginnerWeightage')
              ?.setValue(botAdditionalDetails?.beginnerWeightage);
            control
              .get('expertTimeDuration')
              ?.setValue(botAdditionalDetails?.expertTimeDuration);
            control
              .get('expertWeightage')
              ?.setValue(botAdditionalDetails?.expertWeightage);
            control
              .get('intermediateTimeDuration')
              ?.setValue(botAdditionalDetails?.intermediateTimeDuration);
            control
              .get('intermediateWeightage')
              ?.setValue(botAdditionalDetails?.intermediateWeightage);
            totalPassmark =
              totalPassmark + Number(control.get('passPercentage')?.value || 0);
            totalQuestion =
              totalQuestion +
              Number(control.get('beginner')?.value || 0) +
              Number(control.get('expert')?.value || 0) +
              Number(control.get('intermediate')?.value || 0);
            beginerMarks =
              beginerMarks +
              Number(control.get('beginner')?.value) *
              Number(botAdditionalDetails?.beginnerWeightage);
            expertmarks =
              expertmarks +
              Number(control.get('expert')?.value) *
              Number(botAdditionalDetails?.expertWeightage);
            intermediateMarks =
              intermediateMarks +
              Number(control.get('intermediate')?.value) *
              Number(botAdditionalDetails?.intermediateWeightage);
          }
        }
      );
      let botData: any = JSON.parse(
        JSON.stringify(this.botInterviewRoundFromArray.value)
      );
      data['jobPostBotInterviewRoundSkillDetails'] = botData.map((skill: any) => ({
        ...skill,
        beginnerTimeDuration: this.botInterview?.beginnerTimeDuration ?? skill.beginnerTimeDuration,
        intermediateTimeDuration: this.botInterview?.intermediateTimeDuration ?? skill.intermediateTimeDuration,
        expertTimeDuration: this.botInterview?.expertTimeDuration ?? skill.expertTimeDuration,
        beginnerWeightage: this.botInterview?.beginnerWeightage ?? skill.beginnerWeightage,
        intermediateWeightage: this.botInterview?.intermediateWeightage ?? skill.intermediateWeightage,
        expertWeightage: this.botInterview?.expertWeightage ?? skill.expertWeightage,
      }));
      data['interviewRoundSkills'] = [];
      data.botInterviewTotalQuestion = totalQuestion;
      data.botInterviewQualifyingMarks = Math.ceil(
        totalPassmark / botData.length
      );
      data.botInterviewTotalMarks =
        beginerMarks + expertmarks + intermediateMarks;
      data.includeExternalInterviewer = false;
      data.IsVerifiedExternalInterviewer = false;
      data.internalInterviewerIds = [];
      data.isFacialTracking = this.jobPostInterviewFormGroup.get('isFacialTracking')?.value ?? false;
      data.codingInterviewTime = this.jobPostInterviewFormGroup.get('codingInterviewTime')?.value ?? null;
      data.codingTestPassPercentage = this.jobPostInterviewFormGroup.get('codingTestPassPercentage')?.value ?? null;
      data.codingTestAttempts = this.jobPostInterviewFormGroup.get('codingTestAttempts')?.value ?? null;
      data.skills = data.jobPostBotInterviewRoundSkillDetails.map(
        (val: any) => val.skillID
      );
      data.interviewerRelevantExperience = data.jobPostBotInterviewRoundSkillDetails.map(
        (val: any) => {
          const experience = val?.candRelExperience !== null ? val?.candRelExperience : val.experience ? val.experience : 'null';
          return experience;
        }
      );
      data.Mandatory = data.jobPostBotInterviewRoundSkillDetails.map(
        (val: any) => (val?.isRequired == 'isRequired' ? true : val?.isRequired ? val.isRequired : false)
      );
      let temp = this.jobInterviewRounds.filter((data: any) => {
        if (!data.isDeleted) {
          return data;
        }
      });
      if (!this.isEditing) {
        let temp = this.jobInterviewRounds.filter((data: any) => {
          if (!data.isDeleted) {
            return data;
          }
        });
        let count = temp.length + 1;
        this.countRound = count;
        this.jobInterviewRounds.push({ ...data, round: temp.length + 1 });
        let formObject = { ...data, isDeleted: false, isActive: true, round: temp.length + 1 };
        this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails.push(formObject);
        this.countRound = count;
        this.interviewRoundsLength = this.jobInterviewRounds.length;
        this.toastService.add({
          summary: 'Job Interview Details',
          severity: 'success',
          detail: 'Job Interview Details has been added successfully.',
        });
      } else {
        const existingRound = this.jobInterviewRounds[this.selectedDataIndexWhileEditing];
        if (existingRound && (existingRound as any).selectedExternalInterviewers) {
          (data as any).selectedExternalInterviewers = (existingRound as any).selectedExternalInterviewers;
        }
        if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
          (data as any).selectedInternalInterviewers = [...this.selectedInternalInterviewers];
        } else {
          (data as any).selectedInternalInterviewers = [];
        }
        this.jobInterviewRounds[this.selectedDataIndexWhileEditing] = data;
        let setIndexCloneUPdateOneForPayloadToo =
          this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails.findIndex(
            (item: any) =>
              item.jobPostInterviewDetailID ===
              this.jobInterviewRounds[this.selectedDataIndexWhileEditing]
                .jobPostInterviewDetailID
          );
        if (setIndexCloneUPdateOneForPayloadToo !== -1) {
          const updatedData = { ...data, isDeleted: false, isActive: true };
          if ((data as any).selectedExternalInterviewers) {
            (updatedData as any).selectedExternalInterviewers = (data as any).selectedExternalInterviewers;
          }
          if ((data as any).selectedInternalInterviewers) {
            (updatedData as any).selectedInternalInterviewers = (data as any).selectedInternalInterviewers;
          }
          this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails[
            setIndexCloneUPdateOneForPayloadToo
          ] = updatedData;
        }
        this.toastService.add({
          summary: 'Job Interview Details',
          severity: 'success',
          detail: 'Job Interview Details has been edited successfully.',
        });
      }
      if (!data.includeExternalInterviewer || !(data as any).selectedExternalInterviewers?.length) {
        this.ExternalInterviewer = false;
        data.includeExternalInterviewer = false;
        this.IsVerifiedExternalInterviewer = false;
        data.IsVerifiedExternalInterviewer = false;
      }
    } else {
      (data['interviewRoundSkills'] = this.interviewRoundFromArray.value),
        (data.Mandatory = data.interviewRoundSkills.map(
          (val: any) => val.isMandatory
        ));
      data.interviewerRelevantExperience = data.interviewRoundSkills.map(
        (val: any) => val.intRelExp
      );
      if (data.interviewType === 2 && data.interviewingType === 'Non-Technical') {
        const relevantSkillsData = JSON.parse(
          JSON.stringify(this.relevantSkillsForRoundArray.value)
        );
        if (relevantSkillsData && relevantSkillsData.length > 0) {
          relevantSkillsData.forEach((skill: any) => {
            if (skill.skillID && !skill.skillName) {
              const skillOption = this.skillOptions.find((s: any) => s.skillID === skill.skillID);
              if (skillOption) {
                skill.skillName = skillOption.skillName;
              }
            }
          });
        }
        data['relevantSkillsForRound'] = relevantSkillsData || [];
      }
      data.includeExternalInterviewer = this.ExternalInterviewer;
      data.IsVerifiedExternalInterviewer = this.IsVerifiedExternalInterviewer;
      if (data.interviewType === 2 && data.interviewingType === 'Technical' && data.includeExternalInterviewer) {
        const currentRound = this.jobPostInterviewModel[this.interviewIndexSetForEditing];
        if (currentRound && (currentRound as any).selectedExternalInterviewers) {
          data.internalInterviewerIds = (currentRound as any).selectedExternalInterviewers.map((interviewer: any) => interviewer.id || interviewer.userID);
        } else {
          data.internalInterviewerIds = [];
        }
      } else if (data.interviewType === 2) {
        const formValue = this.jobPostInterviewFormGroup.controls.internalInterviewerIds ? this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value : null;
        if (formValue && Array.isArray(formValue) && formValue.length > 0) {
          data.internalInterviewerIds = formValue.map((id: any) => {
            if (typeof id === 'object' && id !== null && id.userID !== undefined) {
              return id.userID;
            }
            return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
          }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
        } else if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
          data.internalInterviewerIds = this.selectedInternalInterviewers.map((user: ICompanyUser) => user.userID).filter((id: number | undefined): id is number => id !== undefined && id !== null && !isNaN(id));
        } else {
          data.internalInterviewerIds = [];
        }
      } else if (data.includeExternalInterviewer && data.interviewType === 4) {
        const currentRound = this.jobPostInterviewModel[this.interviewIndexSetForEditing];
        if (currentRound && (currentRound as any).selectedExternalInterviewers) {
          data.internalInterviewerIds = (currentRound as any).selectedExternalInterviewers.map((interviewer: any) => interviewer.id || interviewer.userID);
        } else {
          data.internalInterviewerIds = [];
        }
      } else {
        const formValue = this.jobPostInterviewFormGroup.controls.internalInterviewerIds ? this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value : null;
        if (formValue && Array.isArray(formValue) && formValue.length > 0) {
          data.internalInterviewerIds = formValue.map((id: any) => {
            if (typeof id === 'object' && id !== null && id.userID !== undefined) {
              return id.userID;
            }
            return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
          }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
        } else if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
          data.internalInterviewerIds = this.selectedInternalInterviewers.map((user: ICompanyUser) => user.userID).filter((id: number | undefined): id is number => id !== undefined && id !== null && !isNaN(id));
        } else {
          data.internalInterviewerIds = [];
        }
      }
      if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
        (data as any).selectedInternalInterviewers = [...this.selectedInternalInterviewers];
      } else {
        (data as any).selectedInternalInterviewers = [];
      }
      data.isFacialTracking = this.jobPostInterviewFormGroup.get('isFacialTracking')?.value ?? false;
    }
    if (
      Number(this.jobPostInterviewFormGroup.get('interviewType')?.value) != 1
    ) {
      let temp = this.jobInterviewRounds.filter((data: any) => {
        if (!data.isDeleted) {
          return data;
        }
      });
      data.skills = data.interviewRoundSkills.map((val: any) => val.skillID);
      if (!this.isEditing) {
        let count = temp.length + 1;
        data.round = count;
        let formObject = { ...data, isDeleted: false, isActive: true };
        this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails.push(
          formObject
        );
        this.jobInterviewRounds.push(formObject);
        this.countRound = count;
        this.interviewRoundsLength = this.jobInterviewRounds.length;
        this.toastService.add({
          summary: 'Job Interview Details',
          severity: 'success',
          detail: 'Job Interview Details has been added successfully.',
        });
      } else {
        let formObject = {
          ...this.jobInterviewRounds[this.selectedDataIndexWhileEditing],
          ...data,
          isDeleted: false,
          isActive: true,
        };
        formObject['interviewRoundSkills'] = this.interviewRoundFromArray.value;
        formObject.Mandatory = formObject.interviewRoundSkills.map(
          (val: any) => val.isMandatory
        );
        formObject.skills = data.interviewRoundSkills.map(
          (val: any) => val.skillID
        );
        formObject.interviewerRelevantExperience =
          formObject.interviewRoundSkills.map(
            (val: any) => this.applyMonthsToYearAndMonths(val.intRelExp * 12)
          );
        if (data.interviewType === 2 && data.interviewingType === 'Non-Technical') {
          const relevantSkillsData = data.relevantSkillsForRound || [];
          if (relevantSkillsData.length > 0) {
            relevantSkillsData.forEach((skill: any) => {
              if (skill.skillID && !skill.skillName) {
                const skillOption = this.skillOptions.find((s: any) => s.skillID === skill.skillID);
                if (skillOption) {
                  skill.skillName = skillOption.skillName;
                }
              }
            });
          }
          formObject.relevantSkillsForRound = relevantSkillsData;
        }
        formObject.includeExternalInterviewer = this.ExternalInterviewer;
        formObject.IsVerifiedExternalInterviewer = this.IsVerifiedExternalInterviewer;
        let indexOfClonedJobs =
          this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails.find(
            (data: any) => {
              data == formObject;
            }
          );
        this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails[
          indexOfClonedJobs
        ] == formObject;
        this.jobInterviewRounds[this.selectedDataIndexWhileEditing] = formObject;
        this.toastService.add({
          summary: 'Job Interview Details',
          severity: 'success',
          detail: 'Job Interview Details has been edited successfully.',
        });
        if (
          Number(this.jobPostInterviewFormGroup.get('interviewType')?.value) == 1
        ) {
          this.jobInterviewRounds[
            this.selectedDataIndexWhileEditing
          ].interviewRoundSkills = null;
        }
      }
      this.jobPostInterviewFormGroup.get('interviewType')?.reset();
      this.jobPostInterviewFormGroup.get('interviewingType')?.reset();
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
      this.jobPostInterviewFormGroup.get('difficultylevels')?.reset();
      this.ExternalInterviewer = false;
      this.isAutomatic = false;
      this.resetRadio();
      this.interviewRoundFromArray.value.forEach((val: any, index: number) => {
        this.interviewRoundFromArray.controls[index]
          .get('intRelExp')
          ?.setValue(null);
      });
      this.getFilteredInterviewRoundes();
    }
    if (!isFromAddMore) {
      this.interviewModelDisplay = false;
    } else {
      this.jobPostInterviewFormGroup.get('interviewType')?.reset();
      this.resetFieldsInAllRounds()
      this.isAutomatic = true;
    }
  }
  checkAutomatic() {
    this.jobPostInterviewFormGroup.patchValue({
      isAutomatic: this.isAutomatic,
    });
  }
  byPassSkillToggle() {
    this.jobPostInterviewFormGroup.patchValue({
      byPassSkillSet: this.byPassSkillSet,
    });
  }
  bindMasterData(): void {
    this.payScalePeriods = this.jobPostService.getPayScalePeriodMasterData();
    this.joiningPeriods = this.jobPostService.getJoiningPeriodMasterData();
    this.interviewTypes = this.postJobService.getInterviewTypesMasterData();
    this.interviewingTypes =
      this.postJobService.getInterviewingTypesMasterData();
    this.interviewingRoles =
      this.postJobService.getInterviewingRolesMasterData();
    this.categories = this.postJobService.getCatagoriesMasterData();
    this.workPlaceTypes = this.jobPostService.getWorkPlaceMasterData();
    this.botDifficultyLevelsOptions = [
      { label: 'Beginner', value: 'beginner' },
      { label: 'Intermediate', value: 'intermediate' },
      { label: 'Expert', value: 'expert' }
    ];
  }
  getWorkPlaceName(code: any): string {
    const type = this.workPlaceTypes.find((wp) => wp.workplaceCode === code);
    return type ? type.workplaceType : '';
  }
  addExternalInterviewer() {
    this.jobPostInterviewModel[
      this.interviewIndexSetForEditing
    ].includeExternalInterviewer = this.ExternalInterviewer;
    this.jobPostInterviewFormGroup.patchValue({
      includeExternalInterviewer: this.ExternalInterviewer,
    });
    if (this.ExternalInterviewer) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.addValidators([Validators.required, this.hourlyRateValidator.bind(this)])
      const currentRound = this.jobPostInterviewModel[this.interviewIndexSetForEditing];
      if (currentRound && (currentRound as any).selectedExternalInterviewers) {
        this.selectedInterviewers = [...(currentRound as any).selectedExternalInterviewers];
      }
      setTimeout(() => {
        this.openExternalInterviewersDialog();
      }, 100);
    }
    else {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.clearValidators();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.updateValueAndValidity();
      this.showExternalInterviewersDialog = false;
      this.selectedInterviewers = [];
    }
  }
  openExternalInterviewersDialog() {
    if (this.selectedInterviewers.length === 0) {
      const currentRound = this.jobPostInterviewModel[this.interviewIndexSetForEditing];
      if (currentRound && (currentRound as any).selectedExternalInterviewers) {
        this.selectedInterviewers = [...(currentRound as any).selectedExternalInterviewers];
      }
    }
    this.selectedLocationFilters = [];
    this.selectedSkillFilters = [];
    this.selectedRatingFilter = null;
    this.selectedExperienceFilter = null;
    this.interviewerNameSearchTerm = '';
    this.showExternalInterviewersDialog = true;
    if (!this.allExternalInterviewers.length) {
      this.fetchExternalInterviewers();
    } else {
      this.filterInterviewers();
    }
  }
  closeExternalInterviewersDialog(turnOffToggle: boolean = true) {
    this.showExternalInterviewersDialog = false;
    const currentRound = this.jobPostInterviewModel[this.interviewIndexSetForEditing];
    const hasExistingInterviewers = currentRound &&
      (currentRound as any).selectedExternalInterviewers &&
      Array.isArray((currentRound as any).selectedExternalInterviewers) &&
      (currentRound as any).selectedExternalInterviewers.length > 0;
    if (turnOffToggle && !hasExistingInterviewers) {
      this.ExternalInterviewer = false;
      this.jobPostInterviewFormGroup.patchValue({
        includeExternalInterviewer: false,
      });
      this.jobPostInterviewFormGroup.get('hourlyRate')?.clearValidators();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.updateValueAndValidity();
      this.selectedInterviewers = [];
    } else if (hasExistingInterviewers) {
      this.ExternalInterviewer = true;
      this.jobPostInterviewFormGroup.patchValue({
        includeExternalInterviewer: true,
      });
      this.selectedInterviewers = [...(currentRound as any).selectedExternalInterviewers];
    }
  }
  fetchExternalInterviewers() {
    this.loadingService.showLoading();
    const companyID = this.loginData?.companyID || this.companyyID;
    if (!companyID) {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Company ID not found'
      });
      return;
    }
    const requestPayload = {
      searchParameter: this.interviewerNameSearchTerm || '',
      minExp: 0,
      maxExp: 100,
      interviewerStatus: 'external',
      minDate: null,
      maxDate: null,
      pageOffSet: 1,
      pageSize: 1000,
      sortBy: '',
      companyID: companyID
    };
    this.PostJobService.getAllInterviewers(requestPayload).subscribe({
      next: (response: any) => {
        this.loadingService.hideLoading();
        if (response && response.data && response.data.searchInterviewersDTO && response.data.searchInterviewersDTO.length > 0) {
          const externalInterviewers = response.data.searchInterviewersDTO.filter((interviewer: any) =>
            interviewer.type && interviewer.type.toLowerCase() === 'external'
          );
          this.allExternalInterviewers = externalInterviewers.map((interviewer: any) => ({
            id: interviewer.id || interviewer.userID,
            name: interviewer.name || 'Unknown',
            role: interviewer.designation || 'Interviewer',
            rating: (interviewer.totalRatingCount && interviewer.totalRatingCount > 0) ? (interviewer.rating || 0) : null,
            totalRatingCount: interviewer.totalRatingCount || 0,
            hourlyRate: interviewer.hourlyRate || 0,
            experience: interviewer.experience || 0,
            location: this.formatLocation(interviewer.cityID, interviewer.stateID, interviewer.countryID),
            cityID: interviewer.cityID,
            stateID: interviewer.stateID,
            countryID: interviewer.countryID,
            email: interviewer.email,
            profilePicture: interviewer.profilePhoto || null,
            skills: interviewer.skills || [],
            isIdVerified: interviewer.isIDVerified || false,
            type: interviewer.type,
            userID: interviewer.id || interviewer.userID,
            rawData: interviewer
          }));
          this.totalInterviewers = this.allExternalInterviewers.length;
          this.filterInterviewers();
          this.loadProfilePictures();
        } else {
          this.allExternalInterviewers = [];
          this.filteredInterviewers = [];
          this.paginatedInterviewers = [];
          this.totalInterviewers = 0;
          this.toastService.add({
            severity: 'info',
            summary: 'No Interviewers',
            detail: 'No external interviewers found'
          });
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to fetch interviewers'
        });
      }
    });
  }
  loadExternalInterviewersForRounds() {
    const roundsWithExternalInterviewers = this.jobPostInterviewModel.filter((round: any) =>
      round.includeExternalInterviewer &&
      round.internalInterviewerIds &&
      Array.isArray(round.internalInterviewerIds) &&
      round.internalInterviewerIds.length > 0
    );
    if (roundsWithExternalInterviewers.length === 0) {
      return;
    }
    const companyID = this.loginData?.companyID || this.companyyID;
    if (!companyID) {
      return;
    }
    this.loadingService.showLoading();
    const requestPayload = {
      searchParameter: '',
      minExp: 0,
      maxExp: 100,
      interviewerStatus: 'external',
      minDate: null,
      maxDate: null,
      pageOffSet: 1,
      pageSize: 1000,
      sortBy: '',
      companyID: companyID
    };
    this.PostJobService.getAllInterviewers(requestPayload).subscribe({
      next: (response: any) => {
        this.loadingService.hideLoading();
        if (response && response.data && response.data.searchInterviewersDTO && response.data.searchInterviewersDTO.length > 0) {
          const externalInterviewers = response.data.searchInterviewersDTO.filter((interviewer: any) =>
            interviewer.type && interviewer.type.toLowerCase() === 'external'
          );
          const mappedInterviewers = externalInterviewers.map((interviewer: any) => ({
            id: interviewer.id || interviewer.userID,
            name: interviewer.name || 'Unknown',
            role: interviewer.designation || 'Interviewer',
            rating: (interviewer.totalRatingCount && interviewer.totalRatingCount > 0) ? (interviewer.rating || 0) : null,
            totalRatingCount: interviewer.totalRatingCount || 0,
            hourlyRate: interviewer.hourlyRate || 0,
            experience: interviewer.experience || 0,
            location: this.formatLocation(interviewer.cityID, interviewer.stateID, interviewer.countryID),
            cityID: interviewer.cityID,
            stateID: interviewer.stateID,
            countryID: interviewer.countryID,
            email: interviewer.email,
            profilePicture: interviewer.profilePhoto || null,
            skills: interviewer.skills || [],
            isIdVerified: interviewer.isIDVerified || false,
            type: interviewer.type,
            userID: interviewer.id || interviewer.userID,
            rawData: interviewer
          }));
          roundsWithExternalInterviewers.forEach((round: any) => {
            const selectedInterviewers = round.internalInterviewerIds
              .map((id: number) => {
                const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
                return mappedInterviewers.find((interviewer: any) =>
                  interviewer.id === numericId || interviewer.id === id ||
                  interviewer.userID === numericId || interviewer.userID === id
                );
              })
              .filter((interviewer: any) => interviewer !== undefined);
            round.selectedExternalInterviewers = selectedInterviewers;
          });
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        console.error('Failed to fetch external interviewers for edited job:', err);
      }
    });
  }
  filterInterviewers() {
    if (!this.allExternalInterviewers || this.allExternalInterviewers.length === 0) {
      this.filteredInterviewers = [];
      this.paginatedInterviewers = [];
      this.totalInterviewers = 0;
      return;
    }
    let filtered = [...this.allExternalInterviewers];
    if (this.interviewerNameSearchTerm && this.interviewerNameSearchTerm.trim()) {
      const searchTerm = this.interviewerNameSearchTerm.toLowerCase().trim();
      filtered = filtered.filter(i =>
        i.name && i.name.toLowerCase().includes(searchTerm)
      );
    }
    if (this.IsVerifiedExternalInterviewer) {
      filtered = filtered.filter(i => i.isIdVerified);
    }
    if (this.selectedLocationFilters.length) {
      filtered = filtered.filter(i =>
        this.selectedLocationFilters.some(loc => loc.id === i.cityID)
      );
    }
    if (this.selectedSkillFilters.length) {
      filtered = filtered.filter(i =>
        i.skills && i.skills.some((skill: any) =>
          this.selectedSkillFilters.some(sf => sf.skillID === skill.skillID)
        )
      );
    }
    if (this.selectedRatingFilter !== null && this.selectedRatingFilter !== undefined) {
      const selectedRating = this.selectedRatingFilter;
      filtered = filtered.filter(i => {
        if (i.rating !== null && i.totalRatingCount > 0) {
          if (selectedRating === 5) {
            return i.rating >= 5;
          }
          return i.rating >= selectedRating;
        }
        return false;
      });
    }
    if (this.selectedExperienceFilter !== null) {
      filtered = filtered.filter(i => {
        const exp = i.experience || 0;
        const filter = this.selectedExperienceFilter;
        if (filter === '0-2') {
          return exp >= 0 && exp <= 2;
        } else if (filter === '3-5') {
          return exp >= 3 && exp <= 5;
        } else if (filter === '6-10') {
          return exp >= 6 && exp <= 10;
        } else if (filter === '10+') {
          return exp >= 10 && exp < 15;
        } else if (filter === '15+') {
          return exp >= 15 && exp < 20;
        } else if (filter === '20+') {
          return exp >= 20;
        }
        return true;
      });
    }
    this.filteredInterviewers = filtered;
    this.totalInterviewers = filtered.length;
    this.currentPage = 1;
    this.updatePaginatedInterviewers();
  }
  updatePaginatedInterviewers() {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedInterviewers = this.filteredInterviewers.slice(startIndex, endIndex);
  }
  onPageChange(page: number) {
    this.currentPage = page;
    this.updatePaginatedInterviewers();
  }
  get totalPages(): number {
    return Math.ceil(this.totalInterviewers / this.pageSize);
  }
  onIdVerifiedToggle() {
    this.filterInterviewers();
  }
  onLocationFilterChange(location: any) {
    if (location && !this.selectedLocationFilters.find(l => l.id === location.id)) {
      this.selectedLocationFilters.push(location);
      this.filterInterviewers();
    }
  }
  onSkillFilterChange(skill: any) {
    if (skill) {
      const skillToAdd = typeof skill === 'object' ? skill : this.skillOptions.find((s: any) => s.skillID === skill);
      if (skillToAdd && !this.selectedSkillFilters.find((s: any) => s.skillID === skillToAdd.skillID)) {
        this.selectedSkillFilters.push(skillToAdd);
        this.filterInterviewers();
      }
    }
  }
  onRatingFilterChange(rating: any) {
    this.selectedRatingFilter = rating ? rating.value : null;
    this.filterInterviewers();
  }
  onExperienceFilterChange(experience: any) {
    this.selectedExperienceFilter = experience ? experience.value : null;
    this.filterInterviewers();
  }
  removeLocationFilter(location: any) {
    this.selectedLocationFilters = this.selectedLocationFilters.filter(l => l.id !== location.id);
    this.filterInterviewers();
  }
  removeSkillFilter(skill: any) {
    this.selectedSkillFilters = this.selectedSkillFilters.filter(s => s.skillID !== skill.skillID);
    this.filterInterviewers();
  }
  toggleInterviewerSelection(interviewer: any) {
    if (!interviewer || !interviewer.id) {
      return;
    }
    const index = this.selectedInterviewers.findIndex(i => i.id === interviewer.id);
    if (index > -1) {
      this.selectedInterviewers.splice(index, 1);
    } else {
      if (this.selectedInterviewers.length < 3) {
        this.selectedInterviewers.push(interviewer);
      } else {
        this.toastService.add({
          severity: 'warn',
          summary: 'Selection Limit',
          detail: 'You can only select up to 3 interviewers'
        });
      }
    }
  }
  isInterviewerSelected(interviewer: any): boolean {
    if (!interviewer || !interviewer.id) {
      return false;
    }
    return this.selectedInterviewers.some(i => i && i.id && i.id === interviewer.id);
  }
  proceedWithSelectedInterviewers() {
    const currentRound = this.jobPostInterviewModel[this.interviewIndexSetForEditing];
    if (currentRound) {
      (currentRound as any).selectedExternalInterviewers = [...this.selectedInterviewers];
      (currentRound as any).internalInterviewerIds = this.selectedInterviewers.map((interviewer: any) => interviewer.id || interviewer.userID);
      currentRound.includeExternalInterviewer = true;
    }
    this.closeExternalInterviewersDialog(false);
    this.toastService.add({
      severity: 'success',
      summary: 'Success',
      detail: `${this.selectedInterviewers.length} interviewer(s) selected successfully`
    });
  }
  editExternalInterviewers() {
    this.showExternalInterviewersDialog = true;
    this.selectedLocationFilters = [];
    this.selectedSkillFilters = [];
    this.selectedRatingFilter = null;
    this.selectedExperienceFilter = null;
    this.interviewerNameSearchTerm = '';
    if (!this.allExternalInterviewers.length) {
      this.fetchExternalInterviewers();
    } else {
      this.filterInterviewers();
    }
  }
  getInitialsForSelected(name: string): string {
    if (!name) return '?';
    const names = name.trim().split(' ');
    if (names.length >= 2) {
      return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
    }
    return names[0].charAt(0).toUpperCase();
  }
  getAvatarColorForSelected(interviewer: any): string {
    const colors = ['#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', '#8E44AD', '#E67E22', '#E74C3C', '#3498DB'];
    const index = interviewer.id ? interviewer.id % colors.length : 0;
    return colors[index];
  }
  getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  getAvatarColor(data: any): string {
    const colors = ['#F59E42', '#4F8A8B', '#A28089', '#6A89CC', '#F6C90E', '#FF6F61', '#6B4226', '#22BD52'];
    let str = data?.name || data?.id || '';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }
  formatLocation(cityID: number, stateID: number, countryID: number): string {
    const parts: string[] = [];
    if (cityID && this.masterData?.cities) {
      const city = this.masterData.cities.find((c: any) => c.cityID === cityID);
      if (city) {
        parts.push(city.cityName);
      }
    }
    if (stateID && this.masterData?.states) {
      const state = this.masterData.states.find((s: any) => s.stateID === stateID);
      if (state) {
        parts.push(state.stateName);
      }
    }
    if (countryID && this.masterData?.countries) {
      const country = this.masterData.countries.find((c: any) => c.countryID === countryID);
      if (country) {
        parts.push(country.countryName);
      }
    }
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  }
  loadProfilePictures() {
    let loadedCount = 0;
    const totalToLoad = this.allExternalInterviewers.filter((i: any) => i.profilePicture).length;
    this.allExternalInterviewers.forEach((interviewer: any, index: number) => {
      if (interviewer.profilePicture) {
        this.allExternalInterviewers[index].imageLoadError = false;
        this.commonService.getFiles(interviewer.profilePicture).subscribe({
          next: (res: Blob) => {
            try {
              if (res && res.type && res.type.startsWith('image/')) {
                const url = URL.createObjectURL(res);
                this.allExternalInterviewers[index].profilePictureUrl = url;
                this.allExternalInterviewers[index].imageLoadError = false;
              } else {
                this.allExternalInterviewers[index].imageLoadError = true;
                this.allExternalInterviewers[index].profilePictureUrl = null;
              }
            } catch (err) {
              this.allExternalInterviewers[index].imageLoadError = true;
              this.allExternalInterviewers[index].profilePictureUrl = null;
            }
            loadedCount++;
            if (loadedCount === totalToLoad || loadedCount % 10 === 0) {
              this.updatePaginatedInterviewers();
            }
          },
          error: (err: any) => {
            this.allExternalInterviewers[index].imageLoadError = true;
            this.allExternalInterviewers[index].profilePictureUrl = null;
            loadedCount++;
            if (loadedCount === totalToLoad || loadedCount % 10 === 0) {
              this.updatePaginatedInterviewers();
            }
          }
        });
      }
    });
  }
  onImageError(interviewer: any) {
    if (interviewer) {
      interviewer.imageLoadError = true;
      if (interviewer.profilePictureUrl) {
        try {
          URL.revokeObjectURL(interviewer.profilePictureUrl);
        } catch (e) {
        }
        interviewer.profilePictureUrl = null;
      }
      this.updatePaginatedInterviewers();
    }
  }
  getJobPostInterviewDetailsFormGroup(
    jobPostIntData: IJobPostInterviewDetails | null = null
  ): FormGroup<IJobPostInterviewDetailsControls> {
    return new FormGroup<IJobPostInterviewDetailsControls>({
      round: new FormControl(
        { value: jobPostIntData ? jobPostIntData.round : 1, disabled: false },
        { nonNullable: true }
      ),
      interviewType: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.interviewType : 0,
          disabled: false,
        },
        { nonNullable: true, validators: [Validators.required] }
      ),
      interviewingType: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.interviewingType : null,
          disabled: false,
        },
        { nonNullable: false, validators: [Validators.required] }
      ),
      interviewingRole: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.interviewingRole : null,
          disabled: false,
        },
        { nonNullable: false, validators: [Validators.required] }
      ),
      maxCandidatesAccept: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData?.maxCandidatesAccept : null,
          disabled: false,
        },
        { nonNullable: false, validators: [Validators.required] }
      ),
      interviewerExperence: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.interviewerExperence : null,
          disabled: false,
        },
        { nonNullable: false, validators: [Validators.required] }
      ),
      includeExternalInterviewer: new FormControl(
        {
          value: jobPostIntData
            ? jobPostIntData.includeExternalInterviewer
            : false,
          disabled: false,
        },
        { nonNullable: false }
      ),
      isAutomatic: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.isAutomatic ?? false : false,
          disabled: false,
        },
        { nonNullable: false }
      ),
      byPassSkillSet: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.byPassSkillSet ?? false : false,
          disabled: false,
        },
        { nonNullable: false }
      ),
      communication: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.communication : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      technicalAbilty: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.technicalAbilty : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      attitude: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.attitude : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      appearance: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.appearance : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      presentation: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.presentation : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      interviewRoundSkills: new FormArray([]),
      jobPostBotInterviewRoundSkillDetails: new FormArray([]),
      jobPostInterviewDetailID: new FormControl({
        value: jobPostIntData ? jobPostIntData.jobPostInterviewDetailID : 0,
        disabled: false,
      }),
      IsVerifiedExternalInterviewer: new FormControl(
        {
          value: jobPostIntData
            ? jobPostIntData.IsVerifiedExternalInterviewer
            : false,
          disabled: false,
        },
        { nonNullable: false }
      ),
      internalInterviewerIds: new FormControl(
        {
          value: jobPostIntData
            ? jobPostIntData.internalInterviewerIds ? jobPostIntData.internalInterviewerIds : []
            : [],
          disabled: false,
        },
        { nonNullable: true }
      ), hourlyRate: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.hourlyRate : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      difficultyLevels: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData['difficultyLevel'] ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      isCodeTest: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.isCodeTest ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      isFacialTracking: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.isFacialTracking ?? false : false,
          disabled: false,
        },
        { nonNullable: false }
      ),
      botInterviewTopic: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.botInterviewTopic ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      botInterviewLevel: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.botInterviewLevel ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      botInterviewOptions: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.botInterviewOptions ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      botInterviewTotalQuestion: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.botInterviewTotalQuestion ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      botInterviewQualifyingMarks: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.botInterviewQualifyingMarks ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      botInterviewTotalMarks: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.botInterviewTotalMarks ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      codingInterviewTime: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.codingInterviewTime ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      codingTestPassPercentage: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.codingTestPassPercentage ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      ),
      codingTestAttempts: new FormControl(
        {
          value: jobPostIntData ? jobPostIntData.codingTestAttempts ?? null : null,
          disabled: false,
        },
        { nonNullable: false }
      )
    });
  }
  fetchBenefits(companyID: number | null = null): void {
    this.companyService.getCompanyBenefits(companyID).subscribe({
      next: (res) => {
        this.benefits = res.data;
        this.benefits = this.benefits.map((item) => {
          return {
            ...item,
            jobPostBenefitID:
              this.jobBenfitIDMappingWithBenefitId[item.benefitID],
            companyBenefitID: item.benefitID,
            jobPostID: this.jobPostID,
          };
        });
      },
      error: (err) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Get Company Benefits',
          detail: 'Get Companybenefits failed...',
          life: 3000,
        });
      },
    });
  }
  bindMasterDataToMap(
    mData: any[],
    type: string,
    keyProp: string,
    valueProp: string
  ) {
    this.masterMapData[type] = mData.reduce(
      (map: { [x: string]: any }, obj: any) => {
        map[obj[keyProp]] = obj[valueProp];
        return map;
      },
      {}
    );
  }
  getStatusColor(status: string): string {
    switch (status) {
      case 'OPEN':
        return '#5cb85c';
      case 'REOPEN':
        return '#5cb85c';
      case 'ACTIVE':
        return '#5cb85c';
      case 'CLOSED':
        return '#d9534f';
      case 'CANCELLED':
        return '#d9534f';
      case 'ONHOLD':
        return '#f0ad4e';
      case 'Inactive':
        return '#f0ad4e';
      case 'DRAFTED':
        return '#5bc0de';
      default:
        return '#ffffff';
    }
  }
  setJobDataObtained() {
    const plainDescription = this.stripHtmlTags(this.jobPostData?.description);
    this.jobPostFormGroup.patchValue({
      industry: this.jobPostData ? this.jobPostData?.industryID : 0,
      jobTitle: this.jobPostData ? this.jobPostData?.title : '',
      jobType: this.jobPostData ? this.jobPostData?.jobTypeID : 0,
      compensationMin: this.jobPostData ? this.jobPostData?.minPay || 0 : 0,
      compensationMax: this.jobPostData ? this.jobPostData?.maxPay || 0 : 0,
      interviewRound: this.jobPostData ? this.jobPostData?.rounds : 0,
      payScalePeriod: this.jobPostData ? this.jobPostData?.payScalePeriod : 0,
      joiningPeriod: this.jobPostData ? this.jobPostData?.joiningPeriod : 0,
      jobDescription: plainDescription,
      workPlace: this.jobPostData ? this.jobPostData?.modeOfWork : null,
      pointOfContact: this.jobPostData ? this.jobPostData?.poc : 0,
      aboutCompany: this.jobPostData ? this.jobPostData.aboutCompany : '',
      status: this.jobPostData ? this.jobPostData.status : null,
      departmentID: this.jobPostData ? this.jobPostData?.departmentID : 0,
      expiryDate: this.jobPostData?.expiryDate ? new Date(this.jobPostData.expiryDate) : null,
      requirement: this.jobPostData ? this.jobPostData?.requirement : null,
      POCIDs: this.jobPostData ? this.jobPostData?.jobPostPOCDTOs?.map((poc: any) => poc.userId ?? poc.userID) : null,
      IsVerifiedCandidate: this.jobPostData ? this.jobPostData?.IsVerifiedCandidate : false,
      watcherIDs: this.jobPostData ? this.jobPostData?.jobPostWatchers?.map((watcher: any) => watcher.userID || watcher.userId) || [] : [],
    });
    this.selectedWatcherIDs = this.jobPostData?.jobPostWatchers?.map((watcher: any) => watcher.userID || watcher.userId) || [];
    this.selectedPOCIDs = this.jobPostData?.jobPostPOCDTOs?.map((poc: any) => poc.userId || poc.userID) || [];
    this.availableWatchers = this.companyUsers || [];
    if (this.jobPostData?.jobPostLocations && this.jobPostData.jobPostLocations.length > 0) {
      this.locationFormGroup.patchValue({
        countryID: this.jobPostData.jobPostLocations[0]?.countryID || 0
      });
    }
  }
  patchDate() {
    this.jobPostData.expiryDate = this.testDate?.toISOString();
    this.jobPostFormGroup.patchValue({
      expiryDate: this.jobPostData?.expiryDate ? new Date(this.jobPostData.expiryDate) : null,
    });
  }
  deepValueEqual(obj1: any, obj2: any): boolean {
    const stringifiedObj1 = JSON.stringify(obj1);
    const stringifiedObj2 = JSON.stringify(obj2);
    return stringifiedObj1 === stringifiedObj2;
  }
  preparePayload(
    jobPostBasicDetails: any,
    jobPostHeader: any,
    jobPostLocations: any,
    jobPostQualifications: any
  ) {
    let jobPostSkills: any = [
      ...this.requiredListSkills,
      ...this.desiredListSKills,
    ];
    let jobPostBenefitsID: any =
      this.jobPostFormGroup.controls.jobBenefits.value || [];
    let jobPostBenefits = [];
    let jobPostInterviewDetails = this.jobInterviewRounds || [];
    let ModifiedObjectNames = [
      EditJobModalTypes.JobPostHeader,
      EditJobModalTypes.JobPostBasicDetails,
      EditJobModalTypes.JobPostBenefits,
      EditJobModalTypes.JobPostLocation,
      EditJobModalTypes.JobPostInterviewDetails,
      EditJobModalTypes.JobPostSkill,
      EditJobModalTypes.JobPostQualification,
    ];
    if (this.deepValueEqual(this.clonedHeaderParts, jobPostHeader)) {
      jobPostHeader = {};
      ModifiedObjectNames = ModifiedObjectNames.filter(
        (modifier) => modifier !== EditJobModalTypes.JobPostHeader
      );
    }
    if (this.deepValueEqual(this.clonedBasicDetailParts, jobPostBasicDetails)) {
      jobPostBasicDetails = {};
      ModifiedObjectNames = ModifiedObjectNames.filter(
        (modifier) => modifier !== EditJobModalTypes.JobPostBasicDetails
      );
    }
    if (
      this.deepValueEqual(
        this.pureCloneJobInterviewRounds,
        this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails
      )
    ) {
      jobPostInterviewDetails = [];
      ModifiedObjectNames = ModifiedObjectNames.filter(
        (modifier) => modifier !== EditJobModalTypes.JobPostInterviewDetails
      );
    } else {
      jobPostInterviewDetails = [];
      let roundCountManage = 0;
    }
    if (
      this.deepValueEqual(
        this.clonedjobDetails.jobPostLocations,
        jobPostLocations
      )
    ) {
      jobPostLocations = [];
      ModifiedObjectNames = ModifiedObjectNames.filter(
        (modifier) => modifier !== EditJobModalTypes.JobPostLocation
      );
    } else {
      jobPostLocations =
        this.clonedjobDetailsUpdatingForPayload.jobPostLocations;
    }
    if (
      this.deepValueEqual(
        this.clonedjobDetails.jobPostBenefits,
        this.jobPostFormGroup.controls.jobBenefits.value
      )
    ) {
      jobPostBenefits = [];
      ModifiedObjectNames = ModifiedObjectNames.filter(
        (modifier) => modifier !== EditJobModalTypes.JobPostBenefits
      );
    } else {
      let mainDatabaseID = this.clonedjobDetails.jobPostBenefits;
      let selectedData = jobPostBenefitsID;
      let dropdownDataList = this.benefits;
      const payload = selectedData.map((id: number) => {
        return dropdownDataList.find((item) => item.benefitID === id);
      });
      mainDatabaseID.forEach((item: any) => {
        if (!selectedData.includes(item)) {
          const data = dropdownDataList.find((e) => e.benefitID === item);
          if (data) {
            payload.push({ ...data, isDeleted: true });
          }
        }
      });
      jobPostBenefits = payload;
    }
    if (
      this.deepValueEqual(
        this.clonedjobDetails.jobPostQualifications,
        jobPostQualifications
      )
    ) {
      jobPostQualifications = [];
      ModifiedObjectNames = ModifiedObjectNames.filter(
        (modifier) => modifier !== EditJobModalTypes.JobPostQualification
      );
    } else {
      jobPostQualifications =
        this.clonedjobDetailsUpdatingForPayload.jobPostQualifications || [];
    }
    if (
      this.deepValueEqual(this.clonedjobDetails.jobPostSkills, jobPostSkills)
    ) {
      jobPostSkills = [];
      ModifiedObjectNames = ModifiedObjectNames.filter(
        (modifier) => modifier !== EditJobModalTypes.JobPostSkill
      );
    } else {
      jobPostSkills =
        this.clonedjobDetailsUpdatingForPayload.jobPostSkills || [];
    }
    return {
      jobPostID: this.jobPostID,
      companyID: this.loginData.companyID,
      companyCode: this.loginData.companyCode,
      userID: this.loginData.userID,
      isDraftJob: false,
      modifiedBy: this.loginData.firstName,
      jobPostBasicDetails,
      jobPostHeader,
      jobPostLocations,
      jobPostQualifications,
      jobPostBenefits,
      jobPostSkills,
      jobPostInterviewDetails,
      ModifiedObjectNames,
    };
  }
  updateValidators() {
    this.jobPostFormGroup.controls.jobTitle.setValidators(Validators.required);
    this.jobPostFormGroup.controls.status.setValidators(Validators.required);
    this.jobPostFormGroup.controls.jobDescription.setValidators(Validators.required);
    this.jobPostFormGroup.controls.interviewRound.setValidators(Validators.required);
    this.jobPostFormGroup.controls.desiredSkills.setValidators(Validators.required);
    this.jobPostFormGroup.controls.requiredSkills.setValidators(Validators.required);
    this.jobPostFormGroup.controls.requiredExperience.setValidators(Validators.required);
    this.jobPostFormGroup.controls.desiredExperience.setValidators(Validators.required);
    this.jobPostFormGroup.controls.jobType.setValidators(Validators.required);
    this.jobPostFormGroup.controls.compensationMin.setValidators([Validators.required, Validators.min(0)]);
    this.jobPostFormGroup.controls.compensationMax.setValidators([Validators.required, Validators.min(0)]);
    this.jobPostFormGroup.controls.requirement.setValidators(Validators.required);
    this.jobPostFormGroup.controls.expiryDate.setValidators(Validators.required);
    this.jobPostFormGroup.controls.workPlace.setValidators(Validators.required);
    this.jobPostFormGroup.controls.industry.clearValidators();
    this.jobPostFormGroup.controls.departmentID.clearValidators();
    this.jobPostFormGroup.controls.jobBenefits.clearValidators();
    this.jobPostFormGroup.controls.jobTitle.updateValueAndValidity();
    this.jobPostFormGroup.controls.status.updateValueAndValidity();
    this.jobPostFormGroup.controls.jobDescription.updateValueAndValidity();
    this.jobPostFormGroup.controls.interviewRound.updateValueAndValidity();
    this.jobPostFormGroup.controls.desiredSkills.updateValueAndValidity();
    this.jobPostFormGroup.controls.requiredSkills.updateValueAndValidity();
    this.jobPostFormGroup.controls.requiredExperience.updateValueAndValidity();
    this.jobPostFormGroup.controls.desiredExperience.updateValueAndValidity();
    this.jobPostFormGroup.controls.jobType.updateValueAndValidity();
    this.jobPostFormGroup.controls.compensationMin.updateValueAndValidity();
    this.jobPostFormGroup.controls.compensationMax.updateValueAndValidity();
    this.jobPostFormGroup.controls.requirement.updateValueAndValidity();
    this.jobPostFormGroup.controls.expiryDate.updateValueAndValidity();
    this.jobPostFormGroup.controls.workPlace.updateValueAndValidity();
    this.jobPostFormGroup.controls.industry.updateValueAndValidity();
    this.jobPostFormGroup.controls.departmentID.updateValueAndValidity();
    this.jobPostFormGroup.controls.jobBenefits.updateValueAndValidity();
  }
  closeModal() {
    this.isNotUpdating = false;
    this.addLocation();
  }
  public addLocation(isFromAddMore = false) {
    if (!this.isEditing) {
      const data = {
        ...this.locationFormGroup.getRawValue(),
        locationID: 0,
        isActive: true,
        isDeleted: false,
        jobPostID: this.jobPostData.jobPostID,
        jobPostLocationID: 0,
      };
      if (this.companyLocations.find((loc: any) => loc.countryID == data.countryID && loc.cityID == data.cityID && loc.streetAddress == data.streetAddress && loc.stateID == data.stateID && loc.zipCode == data.zipCode)) {
        this.toastService.add({
          summary: 'Location',
          severity: 'error',
          detail: 'Cannot add duplicate location!',
        });
        return
      }
      this.companyLocations.push(data);
      this.clonedjobDetailsUpdatingForPayload.jobPostLocations.push(data);
      if (!isFromAddMore) {
        this.locationDisplay = false;
        this.toastService.add({
          summary: 'Location',
          severity: 'success',
          detail:
            'Location has been added successfully. Please click on Update button to save changes.',
        });
      } else {
        this.toastService.add({
          summary: 'Location',
          severity: 'success',
          detail:
            'Location has been added successfully. Please click on Update button to save changes.',
        });
      }
    } else {
      const data = this.locationFormGroup.getRawValue();
      this.companyLocations[this.selectedDataIndexWhileEditing] = {
        ...this.companyLocations[this.selectedDataIndexWhileEditing],
        ...data,
      };
      let setIndexCloneUPdateOneForPayloadToo =
        this.clonedjobDetailsUpdatingForPayload.jobPostLocations.findIndex(
          (item: any) =>
            item.locationID ===
            this.companyLocations[this.selectedDataIndexWhileEditing].locationID
        );
      this.clonedjobDetailsUpdatingForPayload.jobPostLocations[
        setIndexCloneUPdateOneForPayloadToo
      ] = {
        ...this.clonedjobDetailsUpdatingForPayload.jobPostLocations[
        setIndexCloneUPdateOneForPayloadToo
        ],
        ...data,
      };
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail:
          'Location has been edited successfully. Please click on Update button to save changes.',
      });
      this.locationDisplay = false;
    }
    this.isNotUpdating = false;
    this.locationFormGroup.reset();
    this.locationFormGroup.patchValue({ countryID: this.countryId });
  }
  removeLocation(location: any): void {
    const index = this.companyLocations.indexOf(location);
    const setIndexCloneUPdateOneForPayloadToo =
      this.clonedjobDetailsUpdatingForPayload.jobPostLocations.findIndex(
        (locData: any) => locData.locationID === location.locationID
      );
    this.clonedjobDetailsUpdatingForPayload.jobPostLocations[
      setIndexCloneUPdateOneForPayloadToo
    ].isDeleted = true;
    if (index > -1) {
      this.companyLocations.splice(index, 1);
    }
    this.isNotUpdating = false;
    this.toastService.add({
      summary: 'Location',
      severity: 'success',
      detail:
        'Location has been removed successfully. Please click on Update button to save changes.',
    });
  }
  getCityName(cityID: number): string {
    const formatted = this.formattedCity.find((c: any) => c.id === cityID);
    if (formatted) return formatted.name.split('-')[0];
    const city = this.masterData?.cities?.find((c: any) => c.cityID === cityID);
    return city ? city.cityName : String(cityID);
  }
  getLocationNames(): string {
    if (!this.companyLocations?.length) return '';
    const cityNames = this.companyLocations.map((loc: any) => this.getCityName(loc.cityID)).filter(Boolean);
    return cityNames.join(', ');
  }
  getCountryNames(): string {
    if (!this.companyLocations?.length) return '';
    const uniqueCountryIds = [...new Set(this.companyLocations.map((loc: any) => loc.countryID))];
    const countryNames = uniqueCountryIds
      .map((id: number) => this.masterMapData['countries']?.[id])
      .filter(Boolean);
    return countryNames.join(', ');
  }
  addCity(city: any) {
    if (!city || !city.id) return;
    if (this.companyLocations.some((loc: any) => loc.cityID === city.id)) {
      this.toastService.add({
        summary: 'Location',
        severity: 'error',
        detail: 'Location already exists!',
      });
      return;
    }
    const cityData = this.masterData.cities.find((c: any) => c.cityID === city.id);
    const stateData = cityData ? this.masterData.states.find((s: any) => s.stateID === cityData.stateID) : null;
    const countryData = stateData ? this.masterData.countries.find((c: any) => c.countryID === stateData.countryID) : null;
    const locationData = {
      jobPostID: this.jobPostData?.jobPostID || 0,
      countryID: countryData ? countryData.countryID : 0,
      stateID: stateData ? stateData.stateID : 0,
      cityID: city.id,
      streetAddress: '',
      zipCode: '',
      locationID: 0,
      isActive: true,
      isDeleted: false,
      jobPostLocationID: 0
    };
    this.companyLocations.push(locationData);
    this.clonedjobDetailsUpdatingForPayload.jobPostLocations.push(locationData);
    this.toastService.add({
      summary: 'Location',
      severity: 'success',
      detail: 'Location has been added successfully.',
    });
  }
  addWatcher(selected: any) {
    const userID = typeof selected === 'object' && selected !== null ? selected.userID : selected;
    if (userID && !this.selectedWatcherIDs.includes(userID)) {
      this.selectedWatcherIDs.push(userID);
      this.jobPostFormGroup.controls.watcherIDs.setValue(this.selectedWatcherIDs);
      this.jobPostFormGroup.controls.watcherIDs.markAsDirty();
    }
  }
  removeWatcher(userID: number) {
    this.selectedWatcherIDs = this.selectedWatcherIDs.filter(id => id !== userID);
    this.jobPostFormGroup.controls.watcherIDs.setValue(this.selectedWatcherIDs);
    this.jobPostFormGroup.controls.watcherIDs.markAsDirty();
  }
  getWatcherName(userID: number | string): string {
    const user = this.companyUsers.find(u => String(u.userID) === String(userID));
    if (user) {
      if (user.fullName) {
        return user.fullName;
      } else if (user.poc) {
        return user.poc.split(' (')[0];
      }
    }
    return '';
  }
  addPOC(selected: any) {
    const userID = typeof selected === 'object' && selected !== null ? selected.userID : selected;
    if (userID && !this.selectedPOCIDs.includes(userID)) {
      this.selectedPOCIDs.push(userID);
      this.jobPostFormGroup.controls.POCIDs.setValue(this.selectedPOCIDs);
      this.jobPostFormGroup.controls.POCIDs.markAsDirty();
    }
  }
  removePOC(userID: number) {
    this.selectedPOCIDs = this.selectedPOCIDs.filter(id => id !== userID);
    this.jobPostFormGroup.controls.POCIDs.setValue(this.selectedPOCIDs);
    this.jobPostFormGroup.controls.POCIDs.markAsDirty();
    if (this.selectedPOCIDs.length === 0) {
      this.jobPostFormGroup.controls.pointOfContact.setValue(0);
      this.jobPostFormGroup.controls.pointOfContact.markAsDirty();
    }
  }
  getPOCName(userID: number | string): string {
    const user = this.companyUsers?.find(u => String(u.userID) === String(userID));
    if (user) {
      if (user.fullName) {
        return user.fullName;
      } else if (user.poc) {
        return user.poc.split(' (')[0];
      }
    }
    const poc = this.jobPostData?.jobPostPOCDTOs?.find(
      (p: any) => String(p.userId ?? p.userID) === String(userID)
    );
    if (poc?.fullName) {
      return poc.fullName;
    }
    return '';
  }
  onSave(editedSection: string, closeModal = false, isRequiredSkill = false) {
    this.isNotUpdating = false;
    switch (editedSection) {
      case EditJobModalTypes.JobPostBasicDetails: {
        this.selectedWorkPlaceType = this.workPlaceTypes.find(
          (type) => type.workplaceCode === this.jobPostFormGroup.value.workPlace
        );
        this.showBasicDetailsModal = false;
        this.jobPostData.industryID =
          this.jobPostFormGroup.controls.industry.value || 0;
        this.jobPostData.title = this.jobPostFormGroup.controls.jobTitle.value;
        this.jobPostData.jobTypeID =
          this.jobPostFormGroup.controls.jobType.value || 0;
        this.jobPostData.minPay =
          this.jobPostFormGroup.controls.compensationMin.value || 0;
        this.jobPostData.maxPay =
          this.jobPostFormGroup.controls.compensationMax.value || 0;
        this.jobPostData.rounds =
          this.jobPostFormGroup.controls.interviewRound.value || 0;
        this.jobPostData.payScalePeriod =
          this.jobPostFormGroup.controls.payScalePeriod.value;
        this.jobPostData.joiningPeriod =
          this.jobPostFormGroup.controls.joiningPeriod.value;
        this.jobPostData.description =
          this.jobPostFormGroup.controls.jobDescription.value;
        this.jobPostData.modeOfWork =
          this.jobPostFormGroup.controls.workPlace.value;
        this.pocIdPayload = this.selectedPOCIDs;
        this.jobPostData.poc = (this.selectedPOCIDs.length > 0) ? this.selectedPOCIDs[0] : 0;
        this.jobPostData.jobPostPOCDTOs = this.selectedPOCIDs?.map((pocID: any) => {
          const pocData = this.companyUsers.find((user: any) => user.userID === pocID);
          return pocData;
        }) || [];
        this.jobPostData.departmentID =
          this.jobPostFormGroup.controls.departmentID.value;
        this.jobPostData.requirement =
          this.jobPostFormGroup.controls.requirement.value;
        this.jobPostData.aboutCompany =
          this.jobPostFormGroup.controls.aboutCompany.value;
        this.jobPostData.jobPostWatchers = this.selectedWatcherIDs?.map((userID: any) => {
          const watcherData = this.companyUsers.find((user: any) => user.userID === userID);
          return watcherData;
        }) || [];
        const expiryDateValue = this.jobPostFormGroup.controls.expiryDate.value;
        this.jobPostData.expiryDate = expiryDateValue ? new Date(expiryDateValue).toISOString() : null;
        this.jobPostData.IsVerifiedCandidate = this.jobPostFormGroup.controls.IsVerifiedCandidate.value;
        const {
          jobPostID,
          industryID,
          jobTypeID,
          minPay,
          maxPay,
          rounds,
          payScalePeriod,
          joiningPeriod,
          modeOfWork,
          poc,
          jobPostPOCDTOs,
          aboutCompany,
          expiryDate,
          requirement,
          departmentID,
          IsVerifiedCandidate,
        } = this.jobPostData;
        this.updatedBasicDetailParts = {
          jobPostID,
          industryID,
          jobTypeID,
          minPay,
          maxPay,
          rounds,
          payScalePeriod,
          joiningPeriod,
          modeOfWork,
          poc,
          jobPostPOCDTOs,
          aboutCompany,
          expiryDate,
          requirement,
          departmentID,
          IsVerifiedCandidate,
        };
        this.updatedBasicDetailParts['modifiedBy'] = this.loginData.email;
        this.updatedBasicDetailParts['modifiedDate'] = new Date();
        this.toastService.add({
          summary: 'Edit Job',
          severity: 'success',
          detail:
            'Job Basic Details added successfully. Please click on Update button to save changes.',
        });
        break;
      }
      case EditJobModalTypes.JobPostHeader: {
        this.jobPostFormGroup.controls.jobDescription.setValue(this.quillValue);
        if (!this.validateHeaderForm()) {
          return;
        }
        const controls = this.jobPostFormGroup.controls;
        const statusValue = controls.status.value as string | { code?: string };
        const statusCode = typeof statusValue === 'object' && statusValue != null && 'code' in statusValue
          ? (statusValue as { code: string }).code
          : statusValue;
        this.jobPostData.title = controls.jobTitle.value;
        this.jobPostData.description = this.quillValue;
        this.jobPostData.status = statusCode;
        const { jobPostID, title, description, status } = this.jobPostData;
        this.updatedHeaderParts = { jobPostID, title, description, status };
        this.updatedHeaderParts['modifiedBy'] = this.loginData.email;
        this.updatedHeaderParts['modifiedDate'] = new Date();
        this.showHeaderModal = false;
        this.latestValueofParticularSection = this.updatedHeaderParts;
        if (this.jobPostData.status !== 'DRAFTED') {
          if (closeModal) {
            this.toastService.add({
              summary: 'Edit Job',
              severity: 'success',
              detail:
                'Job header updated. Please click on Update button to save changes.',
            });
          }
        }
        break;
      }
      case EditJobModalTypes.JobPostQualification: {
        for (const qual of this.qualifications) {
          if (!qual.qualification.value) {
            this.toastService.add({
              summary: 'Job Qualifications',
              severity: 'error',
              detail: 'Please select a qualification for all entries.'
            });
            return;
          }
        }
        const qualificationPairs = this.qualifications.map(qual => ({
          qualificationID: qual.qualification.value,
          specializationID: qual.specialization.value
        }));
        const uniquePairs = new Set(qualificationPairs.map(pair => `${pair.qualificationID}-${pair.specializationID}`));
        if (uniquePairs.size !== qualificationPairs.length) {
          this.toastService.add({
            summary: 'Job Qualifications',
            severity: 'error',
            detail: 'Cannot add duplicate entries!'
          });
          return;
        }
        if (this.mode === 'edit') {
          this.jobPostData.jobPostQualifications.forEach((existingQual: any) => {
            const clonedIndex = this.clonedjobDetailsUpdatingForPayload.jobPostQualifications.findIndex(
              (q: any) => q.jobPostQualificationID === existingQual.jobPostQualificationID
            );
            if (clonedIndex > -1) {
              this.clonedjobDetailsUpdatingForPayload.jobPostQualifications[clonedIndex].isDeleted = true;
            }
          });
          this.jobPostData.jobPostQualifications.length = 0;
        }
        for (const qual of this.qualifications) {
          const qualificationID = typeof qual.qualification.value === 'object'
            ? (qual.qualification.value as any)?.qualificationID || qual.qualification.value
            : qual.qualification.value;
          const specializationID = typeof qual.specialization.value === 'object'
            ? (qual.specialization.value as any)?.specializationID || qual.specialization.value
            : qual.specialization.value;
          const obtainQualification = {
            jobPostQualificationID: 0,
            qualificationID: qualificationID,
            jobPostID: this.jobPostID,
            specializationID: specializationID,
            status: 'Active',
            modifiedBy: this.loginData.email,
            modifiedDate: new Date(),
            isActive: true,
            isDeleted: false,
          };
          this.jobPostData.jobPostQualifications.push(obtainQualification);
          this.clonedjobDetailsUpdatingForPayload.jobPostQualifications.push(
            obtainQualification
          );
        }
        this.cdr.detectChanges();
        this.toastService.add({
          summary: 'Job Qualifications',
          severity: 'success',
          detail: this.mode === 'edit'
            ? 'Job Qualifications updated successfully. Please click on Update button to save changes.'
            : 'Job Qualifications added successfully. Please click on Update button to save changes.',
        });
        this.qualifications = [];
        this.showQualificationModal = !closeModal;
        break;
      }
      case EditJobModalTypes.JobPostSkill: {
        if (isRequiredSkill) {
          const requiredInDesired = this.requiredSkills.some((skillCtrl: any, idx: number) =>
            skillCtrl.skill.value && this.isSkillInOtherList('required', idx)
          );
          if (requiredInDesired) {
            this.toastService.add({
              summary: 'Required skills',
              severity: 'error',
              detail: 'Skill already added.',
            });
            return;
          }
          this.requiredSkills.forEach((skillCtrl: any, index: number) => {
            if (skillCtrl.skill.value) {
              const skillData = {
                skillID: skillCtrl.skill.value.skillID || 0,
                skillName: skillCtrl.skill.value.skillName || '',
                jobPostID: this.jobPostID,
                yearsOfExperience: (skillCtrl.experience.value || 0) * 12 + (skillCtrl.experienceMonths.value || 0),
                isRequired: true,
                jobSkillID: 0,
                isActive: true,
                isDeleted: false,
              };
              const existingIndex = this.requiredListSkills.findIndex(
                (skill: any) => skill.skillID === skillData.skillID || skill.skillName === skillData.skillName
              );
              if (existingIndex !== -1) {
                this.requiredListSkills[existingIndex] = skillData;
                const payloadIndex = this.clonedjobDetailsUpdatingForPayload.jobPostSkills.findIndex(
                  (item: any) => item.jobSkillID === this.requiredListSkills[existingIndex].jobSkillID
                );
                if (payloadIndex !== -1) {
                  this.clonedjobDetailsUpdatingForPayload.jobPostSkills[payloadIndex] = skillData;
                }
              } else {
                this.requiredListSkills.push(skillData);
                this.clonedjobDetailsUpdatingForPayload.jobPostSkills.push(skillData);
              }
            }
          });
          this.showReqSkillsModal = false;
          this.cdr.detectChanges();
          this.toastService.add({
            summary: 'Required skills',
            severity: 'success',
            detail: 'Job required skills added successfully. Please click on Update button to save changes.',
          });
          this.requiredSkills.forEach((skillCtrl: any) => {
            if (skillCtrl.skill.value) {
              const formObject = {
                skillID: skillCtrl.skill.value.skillID,
                skillName: skillCtrl.skill.value.skillName,
                yearsOfExperience: (skillCtrl.experience.value || 0) * 12 + (skillCtrl.experienceMonths.value || 0)
              };
              this.updateInterviewRoundArray(formObject, 'required');
            }
          });
          this.refreshInterviewRoundExperiences();
        } else {
          const desiredInRequired = this.desiredSkills.some((skillCtrl: any, idx: number) =>
            skillCtrl.skill.value && this.isSkillInOtherList('desired', idx)
          );
          if (desiredInRequired) {
            this.toastService.add({
              summary: 'Desired skills',
              severity: 'error',
              detail: 'Skill already added.',
            });
            return;
          }
          this.desiredSkills.forEach((skillCtrl: any, index: number) => {
            if (skillCtrl.skill.value) {
              const skillData = {
                skillID: skillCtrl.skill.value.skillID || 0,
                skillName: skillCtrl.skill.value.skillName || '',
                jobPostID: this.jobPostID,
                yearsOfExperience: (skillCtrl.experience.value || 0) * 12 + (skillCtrl.experienceMonths.value || 0),
                isRequired: false,
                jobSkillID: 0,
                isActive: true,
                isDeleted: false,
              };
              const existingIndex = this.desiredListSKills.findIndex(
                (skill: any) => skill.skillID === skillData.skillID || skill.skillName === skillData.skillName
              );
              if (existingIndex !== -1) {
                this.desiredListSKills[existingIndex] = skillData;
                const payloadIndex = this.clonedjobDetailsUpdatingForPayload.jobPostSkills.findIndex(
                  (item: any) => item.jobSkillID === this.desiredListSKills[existingIndex].jobSkillID
                );
                if (payloadIndex !== -1) {
                  this.clonedjobDetailsUpdatingForPayload.jobPostSkills[payloadIndex] = skillData;
                }
              } else {
                this.desiredListSKills.push(skillData);
                this.clonedjobDetailsUpdatingForPayload.jobPostSkills.push(skillData);
              }
            }
          });
          this.showDesSkillsModal = false;
          this.cdr.detectChanges();
          this.toastService.add({
            summary: 'Desired skills',
            severity: 'success',
            detail: 'Job desired skills added successfully. Please click on Update button to save changes.',
          });
          this.desiredSkills.forEach((skillCtrl: any) => {
            if (skillCtrl.skill.value) {
              const formObject = {
                skillID: skillCtrl.skill.value.skillID,
                skillName: skillCtrl.skill.value.skillName,
                yearsOfExperience: (skillCtrl.experience.value || 0) * 12 + (skillCtrl.experienceMonths.value || 0)
              };
              this.updateInterviewRoundArray(formObject, '');
            }
          });
          this.refreshInterviewRoundExperiences();
        }
        this.updateFiterSkill();
        break;
      }
    }
  }
  updateInterviewRoundArray(data: any, isRequired: any) {
    let itemMatch = this.existingDataChecker(data, isRequired);
    if (itemMatch.matched) {
      this.updateInterviewArray(data, itemMatch.index);
    } else {
      this.addInterviewRoundArray(data, isRequired);
      this.addBotInterviewRoundArray(
        data,
        isRequired == 'required' ? true : false
      );
    }
  }
  updateInterviewArray(data: any, index: any) {
    if (this.interviewRoundFromArray.controls[index]) {
      this.interviewRoundFromArray.controls[index]
        .get('yearsOfExperience')
        ?.setValue(data.yearsOfExperience);
      const formattedExperience = this.applyMonthsToYearAndMonths(data.yearsOfExperience);
      this.interviewRoundFromArray.controls[index]
        .get('candRelExperience')
        ?.setValue(formattedExperience);
      if (this.relatedSkillMode === 'automatic') {
        const autoExp = this.getAutoInterviewerExp(formattedExperience);
        this.interviewRoundFromArray.controls[index]
          .get('intRelExp')
          ?.setValue(autoExp);
      }
      this.jobInterviewRounds.forEach((rounds: any) => {
        if (rounds.interviewType == 1) {
          rounds.jobPostBotInterviewRoundSkillDetails.find((x: any) => x.skillID == data.skillID).yearsOfExperience = data.yearsOfExperience
        } else {
          rounds.jobPostInterviewRoundSkillDetails.find((x: any) => x.skillID == data.skillID).yearsOfExperience = data.yearsOfExperience
          rounds.interviewRoundSkills.find((x: any) => x.skillID == data.skillID).yearsOfExperience = data.yearsOfExperience
        }
      })
    }
  }
  existingDataChecker(data: any, isRequired: any) {
    let res: any = { matched: false };
    if (this.interviewRoundFromArray.value.length > 0) {
      this.interviewRoundFromArray.value.forEach(
        (intData: any, pointIndex: any) => {
          if (intData.skillID === data.skillID
          ) {
            res = { matched: true, index: pointIndex };
            return res;
          }
        }
      );
    }
    return res;
  }
  redraft() {
    this.jobPostFormGroup.patchValue({
      status: 'DRAFTED',
    });
    this.jobPostData.status = 'DRAFTED';
    this.onSave('header', false);
    this.onSaveAsDraft();
  }
  checkIfNotDeletedInterview(
    jobPostInterviewModel: IJobPostInterviewDetails[]
  ) {
    for (let i = 0; i < jobPostInterviewModel.length; i++) {
      if (!jobPostInterviewModel[i].isDeleted) {
        return true;
      }
    }
    return false;
  }
  onSaveAsDraft() {
    this.setJobDataObtained();
    if (this.jobPostData.status !== 'DRAFTED') {
      let err = '';
      if (
        this.jobPostFormGroup.controls.workPlace.value !==
        this.remoteLocationId &&
        !this.companyLocations.length
      ) {
        err += 'Location, ';
      }
      if (this.jobInterviewRounds.filter((x: any) => !x.isDeleted).length === 0) {
        this.toastService.add({
          summary: 'Required',
          severity: 'info',
          detail: 'please add interview round',
        });
        return;
      }
      if (
        [
          this.jobPostData?.jobPostQualifications.length,
          this.requiredListSkills.length,
          this.desiredListSKills.length,
        ].includes(0)
      ) {
        this.toastService.add({
          summary: 'Edit Job',
          severity: 'error',
          detail: 'Please fill up all the required fields.',
        });
        return;
      }
      if (!this.jobPostFormGroup.controls.workPlace.value) {
        err += 'Work Place, ';
      }
      if (
        !this.jobPostFormGroup.controls.requirement.value ||
        this.jobPostFormGroup.controls.requirement.value === 0
      ) {
        err += 'Open Positions, ';
      }
      if (!this.jobPostFormGroup.controls.jobType.value) {
        err += 'Job Type, ';
      }
      err = err.slice(0, err.length - 2);
      if (err.length) {
        this.toastService.add({
          summary: 'Edit Job',
          severity: 'error',
          detail: `Missing fields: ${err}`,
        });
        return;
      }
    }
    this.jobInterviewRounds = this.jobInterviewRounds.filter((x: any) => !x.isDeleted);
    for (const x of this.jobInterviewRounds) {
      const isNewRound = !x.jobPostInterviewDetailID || x.jobPostInterviewDetailID === 0;
      if (!isNewRound) continue;
      if (x.interviewType === 1) {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostBotInterviewRoundSkillDetails?.some((item: any) => item.skillID === skill.skillID)
        );
        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return;
        }
      } else if (x.interviewType == 2 && x.interviewingType == "Technical") {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostInterviewRoundSkillDetails?.some((item: any) => item.skillID === skill.skillID)
        );
        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return;
        }
      }
    }
    let finalPayload: any = this.preparePayload(
      this.updatedBasicDetailParts,
      this.updatedHeaderParts,
      this.jobPostData.jobPostLocations,
      this.jobPostData.jobPostQualifications
    );
    if (finalPayload.jobPostBasicDetails && Object.keys(finalPayload.jobPostBasicDetails).length > 0) {
      const currentPOCIDs = this.selectedPOCIDs ?? this.pocIdPayload ?? [];
      finalPayload.jobPostBasicDetails.POCIDs = currentPOCIDs;
      finalPayload.jobPostBasicDetails.poc = (currentPOCIDs.length > 0) ? currentPOCIDs[0] : 0;
      finalPayload.jobPostBasicDetails.watcherIDs = this.selectedWatcherIDs;
      delete finalPayload.jobPostBasicDetails.jobPostPOCDTO;
    } else {
      finalPayload.jobPostBasicDetails = null;
    }
    if (finalPayload.jobPostHeader && Object.keys(finalPayload.jobPostHeader).length === 0) {
      finalPayload.jobPostHeader = null;
    }
    if (finalPayload.isDraftJob === false && (!finalPayload.jobPostHeader || Object.keys(finalPayload.jobPostHeader).length === 0)) {
      finalPayload.jobPostHeader = {
        jobPostID: this.jobPostID,
        title: this.jobPostData.title,
        description: this.jobPostData.description,
        status: 'ACTIVE',
        modifiedBy: this.loginData.email,
        modifiedDate: new Date().toISOString()
      };
      if (finalPayload.ModifiedObjectNames.indexOf(EditJobModalTypes.JobPostHeader) === -1) {
        finalPayload.ModifiedObjectNames.push(EditJobModalTypes.JobPostHeader);
      }
    }
    if (this.jobStatus.toLowerCase() === 'drafted' && finalPayload.isDraftJob === false) {
      const currentDateTime = new Date();
      finalPayload.createdDate = currentDateTime;
      if (finalPayload.jobPostBasicDetails && Object.keys(finalPayload.jobPostBasicDetails).length > 0) {
        finalPayload.jobPostBasicDetails.createdDate = currentDateTime;
      }
    }
    finalPayload.jobPostInterviewDetails = JSON.parse(JSON.stringify(this.jobInterviewRounds))
    finalPayload.jobPostInterviewDetails.forEach((val: any, idx: number) => {
      const cleanInterviewDetail: any = {
        jobPostInterviewDetailID: val.jobPostInterviewDetailID || 0,
        jobPostID: val.jobPostID,
        interviewType: val.interviewType,
        interviewingType: val.interviewingType,
        interviewerExperence: val.interviewerExperence,
        round: val.round,
        maxCandidatesAccept: val.maxCandidatesAccept,
        appearance: val.appearance,
        attitude: val.appearance,
        communication: val.communication,
        technicalAbilty: val.technicalAbilty,
        presentation: val.presentation,
        isActive: val.isActive,
        isDeleted: val.isDeleted || false,
        isAutomatic: val.isAutomatic,
        isCodeTest: val.isCodeTest,
        byPassSkillSet: val.byPassSkillSet,
        includeExternalInterviewer: val.includeExternalInterviewer,
        internalInterviewerIds: val.internalInterviewerIds || [],
        externalInterviewerIds: val.externalInterviewerIds || [],
        hourlyRate: val.hourlyRate,
        difficultyLevels: val.difficultyLevels,
        isFacialTracking: val.isFacialTracking,
        isVerifiedExternalInterviewer: val.IsVerifiedExternalInterviewer,
        codingInterviewTime: val.codingInterviewTime ?? null,
        codingTestPassPercentage: val.codingTestPassPercentage ?? null,
        codingTestAttempts: val.codingTestAttempts ?? null,
        relevantSkillsForRound: val.relevantSkillsForRound || [],
        jobPostBotInterviewRoundSkillDetails: [],
        jobPostInterviewRoundSkillDetails: []
      };
      if (val?.interviewType === 5) {
        const welcomeMsg = val.welcomeInterviewMessage ?? val.WelcomeInterviewMessage ?? null;
        let questions: string[] = [];
        if (val?.telephonicInterviewQuestions && Array.isArray(val.telephonicInterviewQuestions)) {
          questions = (val.telephonicInterviewQuestions as any[]).map((q: any) => {
            if (typeof q === 'string') {
              try {
                const parsed = JSON.parse(q);
                const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
                return JSON.stringify({ questionID: parsed.questionID ?? null, question: parsed.question ?? '', answer: parsed.answer ?? '', isDefault: parsed.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg });
              } catch {
                return JSON.stringify({ questionID: null, question: q, answer: '', isDefault: false, timePerQuestion: null, welcomeInterviewMessage: welcomeMsg });
              }
            }
            const tp = q?.timePerQuestion ?? q?.TimePerQuestion;
            const obj = { questionID: q?.questionID ?? null, question: (q?.question ?? '').trim(), answer: (q?.answer ?? '').trim(), isDefault: q?.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg };
            return obj.question ? JSON.stringify(obj) : null;
          }).filter((s: string | null): s is string => s != null && s !== '');
        } else if (val?.TelephonicQuestions && Array.isArray(val.TelephonicQuestions)) {
          questions = val.TelephonicQuestions.map((s: string) => {
            if (typeof s !== 'string' || !s.trim()) return null;
            try {
              const parsed = JSON.parse(s);
              const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
              return JSON.stringify({ questionID: parsed.questionID ?? null, question: parsed.question ?? '', answer: parsed.answer ?? '', isDefault: parsed.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg });
            } catch {
              return JSON.stringify({ questionID: null, question: s.trim(), answer: '', isDefault: false, timePerQuestion: null, welcomeInterviewMessage: welcomeMsg });
            }
          }).filter((s: string | null): s is string => s != null);
        } else if (val?.telephonicQuestions && Array.isArray(val.telephonicQuestions)) {
          questions = val.telephonicQuestions.map((s: string) => {
            if (typeof s !== 'string' || !s.trim()) return null;
            try {
              const parsed = JSON.parse(s);
              const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
              return JSON.stringify({ questionID: parsed.questionID ?? null, question: parsed.question ?? '', answer: parsed.answer ?? '', isDefault: parsed.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg });
            } catch {
              return JSON.stringify({ questionID: null, question: s.trim(), answer: '', isDefault: false, timePerQuestion: null, welcomeInterviewMessage: welcomeMsg });
            }
          }).filter((s: string | null): s is string => s != null);
        }
        cleanInterviewDetail.TelephonicQuestions = questions.length ? questions : null;
        cleanInterviewDetail.welcomeInterviewMessage = welcomeMsg;
      }
      if (val?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
        val.jobPostBotInterviewRoundSkillDetails?.forEach((bval: any) => {
          const cleanBotSkill = {
            jobPostBotInterviewRoundSkillDetailsID: bval?.jobPostBotInterviewRoundSkillDetailsID || 0,
            jobPostInterviewDetailID: val.jobPostInterviewDetailID,
            skillID: bval.skillID,
            isActive: bval.isActive !== false,
            isDeleted: bval.isDeleted || false,
            beginner: bval.beginner || null,
            intermediate: bval.intermediate || null,
            expert: bval.expert || null,
            beginnerTimeDuration: bval.beginnerTimeDuration || null,
            intermediateTimeDuration: bval.intermediateTimeDuration || null,
            expertTimeDuration: bval.expertTimeDuration || null,
            beginnerWeightage: bval.beginnerWeightage || null,
            intermediateWeightage: bval.intermediateWeightage || null,
            expertWeightage: bval.expertWeightage || null,
            passPercentage: bval.passPercentage || null,
            isRequired: bval.isRequired || false
          };
          cleanInterviewDetail.jobPostBotInterviewRoundSkillDetails.push(cleanBotSkill);
        });
      } else if (val?.jobPostInterviewRoundSkillDetails?.length > 0) {
        val.jobPostInterviewRoundSkillDetails.forEach((skill: any) => {
          const cleanSkill = {
            jobPostInterviewRoundSkillDetailsID: skill.jobPostInterviewRoundSkillDetailsID || 0,
            jobPostInterviewDetailID: val.jobPostInterviewDetailID,
            skillID: skill.skillID,
            skillName: skill.skillName || null,
            interviewerRelativeExperience: val.intRelExp,
            isMandatory: skill.isMandatory,
            yearsOfExperience: skill.yearsOfExperience
          };
          cleanInterviewDetail.jobPostInterviewRoundSkillDetails.push(cleanSkill);
        })
      }
      finalPayload.jobPostInterviewDetails[idx] = cleanInterviewDetail;
    });
    finalPayload.jobPostSkills.forEach((e: any) => {
      if (e?.isDeleted) {
        finalPayload.jobPostInterviewDetails.forEach((dat: any) => {
          if (dat.jobPostBotInterviewRoundSkillDetails.length > 0) {
            dat.jobPostBotInterviewRoundSkillDetails.forEach((botSkill: any, index: any) => {
              if (botSkill?.skillID == e.skillID) {
                if (!finalPayload.ModifiedObjectNames.includes('jobpostinterviewdetails')) {
                  finalPayload.ModifiedObjectNames.push('jobpostinterviewdetails');
                }
                dat.jobPostBotInterviewRoundSkillDetails[index].isDeleted = true
              }
            })
          }
          if (dat.jobPostInterviewRoundSkillDetails.length > 0) {
            dat.jobPostInterviewRoundSkillDetails.forEach((mainSkill: any, index: any) => {
              if (mainSkill?.skillID == e.skillID) {
                if (!finalPayload.ModifiedObjectNames.includes('jobpostinterviewdetails')) {
                  finalPayload.ModifiedObjectNames.push('jobpostinterviewdetails');
                }
                dat.jobPostInterviewRoundSkillDetails[index].isDeleted = true
              }
            })
          }
        })
      }
    })
    if (finalPayload?.jobPostInterviewDetails?.length > 0) {
      finalPayload.jobPostInterviewDetails.forEach((round: any) => {
        if (round.interviewType === 4 && round.difficultyLevels) {
          round.isCodeTest = true;
        } else if (round.interviewType === 2 && round.difficultyLevels) {
          round.isCodeTest = true;
        } else {
          round.isCodeTest = false;
          round.difficultyLevels = null;
        }
        if (round.isCodeTest && !round.difficultyLevels) {
          round.difficultyLevels = 'Not Selected';
        }
      });
    }
    this.interviewTypeChange();
    if (finalPayload?.jobPostInterviewDetails.length) {
      finalPayload.jobPostInterviewDetails.forEach((x: any) => {
        if (!x.jobPostInterviewDetailID) {
          x.jobPostInterviewDetailID = 0
        }
        if (x.interviewType == 1) {
          if (x?.jobPostBotInterviewRoundSkillDetails.length) {
            x.jobPostBotInterviewRoundSkillDetails.forEach((y: any) => {
              if (!y.jobPostInterviewDetailID) {
                y.jobPostInterviewDetailID = 0
              }
            })
          }
        }
      })
    }
    if (finalPayload?.jobPostInterviewDetails?.length > 0) {
      if (!finalPayload.ModifiedObjectNames.includes('jobpostinterviewdetails')) {
        finalPayload.ModifiedObjectNames.push('jobpostinterviewdetails');
      }
    }
    this.loadingService.showLoading();
    this.jobPostService.updateJobPost(finalPayload).subscribe({
      next: (data) => {
        setTimeout(() => {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'success',
            detail: 'Job updated successfully.',
          });
        });
        this.loadingService.hideLoading();
        this.router.navigate(['/company/jobs']);
      },
      error: (err) => {
        const errorMessage = this.userService.getErrorMassage();
        const result =
          errorMessage === 'undefined' ? 'occurred.' : errorMessage;
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Edit Jobs',
          severity: 'error',
          detail: `Error ${result}`,
        });
        this.jobInterviewRounds = JSON.parse(JSON.stringify(this.jobPostData?.jobPostInterviewDetails || []));
      },
    });
  }
  setStates(countryId: number | null): void {
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
  }
  onCountryChange() {
    this.cities = []
    this.locationFormGroup.controls.zipCode.setValue('')
    this.locationFormGroup.controls.cityID.setValue(null)
  }
  setCities(stateId: number): void {
    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }
  onBack(): void {
    this.router.navigate(['/company/jobs']);
  }
  deleteQualification(qualification: any): void {
    const index =
      this.jobPostData?.jobPostQualifications.indexOf(qualification);
    const setIndexCloneUPdateOneForPayloadToo =
      this.clonedjobDetailsUpdatingForPayload.jobPostQualifications.findIndex(
        (qData: any) =>
          qData.jobPostQualificationID === qualification.jobPostQualificationID
      );
    this.clonedjobDetailsUpdatingForPayload.jobPostQualifications[
      setIndexCloneUPdateOneForPayloadToo
    ].isDeleted = true;
    if (index > -1) {
      this.jobPostData?.jobPostQualifications.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Job Qualification',
      severity: 'success',
      detail:
        'Job Qualification has been removed successfully. Please click on Update button to save changes.',
    });
    this.isNotUpdating = false;
    this.setJobDataObtained();
  }
  deleteSkill(skill: IJobPostSkill, isRequired: boolean = false): void {
    const listSkills = isRequired
      ? this.requiredListSkills
      : this.desiredListSKills;
    const index = listSkills.indexOf(skill);
    const setIndexCloneUPdateOneForPayloadToo =
      this.clonedjobDetailsUpdatingForPayload.jobPostSkills.findIndex(
        (sData: any) => sData.jobSkillID === listSkills[index].jobSkillID
      );
    this.clonedjobDetailsUpdatingForPayload.jobPostSkills[
      setIndexCloneUPdateOneForPayloadToo
    ].isDeleted = true;
    if (index > -1) {
      listSkills.splice(index, 1);
      this.toastService.add({
        summary: 'Job Skills',
        severity: 'success',
        detail:
          'Job Skill has been removed successfully. Please click on Update button to save changes.',
      });
    }
    if (this.jobInterviewRounds.length >= 1) {
      this.updateJobInterviewRonds(skill, isRequired ? 'required' : '');
      this.jobInterviewRounds?.forEach((x: any) => {
        if (x.jobPostBotInterviewRoundSkillDetails?.length > 0) {
          let ind = x.jobPostBotInterviewRoundSkillDetails.findIndex(
            (it: any) => it?.skillID === skill?.skillID
          );
          if (ind != -1) {
            x.jobPostBotInterviewRoundSkillDetails.splice(ind, 1);
          }
          let mandatoryArray: any = [];
          let skills: any = [];
          let interviewerRelevantExperience: any = [];
          x.jobPostBotInterviewRoundSkillDetails.forEach((item: any) => {
            mandatoryArray.push(item?.isRequired);
            skills.push(item?.skillID);
            interviewerRelevantExperience.push(
              this.applyMonthsToYearAndMonths(item?.experience * 12)
            );
          });
          x.Mandatory = mandatoryArray;
          x.skills = skills;
          x.interviewerRelevantExperience = interviewerRelevantExperience;
        }
      });
    }
    if (this.interviewRoundFromArray.value.length >= 1) {
      let index = this.interviewRoundFromArray.value.findIndex((item: any) => {
        return item.skillID === skill.skillID;
      });
      this.interviewRoundFromArray.removeAt(index);
    }
    if (this.interviewRoundFromArray.value.length >= 1) {
    }
    this.isNotUpdating = false;
    this.setJobDataObtained();
    this.updateFiterSkill();
  }
  updateJobInterviewRonds(skill: any, type: any) {
    if (this.jobInterviewRounds.length >= 1) {
      for (let i = 0; i < this.jobInterviewRounds.length; i++) {
        let round = this.jobInterviewRounds[i];
        for (let j = 0; j < round.interviewRoundSkills.length; j++) {
          let item = round.interviewRoundSkills[j];
          if (item.skillID === skill.skillID) {
            round.interviewRoundSkills.splice(j, 1);
            round.Mandatory.splice(j, 1);
            round.interviewerRelevantExperience.splice(j, 1);
            round.skills.splice(j, 1);
            j--;
          }
        }
      }
    }
  }
  isDetailValid() {
    if (
      this.jobPostFormGroup.get('jobTitle')?.value === null ||
      this.jobPostFormGroup.get('jobTitle')?.value === '' ||
      this.jobPostFormGroup.get('jobDescription')?.value === null ||
      this.jobPostFormGroup.get('jobDescription')?.value === '' ||
      this.jobPostFormGroup.get('status')?.value === null ||
      this.jobPostFormGroup.get('status')?.value === ''
    ) {
      return true;
    }
    return false;
  }
  isBasicDetailValid() {
    if (
      this.jobPostFormGroup.get('industry')?.value === null ||
      this.jobPostFormGroup.get('industry')?.value === 0 ||
      this.jobPostFormGroup.get('jobType')?.value === null ||
      this.jobPostFormGroup.get('jobType')?.value === 0 ||
      this.jobPostFormGroup.get('departmentID')?.value === null ||
      this.jobPostFormGroup.get('departmentID')?.value === 0 ||
      this.jobPostFormGroup.get('workPlace')?.value === null ||
      this.jobPostFormGroup.get('workPlace')?.value === 0 ||
      this.jobPostFormGroup.get('interviewRound')?.value === null ||
      this.jobPostFormGroup.get('interviewRound')?.value === 0 ||
      this.jobPostFormGroup.get('payScalePeriod')?.value === null ||
      this.jobPostFormGroup.get('payScalePeriod')?.value === 0 ||
      this.jobPostFormGroup.get('joiningPeriod')?.value === null ||
      this.jobPostFormGroup.get('joiningPeriod')?.value === 0
    ) {
      return true;
    }
    return false;
  }
  isQualificationValid() {
    for (const qual of this.qualifications) {
      if (
        !qual.qualification.value ||
        qual.qualification.value === null ||
        qual.qualification.value === 0
      ) {
        return true;
      }
    }
    return false;
  }
  ckeckSpecializations(control: FormControl, event: any) {
    let temp = this.jobPostData?.jobPostQualifications.map((e: any) => {
      return e.specializationID;
    });
    let eventValue = event.value;
    let count = temp.filter((value: any) => value === eventValue).length;
    if (count >= 1) {
      control.setValue(null);
      this.toastService.add({
        summary: 'Add specialization ',
        severity: 'error',
        detail: 'Specialization already added.',
      });
    }
  }
  updateQualification(
    mode: string,
    qualification: any = null,
    index: number = 0
  ) {
    this.mode = mode;
    this.selectedIndex = index;
    this.currentUpdateData = null;
    if (mode === 'edit') {
      this.qualifications = [];
      this.jobPostData?.jobPostQualifications?.forEach((qual: any) => {
        const newFormControlData: any = {
          qualification: new FormControl(
            qual?.qualificationID || null,
            Validators.required
          ),
          specialization: new FormControl<number | null>(
            qual?.specializationID || null,
          ),
          qualificationOptions: this.masterData?.qualifications ?? [],
          specializationOptions: this.masterData?.specializations.filter(
            (f) => f.qualificationID === qual?.qualificationID
          ) ?? [],
        };
        if (newFormControlData.specializationOptions.length === 0) {
          newFormControlData.specializationOptions = this.masterData?.specializations || [];
        }
        this.qualifications.push(newFormControlData);
      });
      if (this.qualifications.length === 0) {
        this.qualifications.push(
          this.jobPostService.getQualificationControls(
            this.masterData.qualifications
          )
        );
      }
    } else {
      this.qualifications = [
        this.jobPostService.getQualificationControls(
          this.masterData.qualifications
        )
      ];
      if (this.qualifications[0]) {
        this.qualifications[0].specializationOptions = this.masterData?.specializations || [];
      }
    }
    this.showQualificationModal = true;
  }
  openQualificationModal(): void {
    this.mode = 'add';
    this.currentUpdateData = null;
    this.selectedIndex = -1;
    this.qualificationFormGroup.reset();
    this.latestValueofParticularSection = {
      qualification: null,
      specialization: null,
    };
    this.qualifications = [
      this.jobPostService.getQualificationControls(
        this.masterData.qualifications
      )
    ];
    if (this.qualifications[0]) {
      this.qualifications[0].specializationOptions = this.masterData?.specializations || [];
    }
    this.showQualificationModal = true;
  }
  updateSkill(skill: IJobPostSkill, isRequired: boolean): void {
    this.currentUpdateData = skill;
    if (isRequired) {
      this.jobPostFormGroup.controls.requiredExperience.setValue(
        skill.yearsOfExperience
      );
      this.showReqSkillsModal = true;
    } else {
      this.jobPostFormGroup.controls.desiredExperience.setValue(
        skill.yearsOfExperience
      );
      this.showDesSkillsModal = true;
    }
  }
  onModalHide() {
    if (this.mode !== 'edit') {
      this.resetControls();
    }
    if (!this.showReqSkillsModal && !this.showDesSkillsModal) {
      this.showSkillsModal = false;
    }
    this.duplicateSkillErrors = {};
    this.duplicateSkillMessages = {};
  }
  openRequiredSkillsModal() {
    this.showSkillsModal = false;
    this.showReqSkillsModal = true;
    this.duplicateSkillErrors = {};
    this.duplicateSkillMessages = {};
    if (this.requiredSkills.length === 0) {
      this.requiredSkills = [{
        skill: new FormControl(null, []),
        experience: new FormControl(1, []),
        experienceMonths: new FormControl(0, [])
      }];
    }
    this.updateDuplicateErrorStates('required');
  }
  openDesiredSkillsModal() {
    this.showSkillsModal = false;
    this.showDesSkillsModal = true;
    this.duplicateSkillErrors = {};
    this.duplicateSkillMessages = {};
    if (this.desiredSkills.length === 0) {
      this.desiredSkills = [{
        skill: new FormControl(null, []),
        experience: new FormControl(1, []),
        experienceMonths: new FormControl(0, [])
      }];
    }
    this.updateDuplicateErrorStates('desired');
  }
  addRequiredSkill() {
    const newSkill = {
      skill: new FormControl(null, []),
      experience: new FormControl(1, []),
      experienceMonths: new FormControl(0, [])
    };
    this.requiredSkills.push(newSkill);
    this.updateDuplicateErrorStates('required');
  }
  addDesiredSkill() {
    const newSkill = {
      skill: new FormControl(null, []),
      experience: new FormControl(1, []),
      experienceMonths: new FormControl(0, [])
    };
    this.desiredSkills.push(newSkill);
    this.updateDuplicateErrorStates('desired');
  }
  removeRequiredSkillFromModal(index: number) {
    if (this.requiredSkills.length > 1) {
      this.requiredSkills.splice(index, 1);
      this.clearAllDuplicateErrors('required');
      this.updateDuplicateErrorStates('required');
    }
  }
  removeDesiredSkillFromModal(index: number) {
    if (this.desiredSkills.length > 1) {
      this.desiredSkills.splice(index, 1);
      this.clearAllDuplicateErrors('desired');
      this.updateDuplicateErrorStates('desired');
    }
  }
  validateExperienceYears(event: any, skillCtrl: any) {
    const inputValue = event.target.value;
    if (inputValue === '' || inputValue === null || inputValue === undefined) {
      return;
    }
    const value = parseInt(inputValue);
    if (isNaN(value)) {
      if (inputValue.trim() !== '') {
        skillCtrl.experience.setValue(1);
      }
      return;
    }
    if (value > 99) {
      skillCtrl.experience.setValue(99);
    } else if (value < 1) {
      skillCtrl.experience.setValue(1);
    } else {
      skillCtrl.experience.setValue(value);
    }
    this.updateInterviewRoundExperience(skillCtrl);
  }
  onExperienceYearsBlur(event: any, skillCtrl: any) {
    const inputValue = event.target.value;
    if (inputValue === '' || inputValue === null || inputValue === undefined) {
      skillCtrl.experience.setValue(1);
      this.updateInterviewRoundExperience(skillCtrl);
    }
  }
  validateExperienceMonths(event: any, skillCtrl: any) {
    const inputValue = event.target.value;
    if (inputValue === '' || inputValue === null || inputValue === undefined) {
      return;
    }
    const value = parseInt(inputValue);
    if (isNaN(value)) {
      if (inputValue.trim() !== '') {
        skillCtrl.experienceMonths.setValue(0);
      }
      return;
    }
    if (value > 11) {
      skillCtrl.experienceMonths.setValue(11);
    } else if (value < 0) {
      skillCtrl.experienceMonths.setValue(0);
    } else {
      skillCtrl.experienceMonths.setValue(value);
    }
  }
  onExperienceMonthsBlur(event: any, skillCtrl: any) {
    const inputValue = event.target.value;
    if (inputValue === '' || inputValue === null || inputValue === undefined) {
      skillCtrl.experienceMonths.setValue(0);
    }
  }
  updateInterviewRoundExperience(skillCtrl: any) {
    if (this.relatedSkillMode === 'automatic' && this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
      const skillID = skillCtrl.skill.value;
      const interviewRoundControl = this.interviewRoundFromArray.controls.find((ctrl: any) =>
        ctrl.get('skillID')?.value === skillID
      );
      if (interviewRoundControl) {
        const years = skillCtrl.experience.value || 0;
        const months = skillCtrl.experienceMonths.value || 0;
        const totalMonths = (years * 12) + months;
        const formattedExperience = this.applyMonthsToYearAndMonths(totalMonths);
        interviewRoundControl.get('candRelExperience')?.setValue(formattedExperience);
        const autoExp = this.getAutoInterviewerExp(formattedExperience);
        interviewRoundControl.get('intRelExp')?.setValue(autoExp);
      }
    }
  }
  onlyNumbers(event: KeyboardEvent): boolean {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault();
      return false;
    }
    return true;
  }
  checkLocationUpdating(): boolean {
    const cloneLocation = JSON.parse(
      JSON.stringify(this.latestValueofParticularSection, [
        'cityID',
        'countryID',
        'stateID',
        'streetAddress',
        'zipCode',
      ])
    );
    const updatedLocations = JSON.parse(
      JSON.stringify(this.locationFormGroup.getRawValue(), [
        'cityID',
        'countryID',
        'stateID',
        'streetAddress',
        'zipCode',
      ])
    );
    if (this.deepValueEqual(cloneLocation, updatedLocations)) {
      return true;
    } else {
      return false;
    }
  }
  checkInterviewUpdating(): boolean {
    let obtainInterviewDetailsFormGroupValue =
      this.jobPostInterviewFormGroup.getRawValue() as any;
    let data = {
      ...obtainInterviewDetailsFormGroupValue,
      round: +obtainInterviewDetailsFormGroupValue.round,
      appearance: +obtainInterviewDetailsFormGroupValue.appearance,
      attitude: +obtainInterviewDetailsFormGroupValue.attitude,
      communication: +obtainInterviewDetailsFormGroupValue.communication,
      presentation: +obtainInterviewDetailsFormGroupValue.presentation,
      technicalAbilty: +obtainInterviewDetailsFormGroupValue.technicalAbilty,
    };
    const updatedInterviewDetail = JSON.parse(
      JSON.stringify(data, [
        'round',
        'interviewType',
        'interviewingType',
        'interviewingRole',
        'maxCandidatesAccept',
        'interviewerExperence',
        'includeExternalInterviewer',
        'communication',
        'technicalAbilty',
        'attitude',
        'appearance',
        'presentation',
        'IsVerifiedExternalInterviewer',
      ])
    );
    const cloneInterviewDetail = JSON.parse(
      JSON.stringify(this.latestValueofParticularSection, [
        'round',
        'interviewType',
        'interviewingType',
        'interviewingRole',
        'maxCandidatesAccept',
        'interviewerExperence',
        'includeExternalInterviewer',
        'communication',
        'technicalAbilty',
        'attitude',
        'appearance',
        'presentation',
        'IsVerifiedExternalInterviewer',
      ])
    );
    if (this.deepValueEqual(cloneInterviewDetail, updatedInterviewDetail)) {
      return true;
    } else {
      return false;
    }
  }
  checkQualificationUpdating() {
    const updatedQualification = {
      ...this.qualificationFormGroup.getRawValue(),
    };
    const cloneQualification = { ...this.latestValueofParticularSection };
    if (this.deepValueEqual(cloneQualification, updatedQualification)) {
      return true;
    } else {
      return false;
    }
  }
  checkBasicDetailUpdating(): boolean {
    const cloneBasicDetail = { ...this.latestValueofParticularSection };
    let data = this.jobPostFormGroup.getRawValue();
    const updatedBasicDetail = JSON.parse(
      JSON.stringify(data, [
        'industry',
        'jobTitle',
        'jobType',
        'compensationMin',
        'compensationMax',
        'interviewRound',
        'payScalePeriod',
        'joiningPeriod',
        'jobDescription',
        'workPlace',
        'pointOfContact',
        'departmentID',
        'expiryDate',
        'requirement',
        'requiredSkills',
        'requiredExperience',
        'desiredExperience',
        'desiredSkills',
        'jobBenefits',
        'aboutCompany',
        'status',
        'IsVerifiedCandidate',
      ])
    );
    if (this.deepValueEqual(cloneBasicDetail, updatedBasicDetail)) {
      return true;
    } else {
      return false;
    }
  }
  checkHeaderUpdating(): boolean {
    const { jobTitle, jobDescription, status } = this.jobPostFormGroup.getRawValue();
    const statusValue = status as string | { code?: string };
    const statusCode = typeof statusValue === 'object' && statusValue != null && 'code' in statusValue
      ? (statusValue as { code: string }).code
      : statusValue;
    const normalizedDescription = this.stripHtmlTags(jobDescription);
    const updatedDataHeader = {
      title: jobTitle ?? '',
      description: normalizedDescription ?? '',
      status: statusCode ?? null,
    };
    const latest = this.latestValueofParticularSection || {};
    const cloneDataHeader = {
      title: latest.title ?? '',
      description: this.stripHtmlTags(latest.description),
      status: latest.status ?? null,
    };
    if (this.deepValueEqual(cloneDataHeader, updatedDataHeader)) {
      return true;
    } else {
      return false;
    }
  }
  resetControls() {
    this.locationControls = this.jobPostService.getLocationControls(
      this.masterData.countries
    );
    this.qualificationControls = this.jobPostService.getQualificationControls(
      this.masterData.qualifications
    );
    this.jobPostFormGroup.controls.requiredSkills.setValue(null);
    this.jobPostFormGroup.controls.requiredExperience.setValue(1);
    this.jobPostFormGroup.controls.requiredExperienceMonths.setValue(0);
    this.jobPostFormGroup.controls.desiredSkills.setValue(null);
    this.jobPostFormGroup.controls.desiredExperience.setValue(1);
    this.jobPostFormGroup.controls.desiredExperienceMonths.setValue(0);
    this.qualificationControls.qualification.setValue(null);
    this.qualificationControls.specialization.setValue(null);
    this.jobPostFormGroup.markAsUntouched();
    this.currentUpdateData = null;
  }
  addQualification(): void {
    const newQualification = this.jobPostService.getQualificationControls(
      this.masterData.qualifications
    );
    newQualification.specializationOptions = this.masterData?.specializations || [];
    newQualification.qualification.setValue(null);
    newQualification.specialization.setValue(null);
    this.qualifications.push(newQualification);
  }
  removeQualificationFromModal(index: number): void {
    this.qualifications.splice(index, 1);
  }
  onQualificationChange(event: any, index: number): void {
    const qualificationValue = event?.qualificationID || event;
    this.qualifications[index].qualification.setValue(qualificationValue);
    this.setSpecializations(index);
  }
  setSpecializations(index: number): void {
    if (!this.qualifications[index]) {
      return;
    }
    const selectedQualification = this.qualifications[index].qualification.value;
    const currentSpecialization = this.qualifications[index].specialization.value;
    if (selectedQualification) {
      this.qualifications[index].specializationOptions = this.masterData.specializations.filter(
        (spec: any) => spec.qualificationID === selectedQualification
      );
      const isSpecializationValid = this.qualifications[index].specializationOptions.some(
        (spec: any) => spec.specializationID === currentSpecialization
      );
      if (!isSpecializationValid) {
        this.qualifications[index].specialization.setValue(null);
      }
    } else {
      this.qualifications[index].specializationOptions = this.masterData.specializations;
    }
  }
  openBasicDetailsModal() {
    this.showBasicDetailsModal = true;
    this.setJobDataObtained();
    if (this.jobPostData.expiryDate) {
      this.testDate = new Date(this.jobPostData.expiryDate);
    }
    this.latestValueofParticularSection = JSON.parse(
      JSON.stringify(this.jobPostFormGroup.getRawValue(), [
        'industry',
        'jobTitle',
        'jobType',
        'compensationMin',
        'compensationMax',
        'interviewRound',
        'payScalePeriod',
        'joiningPeriod',
        'jobDescription',
        'workPlace',
        'pointOfContact',
        'departmentID',
        'expiryDate',
        'requirement',
        'requiredSkills',
        'requiredExperience',
        'desiredExperience',
        'desiredSkills',
        'jobBenefits',
        'aboutCompany',
        'status',
        'POCIDs',
        'IsVerifiedCandidate'
      ])
    );
  }
  openHeaderModal() {
    this.showHeaderModal = true;
    const controls = this.jobPostFormGroup.controls;
    const { title, status, description } = this.jobPostData || {};
    const plainDescription = this.stripHtmlTags(description);
    controls.jobTitle.setValue(title);
    controls.status.setValue(status);
    controls.jobDescription.setValue(plainDescription);
    this.quillValue = plainDescription;
    this.latestValueofParticularSection = {
      title: title ?? '',
      description: plainDescription ?? '',
      status: status ?? null,
    };
  }
  changedEditor(e: any) {
    setTimeout(() => {
      this.jobPostFormGroup.patchValue({ jobDescription: this.quillValue });
    }, 0);
  }
  populateFormForEdit(selectedFormGroup: FormGroup, media: any) {
    selectedFormGroup.patchValue(media);
  }
  resetLocation() {
    this.locationFormGroup.reset();
  }
  public editParticularData<T>(
    selectedFormGroup: FormGroup,
    selectedData: any,
    selectedDataKey: string,
    index: number
  ): void {
    this.isEditing = true;
    this.selectedDataIndexWhileEditing = index;
    if (selectedDataKey === 'Location') {
      this.recentlyOpened = false;
      this.setStates(selectedData.countryID);
      this.setCities(selectedData.stateID);
    } else if (selectedDataKey === 'InterviewDetail') {
      const originalData = selectedData;
      if (originalData.interviewRoundSkills && originalData.interviewRoundSkills.length > 0) {
        selectedData = originalData;
      } else {
        selectedData = this.jobInterviewRounds[this.selectedDataIndexWhileEditing];
      }
      if (selectedData.interviewType === 2 && selectedData.isCodeTest) {
        this.isCodingTestEnabled = true;
        this.showDifficultyLevel = true;
      } else {
        this.isCodingTestEnabled = false;
        this.showDifficultyLevel = false;
      }
    }
    if (selectedData.interviewType == 1) {
      this.botInterviewRoundFromArray.clear();
      this.requiredListSkills.forEach((reqSkil: any) => {
        let ind = selectedData.jobPostBotInterviewRoundSkillDetails.findIndex(
          (tempReqSkill: any) => tempReqSkill.skillID == reqSkil.skillID
        );
        if (ind == -1) {
          let fo = <any>{};
          fo.beginner = null;
          fo.beginnerTimeDuration = null;
          fo.beginnerWeightage = null;
          fo.expert = null;
          fo.experience = this.applyMonthsToYearAndMonths(reqSkil.yearsOfExperience);
          fo.yearsOfExperience = this.applyMonthsToYearAndMonths(reqSkil.yearsOfExperience);
          fo.expertTimeDuration = null;
          fo.expertWeightage = null;
          fo.intermediate = null;
          fo.intermediateTimeDuration = null;
          fo.intermediateWeightage = null;
          fo.jobPostBotInterviewRoundSkillDetailsID = 0;
          fo.jobPostInterviewDetailID = 0;
          fo.passPercentage = null;
          fo.isRequired = true;
          fo.skillID = reqSkil.skillID;
          selectedData.jobPostBotInterviewRoundSkillDetails.push(fo);
        }
      });
      selectedData.jobPostBotInterviewRoundSkillDetails.forEach((detail: any) => {
        if (detail.beginner === 0) {
          detail.beginner = null;
        }
        if (detail.intermediate === 0) {
          detail.intermediate = null;
        }
        if (detail.expert === 0) {
          detail.expert = null;
        }
        if (detail.passPercentage === 0) {
          detail.passPercentage = null;
        }
      });
      this.desiredListSKills.forEach((desired: any) => {
        let ind = selectedData.jobPostBotInterviewRoundSkillDetails.findIndex(
          (temDesired: any) => temDesired.skillID == desired.skillID
        );
        if (ind == -1) {
          let fo = <any>{};
          fo.beginner = null;
          fo.beginnerTimeDuration = null;
          fo.beginnerWeightage = null;
          fo.expert = null;
          fo.experience = this.applyMonthsToYearAndMonths(desired.yearsOfExperience);
          fo.yearsOfExperience = this.applyMonthsToYearAndMonths(desired.yearsOfExperience);
          fo.expertTimeDuration = null;
          fo.expertWeightage = null;
          fo.intermediate = null;
          fo.intermediateTimeDuration = null;
          fo.intermediateWeightage = null;
          fo.jobPostBotInterviewRoundSkillDetailsID = 0;
          fo.jobPostInterviewDetailID = 0;
          fo.passPercentage = null;
          fo.isRequired = false;
          fo.skillID = desired.skillID;
          selectedData.jobPostBotInterviewRoundSkillDetails.push(fo);
        }
      });
      selectedData.jobPostBotInterviewRoundSkillDetails.forEach((x: any) => {
        this.addBotInterviewRoundArray(x, false);
      });
      setTimeout(() => {
        this.initializeProblemSolvingCheckboxState();
      }, 100);
      let isRequiredMap = this.jobPostData?.jobPostSkills.reduce(
        (
          map: { [x: string]: any },
          item: { skillID: string | number; isRequired: any }
        ) => {
          map[item.skillID] = item.isRequired;
          return map;
        },
        {}
      );
      selectedData.jobPostBotInterviewRoundSkillDetails.forEach((test: any) => {
        if (test.beginner == 0)
          test.beginner = null;
      });
      selectedData.jobPostBotInterviewRoundSkillDetails.forEach((item: any) => {
        item.isRequired = item.isRequired
          ? item.isRequired
          : isRequiredMap[item.skillID];
        if (item.skillName == 'Problem Solving') {
          if ((item.beginner == 0 || item.beginner == null) &&
            (item.intermediate == 0 || item.intermediate == null) &&
            (item.expert == 0 || item.expert == null) &&
            (item.passPercentage == 0 || item.passPercentage == null)) {
            item.checked = false;
          }
        }
      });
    }
    this.populateFormForEdit(selectedFormGroup, selectedData);
    if (selectedDataKey === 'InterviewDetail') {
      if (selectedData.internalInterviewerIds !== undefined && selectedData.internalInterviewerIds !== null) {
        let normalizedIds: number[] = [];
        if (Array.isArray(selectedData.internalInterviewerIds)) {
          normalizedIds = selectedData.internalInterviewerIds.map((id: any) => {
            if (typeof id === 'object' && id !== null && id.userID !== undefined) {
              return id.userID;
            }
            return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
          }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
        } else if (typeof selectedData.internalInterviewerIds === 'object' && selectedData.internalInterviewerIds !== null) {
          const userId = (selectedData.internalInterviewerIds as { userID?: number }).userID;
          if (userId !== undefined && userId !== null) {
            normalizedIds = [userId];
          }
        } else {
          const userId = typeof selectedData.internalInterviewerIds === 'number'
            ? selectedData.internalInterviewerIds
            : (typeof selectedData.internalInterviewerIds === 'string' ? parseInt(selectedData.internalInterviewerIds, 10) : null);
          if (userId !== null && !isNaN(userId)) {
            normalizedIds = [userId];
          }
        }
        this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.setValue(normalizedIds);
        if ((selectedData as any).selectedInternalInterviewers && Array.isArray((selectedData as any).selectedInternalInterviewers) && (selectedData as any).selectedInternalInterviewers.length > 0) {
          this.selectedInternalInterviewers = [...(selectedData as any).selectedInternalInterviewers];
        } else if (normalizedIds.length > 0 && this.companyUsers && this.companyUsers.length > 0) {
          this.selectedInternalInterviewers = normalizedIds
            .map((id: number) => this.companyUsers.find((user: ICompanyUser) => user.userID === id))
            .filter((user: ICompanyUser | undefined): user is ICompanyUser => user !== undefined);
        } else {
          this.selectedInternalInterviewers = [];
        }
        if (this.companyUsers && this.companyUsers.length > 0) {
          this.reorderOptions();
        }
      }
      if (selectedData.interviewType === 2 && selectedData.isCodeTest) {
        this.isCodingTestEnabled = true;
        this.showDifficultyLevel = true;
        this.jobPostInterviewFormGroup.patchValue({
          isCodeTest: true,
          difficultyLevels: selectedData.difficultyLevels
        });
      }
      if (selectedData.interviewType === 1 || selectedData.interviewType === 4) {
        this.isFacialTracking = selectedData.isFacialTracking || false;
      }
      if (selectedData.interviewType === 4) {
        this.jobPostInterviewFormGroup.get('codingInterviewTime')?.setValue(selectedData.codingInterviewTime);
        this.jobPostInterviewFormGroup.get('codingTestPassPercentage')?.setValue(selectedData.codingTestPassPercentage);
        this.jobPostInterviewFormGroup.get('codingTestAttempts')?.setValue(selectedData.codingTestAttempts);
        this.jobPostInterviewFormGroup.get('isFacialTracking')?.setValue(selectedData.isFacialTracking || false);
      }
      if (selectedData.interviewType === 2 && selectedData.interviewingType === 'Non-Technical') {
        while (this.relevantSkillsForRoundArray.length !== 0) {
          this.relevantSkillsForRoundArray.removeAt(0);
        }
        if (selectedData.relevantSkillsForRound && selectedData.relevantSkillsForRound.length > 0) {
          selectedData.relevantSkillsForRound.forEach((skill: any) => {
            if (skill.skillID && !skill.skillName) {
              const skillOption = this.skillOptions.find((s: any) => s.skillID === skill.skillID);
              if (skillOption) {
                skill.skillName = skillOption.skillName;
              }
            }
            this.relevantSkillsForRoundArray.push(this.createRelevantSkillRow(skill));
          });
        } else {
          this.addRelevantSkillRow();
        }
      }
    }
    if (selectedDataKey === 'InterviewDetail' && selectedData.interviewRoundSkills) {
      this.populateExistingInterviewRoundSkills(selectedData.interviewRoundSkills);
    } else if (selectedDataKey === 'InterviewDetail') {
      if (this.jobPostData?.jobPostSkills && this.jobPostData.jobPostSkills.length > 0) {
        this.populateInterviewRoundSkills();
      }
    }
    if (selectedData.interviewType == 1) {
      this.sortBotInterviewRoundArray();
    }
    switch (selectedDataKey) {
      case 'Location':
        this.latestValueofParticularSection = {
          ...selectedFormGroup.getRawValue(),
        };
        this.locationDisplay = true;
        break;
      case 'Benefit':
        this.showBenefitsModal = true;
        break;
      case 'InterviewDetail':
        this.interviewModelDisplay = true;
        this.interviewIndexSetForEditing = index;
        if (selectedData.interviewType === 5) {
          const list = this.getTelephonicQuestionsWithAnswersList(this.jobInterviewRounds[index] || selectedData).slice();
          this.telephonicQuestionsEdit = list.map((q) => ({ ...q, showAnswerField: !!(q.answer && q.answer.trim()) }));
          if (this.telephonicQuestionsEdit.length === 0) {
            this.telephonicQuestionsEdit = [{ question: '', answer: '', timePerQuestion: 20, showAnswerField: false }];
          }
        } else {
          this.telephonicQuestionsEdit = [];
        }
        this.ExternalInterviewer =
          selectedData.includeExternalInterviewer ? selectedData.includeExternalInterviewer : false;
        this.IsVerifiedExternalInterviewer =
          selectedData.IsVerifiedExternalInterviewer ? selectedData.IsVerifiedExternalInterviewer : false;
        if (selectedData.includeExternalInterviewer) {
          if ((selectedData as any).selectedExternalInterviewers) {
            this.selectedInterviewers = [...(selectedData as any).selectedExternalInterviewers];
          } else {
            this.selectedInterviewers = [];
          }
        } else {
          this.selectedInterviewers = [];
        }
        this.isAutomatic = selectedData.isAutomatic;
        this.byPassSkillSet = selectedData.byPassSkillSet;
        this.editCount = this.jobPostInterviewModel[index]?.round;
        this.jobPostInterviewModel.forEach((element, i) => {
          element.round = i + 1;
        });
        this.latestValueofParticularSection = {
          ...this.jobPostInterviewModel[index],
        };
        if (selectedData.interviewType == 1) {
          const round = this.jobInterviewRounds[index] ?? this.jobPostInterviewModel[index];
          const skillDetails = round?.jobPostBotInterviewRoundSkillDetails?.[0];
          this.botInterview = {
            beginnerWeightage: skillDetails?.beginnerWeightage,
            intermediateWeightage: skillDetails?.intermediateWeightage,
            expertWeightage: skillDetails?.expertWeightage,
            beginnerTimeDuration: skillDetails?.beginnerTimeDuration,
            intermediateTimeDuration: skillDetails?.intermediateTimeDuration,
            expertTimeDuration: skillDetails?.expertTimeDuration,
          };
        }
        break;
    }
  }
  cancel(particularFormGroup: FormGroup) {
    this.isEditing = false;
    this.jobPostInterviewFormGroup.get('interviewType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewingType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    this.jobPostInterviewFormGroup.get('maxCandidatesAccept')?.reset();
    this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
    this.jobPostInterviewFormGroup.get('isFacialTracking')?.reset();
    this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.reset();
    this.ExternalInterviewer = false;
    this.selectedInternalInterviewers = [];
    this.isAutomatic = false;
    this.byPassSkillSet = false;
    this.resetRadio();
    while (this.relevantSkillsForRoundArray.length !== 0) {
      this.relevantSkillsForRoundArray.removeAt(0);
    }
    this.interviewRoundFromArray.value.forEach((val: any, index: number) => {
      this.interviewRoundFromArray.controls[index]
        .get('intRelExp')
        ?.setValue(null);
    });
  }
  openDeleteConfirmation(selectedCategory: string, selectedData: any) {
    switch (selectedCategory) {
      case 'qualification':
        this.selectedDataHeaderForConfirmation = 'qualification';
        break;
      case 'benefit':
        this.selectedDataHeaderForConfirmation = 'benefit';
        break;
      case 'location':
        this.selectedDataHeaderForConfirmation = 'location';
        break;
      case 'reqSkills':
        this.selectedDataHeaderForConfirmation = 'require skills';
        break;
      case 'desSkills':
        this.selectedDataHeaderForConfirmation = 'desire skills';
        break;
      case 'removeInterviewDetails':
        this.selectedDataHeaderForConfirmation = 'interview detail';
    }
    this.selectedCategoryToBeDeleted = selectedCategory;
    this.selectedDataToBeDeleted = selectedData;
    this.deleteJobModal = true;
  }
  onJobPostDelete(selectedCategory: string, selectedData: any) {
    this.isNotUpdating = false;
    switch (selectedCategory) {
      case 'qualification':
        this.deleteQualification(selectedData);
        break;
      case 'benefit':
        this.removeCompanyBenefit(selectedData);
        break;
      case 'location':
        this.removeLocation(selectedData);
        break;
      case 'reqSkills':
        this.deleteSkill(selectedData, true);
        break;
      case 'desSkills':
        this.deleteSkill(selectedData, false);
        break;
    }
    this.deleteJobModal = false;
  }
  removeCompanyBenefit(benefit: any): void {
    const index = this.companyBenefits.indexOf(benefit);
    if (index > -1) {
      this.companyBenefits.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Company Benefit',
      severity: 'success',
      detail:
        'Company Benefit has been removed successfully. Please click on Update button to save changes.',
    });
  }
  isBenefitValid() {
    if (
      this.companyBenefitFormGroup.invalid ||
      this.companyBenefitFormGroup.get('title')?.value === null ||
      this.companyBenefitFormGroup.get('title')?.value === '' ||
      this.companyBenefitFormGroup.get('description')?.value === null ||
      this.companyBenefitFormGroup.get('description')?.value === ''
    ) {
      return true;
    }
    return false;
  }
  isRequiredSkillsValid() {
    if (this.requiredSkills.length === 0) {
      return true;
    }
    for (let skillCtrl of this.requiredSkills) {
      if (!skillCtrl.skill.value) {
        return true;
      }
      if (skillCtrl.experience.value === 0 || skillCtrl.experience.value === null) {
        return true;
      }
    }
    if (this.hasDuplicateSkills('required')) {
      return true;
    }
    if (this.requiredSkills.some((_, idx) => this.isSkillInOtherList('required', idx))) {
      return true;
    }
    return false;
  }
  isDesiredSkillsValid() {
    if (this.desiredSkills.length === 0) {
      return true;
    }
    for (let skillCtrl of this.desiredSkills) {
      if (!skillCtrl.skill.value) {
        return true;
      }
      if (skillCtrl.experience.value === 0 || skillCtrl.experience.value === null) {
        return true;
      }
    }
    if (this.hasDuplicateSkills('desired')) {
      return true;
    }
    if (this.desiredSkills.some((_, idx) => this.isSkillInOtherList('desired', idx))) {
      return true;
    }
    return false;
  }
  hasDuplicateSkills(skillType: 'required' | 'desired'): boolean {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const skillNames = skills
      .map(skillCtrl => skillCtrl.skill.value?.skillName || skillCtrl.skill.value?.label)
      .filter(name => name);
    const uniqueNames = new Set(skillNames);
    return skillNames.length !== uniqueNames.size;
  }
  getDuplicateSkillIndices(skillType: 'required' | 'desired'): number[] {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const skillNames = skills
      .map(skillCtrl => skillCtrl.skill.value?.skillName || skillCtrl.skill.value?.label)
      .filter(name => name);
    const duplicates: number[] = [];
    const seen = new Set<string>();
    skillNames.forEach((name, index) => {
      if (seen.has(name)) {
        duplicates.push(index);
      } else {
        seen.add(name);
      }
    });
    return duplicates;
  }
  isSkillDuplicate(skillType: 'required' | 'desired', index: number): boolean {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const currentSkill = skills[index]?.skill.value;
    if (!currentSkill) return false;
    const currentName = currentSkill.skillName || currentSkill.label;
    if (!currentName) return false;
    const duplicateIndices: number[] = [];
    skills.forEach((skillCtrl, idx) => {
      const skillName = skillCtrl.skill.value?.skillName || skillCtrl.skill.value?.label;
      if (skillName === currentName) {
        duplicateIndices.push(idx);
      }
    });
    const isDuplicate = duplicateIndices.length > 1 && index === duplicateIndices[duplicateIndices.length - 1];
    return isDuplicate;
  }
  isSkillInOtherList(skillType: 'required' | 'desired', index: number): boolean {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const currentSkill = skills[index]?.skill.value;
    if (!currentSkill) return false;
    const currentId = currentSkill.skillID;
    const currentName = (currentSkill.skillName || currentSkill.label || '').toString().trim().toLowerCase();
    if (!currentId && !currentName) return false;
    const otherList = skillType === 'required' ? this.desiredListSKills : this.requiredListSkills;
    return otherList.some((item: any) => {
      const matchId = currentId && item.skillID && (item.skillID === currentId);
      const matchName = currentName && item.skillName &&
        (item.skillName || '').toString().trim().toLowerCase() === currentName;
      return !!(matchId || matchName);
    });
  }
  clearDuplicateErrors(skillType: 'required' | 'desired', index: number) {
    const key = `${skillType}_${index}`;
    this.duplicateSkillErrors[key] = false;
    this.duplicateSkillMessages[key] = '';
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const currentSkill = skills[index]?.skill.value;
    if (currentSkill) {
      const currentName = currentSkill.skillName || currentSkill.label;
      if (currentName) {
        skills.forEach((skillCtrl, idx) => {
          const skillName = skillCtrl.skill.value?.skillName || skillCtrl.skill.value?.label;
          if (skillName === currentName) {
            const errorKey = `${skillType}_${idx}`;
            this.duplicateSkillErrors[errorKey] = false;
            this.duplicateSkillMessages[errorKey] = '';
          }
        });
      }
    }
  }
  clearAllDuplicateErrors(skillType: 'required' | 'desired') {
    Object.keys(this.duplicateSkillErrors).forEach(key => {
      if (key.startsWith(skillType)) {
        this.duplicateSkillErrors[key] = false;
        this.duplicateSkillMessages[key] = '';
      }
    });
  }
  updateDuplicateErrorStates(skillType: 'required' | 'desired') {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    Object.keys(this.duplicateSkillErrors).forEach(key => {
      if (key.startsWith(skillType)) {
        this.duplicateSkillErrors[key] = false;
        this.duplicateSkillMessages[key] = '';
      }
    });
    skills.forEach((skillCtrl, index) => {
      const key = `${skillType}_${index}`;
      const inOtherList = this.isSkillInOtherList(skillType, index);
      const isDuplicate = this.isSkillDuplicate(skillType, index);
      this.duplicateSkillErrors[key] = inOtherList || isDuplicate;
      this.duplicateSkillMessages[key] = inOtherList
        ? 'Skill already added.'
        : (isDuplicate ? 'This skill is already added. Please select a different skill.' : '');
    });
  }
  getDuplicateSkillError(skillType: 'required' | 'desired', index: number): boolean {
    return !!this.duplicateSkillErrors[`${skillType}_${index}`];
  }
  getDuplicateSkillMessage(skillType: 'required' | 'desired', index: number): string {
    return this.duplicateSkillMessages[`${skillType}_${index}`] || '';
  }
  isLocationValid() {
    if (
      this.locationFormGroup.invalid ||
      this.locationFormGroup.get('countryID')?.value === null ||
      this.locationFormGroup.get('cityID')?.value === null ||
      this.locationFormGroup.get('stateID')?.value === 0 ||
      this.locationFormGroup.get('streetAddress')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === null
    ) {
      return true;
    }
    return false;
  }
  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.['required'] && fieldControl?.['touched']
      ? true
      : false;
  }
  recentlyOpened = false;
  addlocationmodal() {
    this.recentlyOpened = false;
    this.locationDisplay = true;
    this.filter = true;
    this.onCountryChange();
    this.states = []
  }
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
  get countries() {
    return (this.masterData?.countries ?? [])
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.countryName))
      .sort((a: any, b: any) => a.countryName.localeCompare(b.countryName));
  }
  get interviewRoundFromArray() {
    return this.jobPostInterviewFormGroup.get(
      'interviewRoundSkills'
    ) as FormArray;
  }
  addInterviewRoundArray(data: any, isRequired: any) {
    const newSkillControl = this.createinterviewRoundFromArray(data, isRequired);
    this.interviewRoundFromArray.push(newSkillControl);
    if (this.relatedSkillMode === 'automatic') {
      const formattedExperience = this.applyMonthsToYearAndMonths(data.yearsOfExperience || 0);
      const autoExp = this.getAutoInterviewerExp(formattedExperience);
      const intRelExpControl = newSkillControl.get('intRelExp');
      if (intRelExpControl) {
        intRelExpControl.setValue(autoExp);
      }
    } else {
      const intRelExpControl = newSkillControl.get('intRelExp');
      if (intRelExpControl && !intRelExpControl.value) {
        const experienceValue = data.interviewerRelativeExperience || data.intRelExp;
        intRelExpControl.setValue(experienceValue);
      }
    }
    const candRelExpControl = newSkillControl.get('candRelExperience');
    if (candRelExpControl && !candRelExpControl.value) {
      const candidateExpValue = data.candRelExperience || data.candidateRelativeExperience;
      if (candidateExpValue) {
        candRelExpControl.setValue(candidateExpValue);
      }
    }
  }
  removInterviewRoundArrayData(index: any) {
    this.interviewRoundFromArray.removeAt(index);
  }
  createinterviewRoundFromArray(data?: any, isRequired?: any) {
    const formGroup = new FormGroup({
      jobPostInterviewerSkillID: new FormControl(
        data?.jobPostInterviewerSkillID ? data?.jobPostInterviewerSkillID : null
      ),
      jobPostInterviewRoundSkillDetailsID: new FormControl(
        data?.jobPostInterviewRoundSkillDetailsID
          ? data?.jobPostInterviewRoundSkillDetailsID
          : 0
      ),
      jobPostInterviewDetailID: new FormControl(
        data?.jobPostInterviewDetailID ? data?.jobPostInterviewDetailID : 0
      ),
      skillID: new FormControl(data.skillID ?? null),
      skillName: new FormControl(data.skillName ?? null),
      yearsOfExperience: new FormControl(this.applyMonthsToYearAndMonths(data.yearsOfExperience ?? data.experience ?? null)),
      intRelExp: new FormControl<number | null>(data?.intRelExp ?? data?.interviewerRelativeExperience ?? null),
      isMandatory: new FormControl(isRequired == 'required' ? true : false),
      candRelExperience: new FormControl(data?.candRelExperience ?? data?.candidateRelativeExperience ?? this.applyMonthsToYearAndMonths(data.yearsOfExperience ?? data.experience) ?? null),
    });
    return formGroup;
  }
  getRoundTypeDisplay(round: any): string {
    if (!round) return 'Interview';
    if (round.interviewType === 1) return 'Bot Interview';
    if (round.interviewType === 2) {
      if (round.interviewingType === 'Non-Technical') return 'Virtual Non-technical Interview';
      if (round.interviewingType === 'Technical') return 'Virtual Technical Interview';
      return 'Virtual Interview';
    }
    if (round.interviewType === 3) return 'Virtual Non-technical Interview';
    if (round.interviewType === 5) return 'Telephonic Interview';
    if (round.interviewType === 4) return 'Coding Test';
    return 'Interview';
  }
  getTelephonicQuestionsList(round: any): string[] {
    return this.getTelephonicQuestionsWithAnswersList(round).map((x) => x.question).filter((s: string) => s !== '');
  }
  /** Returns list of { question, answer, timePerQuestion } from round for edit form. */
  getTelephonicQuestionsWithAnswersList(round: any): { question: string; answer: string; timePerQuestion?: number | null }[] {
    if (!round || round.interviewType !== 5) return [];
    const parseOne = (s: string): { question: string; answer: string; timePerQuestion?: number | null } => {
      if (s == null || String(s).trim() === '') return { question: '', answer: '', timePerQuestion: null };
      try {
        const parsed = JSON.parse(s);
        const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
        return {
          question: (parsed?.question ?? '').trim() || s.trim(),
          answer: (parsed?.answer ?? '').trim(),
          timePerQuestion: tp != null ? Number(tp) : null
        };
      } catch {
        return { question: s.trim(), answer: '', timePerQuestion: null };
      }
    };
    if (round.telephonicQuestions && Array.isArray(round.telephonicQuestions)) {
      return round.telephonicQuestions.map(parseOne).filter((x: { question: string }) => x.question !== '');
    }
    if (round.TelephonicQuestions && Array.isArray(round.TelephonicQuestions)) {
      return round.TelephonicQuestions.map(parseOne).filter((x: { question: string }) => x.question !== '');
    }
    if (round.telephonicInterviewQuestions && Array.isArray(round.telephonicInterviewQuestions)) {
      return (round.telephonicInterviewQuestions as any[]).map((q: any) => {
        if (typeof q === 'string') return parseOne(q);
        const tp = q?.timePerQuestion ?? q?.TimePerQuestion;
        return {
          question: (q?.question ?? '').trim(),
          answer: (q?.answer ?? '').trim(),
          timePerQuestion: tp != null ? Number(tp) : null
        };
      }).filter((x: { question: string }) => x.question !== '');
    }
    return [];
  }
  getCurrentRoundTelephonicQuestions(): string[] {
    const round = this.jobInterviewRounds[this.selectedDataIndexWhileEditing];
    return this.getTelephonicQuestionsList(round || null);
  }
  trackByTelephonicQuestionIndex(index: number): number {
    return index;
  }
  isTelephonicAnswerFieldVisible(index: number): boolean {
    return !!this.telephonicQuestionsEdit[index]?.showAnswerField;
  }
  hasTelephonicAnswer(index: number): boolean {
    const a = (this.telephonicQuestionsEdit[index]?.answer ?? '').trim();
    return !!a;
  }
  showTelephonicAnswerField(index: number): void {
    if (!this.telephonicQuestionsEdit[index]) return;
    this.telephonicQuestionsEdit[index].showAnswerField = true;
  }
  clearTelephonicAnswer(index: number): void {
    if (!this.telephonicQuestionsEdit[index]) return;
    this.telephonicQuestionsEdit[index].answer = '';
  }
  addTelephonicQuestionEdit(): void {
    this.telephonicQuestionsEdit = [...this.telephonicQuestionsEdit, { question: '', answer: '', timePerQuestion: 20, showAnswerField: false }];
  }
  removeTelephonicQuestionEdit(index: number): void {
    if (this.telephonicQuestionsEdit.length <= 1) return;
    this.telephonicQuestionsEdit = this.telephonicQuestionsEdit.filter((_, i) => i !== index);
  }
  getMandatorySkills(skills: any, mandatory: any, exp: any, interviewType: any, relevantSkillsForRound?: any, interviewingType?: any, interviewRoundSkills?: any) {
    if (interviewType == 1 || interviewType == 4 || interviewType == 5) {
      return '';
    }
    let temp: any[] = [];
    if (interviewType === 2 && interviewingType === 'Non-Technical' && relevantSkillsForRound?.length > 0) {
      relevantSkillsForRound.forEach((skill: any) => {
        if (skill.skillID && skill.requiredExperience) {
          let skillName = skill.skillName;
          if (!skillName) {
            skillName = this.skillOptions.find((c: any) => c.skillID === skill.skillID)
              ?.skillName ?? '';
          }
          if (skillName) {
            temp.push(`${skillName} (${skill.requiredExperience} yrs)`);
          } else {
            temp.push(`(${skill.requiredExperience} yrs)`);
          }
        }
      });
    } else if (skills?.length > 0 && mandatory?.length > 0 && exp?.length > 0) {
      skills.forEach((skillID: any, index: number) => {
        if (
          mandatory[index] &&
          exp[index] != 'null yrs' &&
          exp[index] != 'undefined yrs'
        ) {
          let skillName = '';
          if (interviewRoundSkills && interviewRoundSkills.length > 0) {
            const skillDetail = interviewRoundSkills.find((s: any) => s.skillID === skillID);
            if (skillDetail && skillDetail.skillName) {
              skillName = skillDetail.skillName;
            }
          }
          if (!skillName) {
            skillName = this.skillOptions.find((c: any) => c.skillID === skillID)
              ?.skillName ?? '';
          }
          let experienceWithYrAndMonth: string;
          if (interviewType === 2 && typeof exp[index] === 'number') {
            experienceWithYrAndMonth = this.applyMonthsToYearAndMonths(exp[index] * 12);
          } else if (typeof exp[index] === 'string') {
            experienceWithYrAndMonth = exp[index];
          } else {
            experienceWithYrAndMonth = this.applyMonthsToYearAndMonths(Number(exp[index]) * 12);
          }
          temp.push(`${skillName} (${experienceWithYrAndMonth})`);
        }
      });
    }
    return temp.join(', ');
  }
  onChangeInterviewRound(event: any) {
    if (this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Non-Technical') {
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.updateValueAndValidity();
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.updateValueAndValidity();
    } else if (this.jobPostInterviewFormGroup.get('interviewType')?.value === 2 && this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Technical') {
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.updateValueAndValidity();
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.updateValueAndValidity();
    } else {
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.updateValueAndValidity();
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.addValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.updateValueAndValidity();
    }
    if (event.value !== 'Technical') {
      this.interviewRoundFromArray.value.forEach((val: any, index: number) => {
        this.interviewRoundFromArray.controls[index]
          .get('intRelExp')
          ?.setValue(null);
      });
    }
  }
  getFilteredInterviewRoundes() {
    this.jobInterviewRounds = this.jobInterviewRounds.map((data: any) => {
      let temp = { ...data };
      temp['jobPostInterviewRoundSkillDetails'] = temp.interviewRoundSkills;
      delete temp.round;
      return temp;
    });
    let round = 1;
    this.jobInterviewRounds = this.jobInterviewRounds.map((data: any) => {
      let temp = { ...data };
      if (!temp.isDeleted) {
        temp.round = round;
        round++;
      } else {
        if (temp.jobPostInterviewRoundSkillDetails.length > 0) {
          temp.jobPostInterviewRoundSkillDetails.forEach((insideData: any) => {
            insideData.isDeleted = true;
          });
        }
      }
      return temp;
    });
    this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails = [
      ...this.jobInterviewRounds,
    ];
  }
  updateFiterSkill() {
    let skillIDsToRemoveRequired = this.requiredListSkills.map(
      (skill: any) => skill.skillID
    );
    let skillIDsToRemoveDesired = this.desiredListSKills.map(
      (skill: any) => skill.skillID
    );
    this.filteredSkillsDesired = this.removeSkillsById(
      skillIDsToRemoveRequired
    );
    this.filteredSkillsRequired = this.removeSkillsById(
      skillIDsToRemoveDesired
    );
  }
  removeSkillsById(skillIDs: any) {
    let temp = JSON.parse(JSON.stringify(this.skillOptions));
    return temp.filter((skill: any) => !skillIDs.includes(skill.skillID));
  }
  arraysDeepEqual(arr1: any[], arr2: any[]): boolean {
    if (arr1.length !== arr2.length) {
      return false;
    }
    const sortedArr1 = arr1.slice().sort((a, b) => a - b);
    const sortedArr2 = arr2.slice().sort((a, b) => a - b);
    for (let i = 0; i < sortedArr1.length; i++) {
      const obj1 = sortedArr1[i];
      const obj2 = sortedArr2[i];
      if (!this.objectsDeepEqual(obj1, obj2)) {
        return false;
      }
    }
    return true;
  }
  objectsDeepEqual(obj1: any, obj2: any): boolean {
    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);
    if (keys1.length !== keys2.length) {
      return false;
    }
    for (const key of keys1) {
      const val1 = obj1[key];
      const val2 = obj2[key];
      if (typeof val1 === 'object' && typeof val2 === 'object') {
        if (!this.objectsDeepEqual(val1, val2)) {
          return false;
        }
      } else {
        if (val1 !== val2) {
          return false;
        }
      }
    }
    return true;
  }
  onSubmit() {
    this.setJobDataObtained();
    let err = '';
    if (
      this.jobPostFormGroup.controls.workPlace.value !==
      this.remoteLocationId &&
      !this.companyLocations.length
    ) {
      err += 'Location, ';
    }
    if (this.jobInterviewRounds.filter((x: any) => !x.isDeleted).length === 0) {
      this.toastService.add({
        summary: 'Required',
        severity: 'info',
        detail: 'please add interview round',
      });
      return;
    }
    if (
      [
        this.jobPostData?.jobPostQualifications.length,
        this.requiredListSkills.length,
        this.desiredListSKills.length,
      ].includes(0)
    ) {
      this.toastService.add({
        summary: 'Edit Job',
        severity: 'error',
        detail: 'Please fill up all the required fields.',
      });
      return;
    }
    if (!this.jobPostFormGroup.controls.workPlace.value) {
      err += 'Work Place, ';
    }
    if (
      !this.jobPostFormGroup.controls.requirement.value ||
      this.jobPostFormGroup.controls.requirement.value === 0
    ) {
      err += 'Open Positions, ';
    }
    if (!this.jobPostData.expiryDate) {
      err += 'Valid Till, ';
    }
    if (!this.jobPostFormGroup.controls.jobType.value) {
      err += 'Job Type, ';
    }
    if (!this.checkIfNotDeletedInterview(this.jobInterviewRounds)) {
      err += 'Interview rounds, ';
    }
    if (!this.jobPostFormGroup.controls.jobTitle.value) {
      err += 'Job title, ';
    }
    err = err.slice(0, err.length - 2);
    if (err.length) {
      this.toastService.add({
        summary: 'Edit Job',
        severity: 'error',
        detail: `Missing fields: ${err}`,
      });
      return;
    }
    if (!this.jobPostData.description) {
      this.toastService.add({
        summary: 'Edit Job',
        severity: 'error',
        detail: `Job description is missing!`,
      });
      return;
    }
    this.jobInterviewRounds = this.jobInterviewRounds.filter((x: any) => !x.isDeleted);
    for (const x of this.jobInterviewRounds) {
      const isNewRound = !x.jobPostInterviewDetailID || x.jobPostInterviewDetailID === 0;
      if (!isNewRound) continue;
      if (x.interviewType === 1) {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostBotInterviewRoundSkillDetails?.some((item: any) => item.skillID === skill.skillID)
        );
        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return;
        }
      } else if (x.interviewType == 2 && x.interviewingType == "Technical") {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostInterviewRoundSkillDetails?.some((item: any) => item.skillID === skill.skillID)
        );
        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return;
        }
      }
    }
    this.onSave('header', false);
    let finalPayload: any = this.preparePayload(
      this.updatedBasicDetailParts,
      this.updatedHeaderParts,
      this.jobPostData.jobPostLocations,
      this.jobPostData.jobPostQualifications
    );
    if (finalPayload.jobPostBasicDetails && Object.keys(finalPayload.jobPostBasicDetails).length > 0) {
      const currentPOCIDs = this.selectedPOCIDs ?? this.pocIdPayload ?? [];
      finalPayload.jobPostBasicDetails.POCIDs = currentPOCIDs;
      finalPayload.jobPostBasicDetails.poc = (currentPOCIDs.length > 0) ? currentPOCIDs[0] : 0;
      finalPayload.jobPostBasicDetails.watcherIDs = this.selectedWatcherIDs;
      delete finalPayload.jobPostBasicDetails.jobPostPOCDTOs;
    } else {
      finalPayload.jobPostBasicDetails = null;
    }
    if (finalPayload.jobPostHeader && Object.keys(finalPayload.jobPostHeader).length === 0) {
      finalPayload.jobPostHeader = null;
    }
    if (finalPayload.isDraftJob === false && (!finalPayload.jobPostHeader || Object.keys(finalPayload.jobPostHeader).length === 0)) {
      finalPayload.jobPostHeader = {
        jobPostID: this.jobPostID,
        title: this.jobPostData.title,
        description: this.jobPostData.description,
        status: 'ACTIVE',
        modifiedBy: this.loginData.email,
        modifiedDate: new Date().toISOString()
      };
      if (finalPayload.ModifiedObjectNames.indexOf(EditJobModalTypes.JobPostHeader) === -1) {
        finalPayload.ModifiedObjectNames.push(EditJobModalTypes.JobPostHeader);
      }
    }
    if (this.jobStatus.toLowerCase() === 'drafted' && finalPayload.isDraftJob === false) {
      const currentDateTime = new Date();
      finalPayload.createdDate = currentDateTime;
      if (finalPayload.jobPostBasicDetails && Object.keys(finalPayload.jobPostBasicDetails).length > 0) {
        finalPayload.jobPostBasicDetails.createdDate = currentDateTime;
      }
    }
    finalPayload.jobPostInterviewDetails = JSON.parse(JSON.stringify(this.jobInterviewRounds))
    finalPayload.jobPostInterviewDetails.forEach((val: any, idx: number) => {
      if (val.interviewType === 4) {
        val.interviewingType = 'Technical';
      }
      const matchingRound = this.jobInterviewRounds.find(
        (round: any) => round.jobPostInterviewDetailID === val.jobPostInterviewDetailID
      );
      val.isCodeTest = matchingRound?.isCodeTest ?? false;
      val.difficultyLevels = (matchingRound?.difficultyLevels?.value || matchingRound?.difficultyLevels) ?? null;
      const cleanInterviewDetail: any = {
        jobPostInterviewDetailID: val.jobPostInterviewDetailID || 0,
        jobPostID: val.jobPostID,
        interviewType: val.interviewType,
        interviewingType: val.interviewingType,
        interviewerExperence: val.interviewerExperence,
        round: val.round,
        maxCandidatesAccept: val.maxCandidatesAccept,
        appearance: val.appearance,
        attitude: val.appearance,
        communication: val.communication,
        technicalAbilty: val.technicalAbilty,
        presentation: val.presentation,
        isActive: val.isActive,
        isDeleted: val.isDeleted || false,
        isAutomatic: val.isAutomatic,
        isCodeTest: val.isCodeTest,
        byPassSkillSet: val.byPassSkillSet,
        includeExternalInterviewer: val.includeExternalInterviewer,
        internalInterviewerIds: val.internalInterviewerIds || [],
        externalInterviewerIds: val.externalInterviewerIds || [],
        hourlyRate: val.hourlyRate,
        difficultyLevels: val.difficultyLevels,
        isFacialTracking: val.isFacialTracking,
        isVerifiedExternalInterviewer: val.IsVerifiedExternalInterviewer,
        codingInterviewTime: val.codingInterviewTime ?? null,
        codingTestPassPercentage: val.codingTestPassPercentage ?? null,
        codingTestAttempts: val.codingTestAttempts ?? null,
        relevantSkillsForRound: val.relevantSkillsForRound || [],
        jobPostBotInterviewRoundSkillDetails: [],
        jobPostInterviewRoundSkillDetails: []
      };
      if (val?.interviewType === 5) {
        const welcomeMsg = val.welcomeInterviewMessage ?? val.WelcomeInterviewMessage ?? null;
        let questions: string[] = [];
        if (val?.telephonicInterviewQuestions && Array.isArray(val.telephonicInterviewQuestions)) {
          questions = (val.telephonicInterviewQuestions as any[]).map((q: any) => {
            if (typeof q === 'string') {
              try {
                const parsed = JSON.parse(q);
                const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
                return JSON.stringify({ questionID: parsed.questionID ?? null, question: parsed.question ?? '', answer: parsed.answer ?? '', isDefault: parsed.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg });
              } catch {
                return JSON.stringify({ questionID: null, question: q, answer: '', isDefault: false, timePerQuestion: null, welcomeInterviewMessage: welcomeMsg });
              }
            }
            const tp = q?.timePerQuestion ?? q?.TimePerQuestion;
            const obj = { questionID: q?.questionID ?? null, question: (q?.question ?? '').trim(), answer: (q?.answer ?? '').trim(), isDefault: q?.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg };
            return obj.question ? JSON.stringify(obj) : null;
          }).filter((s: string | null): s is string => s != null && s !== '');
        } else if (val?.TelephonicQuestions && Array.isArray(val.TelephonicQuestions)) {
          questions = val.TelephonicQuestions.map((s: string) => {
            if (typeof s !== 'string' || !s.trim()) return null;
            try {
              const parsed = JSON.parse(s);
              const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
              return JSON.stringify({ questionID: parsed.questionID ?? null, question: parsed.question ?? '', answer: parsed.answer ?? '', isDefault: parsed.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg });
            } catch {
              return JSON.stringify({ questionID: null, question: s.trim(), answer: '', isDefault: false, timePerQuestion: null, welcomeInterviewMessage: welcomeMsg });
            }
          }).filter((s: string | null): s is string => s != null);
        } else if (val?.telephonicQuestions && Array.isArray(val.telephonicQuestions)) {
          questions = val.telephonicQuestions.map((s: string) => {
            if (typeof s !== 'string' || !s.trim()) return null;
            try {
              const parsed = JSON.parse(s);
              const tp = parsed?.timePerQuestion ?? parsed?.TimePerQuestion;
              return JSON.stringify({ questionID: parsed.questionID ?? null, question: parsed.question ?? '', answer: parsed.answer ?? '', isDefault: parsed.isDefault ?? false, timePerQuestion: tp != null ? Number(tp) : null, welcomeInterviewMessage: welcomeMsg });
            } catch {
              return JSON.stringify({ questionID: null, question: s.trim(), answer: '', isDefault: false, timePerQuestion: null, welcomeInterviewMessage: welcomeMsg });
            }
          }).filter((s: string | null): s is string => s != null);
        }
        cleanInterviewDetail.TelephonicQuestions = questions.length ? questions : null;
        cleanInterviewDetail.welcomeInterviewMessage = welcomeMsg;
      }
      if (val?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
        val.jobPostBotInterviewRoundSkillDetails?.forEach((bval: any) => {
          const cleanBotSkill = {
            jobPostBotInterviewRoundSkillDetailsID: bval?.jobPostBotInterviewRoundSkillDetailsID || 0,
            jobPostInterviewDetailID: val.jobPostInterviewDetailID,
            skillID: bval.skillID,
            isActive: bval.isActive !== false,
            isDeleted: bval.isDeleted || false,
            beginner: bval.beginner || null,
            intermediate: bval.intermediate || null,
            expert: bval.expert || null,
            beginnerTimeDuration: bval.beginnerTimeDuration || null,
            intermediateTimeDuration: bval.intermediateTimeDuration || null,
            expertTimeDuration: bval.expertTimeDuration || null,
            beginnerWeightage: bval.beginnerWeightage || null,
            intermediateWeightage: bval.intermediateWeightage || null,
            expertWeightage: bval.expertWeightage || null,
            passPercentage: bval.passPercentage || null,
            isRequired: bval.isRequired || false
          };
          cleanInterviewDetail.jobPostBotInterviewRoundSkillDetails.push(cleanBotSkill);
        });
      } else if (val?.jobPostInterviewRoundSkillDetails?.length > 0) {
        val.jobPostInterviewRoundSkillDetails.forEach((skill: any) => {
          const cleanSkill = {
            jobPostInterviewRoundSkillDetailsID: skill.jobPostInterviewRoundSkillDetailsID || 0,
            jobPostInterviewDetailID: val.jobPostInterviewDetailID,
            skillID: skill.skillID,
            skillName: skill.skillName || null,
            interviewerRelativeExperience: skill.intRelExp,
            isMandatory: skill.isMandatory,
            yearsOfExperience: skill.yearsOfExperience
          };
          cleanInterviewDetail.jobPostInterviewRoundSkillDetails.push(cleanSkill);
        });
      }
      finalPayload.jobPostInterviewDetails[idx] = cleanInterviewDetail;
    });
    finalPayload.jobPostSkills.forEach((e: any) => {
      if (e?.isDeleted) {
        finalPayload.jobPostInterviewDetails.forEach((dat: any) => {
          if (dat.jobPostBotInterviewRoundSkillDetails.length > 0) {
            dat.jobPostBotInterviewRoundSkillDetails.forEach((botSkill: any, index: any) => {
              if (botSkill?.skillID == e.skillID) {
                if (!finalPayload.ModifiedObjectNames.includes('jobpostinterviewdetails')) {
                  finalPayload.ModifiedObjectNames.push('jobpostinterviewdetails');
                }
                dat.jobPostBotInterviewRoundSkillDetails[index].isDeleted = true
              }
            })
          }
          if (dat.jobPostInterviewRoundSkillDetails.length > 0) {
            dat.jobPostInterviewRoundSkillDetails.forEach((mainSkill: any, index: any) => {
              if (mainSkill?.skillID == e.skillID) {
                if (!finalPayload.ModifiedObjectNames.includes('jobpostinterviewdetails')) {
                  finalPayload.ModifiedObjectNames.push('jobpostinterviewdetails');
                }
                dat.jobPostInterviewRoundSkillDetails[index].isDeleted = true
              }
            })
          }
        })
      }
    })
    this.loadingService.showLoading();
    this.jobPostService.updateJobPost(finalPayload).subscribe({
      next: (data) => {
        this.loadingService.hideLoading();
        this.router.navigate(['/company/jobs']);
        setTimeout(() => {
          this.toastService.add({
            summary: 'Edit Jobs',
            severity: 'success',
            detail: data.data,
          });
        })
      },
      error: (err) => {
        const errorMessage = this.userService.getErrorMassage();
        const result =
          errorMessage === 'undefined' ? 'occurred.' : errorMessage;
        this.loadingService.hideLoading();
        this.jobPostFormGroup.patchValue({
          status: 'DRAFTED',
        });
        this.jobPostData.status = 'DRAFTED';
        this.toastService.add({
          summary: 'Edit Jobs',
          severity: 'error',
          detail: `Error ${result}`,
        });
      },
    });
  }
  validLocation: any = 'false';
  currentSelectedLocation: any;
  locationSuggestionList: any = [];
  showSuggestionDropdown = false;
  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data;
    this.locationFormGroup.get('countryID')?.setValue(null);
    this.locationFormGroup.get('stateID')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
    this.locationFormGroup.get('zipCode')?.setValue(null);
    this.loadingService.showLoading()
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(
          this.currentSelectedLocation.place_id
        )
      );
      this.showSuggestionDropdown = false;
      this.currentSelectedLocation = result?.result;
      this.locationFormGroup.get('streetAddress')?.setValue(result?.result?.name);
      let temp = result?.result;
      let countryListTemp: any = this.masterData?.countries;
      let selectedCountry: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('country')) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCountry.length > 0) {
            this.locationFormGroup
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
            this.locationFormGroup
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
            this.locationFormGroup
              .get('cityID')
              ?.setValue(selectedCity[0].cityID);
            break;
          }
        }
      }
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('postal_code')) {
          this.locationFormGroup.get('zipCode')?.setValue(e?.long_name);
        }
      });
    } catch (error) {
    } finally {
      this.loadingService.hideLoading();
    }
  }
  async serachLocations(data: any) {
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    this.showSuggestionDropdown = true;
    this.locationSuggestionList = result.predictions;
  }
  obs: Subscription = new Subscription();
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
  async validateAddress() {
    if (
      this.locationFormGroup.invalid ||
      this.locationFormGroup.get('countryID')?.value === null ||
      this.locationFormGroup.get('cityID')?.value === null ||
      this.locationFormGroup.get('stateID')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === null
    )
      return;
    let cityname: any = this.masterData?.cities?.filter((e: any) => {
      return e.cityID == this.locationFormGroup.get('cityID')?.value;
    });
    let countyName: any = this.masterData?.countries?.filter((e: any) => {
      return e.countryID == this.locationFormGroup.get('countryID')?.value;
    });
    let stateName: any = this.masterData?.states?.filter((e: any) => {
      return e.stateID == this.locationFormGroup.get('stateID')?.value;
    });
    const Address = `${this.locationFormGroup.get('streetAddress')?.value},${this.locationFormGroup.get('zipCode')?.value
      },${countyName[0]?.countryName},${stateName[0]?.stateName},${cityname[0]?.cityName
      }`;
    let result: any = null;
    result = await lastValueFrom(
      this.companyService.validateAddress(
        Address.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    let temp: any = null;
    temp = result.results;
    let validAddress: any = null;
    validAddress = false;
    temp[0]?.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes('postal_code')) {
        if (e?.long_name == this.locationFormGroup.get('zipCode')?.value) {
          validAddress = true;
          return;
        }
      }
    });
    return validAddress;
  }
  createBotInterviewRoundFromArray(data?: any, isRequired?: any) {
    const formGroup = new FormGroup({
      jobPostBotInterviewRoundSkillDetailsID: new FormControl(
        data.jobPostBotInterviewRoundSkillDetailsID ?? 0
      ),
      jobPostInterviewerSkillID: new FormControl(
        data?.jobPostInterviewerSkillID ? data?.jobPostInterviewerSkillID : 0
      ),
      jobPostInterviewDetailID: new FormControl(
        data?.jobPostInterviewDetailID ? data?.jobPostInterviewDetailID : 0
      ),
      skillID: new FormControl(data.skillID ?? null),
      skillName: new FormControl(data.skillName ?? null),
      beginner: new FormControl(null),
      intermediate: new FormControl(null),
      expert: new FormControl(null),
      beginnerWeightage: new FormControl(null),
      intermediateWeightage: new FormControl(null),
      expertWeightage: new FormControl(null),
      beginnerTimeDuration: new FormControl(null),
      intermediateTimeDuration: new FormControl(null),
      expertTimeDuration: new FormControl(null),
      passPercentage: new FormControl(null),
      isRequired: new FormControl(isRequired ? isRequired : false),
      candRelExperience: new FormControl(this.applyMonthsToYearAndMonths(data.yearsOfExperience) ?? null),
      checked: new FormControl(data?.checked !== undefined ? data.checked : (data?.skillName === 'Problem Solving' ? false : true)),
    });
    formGroup.get('checked')?.valueChanges.subscribe((isChecked) => {
      if (!isChecked) {
        formGroup.get('beginner')?.disable();
        formGroup.get('intermediate')?.disable();
        formGroup.get('expert')?.disable();
        formGroup.get('passPercentage')?.disable();
      } else {
        formGroup.get('beginner')?.enable();
        formGroup.get('intermediate')?.enable();
        formGroup.get('expert')?.enable();
        formGroup.get('passPercentage')?.enable();
      }
    });
    if (!formGroup.get('checked')?.value) {
      formGroup.get('beginner')?.disable();
      formGroup.get('intermediate')?.disable();
      formGroup.get('expert')?.disable();
      formGroup.get('passPercentage')?.disable();
    }
    return formGroup;
  }
  addBotInterviewRoundArray(data: any, isRequired: any) {
    this.botInterviewRoundFromArray.push(
      this.createBotInterviewRoundFromArray(data, isRequired)
    );
  }
  sortBotInterviewRoundArray() {
    let defaultSkills = this.skillOptions?.filter((x: any) => x.skillName == 'Problem Solving') ?? [];
    const problemSolvingSkill = defaultSkills.find((x: any) => x.skillName == 'Problem Solving');
    const psID = problemSolvingSkill?.skillID ?? null;
    const sortedArray = this.botInterviewRoundFromArray.controls
      .map((control) => control as FormGroup)
      .sort((a: FormGroup, b: FormGroup) => {
        const isRequired_A = a.get('isRequired')?.value;
        const isRequired_B = b.get('isRequired')?.value;
        const skillID_A = a.get('skillID')?.value;
        const skillID_B = b.get('skillID')?.value;
        if (isRequired_A && !isRequired_B) return -1;
        if (!isRequired_A && isRequired_B) return 1;
        if (psID != null && skillID_A === psID) return 1;
        if (psID != null && skillID_B === psID) return -1;
        return 0;
      });
    this.botInterviewRoundFromArray.clear();
    setTimeout(() => {
      sortedArray.forEach((control) =>
        this.botInterviewRoundFromArray.push(control)
      );
    }, 0);
  }
  removeBotInterviewRoundArrayData(index: any) {
    this.botInterviewRoundFromArray.removeAt(index);
  }
  saveBotRounds() {
    this.botInterviewRoundFromArray.controls.forEach(
      (control, index: number) => {
        if (control instanceof FormGroup) {
          control
            .get('beginnerTimeDuration')
            ?.setValue(this.botInterview?.beginnerTimeDuration);
          control
            .get('beginnerWeightage')
            ?.setValue(this.botInterview?.beginnerWeightage);
          control
            .get('expertTimeDuration')
            ?.setValue(this.botInterview?.expertTimeDuration);
          control
            .get('expertWeightage')
            ?.setValue(this.botInterview?.expertWeightage);
          control
            .get('intermediateTimeDuration')
            ?.setValue(this.botInterview?.intermediateTimeDuration);
          control
            .get('intermediateWeightage')
            ?.setValue(this.botInterview?.intermediateWeightage);
        }
      }
    );
  }
  get botInterviewRoundFromArray() {
    return this.jobPostInterviewFormGroup.get(
      'jobPostBotInterviewRoundSkillDetails'
    ) as FormArray;
  }
  get relevantSkillsForRoundArray(): FormArray {
    const control = this.jobPostInterviewFormGroup.get('relevantSkillsForRound');
    return control ? (control as FormArray<any>) : new FormArray<any>([]);
  }
  createRelevantSkillRow(data?: any) {
    return new FormGroup({
      skillID: new FormControl(data?.skillID ?? null),
      requiredExperience: new FormControl(data?.requiredExperience ?? null),
      skillName: new FormControl(data?.skillName ?? null)
    });
  }
  addRelevantSkillRow() {
    const hasEmptyRow = this.relevantSkillsForRoundArray.controls.some(control => {
      const skillID = control.get('skillID')?.value;
      const requiredExperience = control.get('requiredExperience')?.value;
      return !skillID || !requiredExperience;
    });
    if (hasEmptyRow) {
      return;
    }
    this.relevantSkillsForRoundArray.push(this.createRelevantSkillRow());
  }
  hasEmptyRelevantSkillRow(): boolean {
    return this.relevantSkillsForRoundArray.controls.some(control => {
      const skillID = control.get('skillID')?.value;
      const requiredExperience = control.get('requiredExperience')?.value;
      return !skillID || !requiredExperience;
    });
  }
  removeRelevantSkillRow(index: number) {
    this.relevantSkillsForRoundArray.removeAt(index);
  }
  getFilteredRelevantSkills(currentIndex: number) {
    const selectedSkillIds = this.relevantSkillsForRoundArray.controls
      .map((control, index) => index !== currentIndex ? control.get('skillID')?.value : null)
      .filter(id => id !== null && id !== undefined);
    return this.skillOptions.filter((skill: any) =>
      !selectedSkillIds.includes(skill.skillID)
    );
  }
  hasDuplicateRelevantSkill(index: number): boolean {
    const currentSkillId = this.relevantSkillsForRoundArray.controls[index]?.get('skillID')?.value;
    if (!currentSkillId) return false;
    const duplicateCount = this.relevantSkillsForRoundArray.controls
      .map(control => control.get('skillID')?.value)
      .filter(skillId => skillId === currentSkillId).length;
    return duplicateCount > 1;
  }
  onRelevantSkillChange(event: any, index: number) {
    if (event && event.isNew) {
      this.addNewSkillForRelevantSkills(event.label, index);
    } else {
      const skillId = event?.skillID || event;
      const skillName = event?.skillName || (typeof event === 'object' ? event?.label : null);
      if (skillId) {
        const isDuplicate = this.relevantSkillsForRoundArray.controls.some((control, i) =>
          i !== index && control.get('skillID')?.value === skillId
        );
        if (!isDuplicate) {
          this.relevantSkillsForRoundArray.controls[index].get('skillID')?.setValue(skillId);
          if (skillName) {
            this.relevantSkillsForRoundArray.controls[index].get('skillName')?.setValue(skillName);
          } else {
            const skill = this.skillOptions.find((s: any) => s.skillID === skillId);
            if (skill) {
              this.relevantSkillsForRoundArray.controls[index].get('skillName')?.setValue(skill.skillName);
            }
          }
        }
      }
    }
  }
  addNewSkillForRelevantSkills(searchedSkill: string, index: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!searchedSkill || !searchedSkill.trim()) return resolve();
      const lowerSearched = searchedSkill.toLowerCase();
      const alreadyExists = this.skillOptions.some(
        (skill: { skillName: string }) => skill.skillName.toLowerCase() === lowerSearched
      );
      if (alreadyExists) {
        const existingSkill = this.skillOptions.find(
          (skill: { skillName: string; skillID: number }) =>
            skill.skillName.toLowerCase() === lowerSearched
        );
        if (existingSkill) {
          this.relevantSkillsForRoundArray.controls[index].get('skillID')?.setValue(existingSkill.skillID);
          this.relevantSkillsForRoundArray.controls[index].get('skillName')?.setValue(existingSkill.skillName);
        }
        return resolve();
      }
      this.loadingService.showLoading();
      const payload = {
        skillName: searchedSkill,
        skillCategoryID: 0,
        createdBy: this.loginData.email,
      };
      this.PostJobService.getAddSkill(payload).subscribe({
        next: (response) => {
          if (response?.success) {
            const tempSkill = {
              skillID: response.data?.skillID || Date.now(),
              skillName: searchedSkill,
            };
            this.skillOptions.push(tempSkill);
            this.relevantSkillsForRoundArray.controls[index].get('skillID')?.setValue(tempSkill.skillID);
            this.relevantSkillsForRoundArray.controls[index].get('skillName')?.setValue(tempSkill.skillName);
            this.loadingService.hideLoading();
            resolve();
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: response?.message || 'Failed to add skill',
            });
            reject();
          }
        },
        error: (err) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'An error occurred while adding the skill',
          });
          reject(err);
        }
      });
    });
  }
  getSelectedRelevantSkills(): Array<{ skillName: string, requiredExperience: number }> {
    const selectedSkills: Array<{ skillName: string, requiredExperience: number }> = [];
    this.relevantSkillsForRoundArray.controls.forEach(control => {
      const skillID = control.get('skillID')?.value;
      const requiredExperience = control.get('requiredExperience')?.value;
      if (skillID && requiredExperience) {
        let skillName = control.get('skillName')?.value;
        if (!skillName) {
          const skill = this.skillOptions.find((s: any) => s.skillID === skillID);
          skillName = skill?.skillName;
        }
        if (!skillName) {
          skillName = `Skill ${skillID}`;
        }
        selectedSkills.push({
          skillName: skillName,
          requiredExperience: requiredExperience
        });
      }
    });
    return selectedSkills;
  }
  resetBotArray() {
    this.botInterview = {
      beginnerWeightage: 1,
      intermediateWeightage: 2,
      expertWeightage: 3,
      beginnerTimeDuration: 30,
      intermediateTimeDuration: 60,
      expertTimeDuration: 90,
    };
    this.botInterviewRoundFromArray.controls.forEach(
      (control: any, index: number) => {
        this.removeBotInterviewRoundArrayData(index);
      }
    );
    while (this.botInterviewRoundFromArray.length > 0) {
      this.botInterviewRoundFromArray.removeAt(0);
    }
    let defaultSkills = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');
    defaultSkills.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, false);
    });
    this.desiredListSKills.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, false)
    })
    this.requiredListSkills.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, true)
    })
    setTimeout(() => {
      this.initializeProblemSolvingCheckboxState();
    }, 100);
  }
  populateInterviewRoundSkills() {
    while (this.interviewRoundFromArray.length > 0) {
      this.interviewRoundFromArray.removeAt(0);
    }
    this.requiredListSkills.forEach((skill: any) => {
      const skillNameFromResponse = skill.skill?.skillName || skill.skillName;
      const masterSkill = this.skillOptions.find(
        (masterSkill: any) => masterSkill.skillID === skill.skillID
      );
      const skillWithName = {
        ...skill,
        skillName: skillNameFromResponse || masterSkill?.skillName || `Skill ${skill.skillID}`
      };
      this.addInterviewRoundArray(skillWithName, 'required');
    });
    this.desiredListSKills.forEach((skill: any) => {
      const skillNameFromResponse = skill.skill?.skillName || skill.skillName;
      const masterSkill = this.skillOptions.find(
        (masterSkill: any) => masterSkill.skillID === skill.skillID
      );
      const skillWithName = {
        ...skill,
        skillName: skillNameFromResponse || masterSkill?.skillName || `Skill ${skill.skillID}`
      };
      this.addInterviewRoundArray(skillWithName, '');
    });
    setTimeout(() => {
      this.initializeProblemSolvingCheckboxState();
    }, 100);
  }
  populateExistingInterviewRoundSkills(existingSkills: any[]) {
    while (this.interviewRoundFromArray.length > 0) {
      this.interviewRoundFromArray.removeAt(0);
    }
    existingSkills.forEach((skill: any) => {
      const skillNameFromResponseData = skill.skill?.skillName || skill.skillName;
      const masterSkill = this.skillOptions.find(
        (masterSkill: any) => masterSkill.skillID === skill.skillID
      );
      let candidateExperience = skill.candRelExperience ||
        skill.candidateRelativeExperience ||
        skill.yearsOfExperience ||
        skill.experience;
      if (!candidateExperience && this.jobPostData?.jobPostSkills) {
        const jobPostSkill = this.jobPostData.jobPostSkills.find(
          (jobSkill: any) => jobSkill.skillID === skill.skillID
        );
        if (jobPostSkill) {
          candidateExperience = jobPostSkill.yearsOfExperience || jobPostSkill.experience;
        }
      }
      const skillWithData = {
        ...skill,
        skillName: skillNameFromResponseData || masterSkill?.skillName || `Skill ${skill.skillID}`,
        candRelExperience: candidateExperience,
        intRelExp: skill.intRelExp || skill.interviewerRelativeExperience,
        yearsOfExperience: skill.yearsOfExperience || skill.experience
      };
      this.addInterviewRoundArray(skillWithData, skill.isMandatory ? 'required' : '');
    });
  }
  resetControl(index: any) {
    this.botInterviewRoundFromArray.controls[index]
      ?.get('beginner')
      ?.setValue(null);
    this.botInterviewRoundFromArray.controls[index]
      ?.get('expert')
      ?.setValue(null);
    this.botInterviewRoundFromArray.controls[index]
      ?.get('intermediate')
      ?.setValue(null);
  }
  checkskill(skillArray: any) {
    if (this.jobPostInterviewFormGroup.get('interviewType')?.value == 1) {
      const botSkills = this.botInterviewRoundFromArray.value;
      if (botSkills.find((x: any) => (x.beginner > 0 && (this.botInterview.beginnerWeightage <= 0 || this.botInterview.beginnerTimeDuration <= 0)) || (x.intermediate > 0 && (this.botInterview.intermediateWeightage <= 0 || this.botInterview.intermediateTimeDuration <= 0)) || (x.expert > 0 && (this.botInterview.expertWeightage <= 0 || this.botInterview.expertTimeDuration <= 0)))) {
        return true
      }
      return botSkills.some((skill: any) => {
        if (skill.checked && skill.isRequired) {
          if ((skill.beginner == 0 || skill.beginner == null) && (skill.intermediate == 0 || skill.intermediate == null) && (skill.expert == 0 || skill.expert == null) && (skill.passPercentage == 0 || skill.passPercentage == null)) {
            return true
          } else if ((skill.beginner > 0 || skill.beginner != null || skill.intermediate > 0 || skill.intermediate != null || skill.expert > 0 || skill.expert != null) && (skill.passPercentage == 0 || skill.passPercentage == null)) {
            return true
          } else if ((skill.passPercentage > 0 || skill.passPercentage != null) && ((skill.beginner == 0 || skill.beginner == null) && (skill.intermediate == 0 || skill.intermediate == null) && (skill.expert == 0 || skill.expert == null))) {
            return true;
          } else return false
        }
        if (skill.checked) {
          if (skill.skillName == 'Problem Solving') {
            if ((skill.beginner == 0 || skill.beginner == null) && (skill.intermediate == 0 || skill.intermediate == null) && (skill.expert == 0 || skill.expert == null) && (skill.passPercentage == 0 || skill.passPercentage == null)) {
              return true
            }
          }
          if ((skill.passPercentage > 0 || skill.passPercentage != null) && ((skill.beginner == 0 || skill.beginner == null) && (skill.intermediate == 0 || skill.intermediate == null) && (skill.expert == 0 || skill.expert == null))) {
            return true
          } else if ((skill.beginner > 0 || skill.beginner != null || skill.intermediate > 0 || skill.intermediate != null || skill.expert > 0 || skill.expert != null) && (skill.passPercentage == 0 || skill.passPercentage == null)) {
            return true
          }
        }
        return false;
      });
      return false;
    }
    else if (
      this.jobPostInterviewFormGroup.get('interviewType')?.value === 2 &&
      this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Non-Technical'
    ) {
      if (this.jobPostInterviewFormGroup.invalid) {
        return true;
      }
      const relevantSkills = this.relevantSkillsForRoundArray.value;
      if (!relevantSkills || relevantSkills.length === 0) {
        return true;
      }
      const hasValidSkill = relevantSkills.some((skill: any) =>
        skill.skillID && skill.requiredExperience && skill.requiredExperience > 0
      );
      if (!hasValidSkill) {
        return true;
      }
      const hasIncompleteSkill = relevantSkills.some((skill: any) =>
        (!skill.skillID || !skill.requiredExperience || skill.requiredExperience <= 0) &&
        (skill.skillID || skill.requiredExperience)
      );
      if (hasIncompleteSkill) {
        return true;
      }
      return false;
    }
    else {
      if (this.jobPostInterviewFormGroup.invalid) {
        return true;
      } else if (this.jobPostInterviewFormGroup.get('interviewType')?.value === 4) {
        return false;
      }
      else if (
        this.jobPostInterviewFormGroup.valid &&
        this.jobPostInterviewFormGroup.get('interviewingType')?.value ===
        'Technical'
      ) {
        if (skillArray.find((skill: any) => !skill.intRelExp)) {
          return true;
        } else {
          return false;
        }
      } else {
        return false;
      }
    }
    return false;
  }
  interviewTypeChange(): void {
    const selectedTypeID = this.jobPostInterviewFormGroup.get('interviewType')?.value;
    const difficultyControl = this.jobPostInterviewFormGroup.get('difficultyLevels');
    this.showDifficultyLevel = false;
    this.showEvaluationCriteria = selectedTypeID !== 1;
    if (selectedTypeID === 1) {
      this.jobPostInterviewFormGroup.patchValue({
        isFacialTracking: this.isFacialTracking
      });
    } else {
      this.isFacialTracking = false;
      this.jobPostInterviewFormGroup.patchValue({
        isFacialTracking: false
      });
    }
    if (this.isCodingTestEnabled && selectedTypeID === 2) {
      this.jobPostInterviewFormGroup.patchValue({
        isCodeTest: true,
        interviewingType: 'Technical'
      });
      this.showDifficultyLevel = true;
      this.showEvaluationCriteria = false;
      difficultyControl?.setValidators([Validators.required]);
      if (!difficultyControl?.value) {
        difficultyControl?.setValue('Medium');
      }
    } else if (selectedTypeID === 4) {
      this.isCodingTestEnabled = true;
      this.jobPostInterviewFormGroup.patchValue({
        isCodeTest: true,
        interviewingType: 'Technical'
      });
      this.showDifficultyLevel = true;
      this.showEvaluationCriteria = false;
      difficultyControl?.setValidators([Validators.required]);
      if (!difficultyControl?.value) {
        difficultyControl?.setValue('Medium');
      }
    } else if (selectedTypeID === 5) {
      if (!this.isEditing && this.telephonicQuestionsEdit.length === 0) {
        this.telephonicQuestionsEdit = [{ question: '', answer: '', timePerQuestion: 20, showAnswerField: false }];
      }
      this.jobPostInterviewFormGroup.patchValue({ interviewingType: this.jobPostInterviewFormGroup.get('interviewingType')?.value || 'HR' });
    }
    // Only clear telephonic questions when type is explicitly changed to non-telephonic (not when undefined/null from dropdown blur)
    if (selectedTypeID != null && selectedTypeID !== 5) {
      this.telephonicQuestionsEdit = [];
    }
    if (selectedTypeID !== 4 && selectedTypeID !== 2) {
      if (!this.isCodingTestEnabled) {
        this.jobPostInterviewFormGroup.patchValue({
          isCodeTest: false,
          difficultyLevels: null
        });
        difficultyControl?.clearValidators();
        difficultyControl?.setValue(null);
      }
    }
    difficultyControl?.updateValueAndValidity();
    if (selectedTypeID === 2 && this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Technical') {
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.removeValidators(Validators.required);
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.updateValueAndValidity();
    }
    if (selectedTypeID === 1) {
      this.sortBotInterviewRoundArray();
      if (this.botQuestionMode === 'automatic') {
        this.showDifficultyLevel = true;
      }
    }
    if (this.relatedSkillMode === 'automatic' && this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
      this.interviewRoundFromArray.controls.forEach((ctrl, idx) => {
        const candExp = ctrl.get('candRelExperience')?.value || 0;
        const autoExp = this.getAutoInterviewerExp(candExp);
        const intRelExpControl = ctrl.get('intRelExp');
        if (intRelExpControl) {
          intRelExpControl.setValue(autoExp);
        }
      });
    }
  }
  get isCodingTest(): boolean {
    const interviewType = this.jobPostInterviewFormGroup?.get('interviewType')?.value;
    const isCodeTestValue = this.jobPostInterviewFormGroup?.get('isCodeTest')?.value;
    if (interviewType === 4) {
      return true;
    }
    if (interviewType === 2) {
      return this.isCodingTestEnabled || isCodeTestValue === true;
    }
    return false;
  }
  get isVirtualWithCodingTest(): boolean {
    return this.jobPostInterviewFormGroup?.get('interviewType')?.value === 2 && this.isCodingTestEnabled;
  }
  resetFieldsInAllRounds() {
    this.botInterviewRoundFromArray.controls.forEach(control => {
      const formGroup = control as FormGroup;
      formGroup.patchValue({
        beginner: null,
        intermediate: null,
        expert: null,
        beginnerWeightage: null,
        intermediateWeightage: null,
        expertWeightage: null,
        beginnerTimeDuration: null,
        intermediateTimeDuration: null,
        expertTimeDuration: null,
        passPercentage: null,
        checked: true
      });
    });
    this.botInterview = {
      beginnerWeightage: 0,
      intermediateWeightage: 0,
      expertWeightage: 0,
      beginnerTimeDuration: 0,
      intermediateTimeDuration: 0,
      expertTimeDuration: 0,
    }
  }
  showByPass(jobPostInterviewFormGroup: any): boolean {
    if (this.isEditing) {
      if (jobPostInterviewFormGroup?.controls?.round?.value == 1) {
        return true;
      } else {
        return false
      }
    } else {
      if (this.countRound == 0) {
        return true
      } else {
        return false
      }
    }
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
  convertExperienceStringToMonths(experienceString: string | null): number {
    if (!experienceString || typeof experienceString !== 'string') {
      return 0;
    }
    const yearMatch = experienceString.match(/(\d+)\s*yr/);
    const monthMatch = experienceString.match(/(\d+)\s*month/);
    let years = 0;
    let months = 0;
    if (yearMatch) {
      years = parseInt(yearMatch[1]) || 0;
    }
    if (monthMatch) {
      months = parseInt(monthMatch[1]) || 0;
    }
    return (years * 12) + months;
  }
  addCandidateIdVerified() {
    this.jobPostFormGroup.patchValue({
      IsVerifiedCandidate: this.IsVerifiedCandidate,
    });
  }
  addExternalInterviewerIdVerified() {
    this.jobPostInterviewModel[this.interviewIndexSetForEditing].IsVerifiedExternalInterviewer = this.IsVerifiedExternalInterviewer;
    this.jobPostInterviewFormGroup.patchValue({
      IsVerifiedExternalInterviewer: this.IsVerifiedExternalInterviewer,
    });
  }
  reorderOptions() {
    const formValue = this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value;
    let selectedIds: any[] = [];
    if (formValue === null || formValue === undefined) {
      selectedIds = [];
    } else if (Array.isArray(formValue)) {
      selectedIds = formValue;
    } else if (typeof formValue === 'object' && formValue !== null && (formValue as any).userID !== undefined) {
      selectedIds = [(formValue as any).userID];
    } else {
      const numericId = typeof formValue === 'number' ? formValue : (typeof formValue === 'string' ? parseInt(formValue, 10) : null);
      selectedIds = numericId !== null && !isNaN(numericId) ? [numericId] : [];
    }
    this.reorderedCompanyUsers = [
      ...this.companyUsers.filter((user: ICompanyUser) => selectedIds.includes(user.userID ? user.userID : 0)),
      ...this.companyUsers.filter((user: ICompanyUser) => !selectedIds.includes(user.userID ? user.userID : 0))
    ];
    if (selectedIds && Array.isArray(selectedIds) && selectedIds.length > 0 && this.companyUsers && this.companyUsers.length > 0) {
      this.selectedInternalInterviewers = selectedIds
        .map((id: any) => {
          const numericId = typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
          return this.companyUsers.find((user: ICompanyUser) => user.userID === numericId);
        })
        .filter((user: ICompanyUser | undefined): user is ICompanyUser => user !== undefined);
    } else {
      this.selectedInternalInterviewers = [];
    }
  }
  onInternalInterviewersChange(event: any): void {
    this.reorderOptions();
  }
  removeInternalInterviewer(userID: number | undefined): void {
    if (!userID || userID === 0) {
      return;
    }
    const currentIds = this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value || [];
    const updatedIds = Array.isArray(currentIds)
      ? currentIds.filter((id: any) => {
        const numericId = typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
        return numericId !== userID;
      })
      : [];
    this.jobPostInterviewFormGroup.controls.internalInterviewerIds.setValue(updatedIds);
    this.reorderOptions();
  }
  checkForValue(event: any) {
    const value = event.target.value;
    const numericValue = Number(value);
    this.showRateMessage = !!value;
    if (!isNaN(numericValue)) {
      if (numericValue > 250) {
        this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ maxRateExceeded: true });
      } else {
        const control = this.jobPostInterviewFormGroup.get('hourlyRate');
        if (control?.hasError('maxRateExceeded')) {
          control.setErrors(null);
        }
      }
    }
  }
  setValue(e: any, formControl: AbstractControl | null) {
    const value = (e.target as HTMLInputElement).value;
    const numericValue = Number(value);
    if (!this.interviewerRateModelDisplay) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    }
    if (isNaN(numericValue)) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    } else if (numericValue > 250) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ maxRateExceeded: true });
    } else {
      formControl?.setValue(numericValue);
      this.showRateMessage = !!value;
      setTimeout(() => {
        if (formControl !== null) {
          if (formControl.value > 0) {
            this.getExtIntRateAndCountBySkillIdAndExperience(formControl.value, formControl);
          } else {
            this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
          }
        }
      }, 500);
    }
  }
  updateRate(particularFormGroup?: FormGroup) {
    if (this.interviewerRateResp.data < 1) {
      this.resetRateData();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    }
  }
  resetRateData() {
    this.interviewerRateModelDisplay = false;
    this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
    this.interviewerRateResp = null;
  }
  isHourlyRateValid: boolean = false;
  getExtIntRateAndCountBySkillIdAndExperience(rate: number | null, control: AbstractControl): void {
    this.loadingService.showLoading();
    const skills = JSON.parse(
      JSON.stringify(this.interviewRoundFromArray.value)
    );
    const requiredSkills = skills
      .filter((skill: { isMandatory: any; }) => skill.isMandatory)
      .map((skill: { skillID: any; intRelExp: any; }) => ({
        skillID: skill.skillID,
        intRelExp: skill.intRelExp
      }));
    let payload = {
      maxRate: rate,
      requiredSkills: [...requiredSkills],
    }
    this.companyService.getExtIntRateAndCountBySkillIdAndExp(payload).subscribe({
      next: (res) => {
        this.interviewerRateResp = res
        if (this.interviewerRateResp?.data >= 1) {
          this.isHourlyRateValid = true
        } else {
          this.isHourlyRateValid = false
        }
        control.updateValueAndValidity();
        this.interviewerRateModelDisplay = true;
        this.loadingService.hideLoading();
      },
      error: (err) => {
        this.loadingService.hideLoading();
        this.isHourlyRateValid = false
        control.updateValueAndValidity();
        this.toastService.add({
          severity: 'error',
          summary: 'Get External Interviewers Count',
          detail: 'Get external interviewer count rate failed...',
          life: 3000,
        });
      },
    });
  }
  resetValidRate(e: any, formControl: AbstractControl | null) {
    this.isHourlyRateValid = false;
  }
  hourlyRateValidator(control: AbstractControl): ValidationErrors | null {
    if (!this.isHourlyRateValid) {
      return { isHourlyRateValid: true };
    }
    return null;
  }
  onFilterRequired(event: any) {
    this.searchTerm = event.filter.trim();
    const search = this.searchTerm.toLowerCase();
    this.noSkillFoundRequired = !this.filteredSkillsRequired?.some((skill: { skillName: string }) =>
      skill.skillName.toLowerCase().includes(search)
    );
  }
  onFilterDesired(event: any) {
    this.searchTermDesired = event.filter.trim();
    const search = this.searchTermDesired.toLowerCase();
    this.noSkillFoundDesired = !this.filteredSkillsDesired?.some((skill: { skillName: string }) =>
      skill.skillName.toLowerCase().includes(search)
    );
  }
  onRequiredSkillChange(event: any, index: number) {
    if (event && this.requiredSkills[index]) {
      if (event && typeof event === 'object' && event.skillID && event.skillName) {
        this.requiredSkills[index].skill.setValue(event);
      } else {
        const skillId = event?.skillID || event;
        let skillObject = this.skillOptions.find((s: any) => s.skillID === skillId);
        if (!skillObject) {
          skillObject = this.filteredSkillsRequired.find((s: any) => s.skillID === skillId);
        }
        if (skillObject) {
          this.requiredSkills[index].skill.setValue(skillObject);
        } else {
          this.requiredSkills[index].skill.setValue(skillId);
        }
      }
      this.clearDuplicateErrors('required', index);
      this.updateDuplicateErrorStates('required');
    }
  }
  onDesiredSkillChange(event: any, index: number) {
    if (event && this.desiredSkills[index]) {
      if (event && typeof event === 'object' && event.skillID && event.skillName) {
        this.desiredSkills[index].skill.setValue(event);
      } else {
        const skillId = event?.skillID || event;
        let skillObject = this.skillOptions.find((s: any) => s.skillID === skillId);
        if (!skillObject) {
          skillObject = this.filteredSkillsDesired.find((s: any) => s.skillID === skillId);
        }
        if (skillObject) {
          this.desiredSkills[index].skill.setValue(skillObject);
        } else {
          this.desiredSkills[index].skill.setValue(skillId);
        }
      }
      this.clearDuplicateErrors('desired', index);
      this.updateDuplicateErrorStates('desired');
    }
  }
  onNewSkillAdded(event: any, index: number) {
    if (event && event.label) {
      this.addNewSkill('required', event.label, index).then(() => {
        this.updateDuplicateErrorStates('required');
      });
    }
  }
  onNewDesiredSkillAdded(event: any, index: number) {
    if (event && event.label) {
      this.addNewSkill('desired', event.label, index).then(() => {
        this.updateDuplicateErrorStates('desired');
      });
    }
  }
  addNewSkill(skillType: 'required' | 'desired', searchedSkill: string, i: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!searchedSkill || !searchedSkill.trim()) return resolve();
      const lowerSearched = searchedSkill.toLowerCase();
      const alreadyExists = this.filteredSkillsRequired.some(
        (skill: any) => skill.skillName.toLowerCase() === lowerSearched
      ) || this.filteredSkillsDesired.some(
        (skill: any) => skill.skillName.toLowerCase() === lowerSearched
      );
      if (alreadyExists) return resolve();
      this.loadingService.showLoading();
      const payload = {
        skillName: searchedSkill,
        skillCategoryID: 0,
        createdBy: this.loginData.email,
      };
      this.PostJobService.getAddSkill(payload).subscribe({
        next: (response: any) => {
          if (response?.success) {
            const tempSkill = {
              skillID: response.data?.skillID || Date.now(),
              skillName: searchedSkill,
            };
            if (!this.filteredSkillsRequired.some((skill: any) => skill.skillName === searchedSkill)) {
              this.filteredSkillsRequired = [...this.filteredSkillsRequired, tempSkill];
            }
            if (!this.filteredSkillsDesired.some((skill: any) => skill.skillName === searchedSkill)) {
              this.filteredSkillsDesired = [...this.filteredSkillsDesired, tempSkill];
            }
            if (skillType === 'required' && this.requiredSkills[i]) {
              this.requiredSkills[i].skill.setValue(tempSkill);
            } else if (skillType === 'desired' && this.desiredSkills[i]) {
              this.desiredSkills[i].skill.setValue(tempSkill);
            }
            this.updateDuplicateErrorStates(skillType);
            this.commonService.getSkills(searchedSkill.trim()).subscribe({
              next: (response: any) => {
                this.loadingService.hideLoading();
                const updatedSkills = response?.data || [];
                const matchedSkill = updatedSkills.find(
                  (e: any) =>
                    e?.skillName?.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                );
                if (matchedSkill) {
                  if (!this.skillOptions.find((s: any) => s.skillID === matchedSkill.skillID)) {
                    this.skillOptions = [...this.skillOptions, matchedSkill];
                  }
                  const realSkill = {
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                  };
                  this.skillOptions = this.skillOptions.map((skill: any) =>
                    skill.skillName === searchedSkill ? realSkill : skill
                  );
                  this.filteredSkillsRequired = [...this.skillOptions];
                  this.filteredSkillsDesired = [...this.skillOptions];
                  if (skillType === 'required' && this.requiredSkills[i]) {
                    this.requiredSkills[i].skill.setValue(realSkill);
                  } else if (skillType === 'desired' && this.desiredSkills[i]) {
                    this.desiredSkills[i].skill.setValue(realSkill);
                  }
                }
                this.updateDuplicateErrorStates(skillType);
                resolve();
              },
              error: (error) => {
                this.loadingService.hideLoading();
                reject(error);
              }
            });
          } else {
            this.loadingService.hideLoading();
            reject(new Error('Failed to add skill'));
          }
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to add new skill. Please try again.',
            life: 3000
          });
          reject(error);
        }
      });
    });
  }
  onDropdownOpen() {
    this.dropdownOpen = true;
  }
  onDropdownClose() {
    this.dropdownOpen = false;
  }
  @HostListener('document:click', ['$event'])
  async onOutsideClick(event: Event) {
    if (!this.dropdownOpen) return;
    const targetElement = event.target as HTMLElement;
    const clickedInsideDropdown =
      this.requiredDropdownRef?.nativeElement.contains(targetElement) ||
      this.desiredDropdownRef?.nativeElement.contains(targetElement) ||
      targetElement.closest('.p-dropdown');
    if (!clickedInsideDropdown) {
      const trimmedRequired = this.searchTerm?.trim();
      const trimmedDesired = this.searchTermDesired?.trim();
      if (trimmedRequired && this.noSkillFoundRequired) {
        const newSkill = await this.newSkillUtilService.addNewSkillToForm(
          'required',
          trimmedRequired,
          this.skillOptions,
          this.loginData,
          this.jobPostFormGroup
        );
        if (newSkill) {
          this.filteredSkillsRequired = [...this.filteredSkillsRequired, newSkill];
          this.requiredListSkills = [...this.requiredListSkills, newSkill];
          this.placeholderRequired = 'Select Skill';
          this.searchTerm = '';
        }
      }
      if (trimmedDesired && this.noSkillFoundDesired) {
        const newSkill = await this.newSkillUtilService.addNewSkillToForm(
          'desired',
          trimmedDesired,
          this.skillOptions,
          this.loginData,
          this.jobPostFormGroup
        );
        if (newSkill) {
          this.filteredSkillsDesired = [...this.filteredSkillsDesired, newSkill];
          this.desiredListSKills = [...this.desiredListSKills, newSkill];
          this.placeholderDesired = 'Select Skill';
          this.searchTermDesired = '';
        }
      }
      this.dropdownOpen = false;
    }
  }
  clearFieldError(fieldName: string): void {
    if (this.validationErrors[fieldName]) {
      delete this.validationErrors[fieldName];
    }
    if (this.fieldErrorMessages[fieldName]) {
      delete this.fieldErrorMessages[fieldName];
    }
  }
  validateHeaderForm(): boolean {
    let isValid = true;
    this.clearFieldError('jobTitle');
    this.clearFieldError('status');
    this.clearFieldError('jobDescription');
    if (!this.jobPostFormGroup.controls.jobTitle.value ||
      this.jobPostFormGroup.controls.jobTitle.value.trim() === '') {
      this.validationErrors['jobTitle'] = true;
      this.fieldErrorMessages['jobTitle'] = 'This field cannot be left blank.';
      isValid = false;
    }
    if (this.jobStatus.toLowerCase() !== 'drafted') {
      if (!this.jobPostFormGroup.controls.status.value ||
        this.jobPostFormGroup.controls.status.value === '') {
        this.validationErrors['status'] = true;
        this.fieldErrorMessages['status'] = 'This field cannot be left blank.';
        isValid = false;
      }
    }
    if (!this.quillValue || this.quillValue.trim() === '') {
      this.validationErrors['jobDescription'] = true;
      this.fieldErrorMessages['jobDescription'] = 'This field cannot be left blank.';
      isValid = false;
    }
    return isValid;
  }
  setRelatedSkillMode(mode: 'automatic' | 'manual') {
    this.relatedSkillMode = mode;
    if (mode === 'automatic') {
      if (this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
        this.interviewRoundFromArray.controls.forEach((ctrl, idx) => {
          const candExp = ctrl.get('candRelExperience')?.value || 0;
          const autoExp = this.getAutoInterviewerExp(candExp);
          const intRelExpControl = ctrl.get('intRelExp');
          if (intRelExpControl) {
            intRelExpControl.setValue(autoExp);
          }
        });
      }
    } else {
      if (this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
        this.interviewRoundFromArray.controls.forEach(ctrl => {
          ctrl.get('intRelExp')?.setValue(null);
        });
      }
    }
  }
  refreshInterviewRoundExperiences() {
    if (this.relatedSkillMode === 'automatic' && this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
      this.interviewRoundFromArray.controls.forEach((ctrl, idx) => {
        const candExp = ctrl.get('candRelExperience')?.value || 0;
        const autoExp = this.getAutoInterviewerExp(candExp);
        const intRelExpControl = ctrl.get('intRelExp');
        if (intRelExpControl) {
          intRelExpControl.setValue(autoExp);
        }
      });
    }
  }
  setBotQuestionMode(mode: 'automatic' | 'manual') {
    this.botQuestionMode = mode;
    if (mode === 'manual') {
      this.botAutoLevel = null;
      this.showDifficultyLevel = false;
      this.clearBotInterviewTableFields();
    } else if (mode === 'automatic') {
      const selectedTypeID = this.jobPostInterviewFormGroup.get('interviewType')?.value;
      if (selectedTypeID === 1) {
        this.showDifficultyLevel = true;
      }
    }
  }
  onDifficultyLevelChange(event: any) {
  }
  onAutoLevelChange(event: any) {
    if (event && event.value) {
      this.onBotDifficultyLevelChange(event);
    } else {
      this.botAutoLevel = event;
    }
  }
  handleInterviewerExpInput(event: any) {
  }
  private extractYearsFromFormattedExperience(experience: any): number {
    if (typeof experience === 'number') {
      return experience > 12 ? Math.floor(experience / 12) : experience;
    }
    if (typeof experience === 'string') {
      const match = experience.match(/(\d+)\s*yr/);
      if (match) {
        return parseInt(match[1], 10);
      }
    }
    return 0;
  }
  getAutoInterviewerExp(experience: any): number {
    const currentInterviewType = this.jobPostInterviewFormGroup?.get('interviewType')?.value;
    const candidateExpInYears = this.extractYearsFromFormattedExperience(experience);
    if (currentInterviewType === 2 || currentInterviewType === 4) {
      return Math.max(1, candidateExpInYears + 2);
    }
    return Math.max(1, candidateExpInYears);
  }
  addInterviewerMandatory(event: any) {
  }
  handleNumberInput(event: any) {
  }
  handleBotQuestionInput(event: any, control: any) {
    const value = event.target.value;
    const fieldName = event.target.getAttribute('formControlName');
    if (fieldName && control) {
      control.get(fieldName)?.setValue(value);
    }
    this.cdr.detectChanges();
  }
  onProblemSolvingCheckboxChange(event: any, index: number) {
    const isChecked = event.target.checked;
    this.botInterviewRoundFromArray.controls[index].get('checked')?.setValue(isChecked);
    this.cdr.detectChanges();
  }
  onProblemSolvingFieldChange(index: number) {
    const skill = this.botInterviewRoundFromArray.controls[index];
    const skillName = skill.get('skillName')?.value;
    if (skillName !== 'Problem Solving') {
      return;
    }
    const beginner = skill.get('beginner')?.value;
    const intermediate = skill.get('intermediate')?.value;
    const expert = skill.get('expert')?.value;
    const passPercentage = skill.get('passPercentage')?.value;
    if ((!beginner || beginner === 0) &&
      (!intermediate || intermediate === 0) &&
      (!expert || expert === 0) &&
      (!passPercentage || passPercentage === 0)) {
      skill.get('checked')?.setValue(false);
    }
  }
  initializeProblemSolvingCheckboxState() {
    this.botInterviewRoundFromArray.controls.forEach((control, index) => {
      const skillName = control.get('skillName')?.value;
      if (skillName === 'Problem Solving') {
        this.onProblemSolvingFieldChange(index);
      }
    });
  }
  isProblemSolvingSkill(skill: any): boolean {
    return skill.skillName === 'Problem Solving';
  }
  validateBotInterviewSkills(): { isValid: boolean } {
    const skills = this.botInterviewRoundFromArray.value;
    const hasValidSkills = skills.some((skill: any, index: number) => {
      if (!skill.checked) {
        return false;
      }
      if (skill.skillName === 'Problem Solving') {
        const isValid = (skill.beginner > 0 || skill.intermediate > 0 || skill.expert > 0) &&
          skill.passPercentage > 0;
        return isValid;
      }
      const isValid = (skill.beginner > 0 || skill.intermediate > 0 || skill.expert > 0) &&
        skill.passPercentage > 0;
      return isValid;
    });
    const hasInvalidCheckedSkills = skills.some((skill: any, index: number) => {
      if (!skill.checked) return false;
      const isInvalid = !((skill.beginner > 0 || skill.intermediate > 0 || skill.expert > 0) &&
        skill.passPercentage > 0);
      return isInvalid;
    });
    const result = { isValid: hasValidSkills && !hasInvalidCheckedSkills };
    return result;
  }
  closePopup() {
    this.interviewModelDisplay = false;
    while (this.relevantSkillsForRoundArray.length !== 0) {
      this.relevantSkillsForRoundArray.removeAt(0);
    }
  }
  isSaveButtonDisabled(): boolean {
    const checkskillResult = this.checkskill(this.interviewRoundFromArray.value);
    const validateBotResult = this.validateBotInterviewSkills().isValid;
    const interviewType = this.jobPostInterviewFormGroup.get('interviewType')?.value;
    const interviewingType = this.jobPostInterviewFormGroup.get('interviewingType')?.value;
    const hasEmptyRelevantSkillForVirtualNonTechnical =
      interviewType === 2 &&
      interviewingType === 'Non-Technical' &&
      this.hasEmptyRelevantSkillRow();
    const isDisabled =
      checkskillResult ||
      (interviewType === 1 && !validateBotResult) ||
      hasEmptyRelevantSkillForVirtualNonTechnical;
    return isDisabled;
  }
  onInterviewerExperienceInput(event: any) {
  }
  onBotDifficultyLevelChange(selectedLevel: any): void {
    if (selectedLevel && selectedLevel.value) {
      const newLevel = selectedLevel.value as 'beginner' | 'intermediate' | 'expert';
      this.botAutoLevel = newLevel;
      this.updateQuestionDistributionForDifficultyLevel(newLevel, 5);
      this.updatePassPercentageForBotDifficultyLevel(newLevel);
      if (this.jobPostInterviewFormGroup) {
        const difficultyMapping: { [key: string]: string } = {
          'beginner': 'Beginner',
          'intermediate': 'Intermediate',
          'expert': 'Expert'
        };
        this.jobPostInterviewFormGroup.controls.difficultyLevels.setValue(difficultyMapping[newLevel]);
      }
      this.cdr.detectChanges();
    }
  }
  updateQuestionDistributionForDifficultyLevel(level: 'beginner' | 'intermediate' | 'expert', totalQuestions: number = 5): void {
    if (!this.botInterviewRoundFromArray) {
      return;
    }
    const allSkills = this.botInterviewRoundFromArray.controls;
    const problemSolvingSkills: any[] = [];
    const regularSkills: any[] = [];
    allSkills.forEach(ctrl => {
      const skillName = ctrl.get('skillName')?.value?.toLowerCase();
      if (skillName?.includes('problem solving')) {
        problemSolvingSkills.push(ctrl);
      } else {
        regularSkills.push(ctrl);
      }
    });
    regularSkills.forEach((ctrl, index) => {
      const questionDistribution = this.getQuestionDistributionForLevel(level, 5);
      ctrl.patchValue({
        beginner: questionDistribution.beginner,
        intermediate: questionDistribution.intermediate,
        expert: questionDistribution.expert,
      });
      ctrl.markAsDirty();
      ctrl.markAsTouched();
    });
    if (problemSolvingSkills.length > 0) {
      problemSolvingSkills.forEach(ctrl => {
        ctrl.patchValue({
          beginner: '',
          intermediate: '',
          expert: '',
          passPercentage: '',
        });
        ctrl.get('checked')?.setValue(false);
        this.updateProblemSolvingSkillFields(ctrl as FormGroup, false);
        ctrl.markAsDirty();
        ctrl.markAsTouched();
      });
    }
    this.botInterviewRoundFromArray.markAsDirty();
    this.botInterviewRoundFromArray.markAsTouched();
    this.updatePassPercentageForBotDifficultyLevel(level);
    this.cdr.detectChanges();
  }
  getQuestionDistributionForLevel(level: 'beginner' | 'intermediate' | 'expert', totalQuestions: number) {
    switch (level) {
      case 'beginner':
        return {
          beginner: totalQuestions,
          intermediate: 0,
          expert: 0,
        };
      case 'intermediate':
        return {
          beginner: 0,
          intermediate: totalQuestions,
          expert: 0,
        };
      case 'expert':
        return {
          beginner: 0,
          intermediate: 0,
          expert: totalQuestions,
        };
      default:
        return {
          beginner: 0,
          intermediate: totalQuestions,
          expert: 0,
        };
    }
  }
  getTotalQuestionsFromForm(): number {
    if (!this.botInterviewRoundFromArray) {
      return 20;
    }
    let totalQuestions = 0;
    this.botInterviewRoundFromArray.controls.forEach((control: any, index: any) => {
      if (control instanceof FormGroup) {
        const beginnerQuestions = Number(control.get('beginner')?.value) || 0;
        const intermediateQuestions = Number(control.get('intermediate')?.value) || 0;
        const expertQuestions = Number(control.get('expert')?.value) || 0;
        totalQuestions += beginnerQuestions + intermediateQuestions + expertQuestions;
      }
    });
    return totalQuestions;
  }
  updatePassPercentageForBotDifficultyLevel(level: 'beginner' | 'intermediate' | 'expert'): void {
    const difficultyMapping: { [key: string]: string } = {
      'beginner': 'Beginner',
      'intermediate': 'Intermediate',
      'expert': 'Expert'
    };
    const difficultyLevel = difficultyMapping[level];
    const passPercentage = this.difficultyLevelPassPercentages[difficultyLevel] || 50;
    if (passPercentage !== undefined) {
      this.botInterviewRoundFromArray.controls.forEach((control: any) => {
        if (control instanceof FormGroup) {
          const beginnerQuestions = Number(control.get('beginner')?.value) || 0;
          const intermediateQuestions = Number(control.get('intermediate')?.value) || 0;
          const expertQuestions = Number(control.get('expert')?.value) || 0;
          const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
          if (totalQuestions > 0) {
            control.get('passPercentage')?.setValue(passPercentage);
          } else {
            const skillName = control.get('skillName')?.value?.toLowerCase();
            if (skillName?.includes('problem solving')) {
              control.get('passPercentage')?.setValue('');
            } else {
              control.get('passPercentage')?.setValue(0);
            }
          }
        }
      });
    }
  }
  updateProblemSolvingSkillFields(control: FormGroup, isEnabled: boolean): void {
    if (isEnabled) {
      control.get('beginner')?.enable();
      control.get('intermediate')?.enable();
      control.get('expert')?.enable();
      control.get('passPercentage')?.enable();
    } else {
      control.get('beginner')?.disable();
      control.get('intermediate')?.disable();
      control.get('expert')?.disable();
      control.get('passPercentage')?.disable();
    }
  }
  refreshQuestionDistribution(): void {
    if (this.botAutoLevel) {
      this.updateQuestionDistributionForDifficultyLevel(this.botAutoLevel, 5);
    }
  }
  clearBotInterviewTableFields() {
    if (!this.botInterviewRoundFromArray) return;
    this.botInterviewRoundFromArray.controls.forEach(ctrl => {
      const skillName = ctrl.get('skillName')?.value?.toLowerCase();
      if (skillName?.includes('problem solving')) {
        ctrl.patchValue({
          beginner: '',
          intermediate: '',
          expert: '',
          passPercentage: '',
        });
        ctrl.get('checked')?.setValue(false);
        this.updateProblemSolvingSkillFields(ctrl as FormGroup, false);
      } else {
        ctrl.patchValue({
          beginner: 0,
          intermediate: 0,
          expert: 0,
          passPercentage: 0,
        });
      }
    });
  }
  loadInitialSkills(): void {
    if (!this.initialSkillsLoaded) {
      this.commonService.getSkills(undefined, 20).subscribe({
        next: (response: any) => {
          if (response?.data && Array.isArray(response.data)) {
            this.skillOptions = response.data;
            this.initialSkillsLoaded = true;
            this.filteredSkillsDesired = [...this.skillOptions];
            this.filteredSkillsRequired = [...this.skillOptions];
          } else if (response?.success && response?.data) {
            this.skillOptions = Array.isArray(response.data) ? response.data : [];
            this.initialSkillsLoaded = true;
            this.filteredSkillsDesired = [...this.skillOptions];
            this.filteredSkillsRequired = [...this.skillOptions];
          }
        },
        error: (error) => {
          console.error('Error loading initial skills:', error);
          this.skillOptions = [];
          this.filteredSkillsDesired = [];
          this.filteredSkillsRequired = [];
        }
      });
    }
  }
  onSkillSearchChange(searchText: string, index: number, type: 'required' | 'desired'): void {
    const key = `${type}-${index}`;
    this.skillSearchTexts[key] = searchText;
    if (!searchText || searchText.trim() === '') {
      if (!this.initialSkillsLoaded) {
        this.loadInitialSkills();
      }
      delete this.skillSearchResults[key];
      if (type === 'required') {
        this.filteredSkillsRequired = [...this.skillOptions];
      } else {
        this.filteredSkillsDesired = [...this.skillOptions];
      }
      return;
    }
    this.commonService.getSkills(searchText.trim()).subscribe({
      next: (response: any) => {
        if (response?.data && Array.isArray(response.data)) {
          this.skillSearchResults[key] = response.data;
          this.updateSkillOptionsForDropdown(key, response.data);
          if (type === 'required') {
            this.filteredSkillsRequired = response.data;
          } else {
            this.filteredSkillsDesired = response.data;
          }
        } else if (response?.success && response?.data) {
          const skills = Array.isArray(response.data) ? response.data : [];
          this.skillSearchResults[key] = skills;
          this.updateSkillOptionsForDropdown(key, skills);
          if (type === 'required') {
            this.filteredSkillsRequired = skills;
          } else {
            this.filteredSkillsDesired = skills;
          }
        }
      },
      error: (error) => {
        console.error('Error searching skills:', error);
      }
    });
  }
  private updateSkillOptionsForDropdown(key: string, newSkills: any[]): void {
    const existingSkillIDs = new Set(this.skillOptions.map((s: any) => s.skillID));
    const uniqueNewSkills = newSkills.filter((s: any) => !existingSkillIDs.has(s.skillID));
    this.skillOptions = [...this.skillOptions, ...uniqueNewSkills];
  }
  getFilteredSkills(currentIndex: number, type: 'required' | 'desired') {
    const key = `${type}-${currentIndex}`;
    const searchText = this.skillSearchTexts[key];
    if (searchText && searchText.trim() !== '' && this.skillSearchResults[key]) {
      return this.skillSearchResults[key];
    }
    return this.skillOptions;
  }
  private ensureSkillsLoaded(jobPostSkills: any[]): void {
    if (!jobPostSkills || jobPostSkills.length === 0) {
      return;
    }
    const skillsFromResponse: any[] = [];
    jobPostSkills.forEach((jobSkill: any) => {
      if (jobSkill.skill && jobSkill.skill.skillID && jobSkill.skill.skillName) {
        skillsFromResponse.push({
          skillID: jobSkill.skill.skillID,
          skillName: jobSkill.skill.skillName
        });
      } else if (jobSkill.skillID && jobSkill.skillName) {
        skillsFromResponse.push({
          skillID: jobSkill.skillID,
          skillName: jobSkill.skillName
        });
      }
    });
    const existingSkillIDs = new Set(this.skillOptions.map((s: any) => s.skillID));
    const newSkills = skillsFromResponse.filter((s: any) => !existingSkillIDs.has(s.skillID));
    if (newSkills.length > 0) {
      this.skillOptions = [...this.skillOptions, ...newSkills];
      this.filteredSkillsDesired = [...this.skillOptions];
      this.filteredSkillsRequired = [...this.skillOptions];
    }
  }
}