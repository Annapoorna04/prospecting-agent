import { ChangeDetectorRef, Component, ElementRef, HostListener, Inject, OnInit, PLATFORM_ID, ViewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PostJobService } from '../../post-job.service';
import { Store, select } from '@ngrx/store';
import { IAppState } from '../../../../../core/store/core.state';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { FormGroup, Validators, FormControl, FormBuilder, FormArray, AbstractControl, ValidationErrors } from '@angular/forms';
import {
  ICatagories,
  ICompanyBenefit,
  ICreateJobPostParams,
  IInterviewType,
  IInterviewTypes,
  IInterviewingRole,
  IInterviewingType,
  IJobPost,
  IJobPostFormGroup,
  IJobPostInterviewDetails,
  IJobPostInterviewDetailsControls,
  IJobPostInterviewerSkills,
  IJobPostLocationControls,
  IJobPostQualificationControls,
  IJobPostSkill,
  IJoiningPeriod,
  IPayscalePeriod,
  ISkill,
  IWorkplace,
  InterviewRoundTypes,
  InterviewerDesignations,
} from '../../models/post-job.model';
import { IMasterData } from '../../../../../shared/models/master-data.model';
import { selectCurrentCompany } from '../../../../../core/store/company/company.selectors';
import { Subscription, debounceTime, delay, lastValueFrom, map, switchMap, take } from 'rxjs';
import { ICompany } from '../../../../../core/interfaces/company';
import { selectMasterData } from '../../../../../core/store/master-data/master-data.selectors';
import { RemoteLocationId } from '../../job-post-constants';
import { CompanyService } from '../../../services/company.service';
import { UserService } from '../../../../../shared/services/user.service';
import { ILocation } from '../../../../../shared/models/shared.models';
import { ICompanyUser, IClientConfiguration } from '../../../models/company.model';
import { ALLOWED_COUNTRIES, COUNTRY_NAME_TO_ID_MAP } from '../../../../../shared/constants/shared.constants';
import { loadMasterDataAction } from '../../../../../core/store/master-data/master-data.actions';
import { CommonService } from '../../../../../shared/services/common.service';
import { SkillCacheService } from '../../../../../shared/services/skill-cache.service';
import { CurrencyCode } from '../../enums/job-masters-enum';
type SkillRow = {
  skillID: number | null | { skillID: number; skillName: string };
  years: { label: string, value: number } | null;
  months: { label: string, value: number } | null;
  experience?: number;
  isDuplicate?: boolean;
  selectionOrder?: number;
};
@Component({
  selector: 'hb-post-job',
  templateUrl: './post-job.component.html',
  styleUrl: './post-job.component.scss'
})
export class PostJobComponent implements OnInit {
  jobPostFormGroup!: FormGroup<IJobPostFormGroup>;
  isEditing: boolean = false;
  payScalePeriods: IPayscalePeriod[] = [];
  joiningPeriods: IJoiningPeriod[] = [];
  workPlaceTypes: IWorkplace[] = [];
  masterData!: IMasterData;
  locations: IJobPostLocationControls[] = [];
  companyLocations: ILocation[] = [];
  qualifications: IJobPostQualificationControls[] = [];
  skillOptions: any = []; 
  pocIdPayload: number[] | null = null;
  jobPostData: any = [];
  reqSkillSelectionList: SkillRow[] = [];
  desSkillSelectionList: SkillRow[] = [];
  benefits: ICompanyBenefit[] = [];
  jobPostInterviewDetails: IJobPostInterviewDetailsControls[] = [];
  jobPostInterviewFormGroup!: FormGroup<IJobPostInterviewDetailsControls>;
  interviewRoundFormGroup!: any;
  jobPostInterviewModel: IJobPostInterviewDetails[] = [];
  remoteLocationId = RemoteLocationId;
  filter: boolean = false;
  isAutomatic: boolean = true;
  byPassSkillSet: boolean = false;
  isAutomaticOriginalState: boolean = this.isAutomatic;
  countRound: number = 0;
  editCount: number = 0;
  isDraftJob: boolean = false;
  includeExternalInterviewer: boolean = false;
  isHourlyRateValid: boolean = false;
  showRateMessage = false;
  minDate: Date = new Date();
  searchTerm: string = '';
  searchTermDesired: string = '';
  pointOfContacts: any = [
    {
      pointOfContactName: 'HR',
      pointOfContactCode: 1,
    },
    {
      pointOfContactName: 'HR Manager',
      pointOfContactCode: 2,
    },
    {
      pointOfContactName: 'Hiring Manager',
      pointOfContactCode: 3,
    },
  ];
  DifficultyLevels = [
    { label: 'Beginner', value: 'Beginner' },
    { label: 'Intermediate', value: 'Intermediate' },
    { label: 'Expert', value: 'Expert' }
  ];
  interviewTypes: IInterviewTypes[] = [];
  interviewingTypes: IInterviewingType[] = [];
  interviewingRoles: IInterviewingRole[] = [];
  interviewTypesss: IInterviewType[] = [];
  interviewRoundTypes: InterviewRoundTypes[] = [];
  interviewerDesignations: InterviewerDesignations[] = [];
  deleteModal: boolean = false;
  message: string = '';
  locationDisplay: boolean = false;
  interviewModelDisplay: boolean = false;
  interviewerRateModelDisplay: boolean = false;
  showSkillRequiredError: boolean = false;
  showSkillDesiredError: boolean = false;
  interviewerRateResp: any;
  companyyID: number | null;
  companyyCode: string | null | undefined;
  showTelephonicQuestionsDialog: boolean = false;
  telephonicQuestionsFormArray: FormArray = this.fb.array([]);
  currentTelephonicRoundIndex: number = -1;
  telephonicWelcomeMessage: string = '';
  telephonicAutomaticSchedule: boolean = true;
  images = {
    nodata: `/assets/app-images/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };
  categories: ICatagories[] = [];
  ExternalInterviewer: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  interviewRoundsLength: number = this.jobPostInterviewModel.length;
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
  loginData!: any;
  currentCompany!: any;
  aboutCompanyy!: string | null;
  checkurl: string = '';
  companyUsers: ICompanyUser[] = [];
  reorderedCompanyUsers: ICompanyUser[] = [];
  requiredListSkills: IJobPostSkill[] = [];
  desiredListSKills: IJobPostSkill[] = [];
  jobPostID: number = 0;
  interviewerCountDisplay = true;
  jobPostLocationControls!: IJobPostLocationControls;
  gridColumns: any = [];
  gridActions: any = [];
  intColumns: any = [];
  intActions: any = [];
  products: any[] = [];
  jobPostInterviewerSkillsData: IJobPostInterviewerSkills[] = [];
  IsMandatory: boolean = false;
  relativeIntExp: number = 0;
  allowDecimals: boolean = false;
  noRecordsMessage: string = 'No matching records found';
  jobInterviewRounds: any[] = [];
  masterMapData: any = {};
  intData: any[] = [];
  quillValue: any = '';
  allSkills: any[] = [];
  quillConfig = {
    toolbar: {
      container: [
        [ 'bold', 'italic', 'underline', 'strike' ],
        [ 'blockquote', 'code-block' ],
        [ { header: [ 1, 2, 3, 4 ] } ],
        [ { list: 'ordered' }, { list: 'bullet' } ],
        [ { script: 'sub' }, { script: 'super' } ],
        [ { indent: '-1' }, { indent: '+1' } ],
        [ { direction: 'rtl' } ],
        [ { size: [ 'small', false, 'large', 'huge' ] } ],
        [ { color: [] }, { background: [] } ],
        [ { font: [] } ],
        [ { align: [] } ],
        [ 'clean' ],
        [ 'link' ],
        [ 'image' ],
      ],
    },
  };
  currencyList: { name: string; symbol: string; value: CurrencyCode }[] = [
    { name: 'US Dollar (USD)', symbol: '$', value: CurrencyCode.USD },
    { name: 'Indian Rupee (INR)', symbol: '₹', value: CurrencyCode.INR },
    { name: 'UAE Dirham (AED)', symbol: 'د.إ', value: CurrencyCode.AED },
  ];
  currencyFilter = true;
  htmlText: any;
  isSufficientCreditJobModal: boolean = false;
  botInterview: any = {
    beginnerWeightage: 1,
    intermediateWeightage: 2,
    expertWeightage: 3,
    beginnerTimeDuration: 30,
    intermediateTimeDuration: 60,
    expertTimeDuration: 90,
  };
  requiredExperienceInMonths: number = 0;
  desiredExperienceInMonths: number = 0;
  IsVerifiedCandidate: boolean = false;
  IsVerifiedExternalInterviewer: boolean = false;
  placeholderRequired: string = 'Select Skill';
  placeholderDesired: string = 'Select Skill';
  showDifficultyLevel: boolean = false;
  selectedDifficulty: string | null = null;
  showEvaluationCriteria = true;
  activeTab: number = 0;
  compensationOptions = Array.from({ length: 999 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  openPositionsOptions = Array.from({ length: 999 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  yearsOptions = Array.from({ length: 99 }, (_, i) => ({ label: (i + 1).toString(), value: i + 1 }));
  monthsOptions = Array.from({ length: 12 }, (_, i) => ({ label: i.toString(), value: i }));
  jobPostLocations: any[] = [];
  showAllCities = false;
  selectedPOCIDs: number[] = [];
  selectedWatcherIDs: number[] = [];
  selectedJobBenefitIDs: number[] = [];
  private cityNameCache = new Map<number, string>();
  private cityDataCache = new Map<number, any>();
  showAllPOCs = false;
  showAllWatchers = false;
  showAllJobBenefits = false;
  botQuestionMode: 'automatic' | 'manual' = 'automatic';
  autoLevel: 'beginner' | 'intermediate' | 'expert' | null = null;
  difficultyLevelsOptions = [
    { label: 'Beginner', value: 'beginner' },
    { label: 'Intermediate', value: 'intermediate' },
    { label: 'Expert', value: 'expert' }
  ];
  botAutoLevel: 'beginner' | 'intermediate' | 'expert' | null = null;
  botDifficultyLevelsOptions = [
    { label: 'Beginner', value: 'beginner' },
    { label: 'Intermediate', value: 'intermediate' },
    { label: 'Expert', value: 'expert' }
  ];
  relatedSkillMode: 'automatic' | 'manual' = 'manual';
  isRemoteMode: boolean = false;
  validationErrors: { [ key: string ]: boolean } = {};
  fieldErrorMessages: { [ key: string ]: string } = {};
  selectedLocations: any[] = [];
  showAllLocations: boolean = false;
  formattedCity: any[] = [];
  globalSkillSelectionOrder: number = 0;
  availableRoundOptions = [
    {
      id: 1,
      name: 'E-bot Interview',
      icon: 'assets/images-v2/e-bot.svg',
      interviewType: 1
    },
    {
      id: 2,
      name: 'Coding Test',
      icon: 'assets/images-v2/coding.svg',
      interviewType: 4
    },
    {
      id: 3,
      name: 'Virtual Technical',
      icon: 'assets/images-v2/virtual.svg',
      interviewType: 2
    },
    {
      id: 4,
      name: 'Virtual Non-technical',
      icon: 'assets/images-v2/non-technical.svg',
      interviewType: 2
    },
    {
      id: 5,
      name: 'Telephonic Interview',
      icon: 'assets/images-v2/phone.svg',
      interviewType: 5
    }
  ];
  isDragOver = false;
  draggedRound: any = null;
  draggedConfiguredRound: any = null;
  draggedConfiguredRoundIndex: number = -1;
  clientConfigurations: any[] = [];
  difficultyLevelPassPercentages: { [ key: string ]: number } = {};
  questionsPerRequiredSkill: number = 5;
  questionsPerDesiredSkill: number = 2;
  isLoadingConfigurations: boolean = false;
  constructor(
    private jobPostService: PostJobService,
    private store: Store<IAppState>,
    private toastService: MessageService,
    private router: Router, private commonService: CommonService,
    private loadingService: LoadingSpinnerService,
    private companyService: CompanyService,
    private userService: UserService,
    private messageService: MessageService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private activatedRoute: ActivatedRoute,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private skillCacheService: SkillCacheService
  ) {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
    }
    this.companyyID = this.loginData?.companyID;
    this.companyyCode = this.loginData?.companyCode;
    this.fetchBenefits(this.companyyID);
    this.fetchCompanyUsres(this.companyyID);
    this.fetchCompany(this.loginData?.companyID);
    this.jobPostLocationControls = {
      country: this.fb.control(null),
      state: this.fb.control(null),
      city: this.fb.control(null),
      streetAddress: this.fb.control(null),
      zipCode: this.fb.control(null),
      countryOptions: [],
      stateOptions: [],
      cityOptions: [],
    };
  }
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [ Validators.required ]),
    stateID: new FormControl(0),
    cityID: new FormControl(0, [ Validators.required ]),
    streetAddress: new FormControl(''),
    zipCode: new FormControl('')
  });
  idEditLoadedFirst = true;
  @ViewChild('requiredDropdown', { read: ElementRef }) requiredDropdownRef!: ElementRef;
  @ViewChild('desiredDropdown', { read: ElementRef }) desiredDropdownRef!: ElementRef;
  ngOnInit() {
    this.obs = this.locationFormGroup.controls[ 'streetAddress' ].valueChanges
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
    this.checkurl = this.activatedRoute.snapshot.url[ 1 ].path;
    this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup();
    this.jobPostInterviewFormGroup =
      this.jobPostService.getJobPostInterviewDetailsFormGroup();
    if (!this.jobPostInterviewFormGroup.get('relevantSkillsForRound')) {
      (this.jobPostInterviewFormGroup as any).addControl('relevantSkillsForRound', new FormArray([]));
    }
    if (this.relevantSkillsForRoundArray.length === 0) {
      this.addRelevantSkillRow();
    }
    this.skillCacheService.skills$.subscribe((skills: any[]) => { 
      skills.forEach((cachedSkill: any) => {
        if (cachedSkill && cachedSkill.skillID && cachedSkill.skillName) {
          const existingSkill = this.skillOptions.find((s: any) => s.skillID === cachedSkill.skillID);
          if (!existingSkill) {
            this.skillOptions.push(cachedSkill);
          } else if (!existingSkill.skillName && cachedSkill.skillName) {
            existingSkill.skillName = cachedSkill.skillName;
          }
        }
      });
      this.cdr.detectChanges();
    });
    this.bindMasterData();
    this.setValidators();
    this.checkForAIModeAndLoadData();
    if (this.companyyID) {
      this.fetchClientConfigurations(this.companyyID);
    }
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
    if (this.checkurl === 'clone-jobs') {
      this.loadingService.showLoading();
      this.jobPostID = +this.activatedRoute.snapshot.url[ 2 ].path;
      this.jobPostService.getJobPostByJobPostId(this.jobPostID).subscribe({
        next: (res: any) => {
          let data = res.data;
          this.jobPostData = data;
          this.loadingService.hideLoading();
          this.jobPostInterviewDetails = data.jobPostInterviewDetails;
          if (data?.jobPostLocations.length > 0) {
            this.locations = [];
            data?.jobPostLocations?.map((location: any, i: number) => {
              const newFormControlData: any = {
                country: new FormControl<number | null>(
                  location?.countryID || 0
                ),
                state: new FormControl<number | null>(location?.stateID || 0),
                city: new FormControl<number | null>(location?.cityID || 0),
                streetAddress: new FormControl<string | null>(
                  location?.streetAddress || ''
                ),
                zipCode: new FormControl<string | null>(
                  location?.zipCode || ''
                ),
                countryOptions: this.countries,
                stateOptions: this.masterData?.states ?? [],
                cityOptions: this.masterData?.cities ?? [],
              };
              this.locations.push(newFormControlData);
            });
          }
          this.companyLocations = data?.jobPostLocations
            ? data?.jobPostLocations
            : [];
          this.jobPostLocations = data?.jobPostLocations
            ? data?.jobPostLocations
            : [];
          if (data?.jobPostQualifications.length > 0) {
            this.qualifications = [];
            data?.jobPostQualifications.map((qualification: any, i: number) => {
              const newFormControlData: any = {
                qualification: new FormControl(
                  qualification?.qualificationID || null,
                  Validators.required
                ),
                specialization: new FormControl<number | null>(
                  qualification?.specializationID || null,
                ),
                qualificationOptions: this.masterData?.qualifications ?? [],
                specializationOptions: this.masterData?.specializations ?? [],
              };
              this.qualifications.push(newFormControlData);
            });
          }
          this.jobInterviewRounds = data?.jobPostInterviewDetails || [];
          this.loadExternalInterviewersForRounds();
          if (data?.jobPostSkills?.length) {
            let skillSet = data?.jobPostSkills.map((skill: any) => {
              skill.experience = skill.yearsOfExperience ?? skill.YearsOfExperience;
              return skill;
            });
            skillSet.forEach((skillSet: any) => {
              const isRequired = skillSet.isRequired ?? skillSet.IsRequired;
              this.addInterviewRoundArray(
                skillSet,
                isRequired === true || isRequired === 'isRequired' ? 'required' : ''
              );
            });
          }
          const jobSkills = res?.data?.jobPostSkills || [];
          const isSkillRequired = (d: any) => (d?.isRequired ?? d?.IsRequired) === true;
          const isSkillDesired = (d: any) => (d?.isRequired ?? d?.IsRequired) === false;
          this.requiredListSkills = jobSkills.filter((data: any) => isSkillRequired(data));
          this.desiredListSKills = jobSkills.filter((data: any) => isSkillDesired(data));
          const skillsFromResponse: any[] = [];
          (res?.data.jobPostSkills || []).forEach((jobSkill: any) => {
            const sid = jobSkill.skill?.skillID ?? jobSkill.skillID;
            const sname = jobSkill.skill?.skillName ?? jobSkill.skillName;
            if (sid != null && sname != null) {
              skillsFromResponse.push({ skillID: Number(sid), skillName: sname });
            } else if (jobSkill.skillID != null && jobSkill.skillName != null) {
              skillsFromResponse.push({
                skillID: Number(jobSkill.skillID),
                skillName: jobSkill.skillName
              });
            }
          });
          const existingSkillIDs = new Set(this.skillOptions.map((s: any) => Number(s.skillID)));
          const newSkills = skillsFromResponse.filter((s: any) => !existingSkillIDs.has(Number(s.skillID)));
          if (newSkills.length > 0) {
            this.skillOptions = [ ...this.skillOptions, ...newSkills ];
          }
          const normalizeSkillId = (s: any) => (s.skill?.skillID ?? s.skillID) != null ? Number(s.skill?.skillID ?? s.skillID) : (s.skillID ?? null);
          const requiredISkills = (this.requiredListSkills || []).map((s: any) => {
            const skillID = normalizeSkillId(s);
            const skillNameFromResponse = s.skill?.skillName || s.skillName;
            const skillObj = this.skillOptions.find((sk: any) => this.skillIdsMatch(sk.skillID, skillID));
            return {
              skillID,
              skillName: skillNameFromResponse || (skillObj ? skillObj.skillName : ''),
              experience: s.yearsOfExperience ?? s.YearsOfExperience ?? 0,
            };
          });
          this.reqSkillSelectionList = this.mapISkillsToSkillRows(requiredISkills);
          const desiredISkills = (this.desiredListSKills || []).map((s: any) => {
            const skillID = normalizeSkillId(s);
            const skillNameFromResponse = s.skill?.skillName || s.skillName;
            const skillObj = this.skillOptions.find((sk: any) => this.skillIdsMatch(sk.skillID, skillID));
            return {
              skillID,
              skillName: skillNameFromResponse || (skillObj ? skillObj.skillName : ''),
              experience: s.yearsOfExperience ?? s.YearsOfExperience ?? 0,
            };
          });
          this.desSkillSelectionList = this.mapISkillsToSkillRows(desiredISkills);
          const maxSelectionOrder1 = Math.max(
            ...this.reqSkillSelectionList.map(row => row.selectionOrder || 0),
            ...this.desSkillSelectionList.map(row => row.selectionOrder || 0),
            0
          );
          this.globalSkillSelectionOrder = maxSelectionOrder1;
          this.jobPostFormGroup.patchValue({
            requiredSkills: null,
            desiredSkills: null,
          });
          this.jobInterviewRounds.forEach((jobInterviewRounds: any) => {
            this.jobPostInterviewFormGroup.patchValue({
              difficultyLevels: jobInterviewRounds?.DifficultyLevels || null
            });
            // Sync totalQuestions and botInterviewTotalQuestion for clone job
            if (jobInterviewRounds.interviewType === 1) {
              jobInterviewRounds.requiredSkillsQuestions = jobInterviewRounds.requiredSkillsQuestions ?? jobInterviewRounds.RequiredSkillsQuestions ?? null;
              jobInterviewRounds.desiredSkillsQuestions = jobInterviewRounds.desiredSkillsQuestions ?? jobInterviewRounds.DesiredSkillsQuestions ?? null;
              if (jobInterviewRounds.jobPostBotInterviewRoundSkillDetails?.length) {
                jobInterviewRounds.jobPostBotInterviewRoundSkillDetails = jobInterviewRounds.jobPostBotInterviewRoundSkillDetails.map((s: any) => {
                  const skillID = s.skillID ?? s.SkillID;
                  const isRequiredFromApi = s.isRequired ?? s.IsRequired ?? false;
                  return {
                    ...s,
                    skillID: skillID != null ? Number(skillID) : skillID,
                    beginner: s.beginner ?? s.Beginner ?? 0,
                    intermediate: s.intermediate ?? s.Intermediate ?? 0,
                    expert: s.expert ?? s.Expert ?? 0,
                    passPercentage: s.passPercentage ?? s.PassPercentage ?? 0,
                    isRequired: isRequiredFromApi === true || isRequiredFromApi === 'isRequired'
                  };
                });
              }
              const totalQuestionsValue = jobInterviewRounds.totalQuestions ?? jobInterviewRounds.botInterviewTotalQuestion ?? 20;
              jobInterviewRounds.totalQuestions = totalQuestionsValue;
              jobInterviewRounds.botInterviewTotalQuestion = totalQuestionsValue;
              
              // Map DifficultyLevels/difficultyLevel to botAutoLevel for dropdown to work
              const botDifficultyMapping: { [ key: string ]: 'beginner' | 'intermediate' | 'expert' } = {
                'Beginner': 'beginner',
                'Intermediate': 'intermediate',
                'Expert': 'expert',
                'beginner': 'beginner',
                'intermediate': 'intermediate',
                'expert': 'expert'
              };
              const difficultySource = jobInterviewRounds.DifficultyLevels || jobInterviewRounds.difficultyLevels || jobInterviewRounds.difficultyLevel;
              if (difficultySource) {
                const mappedBotAutoLevel = botDifficultyMapping[ difficultySource ];
                if (mappedBotAutoLevel) {
                  jobInterviewRounds.botAutoLevel = mappedBotAutoLevel;
                  jobInterviewRounds.autoLevel = mappedBotAutoLevel;
                  // Also set difficultyLevel and difficultyLevels for consistency
                  const capitalizedLevel = difficultySource.charAt(0).toUpperCase() + difficultySource.slice(1).toLowerCase();
                  if (['Beginner', 'Intermediate', 'Expert'].includes(capitalizedLevel)) {
                    jobInterviewRounds.difficultyLevel = capitalizedLevel;
                    jobInterviewRounds.difficultyLevels = capitalizedLevel;
                  }
                }
              }
              
              // Set botQuestionMode based on existing questions
              if (jobInterviewRounds?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
                const hasCustomQuestions = jobInterviewRounds.jobPostBotInterviewRoundSkillDetails.some((skill: any) => {
                  return (skill.beginner > 0 || skill.intermediate > 0 || skill.expert > 0);
                });
                if (hasCustomQuestions) {
                  jobInterviewRounds.botQuestionMode = 'manual';
                } else if (jobInterviewRounds.difficultyLevel || jobInterviewRounds.botAutoLevel) {
                  jobInterviewRounds.botQuestionMode = 'automatic';
                }
              } else if (jobInterviewRounds.difficultyLevel || jobInterviewRounds.botAutoLevel) {
                jobInterviewRounds.botQuestionMode = 'automatic';
              }
            } else if (jobInterviewRounds.interviewType === 5) {
              // Telephonic: ensure round skills arrays exist and normalize telephonic questions for clone
              jobInterviewRounds.jobPostInterviewRoundSkillDetails = jobInterviewRounds.jobPostInterviewRoundSkillDetails || [];
              jobInterviewRounds.jobPostBotInterviewRoundSkillDetails = [];
              const questionsList = jobInterviewRounds.telephonicQuestions ?? jobInterviewRounds.TelephonicQuestions;
              if (questionsList && Array.isArray(questionsList) && !jobInterviewRounds.telephonicInterviewQuestions?.length) {
                jobInterviewRounds.telephonicInterviewQuestions = questionsList.map((q: string) => {
                  if (typeof q !== 'string' || !q.trim()) return { questionID: null, question: '', answer: '', isDefault: false };
                  try {
                    const parsed = JSON.parse(q);
                    return { questionID: parsed.questionID ?? parsed.QuestionID ?? null, question: (parsed.question ?? parsed.Question ?? '').trim(), answer: (parsed.answer ?? parsed.Answer ?? '').trim(), isDefault: parsed.isDefault ?? parsed.IsDefault ?? false };
                  } catch {
                    return { questionID: null, question: q.trim(), answer: '', isDefault: false };
                  }
                });
              } else if (jobInterviewRounds.telephonicInterviewQuestions?.length && typeof jobInterviewRounds.telephonicInterviewQuestions[0] === 'object') {
                // Normalize PascalCase from API to camelCase for template (question, answer, isDefault)
                jobInterviewRounds.telephonicInterviewQuestions = jobInterviewRounds.telephonicInterviewQuestions.map((q: any) => {
                  const tp = q.timePerQuestion ?? q.TimePerQuestion;
                  return {
                    questionID: q.questionID ?? q.QuestionID ?? null,
                    question: (q.question ?? q.Question ?? '').trim(),
                    answer: (q.answer ?? q.Answer ?? '').trim(),
                    isDefault: q.isDefault ?? q.IsDefault ?? false,
                    timePerQuestion: tp != null ? Number(tp) : null
                  };
                });
              }
              const questionsArray = jobInterviewRounds.telephonicQuestions ?? jobInterviewRounds.TelephonicQuestions ?? (jobInterviewRounds.telephonicInterviewQuestions && Array.isArray(jobInterviewRounds.telephonicInterviewQuestions) ? jobInterviewRounds.telephonicInterviewQuestions : null);
              if (questionsArray && Array.isArray(questionsArray) && questionsArray.length > 0) {
                const first = questionsArray[0];
                if (typeof first === 'string' && first.trim()) {
                  try {
                    const parsed = JSON.parse(first);
                    jobInterviewRounds.welcomeInterviewMessage = parsed?.welcomeInterviewMessage ?? parsed?.WelcomeInterviewMessage ?? jobInterviewRounds.welcomeInterviewMessage ?? jobInterviewRounds.WelcomeInterviewMessage ?? null;
                  } catch {
                    jobInterviewRounds.welcomeInterviewMessage = jobInterviewRounds.welcomeInterviewMessage ?? jobInterviewRounds.WelcomeInterviewMessage ?? null;
                  }
                } else if (first && typeof first === 'object') {
                  jobInterviewRounds.welcomeInterviewMessage = (first as any).welcomeInterviewMessage ?? (first as any).WelcomeInterviewMessage ?? jobInterviewRounds.welcomeInterviewMessage ?? jobInterviewRounds.WelcomeInterviewMessage ?? null;
                } else {
                  jobInterviewRounds.welcomeInterviewMessage = jobInterviewRounds.welcomeInterviewMessage ?? jobInterviewRounds.WelcomeInterviewMessage ?? null;
                }
              } else {
                jobInterviewRounds.welcomeInterviewMessage = jobInterviewRounds.welcomeInterviewMessage ?? jobInterviewRounds.WelcomeInterviewMessage ?? null;
              }
            }
            jobInterviewRounds.jobPostInterviewDetailID = 0;
            jobInterviewRounds.jobPostID = 0;
            jobInterviewRounds[ 'interviewRoundSkills' ] =
              jobInterviewRounds.jobPostInterviewRoundSkillDetails;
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
              jobInterviewRounds?.jobPostBotInterviewRoundSkillDetails?.length >
              0
            ) {
              jobInterviewRounds?.jobPostBotInterviewRoundSkillDetails.forEach(
                (mappingData: any) => {
                  jobInterviewRounds.skills.push(mappingData.skillID);
                  let desInd: any = this.desSkillSelectionList.findIndex(
                    (x: any) => this.skillIdsMatch(x.skillID, mappingData.skillID)
                  );
                  let reqInd: any = this.reqSkillSelectionList.findIndex(
                    (x: any) => this.skillIdsMatch(x.skillID, mappingData.skillID)
                  );
                  const matchedSkill = this.skillOptions.find(
                    (masterSkill: any) => this.skillIdsMatch(masterSkill.skillID, mappingData.skillID)
                  );
                  mappingData.checked = true;
                  mappingData.skillName = matchedSkill?.skillName;
                  if (desInd == -1 && reqInd == -1) {
                    jobInterviewRounds.Mandatory.push(false);
                    mappingData.isRequired = mappingData.isRequired ?? false;
                    jobInterviewRounds.interviewerRelevantExperience.push(
                      'null yrs'
                    );
                  } else if (desInd == -1) {
                    jobInterviewRounds.Mandatory.push(true);
                    jobInterviewRounds.interviewerRelevantExperience.push(
                      `${this.reqSkillSelectionList[ reqInd ].experience}`
                    );
                    mappingData.isRequired = true;
                    mappingData.experience =
                      this.reqSkillSelectionList[ reqInd ].experience;
                  } else if (reqInd == -1) {
                    jobInterviewRounds.Mandatory.push(false);
                    mappingData.isRequired = false;
                    mappingData.experience =
                      this.desSkillSelectionList[ desInd ].experience;
                    jobInterviewRounds.interviewerRelevantExperience.push(
                      `${this.desSkillSelectionList[ desInd ].experience}`
                    );
                  }
                }
              );
              let pairedArray =
                jobInterviewRounds.interviewerRelevantExperience.map(
                  (exp: any, index: any) => ({
                    experience: exp,
                    skill: jobInterviewRounds.skills[ index ],
                    Mandatory: jobInterviewRounds.Mandatory[ index ],
                    jobPostBotInterviewRoundSkillDetails:
                      jobInterviewRounds.jobPostBotInterviewRoundSkillDetails[
                      index
                      ],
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
              if (jobInterviewRounds.interviewType === 1 && jobInterviewRounds.jobPostBotInterviewRoundSkillDetails?.length) {
                const hasStored = jobInterviewRounds.requiredSkillsQuestions != null && jobInterviewRounds.desiredSkillsQuestions != null;
                if (!hasStored) {
                  let requiredSum = 0;
                  let desiredSum = 0;
                  jobInterviewRounds.jobPostBotInterviewRoundSkillDetails.forEach((s: any) => {
                    const q = (Number(s.beginner) || 0) + (Number(s.intermediate) || 0) + (Number(s.expert) || 0);
                    const isRequired = s.isRequired === true || s.isRequired === 'isRequired' || s.IsRequired === true;
                    if (isRequired) {
                      requiredSum += q;
                    } else {
                      desiredSum += q;
                    }
                  });
                  jobInterviewRounds.requiredSkillsQuestions = requiredSum;
                  jobInterviewRounds.desiredSkillsQuestions = desiredSum;
                }
              }
          });

          this.jobInterviewRounds.forEach((round: any) => {
            if (round?.interviewType !== 1 || !round?.jobPostBotInterviewRoundSkillDetails?.length) {
              return;
            }
            const storedRequired = round.requiredSkillsQuestions ?? round.RequiredSkillsQuestions;
            const storedDesired = round.desiredSkillsQuestions ?? round.DesiredSkillsQuestions;
            if (storedRequired != null && storedDesired != null && (Number(storedRequired) + Number(storedDesired)) > 0) {
              round.requiredSkillsQuestions = Number(storedRequired);
              round.desiredSkillsQuestions = Number(storedDesired);
              round.jobPostBotInterviewRoundSkillDetails.forEach((s: any) => {
                const sid = s.skillID ?? s.SkillID;
                if (sid == null) return;
                const reqInd = this.reqSkillSelectionList.findIndex((x: any) => this.skillIdsMatch(x.skillID, sid));
                s.isRequired = reqInd !== -1;
              });
              return;
            }
            round.jobPostBotInterviewRoundSkillDetails.forEach((s: any) => {
              const sid = s.skillID ?? s.SkillID;
              if (sid == null) return;
              const reqInd = this.reqSkillSelectionList.findIndex((x: any) => this.skillIdsMatch(x.skillID, sid));
              s.isRequired = reqInd !== -1;
            });
            let requiredSum = 0;
            let desiredSum = 0;
            round.jobPostBotInterviewRoundSkillDetails.forEach((s: any) => {
              const q = (Number(s.beginner) || 0) + (Number(s.intermediate) || 0) + (Number(s.expert) || 0);
              if (s.isRequired === true || s.isRequired === 'isRequired' || s.IsRequired === true) {
                requiredSum += q;
              } else {
                desiredSum += q;
              }
            });
            const totalFromDetails = requiredSum + desiredSum;
            const roundTotal = round?.botInterviewTotalQuestion ?? round?.totalQuestions ?? round?.BotInterviewTotalQuestion ?? round?.TotalQuestions ?? 0;
            if (totalFromDetails === 0 && Number(roundTotal) > 0) {
              const reqCount = round.jobPostBotInterviewRoundSkillDetails.filter(
                (s: any) => s.isRequired === true || s.isRequired === 'isRequired' || s.IsRequired === true
              ).length;
              const desCount = round.jobPostBotInterviewRoundSkillDetails.length - reqCount;
              const totalCount = reqCount + desCount;
              if (totalCount > 0) {
                requiredSum = Math.round((reqCount / totalCount) * Number(roundTotal));
                desiredSum = Number(roundTotal) - requiredSum;
              }
            }
            round.requiredSkillsQuestions = requiredSum;
            round.desiredSkillsQuestions = desiredSum;
          });
          
          this.jobInterviewRounds.forEach((round: any) => {
            if (round?.relevantSkillsForRound && Array.isArray(round.relevantSkillsForRound)) {
              round.relevantSkillsForRound.forEach((skill: any) => {
                if (skill?.skillID) {
                  const existingSkill = this.skillOptions.find((s: any) => s.skillID === skill.skillID);
                  if (!existingSkill) {
                    // First, check if skillName is provided in the API response
                    if (skill.skillName) {
                      const skillObject = {
                        skillID: skill.skillID,
                        skillName: skill.skillName
                      };
                      // Add to cache
                      this.skillCacheService.addSkillToCache(skillObject);
                      this.skillOptions.push(skillObject);
                    } else {
                      // Fallback: check cache if skillName not in API response
                      const cachedSkills = this.skillCacheService.getCachedSkills();
                      const cachedSkill = cachedSkills.find((s: any) => s.skillID === skill.skillID);
                      if (cachedSkill) {
                        this.skillOptions.push(cachedSkill);
                      } else {
                        // If not found, add empty
                        this.skillOptions.push({
                          skillID: skill.skillID,
                          skillName: '' 
                        });
                      }
                    }
                  } else if (skill.skillName && !existingSkill.skillName) {
                    // Update existing skill with skillName from API if it's missing
                    existingSkill.skillName = skill.skillName;
                    this.skillCacheService.addSkillToCache(existingSkill);
                  }
                }
              });
            }
          });
          this.countRound = this.jobInterviewRounds?.length;
          this.requiredListSkills = jobSkills.filter((data: any) => isSkillRequired(data));
          this.desiredListSKills = jobSkills.filter((data: any) => isSkillDesired(data));
          const normalizeSkillId2 = (s: any) => (s.skill?.skillID ?? s.skillID) != null ? Number(s.skill?.skillID ?? s.skillID) : (s.skillID ?? null);
          const requiredISkills2 = (this.requiredListSkills || []).map((s: any) => {
            const skillID = normalizeSkillId2(s);
            const skillNameFromResponse = s.skill?.skillName || s.skillName;
            const skillObj = this.skillOptions.find((sk: any) => this.skillIdsMatch(sk.skillID, skillID));
            return {
              skillID,
              skillName: skillNameFromResponse || (skillObj ? skillObj.skillName : ''),
              experience: s.yearsOfExperience ?? s.YearsOfExperience ?? 0,
            };
          });
          this.reqSkillSelectionList = this.mapISkillsToSkillRows(requiredISkills2);
          const desiredISkills2 = (this.desiredListSKills || []).map((s: any) => {
            const skillID = normalizeSkillId2(s);
            const skillNameFromResponse = s.skill?.skillName || s.skillName;
            const skillObj = this.skillOptions.find((sk: any) => this.skillIdsMatch(sk.skillID, skillID));
            return {
              skillID,
              skillName: skillNameFromResponse || (skillObj ? skillObj.skillName : ''),
              experience: s.yearsOfExperience ?? s.YearsOfExperience ?? 0,
            };
          });
          this.desSkillSelectionList = this.mapISkillsToSkillRows(desiredISkills2);
          const maxSelectionOrder2 = Math.max(
            ...this.reqSkillSelectionList.map(row => row.selectionOrder || 0),
            ...this.desSkillSelectionList.map(row => row.selectionOrder || 0),
            0
          );
          this.globalSkillSelectionOrder = maxSelectionOrder2;
          this.countRound = this.jobInterviewRounds?.length;
          data.jobPostBenefits = data.jobPostBenefits?.map(
            (dataBenefit: any) => {
              return dataBenefit.companyBenefitID;
            }
          );
          this.jobPostInterviewModel = data?.jobPostInterviewDetails || [];
          this.populateJobPostForm(data);
          this.jobPostFormGroup.controls.expiryDate.setValue(null);
          this.jobPostFormGroup.controls.expiryDate.markAsTouched()
          const selectedPOCIDs = this.jobPostFormGroup.controls.POCIDs.value;
          this.pocIdPayload = selectedPOCIDs;
          this.jobPostData.jobPostPOCDTOs = selectedPOCIDs?.map((pocID: any) => {
            const pocData = this.companyUsers.find((user: any) => user.userID === pocID);
            return pocData;
          }) || [];
          this.IsVerifiedCandidate = data?.IsVerifiedCandidate
          this.IsVerifiedExternalInterviewer = data?.IsVerifiedExternalInterviewer
          this.cancel();
          this.resetBotArray();
        },
      }),
        (err: any) => {
          const errorMessage = this.userService.getErrorMassage();
          const result =
            errorMessage === 'undefined' ? 'occurred.' : errorMessage;
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Fetch Jobs',
            severity: 'error',
            detail: `Error ${result}`,
          });
          this.loadingService.hideLoading();
        };
    }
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
        title: 'Internal Interviewer',
        field: 'includeInternalInterviewer',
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
    this.intColumns = [
      {
        title: 'Skill',
        field: 'round',
      },
      {
        title: 'Candidate Relevant Experience',
        field: 'round',
      },
      {
        title: 'Interviewer Relevant Experience',
        field: 'round',
      },
      {
        title: 'Is Mandatory',
        field: 'round',
      },
    ];
    this.intActions = [];
    let data = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');
    data.forEach((x: any) => {
      this.addBotInterviewRoundArray(x, false);
    });
    if (!this.reqSkillSelectionList || this.reqSkillSelectionList.length === 0) {
      this.addRequiredSkillRow();
    }
    if (!this.desSkillSelectionList || this.desSkillSelectionList.length === 0) {
      this.addDesiredSkillRow();
    }
    this.resetInterviewRoundArray();
    this.selectedPOCIDs = this.jobPostFormGroup?.controls?.POCIDs?.value || [];
    this.selectedWatcherIDs = this.jobPostFormGroup?.controls?.watcherIDs?.value || [];
    this.selectedJobBenefitIDs = this.jobPostFormGroup?.controls?.jobBenefits?.value || [];
    this.jobPostFormGroup.controls.workPlace.valueChanges.subscribe((value) => {
      this.isRemoteMode = value === 2;
      if (this.isRemoteMode) {
        this.locationFormGroup.controls.countryID.disable();
        this.locationFormGroup.controls.cityID.disable();
        this.locationFormGroup.controls.countryID.setValue(null);
        this.locationFormGroup.controls.cityID.setValue(null);
        this.jobPostLocations = [];
        this.validationErrors[ 'location' ] = false;
        this.fieldErrorMessages[ 'location' ] = '';
      } else {
        this.locationFormGroup.controls.countryID.enable();
        this.locationFormGroup.controls.cityID.enable();
      }
    });
    this.store.select(selectMasterData)?.subscribe(masterData => {
      this.masterData = masterData;
      this.buildFormattedCityData();
    });
    setTimeout(() => {
      this.refreshAllBotInterviewPassPercentages();
    }, 100);
  }
  deleteRoundData: any;
  changedEditor(ev: any) {
  }
  handleActionEvents(type: string, data: any, i: number): void {
    let event = {
      action: type,
      data,
      index: i,
    };
    if (event.action.toLowerCase() === 'edit') {
      if (data.interviewType === 5) {
        this.openTelephonicQuestionsDialog(event.index);
        return;
      }
      this.interviewModelDisplay = true;
      this.isEditing = true;
      this.selectedDataIndexWhileEditing = event.index;
      this.jobPostInterviewFormGroup.patchValue({
        round: event.index + 1
      });
      const currentRoundData = this.jobInterviewRounds[ event.index ];
      if (currentRoundData.includeExternalInterviewer) {
        this.ExternalInterviewer = true;
        if ((currentRoundData as any).selectedExternalInterviewers) {
          this.selectedInterviewers = [ ...(currentRoundData as any).selectedExternalInterviewers ];
        } else {
          this.selectedInterviewers = [];
        }
      } else {
        this.ExternalInterviewer = false;
        this.selectedInterviewers = [];
      }
      if ((currentRoundData.interviewType === 2 && currentRoundData.interviewingType === 'Technical') || currentRoundData.interviewType === 4) {
        const botInterviewValues = [ 'Beginner', 'Intermediate', 'Expert' ];
        if (botInterviewValues.includes(currentRoundData.difficultyLevels)) {
          const difficultyMapping: { [ key: string ]: string } = {
            'Beginner': 'Beginner',
            'Intermediate': 'Intermediate',
            'Expert': 'Expert'
          };
          const correctValue = difficultyMapping[ currentRoundData.difficultyLevels ];
          if (correctValue) {
            currentRoundData.difficultyLevels = correctValue;
            currentRoundData.difficultyLevel = null;
          }
        }
      }
      this.editParticularData(
        this.jobPostInterviewFormGroup,
        currentRoundData,
        'InterviewDetail',
        event.index
      );
    } else if (event.action.toLowerCase() === 'delete') {
      this.deleteModal = true;
      this.message = 'Do you really want to delete this interview round?';
      this.deleteRoundData = event.data;
    }
    this.byPassSkillToggle();
  }
  onDelete() {
    this.removeInterviewDetails(this.deleteRoundData);
    this.deleteRoundData = '';
    this.deleteModal = false;
  }
  openTelephonicQuestionsDialog(roundIndex: number): void {
    this.currentTelephonicRoundIndex = roundIndex;
    const round = this.jobInterviewRounds[roundIndex];
    this.telephonicQuestionsFormArray = this.fb.array([]);
    this.telephonicWelcomeMessage = round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? '';
    this.telephonicAutomaticSchedule = round.isAutomatic !== undefined ? round.isAutomatic : true;

    const questions = round.telephonicInterviewQuestions || [
      { questionID: null, question: 'Tell me about yourself.', answer: '', isDefault: true, timePerQuestion: 20 },
      { questionID: null, question: 'Why are you interested in this position?', answer: '', isDefault: true, timePerQuestion: 20 },
      { questionID: null, question: 'What are your strengths and weaknesses?', answer: '', isDefault: true, timePerQuestion: 20 },
      { questionID: null, question: 'Why do you want to leave your current job?', answer: '', isDefault: true, timePerQuestion: 20 },
      { questionID: null, question: 'Where do you see yourself in 5 years?', answer: '', isDefault: true, timePerQuestion: 20 },
      { questionID: null, question: 'What is your expected salary?', answer: '', isDefault: true, timePerQuestion: 20 },
      { questionID: null, question: 'Do you have any questions for us?', answer: '', isDefault: true, timePerQuestion: 20 }
    ];

    questions.forEach((q: any) => {
      const tp = q.timePerQuestion ?? q.TimePerQuestion;
      const ans = (q.answer ?? '').trim();
      const showAnswerField = !!(ans);
      this.telephonicQuestionsFormArray.push(
        this.fb.group({
          questionID: [q.questionID || null],
          question: [q.question || '', Validators.required],
          answer: [ans],
          showAnswerField: [showAnswerField],
          isDefault: [q.isDefault || false],
          timePerQuestion: [tp != null ? Number(tp) : 20]
        })
      );
    });

    this.showTelephonicQuestionsDialog = true;
  }
  closeTelephonicQuestionsDialog(): void {
    this.showTelephonicQuestionsDialog = false;
    this.telephonicQuestionsFormArray = this.fb.array([]);
    this.currentTelephonicRoundIndex = -1;
    this.telephonicWelcomeMessage = '';
    this.telephonicAutomaticSchedule = true;
  }
  getTelephonicRoundDialogTitle(): string {
    if (this.currentTelephonicRoundIndex < 0 || !this.jobInterviewRounds.length) return 'Telephonic Round';
    return 'Telephonic Round ' + (this.currentTelephonicRoundIndex + 1);
  }
  addTelephonicQuestion(): void {
    this.telephonicQuestionsFormArray.push(
      this.fb.group({
        questionID: [null],
        question: ['', Validators.required],
        answer: [''],
        showAnswerField: [false],
        isDefault: [false],
        timePerQuestion: [20]
      })
    );
  }
  removeTelephonicQuestion(index: number): void {
    if (this.telephonicQuestionsFormArray.length > 1) {
      this.telephonicQuestionsFormArray.removeAt(index);
    }
  }
  saveTelephonicQuestions(): void {
    if (this.telephonicQuestionsFormArray.invalid) {
      this.telephonicQuestionsFormArray.markAllAsTouched();
      this.toastService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill in all question fields'
      });
      return;
    }

    const questions = this.telephonicQuestionsFormArray.value.map((q: any) => ({
      questionID: q.questionID,
      question: q.question.trim(),
      answer: (q.answer ?? '').trim() || null,
      isDefault: q.isDefault,
      timePerQuestion: q.timePerQuestion != null && q.timePerQuestion >= 0 ? Number(q.timePerQuestion) : null
    }));

    if (this.currentTelephonicRoundIndex >= 0 && this.currentTelephonicRoundIndex < this.jobInterviewRounds.length) {
      const round = this.jobInterviewRounds[this.currentTelephonicRoundIndex];
      round.telephonicInterviewQuestions = questions;
      round.welcomeInterviewMessage = (this.telephonicWelcomeMessage ?? '').trim() || null;
      round.isAutomatic = this.telephonicAutomaticSchedule;
      this.toastService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Advanced settings saved successfully'
      });
      this.closeTelephonicQuestionsDialog();
      this.cdr.detectChanges();
    }
  }
  getTelephonicQuestionFormGroup(index: number): FormGroup {
    return this.telephonicQuestionsFormArray.at(index) as FormGroup;
  }
  isTelephonicAnswerFieldVisible(index: number): boolean {
    const group = this.getTelephonicQuestionFormGroup(index);
    return !!group?.get('showAnswerField')?.value;
  }
  hasTelephonicAnswer(index: number): boolean {
    const group = this.getTelephonicQuestionFormGroup(index);
    const a = (group?.get('answer')?.value ?? '').trim();
    return !!a;
  }
  showTelephonicAnswerField(index: number): void {
    const group = this.getTelephonicQuestionFormGroup(index);
    const ctrl = group?.get('showAnswerField');
    if (ctrl) ctrl.setValue(true);
  }
  clearTelephonicAnswer(index: number): void {
    const group = this.getTelephonicQuestionFormGroup(index);
    const ctrl = group?.get('answer');
    if (ctrl) ctrl.setValue('');
  }
  recalculateQuestionDistribution(existingRound: any) {
    const { required, desired } = this.getRequiredAndDesiredQuestionsFromRound(existingRound);
    const difficultyLevel = existingRound.difficultyLevel || 'Intermediate';

    const difficultyMapping: { [ key: string ]: 'beginner' | 'intermediate' | 'expert' } = {
      'Beginner': 'beginner',
      'Intermediate': 'intermediate',
      'Expert': 'expert',
      'beginner': 'beginner',
      'intermediate': 'intermediate',
      'expert': 'expert',
    };

    const mappedDifficulty =
      (existingRound.botAutoLevel && difficultyMapping[ existingRound.botAutoLevel ])
        ? difficultyMapping[ existingRound.botAutoLevel ]
        : (difficultyMapping[ difficultyLevel ] || 'intermediate');

    const problemSolvingSkills: any[] = [];
    const regularSkills: any[] = [];

    this.botInterviewRoundFromArray.controls.forEach((control: any) => {
      const skillName = control.get('skillName')?.value?.toLowerCase();
      if (skillName?.includes('problem solving')) {
        problemSolvingSkills.push(control);
      } else {
        regularSkills.push(control);
      }
    });

    this.distributeQuestionsIntelligently(
      regularSkills,
      problemSolvingSkills,
      required,
      desired,
      mappedDifficulty
    );
  }
  redistributeQuestionsForAllRounds(): void {
    this.ensureBotSkillsAreComplete();
    this.jobInterviewRounds.forEach((round: any, index: number) => {
      if (round.interviewType === 1) {
        const hasCustomQuestionDistribution = this.hasExistingRoundCustomQuestionDistributions(round);
        const originalSkillCount = round.jobPostBotInterviewRoundSkillDetails?.length || 0;
        const currentSkillCount = this.botInterviewRoundFromArray.controls.length;
        const skillCountChanged = originalSkillCount !== currentSkillCount;
        const shouldForceRecalc = !!round.forceRecalculateBotDistribution;
        if (shouldForceRecalc) {
          this.recalculateQuestionDistribution(round);
          round.forceRecalculateBotDistribution = false;
        } else if (!hasCustomQuestionDistribution || skillCountChanged) {
          this.recalculateQuestionDistribution(round);
        } else {
          setTimeout(() => {
            const originalSkills = round.jobPostBotInterviewRoundSkillDetails || [];
            this.botInterviewRoundFromArray.controls.forEach((ctrl, index) => {
              const formGroup = ctrl as FormGroup;
              const skillName = formGroup.get('skillName')?.value;
              const originalSkill = originalSkills.find((skill: any) =>
                skill.skillName === skillName
              );
              if (originalSkill) {
                const beginnerValue = originalSkill.beginner || 0;
                const intermediateValue = originalSkill.intermediate || 0;
                const expertValue = originalSkill.expert || 0;
                const passPercentageValue = originalSkill.passPercentage !== undefined ? originalSkill.passPercentage : 50;
                const hasValues = beginnerValue > 0 || intermediateValue > 0 || expertValue > 0;
                formGroup.patchValue({
                  beginner: beginnerValue,
                  intermediate: intermediateValue,
                  expert: expertValue,
                  passPercentage: passPercentageValue
                });
                if (this.isProblemSolvingSkill(formGroup.value)) {
                  if (hasValues) {
                    formGroup.get('checked')?.setValue(true);
                    this.updateProblemSolvingSkillFields(formGroup, true);
                  }
                }
              }
            });
          }, 100);
        }
      }
    });
  }
  resetDropdownIfNotAdded(type: 'required' | 'desired'): void {
    const control = type === 'required'
      ? this.jobPostFormGroup.controls.requiredSkills
      : this.jobPostFormGroup.controls.desiredSkills;
    const skillID = control.value;
    const isAlreadyAdded = (type === 'required'
      ? this.reqSkillSelectionList
      : this.desSkillSelectionList
    ).some(skill => skill.skillID === skillID);
    if (!isAlreadyAdded) {
      control.setValue(null);
    }
  }
  addNewSkill(skillType: 'required' | 'desired', searchedSkill: string, i: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!searchedSkill || !searchedSkill.trim()) return resolve();
      const lowerSearched = searchedSkill.toLowerCase();
      const alreadyExists = this.skillOptions.some(
        (skill: { skillName: string }) => skill.skillName.toLowerCase() === lowerSearched
      );
      if (alreadyExists) return resolve();
      this.loadingService.showLoading();
      const payload = {
        skillName: searchedSkill,
        skillCategoryID: 0,
        createdBy: this.loginData.email,
      };
      this.jobPostService.getAddSkill(payload).subscribe({
        next: (response) => {
          if (response?.success) {
            const tempSkill = {
              skillID: response.data?.skillID || Date.now(),
              skillName: searchedSkill,
            };
            if (skillType === 'required') {
              this.placeholderRequired = 'Select Skill';
              this.searchTerm = '';
              if (typeof i === 'number' && this.reqSkillSelectionList[ i ]) {
                this.reqSkillSelectionList = this.reqSkillSelectionList.map((skill, idx) => {
                  if (idx === i) {
                    return {
                      ...skill,
                      skillID: tempSkill,
                      isDuplicate: false,
                      selectionOrder: skill.selectionOrder === undefined ? ++this.globalSkillSelectionOrder : skill.selectionOrder
                    };
                  }
                  return skill;
                });
              }
            } else {
              this.placeholderDesired = 'Select Skill';
              this.searchTermDesired = '';
              if (typeof i === 'number' && this.desSkillSelectionList[ i ]) {
                this.desSkillSelectionList = this.desSkillSelectionList.map((skill, idx) => {
                  if (idx === i) {
                    return {
                      ...skill,
                      skillID: tempSkill,
                      isDuplicate: false,
                      selectionOrder: skill.selectionOrder === undefined ? ++this.globalSkillSelectionOrder : skill.selectionOrder
                    };
                  }
                  return skill;
                });
              }
            }
            this.skillOptions = [ ...this.skillOptions, tempSkill ];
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
                    this.skillOptions = [ ...this.skillOptions, matchedSkill ];
                  }
                  const realSkill = {
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                  };
                  if (skillType === 'required') {
                    this.reqSkillSelectionList = this.reqSkillSelectionList.map((skill, idx) => {
                      if (
                        skill.skillID &&
                        ((typeof skill.skillID === 'object' && (skill.skillID as any).skillName === searchedSkill) ||
                          (typeof skill.skillID === 'number' && (skill as any).skillName === searchedSkill))
                      ) {
                        return { ...skill, skillID: realSkill, isDuplicate: false };
                      }
                      return skill;
                    });
                  } else {
                    this.desSkillSelectionList = this.desSkillSelectionList.map((skill, idx) => {
                      if (
                        skill.skillID &&
                        ((typeof skill.skillID === 'object' && (skill.skillID as any).skillName === searchedSkill) ||
                          (typeof skill.skillID === 'number' && (skill as any).skillName === searchedSkill))
                      ) {
                        return { ...skill, skillID: realSkill, isDuplicate: false };
                      }
                      return skill;
                    });
                  }
                  this.skillOptions = this.skillOptions.map((skill: any) =>
                    skill.skillName === searchedSkill ? realSkill : skill
                  );
                  this.checkDuplicateSkills();
                }
                resolve();
              },
              error: () => {
                this.loadingService.hideLoading();
                this.toastService.add({
                  severity: 'error',
                  summary: 'Error',
                  detail: 'Failed to refresh skills.',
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
    });
  }
  dropdownOpen = false;
  onDropdownOpen() {
    this.dropdownOpen = true;
  }
  onDropdownClose() {
    this.dropdownOpen = false;
  }
  @HostListener('document:click', [ '$event' ])
  async onOutsideClick(event: Event) {
    if (!this.dropdownOpen) return;
    const targetElement = event.target as HTMLElement;
    const clickedInsideDropdown =
      this.requiredDropdownRef?.nativeElement.contains(targetElement) ||
      this.desiredDropdownRef?.nativeElement.contains(targetElement) ||
      targetElement.closest('.p-dropdown-panel');
    if (!clickedInsideDropdown) {
      const trimmedRequired = this.searchTerm?.trim();
      const trimmedDesired = this.searchTermDesired?.trim();
      if (
        trimmedRequired &&
        !this.skillOptions?.some((skill: { skillName: string; }) =>
          skill.skillName.toLowerCase() === trimmedRequired.toLowerCase()
        )
      ) {
        await this.addNewSkill('required', trimmedRequired, 0);
      }
      if (
        trimmedDesired &&
        !this.skillOptions?.some((skill: { skillName: string; }) =>
          skill.skillName.toLowerCase() === trimmedDesired.toLowerCase()
        )
      ) {
        await this.addNewSkill('desired', trimmedDesired, 0);
      }
      return;
    }
  }
  onFilterRequired(event: any) {
    this.searchTerm = event.filter.trim();
  }
  onFilterDesired(event: any) {
    this.searchTermDesired = event.filter.trim();
  }
  onFilter(event: any) {
    this.searchTerm = event?.filter || '';
  }
  bindMasterDataToMap(
    mData: any[],
    type: string,
    keyProp: string,
    valueProp: string
  ) {
    this.masterMapData[ type ] = mData.reduce(
      (map: { [ x: string ]: any }, obj: any) => {
        map[ obj[ keyProp ] ] = obj[ valueProp ];
        return map;
      },
      {}
    );
  }
  addExternalInterviewer() {
    this.jobPostInterviewFormGroup.patchValue({
      includeExternalInterviewer: this.ExternalInterviewer,
    });
    if (this.ExternalInterviewer) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.reset()
      this.jobPostInterviewFormGroup.get('hourlyRate')?.addValidators([ Validators.required, this.hourlyRateValidator.bind(this) ])
      const currentRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
      if (currentRound && (currentRound as any).selectedExternalInterviewers) {
        this.selectedInterviewers = [ ...(currentRound as any).selectedExternalInterviewers ];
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
      const currentRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
      if (currentRound && (currentRound as any).selectedExternalInterviewers) {
        this.selectedInterviewers = [ ...(currentRound as any).selectedExternalInterviewers ];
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
    const currentRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
    const hasExistingInterviewers = currentRound &&
      (currentRound as any).selectedExternalInterviewers &&
      Array.isArray((currentRound as any).selectedExternalInterviewers) &&
      (currentRound as any).selectedExternalInterviewers.length > 0;
    if (turnOffToggle && !hasExistingInterviewers) {
      this.ExternalInterviewer = false;
      this.jobPostInterviewFormGroup.patchValue({
        includeExternalInterviewer: false,
      });
      if (this.selectedDataIndexWhileEditing >= 0 && this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ]) {
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].includeExternalInterviewer = false;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].selectedExternalInterviewers = [];
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].hourlyRate = 0;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].isIdVerifiedInterviewer = false;
      }
      this.jobPostInterviewFormGroup.get('hourlyRate')?.clearValidators();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.updateValueAndValidity();
      this.selectedInterviewers = [];
    } else if (hasExistingInterviewers) {
      this.ExternalInterviewer = true;
      this.jobPostInterviewFormGroup.patchValue({
        includeExternalInterviewer: true,
      });
      this.selectedInterviewers = [ ...(currentRound as any).selectedExternalInterviewers ];
    }
  }
  fetchExternalInterviewers() {
    this.loadingService.showLoading();
    const companyID = this.loginData?.companyID || this.companyyID;
    if (!companyID) {
      this.loadingService.hideLoading();
      this.messageService.add({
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
    this.jobPostService.getAllInterviewers(requestPayload).subscribe({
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
          this.messageService.add({
            severity: 'info',
            summary: 'No Interviewers',
            detail: 'No external interviewers found'
          });
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to fetch interviewers'
        });
      }
    });
  }
  loadExternalInterviewersForRounds() {
    const roundsWithExternalInterviewers = this.jobInterviewRounds.filter((round: any) =>
      round.includeExternalInterviewer &&
      round.internalInterviewerIds &&
      Array.isArray(round.internalInterviewerIds) &&
      round.internalInterviewerIds.length > 0
    );
    if (roundsWithExternalInterviewers.length === 0) {
      return;
    }
    const companyID = this.companyyID || 0;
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
    this.jobPostService.getAllInterviewers(requestPayload).subscribe({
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
        console.error('Failed to fetch external interviewers for cloned job:', err);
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
    let filtered = [ ...this.allExternalInterviewers ];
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
      const skillToAdd = typeof skill === 'object' ? skill : this.allSkills.find((s: any) => s.skillID === skill);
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
        this.messageService.add({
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
    const currentRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
    if (currentRound) {
      (currentRound as any).selectedExternalInterviewers = [ ...this.selectedInterviewers ];
      (currentRound as any).internalInterviewerIds = this.selectedInterviewers.map((interviewer: any) => interviewer.id || interviewer.userID);
      currentRound.includeExternalInterviewer = true;
    }
    this.closeExternalInterviewersDialog(false);
    this.messageService.add({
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
  editCardExternalInterviewers(round: any, event: Event) {
    event.stopPropagation();
    const roundIndex = this.jobInterviewRounds.findIndex(r => r === round);
    if (roundIndex !== -1) {
      this.selectedDataIndexWhileEditing = roundIndex;
      this.ExternalInterviewer = true;
      if (round.selectedExternalInterviewers) {
        this.selectedInterviewers = [ ...round.selectedExternalInterviewers ];
      } else {
        this.selectedInterviewers = [];
      }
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
  }
  getInitialsForSelected(name: string): string {
    if (!name) return '?';
    const names = name.trim().split(' ');
    if (names.length >= 2) {
      return (names[ 0 ].charAt(0) + names[ names.length - 1 ].charAt(0)).toUpperCase();
    }
    return names[ 0 ].charAt(0).toUpperCase();
  }
  getAvatarColorForSelected(interviewer: any): string {
    const colors = [ '#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', '#8E44AD', '#E67E22', '#E74C3C', '#3498DB' ];
    const index = interviewer.id ? interviewer.id % colors.length : 0;
    return colors[ index ];
  }
  getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[ 0 ].charAt(0).toUpperCase();
    return (parts[ 0 ].charAt(0) + parts[ 1 ].charAt(0)).toUpperCase();
  }
  getAvatarColor(data: any): string {
    const colors = [ '#F59E42', '#4F8A8B', '#A28089', '#6A89CC', '#F6C90E', '#FF6F61', '#6B4226', '#22BD52' ];
    let str = data?.name || data?.id || '';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[ Math.abs(hash) % colors.length ];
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
        this.allExternalInterviewers[ index ].imageLoadError = false;
        this.commonService.getFiles(interviewer.profilePicture).subscribe({
          next: (res: Blob) => {
            try {
              if (res && res.type && res.type.startsWith('image/')) {
                const url = URL.createObjectURL(res);
                this.allExternalInterviewers[ index ].profilePictureUrl = url;
                this.allExternalInterviewers[ index ].imageLoadError = false;
              } else {
                this.allExternalInterviewers[ index ].imageLoadError = true;
                this.allExternalInterviewers[ index ].profilePictureUrl = null;
              }
            } catch (err) {
              this.allExternalInterviewers[ index ].imageLoadError = true;
              this.allExternalInterviewers[ index ].profilePictureUrl = null;
            }
            loadedCount++;
            if (loadedCount === totalToLoad || loadedCount % 10 === 0) {
              this.updatePaginatedInterviewers();
            }
          },
          error: (err: any) => {
            this.allExternalInterviewers[ index ].imageLoadError = true;
            this.allExternalInterviewers[ index ].profilePictureUrl = null;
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
  checkAutomatic() {
    this.isAutomaticOriginalState = this.isAutomatic;
    this.jobPostInterviewFormGroup.patchValue({
      isAutomatic: this.isAutomatic,
    });
  }
  byPassSkillToggle() {
    this.jobPostInterviewFormGroup.patchValue({
      byPassSkillSet: this.byPassSkillSet,
    });
  }
  isCodingTestEnabled: boolean = false;
  isFacialTracking: boolean = false;
  onCodingTestToggleChange(): void {
    if (this.jobPostInterviewFormGroup) {
      const selectedTypeID = this.jobPostInterviewFormGroup.get('interviewType')?.value;
      const isCodeTest = selectedTypeID === 4 || (selectedTypeID === 2 && this.isCodingTestEnabled);
      this.jobPostInterviewFormGroup.patchValue({
        isCodeTest: isCodeTest
      });
    }
    this.interviewTypeChange();
  }
  onFacialTrackingToggleChange(): void {
    if (this.jobPostInterviewFormGroup) {
      this.jobPostInterviewFormGroup.patchValue({
        isFacialTracking: this.isFacialTracking
      });
    }
  }
  get isCodingTest(): boolean {
    return this.jobPostInterviewFormGroup?.get('interviewType')?.value === 4;
  }
  get isVirtualWithCodingTest(): boolean {
    return this.jobPostInterviewFormGroup?.get('interviewType')?.value === 2 && this.isCodingTestEnabled;
  }
  get countries() {
    return (this.masterData?.countries ?? [])
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.countryName))
      .sort((a: any, b: any) => a.countryName.localeCompare(b.countryName));
  }
  addInterviewerRelativeExp(data: any) {
    this.jobPostInterviewerSkillsData[ data.index ].intRelExp =
      data.relativeIntExp ?? false;
    this.jobPostInterviewModel[ data.index ].interviewRoundSkills.find(
      (x) => x.intRelExp == data.relativeIntExp
    );
  }
  addInterviewerMandatory(data: any) {
    this.resetRateData()
  }
  fetchBenefits(companyID: number | null = null): void {
    this.companyService.getCompanyBenefits(companyID).subscribe({
      next: (res) => {
        this.benefits = res.data;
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
  fetchCompanyUsres(companyID: number | null = null): void {
    this.companyService.getCompanyUsersByID(companyID).subscribe({
      next: (res) => {
        this.companyUsers = res.data;
        this.mapInternalInterviewerIdsToUsers();
        this.reorderedCompanyUsers = res.data;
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
  fetchCompany(companyID: number | null = null): void {
    this.companyService.getcompany(this.loginData?.companyID).subscribe({
      next: (response) => {
        if (response.success) {
          this.currentCompany = response.data;
          this.aboutCompanyy =
            this.currentCompany.aboutCompany == ''
              ? this.currentCompany.companyWebsiteUrl
              : this.currentCompany.aboutCompany;
          this.jobPostFormGroup.patchValue({
            aboutCompany: this.aboutCompanyy,
          });
          this.companyyCode = this.currentCompany.companyCode;
          this.jobPostFormGroup.patchValue({
            companyCode: this.companyyCode,
          });
          this.setDefaultCurrencyBasedOnCountry();
        }
      },
      error: (error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - View Profile',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      },
    });
  }
  private setDefaultCurrencyBasedOnCountry(): void {
    if (!this.currentCompany?.countryID || !this.jobPostFormGroup) {
      return;
    }
    const countryID = Number(this.currentCompany.countryID);
    let defaultCurrencyValue: CurrencyCode | null = null;
    switch (countryID) {
      case 39:
      case 233:
        defaultCurrencyValue = CurrencyCode.USD;
        break;
      case 231:
        defaultCurrencyValue = CurrencyCode.AED;
        break;
      case 101:
        defaultCurrencyValue = CurrencyCode.INR;
        break;
      default:
        return;
    }
    const currentCurrency = this.normalizeCurrencyValue(this.jobPostFormGroup.get('currency')?.value);
    if (currentCurrency !== null) {
      return;
    }
    this.jobPostFormGroup.patchValue({
      currency: defaultCurrencyValue
    });
  }
  private normalizeCurrencyValue(currency: string | null | undefined): CurrencyCode | null {
    if (!currency) {
      return null;
    }
    const normalized = currency.toString().toUpperCase();
    switch (normalized) {
      case '1':
      case CurrencyCode.USD:
        return CurrencyCode.USD;
      case '2':
      case CurrencyCode.INR:
        return CurrencyCode.INR;
      case '3':
      case CurrencyCode.AED:
        return CurrencyCode.AED;
      default:
        return null;
    }
  }
  onCurrencySelection(selection: any): void {
    const rawValue = this.extractCurrencyValue(selection);
    const normalizedCurrency = this.normalizeCurrencyValue(rawValue ?? '');
    this.jobPostFormGroup.controls.currency.setValue((normalizedCurrency ?? rawValue ?? null) as any);
    this.clearFieldError('currency');
  }
  private extractCurrencyValue(selection: any): string | null {
    if (selection === null || selection === undefined) {
      return null;
    }
    if (typeof selection === 'object' && selection !== null && 'value' in selection) {
      return selection.value ?? null;
    }
    return selection.toString();
  }
  private populateJobPostForm(data: any): void {
    if (!data) {
      return;
    }
    const normalizedCurrency = this.normalizeCurrencyValue(data.currency);
    const fallbackCurrency = this.normalizeCurrencyValue(this.jobPostFormGroup?.get('currency')?.value) ?? CurrencyCode.USD;
    const formValues = {
      aboutCompany: this.aboutCompanyy,
      jobTitle: data.title || data.jobTitle,
      jobDescription: data.description || data.jobDescription,
      requirement: data.requirement,
      compensationMin: data.compensationMin || data.minPay || 0,
      compensationMax: data.compensationMax || data.maxPay || data.compensation || 0,
      currency: normalizedCurrency ?? fallbackCurrency,
      joiningPeriod: data.joiningPeriod,
      payScalePeriod: data.payScalePeriod,
      workPlace: data.modeOfWork || data.workPlace,
      expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
      POCIDs: data.jobPostPOCDTOs?.map((poc: any) => poc.userID || poc.userId) || [],
      watcherIDs: data.jobPostWatchers?.map((watcher: any) => watcher.userID || watcher.userId) || [],
      jobType: data.jobTypeID,
      industry: data.industryID,
      departmentID: data.departmentID,
      pointOfContact: data.poc,
      modeOfWork: data.modeOfWork,
      interviewRound: data.rounds,
      isDraftJob: data.isDraftJob,
      IsVerifiedCandidate: data.isVerifiedCandidate,
      IsVerifiedExternalInterviewer: data.isVerifiedExternalInterviewer,
      jobBenefits: data.jobPostBenefits || []
    };
    this.jobPostFormGroup.patchValue(formValues);
    this.selectedPOCIDs = this.jobPostFormGroup?.controls?.POCIDs?.value || [];
    this.selectedWatcherIDs = this.jobPostFormGroup?.controls?.watcherIDs?.value || [];
    this.selectedJobBenefitIDs = this.jobPostFormGroup?.controls?.jobBenefits?.value || [];
    if (!normalizedCurrency) {
      this.setDefaultCurrencyBasedOnCountry();
    }
    if (!data.jobTypeID && this.jobPostFormGroup.get('jobType')) {
      this.jobPostFormGroup.get('jobType')?.setValue(0);
    }
    if (!data.industryID && this.jobPostFormGroup.get('industry')) {
      this.jobPostFormGroup.get('industry')?.setValue(0);
    }
    if (!data.departmentID && this.jobPostFormGroup.get('departmentID')) {
      this.jobPostFormGroup.get('departmentID')?.setValue(0);
    }
    if (!data.poc && this.jobPostFormGroup.get('pointOfContact')) {
      this.jobPostFormGroup.get('pointOfContact')?.setValue(0);
    }
    if (!data.modeOfWork && this.jobPostFormGroup.get('workPlace')) {
      this.jobPostFormGroup.get('workPlace')?.setValue(1);
    }
  }
  handleKeyDown(flag: boolean) {
    this.locationDisplay = true;
  }
  addInterviewDetailsModel() {
    this.isEditing = false;
    this.interviewModelDisplay = true;
    this.isAutomatic = true;
    this.jobPostInterviewFormGroup.patchValue({
      isAutomatic: this.isAutomatic,
    });
    this.byPassSkillSet = false;
    this.isCodingTestEnabled = false;
    this.isFacialTracking = false;
    this.IsVerifiedExternalInterviewer = false;
    this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    this.jobPostInterviewFormGroup.get('maxCandidatesAccept')?.reset();
    this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.reset();
    this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
    this.jobPostInterviewFormGroup.get('difficultyLevels')?.reset();
    this.jobPostInterviewFormGroup.get('isFacialTracking')?.reset();
    this.setDefaultRadio();
  }
  setDefaultRadio() {
    setTimeout(() => {
      this.jobPostInterviewFormGroup.get('communication')?.setValue(3);
      this.jobPostInterviewFormGroup.get('technicalAbilty')?.setValue(3);
      this.jobPostInterviewFormGroup.get('attitude')?.setValue(3);
      this.jobPostInterviewFormGroup.get('appearance')?.setValue(3);
      this.jobPostInterviewFormGroup.get('presentation')?.setValue(3);
      this.cdr.detectChanges();
      if (!this.isEditing || !this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ]?.jobPostBotInterviewRoundSkillDetails?.length) {
        this.resetBotArray();
      }
    }, 0);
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
    this.desSkillSelectionList.forEach((e: any) => {
      if (!e || e.skillID === null) {
        return;
      }
      const skillIdValue = typeof e.skillID === 'object' ? e.skillID.skillID : e.skillID;
      const skillNameValue = e.skillName || (typeof e.skillID === 'object' ? e.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
      let experienceValue = 0;
      if (typeof e.experience === 'number') {
        experienceValue = e.experience;
      } else if (e.years && e.months) {
        experienceValue = (e.years.value || 0) * 12 + (e.months.value || 0);
      }
      this.addBotInterviewRoundArray({ ...e, skillID: skillIdValue, skillName: skillNameValue, experience: experienceValue }, false);
    });
    this.reqSkillSelectionList.forEach((e: any) => {
      if (!e || e.skillID === null) {
        return;
      }
      const skillIdValue = typeof e.skillID === 'object' ? e.skillID.skillID : e.skillID;
      const skillNameValue = e.skillName || (typeof e.skillID === 'object' ? e.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
      let experienceValue = 0;
      if (typeof e.experience === 'number') {
        experienceValue = e.experience;
      } else if (e.years && e.months) {
        experienceValue = (e.years.value || 0) * 12 + (e.months.value || 0);
      }
      this.addBotInterviewRoundArray({ ...e, skillID: skillIdValue, skillName: skillNameValue, experience: experienceValue }, true);
    });
    this.removeDuplicateBotSkills();
  }
  get interviewRoundFromArray() {
    return this.jobPostInterviewFormGroup.get(
      'interviewRoundSkills'
    ) as FormArray;
  }
  createinterviewRoundFromArray(data?: any, isRequired?: any, interviewType?: number, isCodeTest: boolean = false) {
    const difficultyValidators =
      interviewType === 4 && isCodeTest === true || (interviewType === 2 && isCodeTest)
        ? [ Validators.required ]
        : [];
    return new FormGroup({
      jobPostInterviewRoundSkillDetailsID: new FormControl(data?.jobPostInterviewRoundSkillDetailsID ?? 0),
      jobPostInterviewerSkillID: new FormControl(null),
      jobPostInterviewDetailID: new FormControl(null),
      skillID: new FormControl(data.skillID ?? null),
      skillName: new FormControl(data.skillName ?? null),
      candRelExperience: new FormControl(data.experience ?? 0),
      intRelExp: new FormControl(data.intRelExp ?? data.interviewerRelativeExperience ?? null),
      isMandatory: new FormControl(isRequired === 'required' || isRequired === true),
      difficultyLevels: new FormControl(data.difficultyLevels ?? null, difficultyValidators)
    });
  }
  saveBotRounds() {
    this.botInterviewRoundFromArray.controls.forEach(
      (control, index: number) => {
        if (control instanceof FormGroup) {
          control
            .get('beginnerTimeDuration')
            ?.setValue(this.botInterview?.beginnerTimeDuration);
          control
            .get('intermediateTimeDuration')
            ?.setValue(this.botInterview?.intermediateTimeDuration);
          control
            .get('expertTimeDuration')
            ?.setValue(this.botInterview?.expertTimeDuration);
          control
            .get('beginnerWeightage')
            ?.setValue(this.botInterview?.beginnerWeightage);
          control
            .get('intermediateWeightage')
            ?.setValue(this.botInterview?.intermediateWeightage);
          control
            .get('expertWeightage')
            ?.setValue(this.botInterview?.expertWeightage);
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
      requiredExperience: new FormControl(data?.requiredExperience ?? null)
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
  hasDuplicateRelevantSkill(index: number): boolean {
    const currentSkillId = this.relevantSkillsForRoundArray.controls[ index ]?.get('skillID')?.value;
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
      let skillId: any = null;
      if (event && typeof event === 'object' && event.skillID !== undefined) {
        skillId = event.skillID;
        const skillObject = { skillID: event.skillID, skillName: event.skillName || '' };
        const existingSkillIndex = this.skillOptions.findIndex((s: any) => s.skillID === skillId);
        if (existingSkillIndex === -1) {
          this.skillOptions.push(skillObject);
          this.skillCacheService.addSkillToCache(skillObject);
          this.newlyAddedSkills.add(skillId);
        } else {
          if (!this.skillOptions[existingSkillIndex].skillName && event.skillName) {
            this.skillOptions[existingSkillIndex].skillName = event.skillName;
            this.skillCacheService.addSkillToCache(this.skillOptions[existingSkillIndex]);
            this.newlyAddedSkills.add(skillId);
          }
        }
        if (!this.allSkills.find((s: any) => s.skillID === skillId)) {
          this.allSkills.push(skillObject);
        }
      } else {
        skillId = event?.skillID || event;
      }
      if (skillId) {
        const skillIdStr = String(skillId);
        const isDuplicate = this.relevantSkillsForRoundArray.controls.some((control, i) => {
          if (i === index) return false;
          const existingSkillId = control.get('skillID')?.value;
          return existingSkillId && String(existingSkillId) === skillIdStr;
        });
        if (!isDuplicate) {
          this.relevantSkillsForRoundArray.controls[ index ].get('skillID')?.setValue(skillId);
          this.cdr.detectChanges();
          setTimeout(() => {
            this.cdr.detectChanges();
          }, 0);
        }
      }
    }
  }
  addNewSkillForRelevantSkills(searchedSkill: string, index: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!searchedSkill || !searchedSkill.trim()) {
        return resolve();
      }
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
          this.relevantSkillsForRoundArray.controls[ index ].get('skillID')?.setValue(existingSkill.skillID);
          this.cdr.detectChanges();
          setTimeout(() => {
            this.cdr.detectChanges();
          }, 0);
        }
        return resolve();
      }
      this.loadingService.showLoading();
      const payload = {
        skillName: searchedSkill,
        skillCategoryID: 0,
        createdBy: this.loginData.email,
      };
      this.jobPostService.getAddSkill(payload).subscribe({
        next: (response) => {
          if (response?.success) {
            const tempSkill = {
              skillID: response.data?.skillID || Date.now(),
              skillName: searchedSkill,
            };
            this.skillCacheService.addSkillToCache(tempSkill);
            this.skillOptions.push(tempSkill);
            this.allSkills.push(tempSkill);
            this.newlyAddedSkills.add(tempSkill.skillID);
            this.relevantSkillsForRoundArray.controls[ index ].get('skillID')?.setValue(tempSkill.skillID);
            this.cdr.detectChanges();
            setTimeout(() => {
              this.cdr.detectChanges();
              setTimeout(() => {
                this.cdr.detectChanges();
              }, 50);
            }, 100);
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
        let skill = this.skillOptions.find((s: any) => s.skillID === skillID);
        
        if (!skill || !skill.skillName) {
          const cachedSkills = this.skillCacheService.getCachedSkills();
          const cachedSkill = cachedSkills.find((s: any) => s.skillID === skillID);
          if (cachedSkill && cachedSkill.skillName) {
            if (!skill) {
              skill = cachedSkill;
              this.skillOptions.push(cachedSkill);
            } else {
              skill.skillName = cachedSkill.skillName;
            }
          } else {     
            const skillName = this.getRelevantSkillName(skillID);
            if (skillName) {
              if (!skill) {
                skill = { skillID: skillID, skillName: skillName };
                this.skillOptions.push(skill);
              } else {
                skill.skillName = skillName;
              }
            }
          }
        }
        
        if (skill && skill.skillName) {
          selectedSkills.push({
            skillName: skill.skillName,
            requiredExperience: requiredExperience
          });
        }
      }
    });
    return selectedSkills;
  }
  getRelevantSkillName(skillID: any): string {
    if (!skillID) {
      return '';
    }
    let skill = this.skillOptions.find((s: any) => s.skillID === skillID);
    if (!skill) {
      const skillIDStr = String(skillID);
      skill = this.skillOptions.find((s: any) => String(s.skillID) === skillIDStr);
    }
    if (!skill && !isNaN(Number(skillID))) {
      const skillIDNum = Number(skillID);
      skill = this.skillOptions.find((s: any) => Number(s.skillID) === skillIDNum);
    }
    
    if (skill && !skill.skillName) {
      const cachedSkills = this.skillCacheService.getCachedSkills();
      const cachedSkill = cachedSkills.find((s: any) => s.skillID === skillID);
      if (cachedSkill && cachedSkill.skillName) {
        skill.skillName = cachedSkill.skillName;
        return cachedSkill.skillName;
      }
    }
    
    if (!skill) {
      const cachedSkills = this.skillCacheService.getCachedSkills();
      const cachedSkill = cachedSkills.find((s: any) => s.skillID === skillID);
      if (cachedSkill && cachedSkill.skillName) {
        
        this.skillOptions.push(cachedSkill);
        return cachedSkill.skillName;
      }
    }
    return skill?.skillName || '';
  }
  private fetchSkillNameIfMissing(skillID: any): void {
    
    const cachedSkills = this.skillCacheService.getCachedSkills();
    const cachedSkill = cachedSkills.find((s: any) => s.skillID === skillID);
    if (cachedSkill && cachedSkill.skillName) {
      const existingSkill = this.skillOptions.find((s: any) => s.skillID === skillID);
      if (existingSkill) {
        existingSkill.skillName = cachedSkill.skillName;
      } else {
        this.skillOptions.push(cachedSkill);
      }
      return;
    }
    
    
    this.fetchMissingSkillNames([skillID]);
  }
  private fetchMissingSkillNames(skillIDs: any[]): void {
    if (!skillIDs || skillIDs.length === 0) {
      return;
    }
    
    
    this.commonService.getSkills(undefined, 1000).subscribe({
      next: (response: any) => {
        const skills = response?.data || [];
        skillIDs.forEach((skillID: any) => {
          const foundSkill = skills.find((s: any) => s.skillID === skillID);
          if (foundSkill && foundSkill.skillName) {
            
            this.skillCacheService.addSkillToCache(foundSkill);
            
            const existingSkill = this.skillOptions.find((s: any) => s.skillID === skillID);
            if (existingSkill) {
              existingSkill.skillName = foundSkill.skillName;
            } else {
              this.skillOptions.push(foundSkill);
            }
          }
        });
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error fetching skills:', error);
      }
    });
  }
  private newlyAddedSkills: Set<number> = new Set();
  getRelevantSkillObject(skillID: any, index: number): any {
    if (!skillID) {
      return null;
    }
    let skill = this.skillOptions.find((s: any) => s.skillID === skillID);
    
    if (!skill || !skill.skillName) {
      const cachedSkills = this.skillCacheService.getCachedSkills();
      const cachedSkill = cachedSkills.find((s: any) => s.skillID === skillID);
      if (cachedSkill && cachedSkill.skillName) {
        if (!skill) {
          skill = cachedSkill;
          this.skillOptions.push(cachedSkill);
        } else {
          skill.skillName = cachedSkill.skillName;
        }
      }
    }
    if (skill) {
      if (this.newlyAddedSkills.has(skillID)) {
        const newObj = { skillID: skill.skillID, skillName: skill.skillName };
        setTimeout(() => {
          this.newlyAddedSkills.delete(skillID);
        }, 500);
        return newObj;
      }
      return skill;
    }
    const skillName = this.getRelevantSkillName(skillID);
    if (skillName) {
      const skillObj = { skillID: skillID, skillName: skillName };
      
      if (!this.skillOptions.find((s: any) => s.skillID === skillID)) {
        this.skillOptions.push(skillObj);
      }
      return skillObj;
    }
    return skillID;
  }
  addInterviewRoundArray(data: any, isRequired: any) {
    this.interviewRoundFromArray.push(
      this.createinterviewRoundFromArray(data, isRequired)
    );
  }
  removInterviewRoundArrayData(index: any) {
    this.interviewRoundFromArray.removeAt(index);
  }
  createBotInterviewRoundFromArray(data?: any, isRequired?: any) {
    const isProblemSolving = this.isProblemSolvingSkill(data);
    const hasExistingValues = isProblemSolving
      ? (data?.beginner && data?.beginner !== '' && Number(data?.beginner) > 0) ||
      (data?.intermediate && data?.intermediate !== '' && Number(data?.intermediate) > 0) ||
      (data?.expert && data?.expert !== '' && Number(data?.expert) > 0) ||
      (data?.passPercentage && data?.passPercentage !== '' && Number(data?.passPercentage) > 0)
      : (data?.beginner > 0 || data?.intermediate > 0 || data?.expert > 0 || data?.passPercentage > 0);
    const initialCheckedState = isProblemSolving ? hasExistingValues : true;
    const formGroup = new FormGroup({
      jobPostInterviewRoundSkillDetailsID: new FormControl(
        data.jobPostInterviewRoundSkillDetailsID ?? 0
      ),
      jobPostInterviewerSkillID: new FormControl(null),
      jobPostInterviewDetailID: new FormControl(null),
      skillID: new FormControl(data.skillID ?? null),
      skillName: new FormControl(data.skillName ?? null),
      beginner: new FormControl(isProblemSolving ? (data.beginner || '') : (data.beginner ?? null)),
      intermediate: new FormControl(isProblemSolving ? (data.intermediate || '') : (data.intermediate ?? null)),
      expert: new FormControl(isProblemSolving ? (data.expert || '') : (data.expert ?? null)),
      beginnerWeightage: new FormControl(data.beginnerWeightage ?? this.botInterview.beginnerWeightage),
      intermediateWeightage: new FormControl(data.intermediateWeightage ?? this.botInterview.intermediateWeightage),
      expertWeightage: new FormControl(data.expertWeightage ?? this.botInterview.expertWeightage),
      beginnerTimeDuration: new FormControl(data.beginnerTimeDuration ?? this.botInterview.beginnerTimeDuration),
      intermediateTimeDuration: new FormControl(data.intermediateTimeDuration ?? this.botInterview.intermediateTimeDuration),
      expertTimeDuration: new FormControl(data.expertTimeDuration ?? this.botInterview.expertTimeDuration),
      passPercentage: new FormControl(isProblemSolving ? (data.passPercentage || '') : (data.passPercentage ?? 0)),
      isRequired: new FormControl(typeof isRequired === 'boolean' ? isRequired : (data.isRequired ?? false)),
      candRelExperience: new FormControl(Number.isFinite(data.candRelExperience) ? data.candRelExperience : (Number.isFinite(data.experience) ? data.experience : 0)),
      checked: new FormControl(initialCheckedState),
    });
    formGroup.get('checked')?.valueChanges.subscribe((isChecked) => {
      this.updateProblemSolvingSkillFields(formGroup, isChecked);
    });
    this.updateProblemSolvingSkillFields(formGroup, initialCheckedState);
    return formGroup;
  }
  addBotInterviewRoundArray(data: any, isRequired: any) {
    const skillIdValue = typeof data.skillID === 'object' ? data.skillID.skillID : data.skillID;
    if (!skillIdValue) {
      return;
    }
    const existingSkillIds = this.botInterviewRoundFromArray.controls.map(control => {
      const controlSkillID = control.get('skillID')?.value;
      return typeof controlSkillID === 'object' ? controlSkillID?.skillID : controlSkillID;
    }).filter(id => id != null);
    if (existingSkillIds.includes(skillIdValue)) {
      return;
    }
    const skillName = data.skillName || this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName || '';
    const obj = { ...data, skillID: skillIdValue, skillName };
    this.botInterviewRoundFromArray.push(
      this.createBotInterviewRoundFromArray(obj, isRequired)
    );
  }
  isProblemSolvingSkill(skill: any): boolean {
    if (!skill) return false;
    const skillName = skill.skillName || '';
    return skillName.toLowerCase().includes('problem solving');
  }
  updateProblemSolvingSkillFields(formGroup: FormGroup, isChecked: boolean | null): void {
    if (!this.isProblemSolvingSkill(formGroup.value)) {
      return;
    }
    if (!isChecked) {
      formGroup.get('beginner')?.disable();
      formGroup.get('intermediate')?.disable();
      formGroup.get('expert')?.disable();
      formGroup.get('passPercentage')?.disable();
      formGroup.get('beginner')?.setValue('');
      formGroup.get('intermediate')?.setValue('');
      formGroup.get('expert')?.setValue('');
      formGroup.get('passPercentage')?.setValue('');
    } else {
      formGroup.get('beginner')?.enable();
      formGroup.get('intermediate')?.enable();
      formGroup.get('expert')?.enable();
      formGroup.get('passPercentage')?.enable();
    }
  }
  onProblemSolvingCheckboxChange(event: any, index: number): void {
    const isChecked = event.target.checked;
    const formGroup = this.botInterviewRoundFromArray.controls[ index ] as FormGroup;
    if (formGroup) {
      formGroup.get('checked')?.setValue(isChecked);
      if (!isChecked) {
        formGroup.get('beginner')?.setValue('');
        formGroup.get('intermediate')?.setValue('');
        formGroup.get('expert')?.setValue('');
        formGroup.get('passPercentage')?.setValue('');
      }
      this.updateProblemSolvingSkillFields(formGroup, isChecked);
    }
  }
  ensureBotSkillsAreComplete() {
    const existingSkillIds = this.botInterviewRoundFromArray.controls.map(control =>
      control.get('skillID')?.value
    );
    const currentRequiredSkillIds = this.reqSkillSelectionList
      .filter(skill => skill && skill.skillID !== null)
      .map(skill => typeof skill.skillID === 'object' ? skill.skillID?.skillID : skill.skillID);
    const currentDesiredSkillIds = this.desSkillSelectionList
      .filter(skill => skill && skill.skillID !== null)
      .map(skill => typeof skill.skillID === 'object' ? skill.skillID?.skillID : skill.skillID);
    const allCurrentSkillIds = [ ...currentRequiredSkillIds, ...currentDesiredSkillIds ];
    const skillsToRemove = existingSkillIds.filter(skillId => !allCurrentSkillIds.includes(skillId));
    if (skillsToRemove.length > 0) {
      for (let i = this.botInterviewRoundFromArray.controls.length - 1; i >= 0; i--) {
        const control = this.botInterviewRoundFromArray.controls[ i ];
        const skillId = control.get('skillID')?.value;
        if (skillsToRemove.includes(skillId)) {
          this.botInterviewRoundFromArray.removeAt(i);
        }
      }
    }
    this.reqSkillSelectionList.forEach((skill: any) => {
      if (!skill || skill.skillID === null) {
        return;
      }
      const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
      if (!existingSkillIds.includes(skillIdValue)) {
        const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
        let experienceValue = 0;
        if (typeof skill.experience === 'number') {
          experienceValue = skill.experience;
        } else if (skill.years && skill.months) {
          experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
        }
        this.addBotInterviewRoundArray({ ...skill, skillID: skillIdValue, skillName: skillNameValue, experience: experienceValue }, true);
      }
    });
    this.desSkillSelectionList.forEach((skill: any) => {
      if (!skill || skill.skillID === null) {
        return;
      }
      const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
      if (!existingSkillIds.includes(skillIdValue)) {
        const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
        let experienceValue = 0;
        if (typeof skill.experience === 'number') {
          experienceValue = skill.experience;
        } else if (skill.years && skill.months) {
          experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
        }
        this.addBotInterviewRoundArray({ ...skill, skillID: skillIdValue, skillName: skillNameValue, experience: experienceValue }, false);
      }
    });
    const problemSolvingSkills = this.skillOptions.filter((x: any) => x.skillName === 'Problem Solving');
    const existingProblemSolvingIds = this.botInterviewRoundFromArray.controls
      .map(control => control.get('skillID')?.value)
      .filter(skillId => {
        const control = this.botInterviewRoundFromArray.controls.find(c => c.get('skillID')?.value === skillId);
        return control && this.isProblemSolvingSkill(control.value);
      });
    problemSolvingSkills.forEach((skill: any) => {
      if (!existingProblemSolvingIds.includes(skill.skillID)) {
        this.addBotInterviewRoundArray(skill, false);
      }
    });
    this.removeDuplicateBotSkills();
    this.botInterviewRoundFromArray.controls.forEach(ctrl => {
      this.updatePassPercentageForSkill(ctrl);
    });
  }
  ensureNonBotSkillsAreComplete(existingRound: any) {
    const existingSkillIds = this.interviewRoundFromArray.controls.map(control =>
      control.get('skillID')?.value
    );
    if ((!this.reqSkillSelectionList || this.reqSkillSelectionList.length === 0) &&
      (!this.desSkillSelectionList || this.desSkillSelectionList.length === 0)) {
      return;
    }
    const currentRequiredSkillIds = this.reqSkillSelectionList
      .filter(skill => skill && skill.skillID !== null)
      .map(skill => typeof skill.skillID === 'object' ? skill.skillID?.skillID : skill.skillID);
    const currentDesiredSkillIds = this.desSkillSelectionList
      .filter(skill => skill && skill.skillID !== null)
      .map(skill => typeof skill.skillID === 'object' ? skill.skillID?.skillID : skill.skillID);
    const allCurrentSkillIds = [ ...currentRequiredSkillIds, ...currentDesiredSkillIds ];
    const skillsToRemove = existingSkillIds.filter(skillId => !allCurrentSkillIds.includes(skillId));
    if (skillsToRemove.length > 0) {
      for (let i = this.interviewRoundFromArray.controls.length - 1; i >= 0; i--) {
        const control = this.interviewRoundFromArray.controls[ i ];
        const skillId = control.get('skillID')?.value;
        if (skillsToRemove.includes(skillId)) {
          this.interviewRoundFromArray.removeAt(i);
        }
      }
    }
    this.reqSkillSelectionList.forEach((skill: any) => {
      if (!skill || skill.skillID === null) {
        return;
      }
      const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
      if (!existingSkillIds.includes(skillIdValue)) {
        const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
        let experienceValue = 0;
        if (typeof skill.experience === 'number') {
          experienceValue = skill.experience;
        } else if (skill.years && skill.months) {
          experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
        }
        const candidateYears = Math.round((experienceValue || 0) / 12);
        const defaultInterviewerExp = candidateYears + 3;
        this.addInterviewRoundArray({
          ...skill,
          skillID: skillIdValue,
          skillName: skillNameValue,
          experience: experienceValue,
          intRelExp: defaultInterviewerExp
        }, true);
      }
    });
    this.desSkillSelectionList.forEach((skill: any) => {
      if (!skill || skill.skillID === null) {
        return;
      }
      const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
      if (!existingSkillIds.includes(skillIdValue)) {
        const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
        let experienceValue = 0;
        if (typeof skill.experience === 'number') {
          experienceValue = skill.experience;
        } else if (skill.years && skill.months) {
          experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
        }
        const candidateYears = Math.round((experienceValue || 0) / 12);
        const defaultInterviewerExp = candidateYears + 3;
        this.addInterviewRoundArray({
          ...skill,
          skillID: skillIdValue,
          skillName: skillNameValue,
          experience: experienceValue,
          intRelExp: defaultInterviewerExp
        }, false);
      }
    });
    this.updateExistingSkillsMandatoryStatus();
  }
  updateExistingSkillsMandatoryStatus() {
    this.interviewRoundFromArray.controls.forEach((control, index) => {
      if (control instanceof FormGroup) {
        const skillId = control.get('skillID')?.value;
        if (skillId) {
          const isRequiredSkill = this.reqSkillSelectionList.some(skill => {
            if (skill.skillID === null || skill.skillID === undefined) return false;
            const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
            return skillIdValue === skillId;
          });
          control.get('isMandatory')?.setValue(isRequiredSkill);
        }
      }
    });
  }
  addSkillsFromSelectionLists() {
    this.reqSkillSelectionList.forEach((skill: any) => {
      if (!skill || skill.skillID === null) {
        return;
      }
      const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
      const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
      let experienceValue = 0;
      if (typeof skill.experience === 'number') {
        experienceValue = skill.experience;
      } else if (skill.years && skill.months) {
        experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
      }
      const candidateYears = Math.round((experienceValue || 0) / 12);
      const defaultInterviewerExp = candidateYears + 3;
      this.addInterviewRoundArray({
        ...skill,
        skillID: skillIdValue,
        skillName: skillNameValue,
        experience: experienceValue,
        intRelExp: defaultInterviewerExp
      }, true);
    });
    this.desSkillSelectionList.forEach((skill: any) => {
      if (!skill || skill.skillID === null) {
        return;
      }
      const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
      const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
      let experienceValue = 0;
      if (typeof skill.experience === 'number') {
        experienceValue = skill.experience;
      } else if (skill.years && skill.months) {
        experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
      }
      const candidateYears = Math.round((experienceValue || 0) / 12);
      const defaultInterviewerExp = candidateYears + 3;
      this.addInterviewRoundArray({
        ...skill,
        skillID: skillIdValue,
        skillName: skillNameValue,
        experience: experienceValue,
        intRelExp: defaultInterviewerExp
      }, false);
    });
  }
  sortBotInterviewRoundArray() {
    let defaultSkills = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');
    const problemSolvingSkill = defaultSkills.find((x: any) => x.skillName == 'Problem Solving');
    const psID = problemSolvingSkill?.skillID;
    const sortedArray = this.botInterviewRoundFromArray.controls
      .map((control) => control as FormGroup)
      .sort((a: FormGroup, b: FormGroup) => {
        const isRequired_A = a.get('isRequired')?.value;
        const isRequired_B = b.get('isRequired')?.value;
        const skillID_A = a.get('skillID')?.value;
        const skillID_B = b.get('skillID')?.value;
        if (isRequired_A && !isRequired_B) return -1;
        if (!isRequired_A && isRequired_B) return 1;
        if (psID && skillID_A === psID) return 1;
        if (psID && skillID_B === psID) return -1;
        return 0;
      });
    this.botInterviewRoundFromArray.clear();
    setTimeout(() => {
      sortedArray.forEach((control) =>
        this.botInterviewRoundFromArray.push(control)
      );
      this.removeDuplicateBotSkills();
    }, 0);
  }
  removeBotInterviewRoundArrayData(index: any) {
    this.botInterviewRoundFromArray.removeAt(index);
  }
  removeDuplicateBotSkills() {
    const seenSkillIds = new Set();
    const controlsToRemove: number[] = [];
    this.botInterviewRoundFromArray.controls.forEach((control: any, index: number) => {
      const skillID = control.get('skillID')?.value;
      const skillIdValue = typeof skillID === 'object' ? skillID?.skillID : skillID;
      if (skillIdValue && seenSkillIds.has(skillIdValue)) {
        controlsToRemove.push(index);
      } else if (skillIdValue) {
        seenSkillIds.add(skillIdValue);
      }
    });
    controlsToRemove.reverse().forEach(index => {
      this.botInterviewRoundFromArray.removeAt(index);
    });
    if (controlsToRemove.length > 0) {
    }
  }
  addInterviewDetails(isFromAddMore = false) {
    if (this.isEditing && this.selectedDataIndexWhileEditing !== undefined) {
      this.updateTotalQuestionsFromForm();
    }
    const rawValue = this.jobPostInterviewFormGroup.getRawValue();
    const data = <any>{
      jobPostID: 0,
      ...rawValue,
    };
    if (data.interviewType === 4) {
      data.interviewingType = 'Technical';
      data.isCodeTest = true;
      data.codingInterviewTime = this.jobPostInterviewFormGroup.get('codingInterviewTime')?.value ?? null;
      data.codingTestPassPercentage = this.jobPostInterviewFormGroup.get('codingTestPassPercentage')?.value ?? null;
      data.codingTestAttempts = this.jobPostInterviewFormGroup.get('codingTestAttempts')?.value ?? null;
      data.isFacialTracking = this.jobPostInterviewFormGroup.get('isFacialTracking')?.value ?? false;
    } else if (data.interviewType === 2 && !data.interviewingType) {
      data.interviewingType = 'Technical';
      data.isCodeTest = this.isCodingTestEnabled;
    }
    if (
      Number(this.jobPostInterviewFormGroup.get('interviewType')?.value) == 1
    ) {
      const botValidation = this.validateBotInterviewSkills();
      if (!botValidation.isValid) {
        botValidation.invalidSkills.forEach(({ control }) => {
          if (control instanceof FormGroup) {
            const skillName = control.get('skillName')?.value;
            if (skillName === 'Problem Solving' && !control.get('checked')?.value) {
              return;
            }
            const beginnerQuestions = Number(control.get('beginner')?.value) || 0;
            const intermediateQuestions = Number(control.get('intermediate')?.value) || 0;
            const expertQuestions = Number(control.get('expert')?.value) || 0;
            const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
            if (totalQuestions === 0) {
              control.get('beginner')?.setErrors({ required: true });
              control.get('intermediate')?.setErrors({ required: true });
              control.get('expert')?.setErrors({ required: true });
            }
            if (totalQuestions > 0 && !control.get('passPercentage')?.value) {
              control.get('passPercentage')?.setErrors({ required: true });
            }
          }
        });
        this.toastService.add({
          summary: 'Bot Interview Validation',
          severity: 'error',
          detail: botValidation.errors.join('. '),
        });
        return;
      }
      let totalPassmark = 0;
      let totalQuestion = 0;
      let beginerMarks = 0;
      let expertmarks = 0;
      let intermediateMarks = 0;
      let totalPassMarksCalc = 0;
      this.removeDuplicateBotSkills();
      let botAdditionalDetails = { ...this.botInterview };
      this.botInterviewRoundFromArray.controls.forEach(
        (control: any, index: number) => {
          if (control instanceof FormGroup) {
            control
              .get('beginnerTimeDuration')
              ?.setValue(botAdditionalDetails?.beginnerTimeDuration);
            control
              .get('intermediateTimeDuration')
              ?.setValue(botAdditionalDetails?.intermediateTimeDuration);
            control
              .get('expertTimeDuration')
              ?.setValue(botAdditionalDetails?.expertTimeDuration);
            control
              .get('beginnerWeightage')
              ?.setValue(botAdditionalDetails?.beginnerWeightage);
            control
              .get('intermediateWeightage')
              ?.setValue(botAdditionalDetails?.intermediateWeightage);
            control
              .get('expertWeightage')
              ?.setValue(botAdditionalDetails?.expertWeightage);
            const beginnerQuestions = Number(control.get('beginner')?.value) || 0;
            const intermediateQuestions = Number(control.get('intermediate')?.value) || 0;
            const expertQuestions = Number(control.get('expert')?.value) || 0;
            const passPercentage = Number(control.get('passPercentage')?.value) || 0;
            totalPassmark = totalPassmark + passPercentage;
            totalQuestion = totalQuestion + beginnerQuestions + intermediateQuestions + expertQuestions;
            totalPassMarksCalc = totalPassMarksCalc +
              (beginnerQuestions + intermediateQuestions + expertQuestions) * (passPercentage / 100);
            beginerMarks = beginerMarks +
              beginnerQuestions * Number(botAdditionalDetails?.beginnerWeightage);
            intermediateMarks = intermediateMarks +
              intermediateQuestions * Number(botAdditionalDetails?.intermediateWeightage);
            expertmarks = expertmarks +
              expertQuestions * Number(botAdditionalDetails?.expertWeightage);
          }
        }
      );
      let botData: any = JSON.parse(
        JSON.stringify(this.botInterviewRoundFromArray.value)
      );
      data[ 'jobPostBotInterviewRoundSkillDetails' ] = botData;
      data[ 'interviewRoundSkills' ] = [];
      const { required, desired } = this.getRequiredDesiredQuestionsFromForm();
      data.botInterviewTotalQuestion = totalQuestion;
      data.totalQuestions = totalQuestion;
      data.requiredSkillsQuestions = required;
      data.desiredSkillsQuestions = desired;
      data.botInterviewQualifyingMarks = totalPassMarksCalc;
      data.botInterviewTotalMarks =
        beginerMarks + expertmarks + intermediateMarks;
      if (this.isEditing && this.selectedDataIndexWhileEditing !== undefined) {
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].totalQuestions = totalQuestion;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].requiredSkillsQuestions = required;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].desiredSkillsQuestions = desired;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].botInterviewTotalQuestion = totalQuestion;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].botInterviewQualifyingMarks = totalPassMarksCalc;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].botInterviewTotalMarks = beginerMarks + expertmarks + intermediateMarks;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].botQuestionMode = this.botQuestionMode;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].autoLevel = this.autoLevel;
      }
      data.skills = data.jobPostBotInterviewRoundSkillDetails.map(
        (val: any) => val.skillID
      );
      data.interviewerRelevantExperience =
        data.jobPostBotInterviewRoundSkillDetails.map(
          (val: any) =>
            val.candRelExperience
        );
      data.Mandatory = data.jobPostBotInterviewRoundSkillDetails.map(
        (val: any) => (val.isRequired == 'isRequired' ? true : val.isRequired)
      );
      data.byPassSkillSet = this.byPassSkillSet
    } else {
      let interviewData = JSON.parse(
        JSON.stringify(this.interviewRoundFromArray.value)
      );
      data[ 'jobPostBotInterviewRoundSkillDetails' ] = [];
      if ((data.interviewType === 2 && data.interviewingType === 'Technical') || data.interviewType === 4) {
        if (!interviewData || interviewData.length === 0) {
          this.ensureNonBotSkillsAreComplete(data);
          interviewData = JSON.parse(
            JSON.stringify(this.interviewRoundFromArray.value)
          );
        }
        if (!interviewData || interviewData.length === 0) {
          this.addSkillsFromSelectionLists();
          interviewData = JSON.parse(
            JSON.stringify(this.interviewRoundFromArray.value)
          );
        }
      }
      data[ 'interviewRoundSkills' ] = interviewData;
      data.skills = data.interviewRoundSkills.map((val: any) => val.skillID);
      data.interviewerRelevantExperience = data.interviewRoundSkills.map(
        (val: any) => val.intRelExp
      );
      data.Mandatory = data.interviewRoundSkills.map(
        (val: any) => val.isMandatory
      );
      if (data.interviewType === 2 && data.interviewingType === 'Non-Technical') {
        const relevantSkillsData = JSON.parse(
          JSON.stringify(this.relevantSkillsForRoundArray.value)
        );
        data[ 'relevantSkillsForRound' ] = relevantSkillsData || [];
      }
    }
    if (data.interviewType === 2 && data.interviewingType === 'Technical' && data.includeExternalInterviewer) {
      const currentRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
      if (currentRound && (currentRound as any).selectedExternalInterviewers) {
        data.internalInterviewerIds = (currentRound as any).selectedExternalInterviewers.map((interviewer: any) => interviewer.id || interviewer.userID);
      } else {
        data.internalInterviewerIds = [];
      }
    } else if (data.interviewType === 2) {
      const formValue = this.jobPostInterviewFormGroup.controls.internalInterviewerIds ? this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value : null;
      if (formValue === null || formValue === undefined) {
        data.internalInterviewerIds = [];
      } else if (Array.isArray(formValue)) {
        data.internalInterviewerIds = formValue.map((id: any) => {
          if (typeof id === 'object' && id !== null && id.userID !== undefined) {
            return id.userID;
          }
          return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
        }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
      } else if (typeof formValue === 'object' && formValue !== null) {
        const formValueObj = formValue as { userID?: number };
        const userId = formValueObj.userID;
        data.internalInterviewerIds = userId !== undefined && userId !== null ? [ userId ] : [];
      } else {
        const userId = typeof formValue === 'number'
          ? formValue
          : (typeof formValue === 'string' ? parseInt(formValue, 10) : null);
        data.internalInterviewerIds = userId !== null && !isNaN(userId) ? [ userId ] : [];
      }
      if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
        data.internalInterviewerIds = this.selectedInternalInterviewers
          .map((user: ICompanyUser) => user.userID)
          .filter((id: number | undefined): id is number => id !== undefined && id !== null && !isNaN(id));
      }
    } else if (data.includeExternalInterviewer && data.interviewType === 4) {
      const currentRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
      if (currentRound && (currentRound as any).selectedExternalInterviewers) {
        data.internalInterviewerIds = (currentRound as any).selectedExternalInterviewers.map((interviewer: any) => interviewer.id || interviewer.userID);
      } else {
        data.internalInterviewerIds = [];
      }
    } else {
      const formValue = this.jobPostInterviewFormGroup.controls.internalInterviewerIds ? this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value : null;
      if (formValue === null || formValue === undefined) {
        data.internalInterviewerIds = [];
      } else if (Array.isArray(formValue)) {
        data.internalInterviewerIds = formValue.map((id: any) => {
          if (typeof id === 'object' && id !== null && id.userID !== undefined) {
            return id.userID;
          }
          return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
        }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
      } else if (typeof formValue === 'object' && formValue !== null) {
        const formValueObj = formValue as { userID?: number };
        const userId = formValueObj.userID;
        data.internalInterviewerIds = userId !== undefined && userId !== null ? [ userId ] : [];
      } else {
        const userId = typeof formValue === 'number'
          ? formValue
          : (typeof formValue === 'string' ? parseInt(formValue, 10) : null);
        data.internalInterviewerIds = userId !== null && !isNaN(userId) ? [ userId ] : [];
      }
      if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
        data.internalInterviewerIds = this.selectedInternalInterviewers
          .map((user: ICompanyUser) => user.userID)
          .filter((id: number | undefined): id is number => id !== undefined && id !== null && !isNaN(id));
      }
    }
    if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
      (data as any).selectedInternalInterviewers = [ ...this.selectedInternalInterviewers ];
    } else {
      (data as any).selectedInternalInterviewers = [];
    }
    data.includeExternalInterviewer = this.ExternalInterviewer;
    data.IsVerifiedExternalInterviewer = this.IsVerifiedExternalInterviewer;
    data.botQuestionMode = this.botQuestionMode;
    data.autoLevel = this.autoLevel;
    data.relatedSkillMode = this.relatedSkillMode;
    if (data.interviewType === 1) {
      if (this.botAutoLevel) {
        const botDifficultyMapping: { [ key: string ]: string } = {
          'beginner': 'Beginner',
          'intermediate': 'Intermediate',
          'expert': 'Expert'
        };
        data.difficultyLevel = botDifficultyMapping[ this.botAutoLevel ];
      }
    } else if (this.autoLevel) {
      const difficultyMapping: { [ key: string ]: string } = {
        'beginner': 'Beginner',
        'intermediate': 'Intermediate',
        'expert': 'Expert'
      };
      data.difficultyLevel = difficultyMapping[ this.autoLevel ];
    }
    data.isFacialTracking = this.jobPostInterviewFormGroup.get('isFacialTracking')?.value ?? false;
    data.codingInterviewTime = this.jobPostInterviewFormGroup.get('codingInterviewTime')?.value ?? null;
    data.codingTestPassPercentage = this.jobPostInterviewFormGroup.get('codingTestPassPercentage')?.value ?? null;
    data.codingTestAttempts = this.jobPostInterviewFormGroup.get('codingTestAttempts')?.value ?? null;
    data.isIdVerifiedInterviewer = this.IsVerifiedExternalInterviewer;
    data.maxCandidatesAccept = this.jobPostInterviewFormGroup.get('maxCandidatesAccept')?.value;
    data.interviewerExperence = this.jobPostInterviewFormGroup.get('interviewerExperence')?.value;
    data.hourlyRate = data.includeExternalInterviewer ? (this.jobPostInterviewFormGroup.get('hourlyRate')?.value ?? 30) : 0;
    data.communication = this.jobPostInterviewFormGroup.get('communication')?.value;
    data.technicalAbilty = this.jobPostInterviewFormGroup.get('technicalAbilty')?.value;
    data.attitude = this.jobPostInterviewFormGroup.get('attitude')?.value;
    data.presentation = this.jobPostInterviewFormGroup.get('presentation')?.value;
    if ((data.interviewType === 2 && data.interviewingType === 'Technical') || data.interviewType === 4) {
      if (!data.interviewRoundSkills || data.interviewRoundSkills.length === 0) {
        const hasRequiredSkills = this.reqSkillSelectionList && this.reqSkillSelectionList.length > 0 && this.reqSkillSelectionList.some(skill => skill && skill.skillID !== null);
        const hasDesiredSkills = this.desSkillSelectionList && this.desSkillSelectionList.length > 0 && this.desSkillSelectionList.some(skill => skill && skill.skillID !== null);
        if (!hasRequiredSkills && !hasDesiredSkills) {
          this.toastService.add({
            summary: 'Job Interview Details',
            severity: 'error',
            detail: 'Please add at least one required or desired skill in the "Required Skills" or "Desired Skills" section before creating a Virtual Technical or Coding Test interview round.',
          });
          return;
        }
      }
    }
    if (!this.isEditing) {
      let count = this.countRound + 1;
      data.round = count;
      if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
        (data as any).selectedInternalInterviewers = [ ...this.selectedInternalInterviewers ];
      } else {
        (data as any).selectedInternalInterviewers = [];
      }
      this.jobInterviewRounds.push(data);
      this.countRound = this.jobInterviewRounds.length;
      this.interviewRoundsLength = this.jobInterviewRounds.length;
      this.toastService.add({
        summary: 'Job Interview Details',
        severity: 'success',
        detail: 'Job Interview Details has been added successfully.',
      });
    } else {
      data.round = this.selectedDataIndexWhileEditing + 1;
      const existingRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
      if (existingRound && (existingRound as any).selectedExternalInterviewers) {
        (data as any).selectedExternalInterviewers = (existingRound as any).selectedExternalInterviewers;
      }
      if (this.selectedInternalInterviewers && this.selectedInternalInterviewers.length > 0) {
        (data as any).selectedInternalInterviewers = [ ...this.selectedInternalInterviewers ];
      } else if (existingRound && (existingRound as any).selectedInternalInterviewers) {
        (data as any).selectedInternalInterviewers = [ ...(existingRound as any).selectedInternalInterviewers ];
      } else {
        (data as any).selectedInternalInterviewers = [];
      }
      this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ] = data;
      this.toastService.add({
        summary: 'Job Interview Details',
        severity: 'success',
        detail: 'Job Interview Details has been edited successfully.',
      });
      this.cdr.detectChanges();
    }
    this.jobPostInterviewFormGroup.get('interviewType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewingType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    this.jobPostInterviewFormGroup.get('maxCandidateAcceptsKey')?.reset();
    this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.reset();
    this.jobPostInterviewFormGroup.get('interviewType')?.reset();
    this.jobPostInterviewFormGroup.get('difficultyLevels')?.reset();
    this.jobPostInterviewFormGroup.get('isCodeTest')?.reset();
    this.jobPostInterviewFormGroup.get('isFacialTracking')?.reset();
    this.ExternalInterviewer = false;
    this.IsVerifiedExternalInterviewer = false;
    this.isAutomatic = true;
    this.isAutomaticOriginalState = this.isAutomatic;
    this.byPassSkillSet = false;
    this.isCodingTestEnabled = false;
    this.isFacialTracking = false;
    this.botQuestionMode = 'automatic';
    this.autoLevel = null;
    this.botAutoLevel = null;
    this.relatedSkillMode = 'manual';
    this.setDefaultRadio();
    this.interviewRoundFromArray.clear();
    this.botInterviewRoundFromArray.clear();
    this.botInterview = {
      beginnerWeightage: 1,
      intermediateWeightage: 2,
      expertWeightage: 3,
      beginnerTimeDuration: 30,
      intermediateTimeDuration: 60,
      expertTimeDuration: 90,
    };
    if (!isFromAddMore) {
      this.interviewModelDisplay = false;
      this.isEditing = false;
      this.selectedDataIndexWhileEditing = 0;
    }
  }

  isInterviewRoundSaveDisabled(): boolean {
    const interviewType = this.jobPostInterviewFormGroup.get('interviewType')?.value;
    const interviewingType = this.jobPostInterviewFormGroup.get('interviewingType')?.value;

    const hasSkillIssue = this.checkskill(this.interviewRoundFromArray.value);
    const isBotInterviewInvalid =
      interviewType === 1 && !this.validateBotInterviewSkills().isValid;
    const hasEmptyRelevantSkillForVirtualNonTechnical =
      interviewType === 2 &&
      interviewingType === 'Non-Technical' &&
      this.hasEmptyRelevantSkillRow();

    return hasSkillIssue || isBotInterviewInvalid || hasEmptyRelevantSkillForVirtualNonTechnical;
  }
  removeInterviewDetails(data: any): void {
    const index = this.jobInterviewRounds.indexOf(data);
    if (index > -1) {
      this.jobInterviewRounds.splice(index, 1);
      this.countRound = this.jobPostInterviewModel.length;
      this.jobInterviewRounds.forEach((element, i) => {
        element.round = i + 1;
      });
      this.jobPostInterviewModel.forEach((element, i) => {
        element.round = i + 1;
      });
    }
    this.toastService.add({
      summary: 'Job Interview details',
      severity: 'success',
      detail: 'Job Interview details has been removed successfully.',
    });
  }
  public editParticularData<T>(
    selectedFormGroup: FormGroup,
    selectedData: any,
    selectedDataKey: string,
    index: number
  ): void {
    switch (selectedDataKey) {
      case 'InterviewDetail':
        this.isEditing = true;
        this.selectedDataIndexWhileEditing = index;
        const existingRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
        selectedData = {
          intMedia: existingRound,
          skillMedia: existingRound,
        };
        this.interviewModelDisplay = true;
        this.jobPostInterviewFormGroup.patchValue({
          round: this.selectedDataIndexWhileEditing + 1
        });
        if (!existingRound?.jobPostBotInterviewRoundSkillDetails?.length) {
          this.setDefaultRadio();
        }
        if (existingRound?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
          this.botInterview = {
            beginnerWeightage:
              existingRound.jobPostBotInterviewRoundSkillDetails[ 0 ]?.beginnerWeightage || 1,
            intermediateWeightage:
              existingRound.jobPostBotInterviewRoundSkillDetails[ 0 ]?.intermediateWeightage || 2,
            expertWeightage:
              existingRound.jobPostBotInterviewRoundSkillDetails[ 0 ]?.expertWeightage || 3,
            beginnerTimeDuration:
              existingRound.jobPostBotInterviewRoundSkillDetails[ 0 ]?.beginnerTimeDuration || 30,
            intermediateTimeDuration:
              existingRound.jobPostBotInterviewRoundSkillDetails[ 0 ]?.intermediateTimeDuration || 60,
            expertTimeDuration:
              existingRound.jobPostBotInterviewRoundSkillDetails[ 0 ]?.expertTimeDuration || 90,
          };
        }
        this.byPassSkillSet = existingRound.byPassSkillSet || false;
        this.isCodingTestEnabled = existingRound.isCodeTest || false;
        this.isFacialTracking = existingRound.isFacialTracking || false;
        this.ExternalInterviewer = existingRound.includeExternalInterviewer || false;
        this.IsVerifiedExternalInterviewer = existingRound.isIdVerifiedInterviewer || false;
        if (existingRound.interviewType === 1) {
          existingRound.isFacialTracking = existingRound.isFacialTracking !== undefined ? existingRound.isFacialTracking : false;
        }
        if (existingRound.difficultyLevel === 'Intermediate') {
          existingRound.difficultyLevel = 'Intermediate';
        } else if (existingRound.difficultyLevel === 'Beginner') {
          existingRound.difficultyLevel = 'Beginner';
        } else if (existingRound.difficultyLevel === 'Expert') {
          existingRound.difficultyLevel = 'Expert';
        }
        this.isAutomatic = existingRound.isAutomatic !== undefined ? existingRound.isAutomatic : true;
        this.isAutomaticOriginalState = this.isAutomatic;
        if (existingRound.interviewType === 1) {
          if (existingRound.botQuestionMode) {
            this.botQuestionMode = existingRound.botQuestionMode;
          } else {
            const hasExistingQuestions = existingRound.jobPostBotInterviewRoundSkillDetails?.some((skill: any) => {
              return (skill.beginner || 0) + (skill.intermediate || 0) + (skill.expert || 0) > 0;
            });
            this.botQuestionMode = hasExistingQuestions ? 'manual' : 'automatic';
          }
          if (existingRound.difficultyLevel || existingRound.botAutoLevel) {
            this.botQuestionMode = 'automatic';
          }
          if (existingRound.autoLevel) {
            this.autoLevel = existingRound.autoLevel;
          }
          if (existingRound.botAutoLevel) {
            this.botAutoLevel = existingRound.botAutoLevel;
          } else if (existingRound.difficultyLevel) {
            const botDifficultyMapping: { [ key: string ]: 'beginner' | 'intermediate' | 'expert' } = {
              'Beginner': 'beginner',
              'Intermediate': 'intermediate',
              'Expert': 'expert'
            };
            this.botAutoLevel = botDifficultyMapping[ existingRound.difficultyLevel ] || null;
          }
          if (this.botAutoLevel) {
            const selectedOption = this.botDifficultyLevelsOptions.find(option => option.value === this.botAutoLevel);
          }
        }
        if (existingRound?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
          this.botInterviewRoundFromArray.clear();
          existingRound.jobPostBotInterviewRoundSkillDetails.forEach(
            (x: any) => {
              if (this.isProblemSolvingSkill(x)) {
                const hasExistingValues = (x.beginner && x.beginner !== '' && Number(x.beginner) > 0) ||
                  (x.intermediate && x.intermediate !== '' && Number(x.intermediate) > 0) ||
                  (x.expert && x.expert !== '' && Number(x.expert) > 0) ||
                  (x.passPercentage && x.passPercentage !== '' && Number(x.passPercentage) > 0);
                const problemSolvingData = { ...x, checked: hasExistingValues };
                this.addBotInterviewRoundArray(problemSolvingData, x.isRequired);
              } else {
                this.addBotInterviewRoundArray(x, x.isRequired);
              }
            }
          );
          this.removeDuplicateBotSkills();
          this.botInterviewRoundFromArray.controls.forEach(ctrl => {
            this.updatePassPercentageForSkill(ctrl);
          });
          setTimeout(() => {
            this.botInterviewRoundFromArray.controls.forEach((ctrl, index) => {
              const formGroup = ctrl as FormGroup;
              if (this.isProblemSolvingSkill(formGroup.value)) {
                const isChecked = formGroup.get('checked')?.value;
                this.updateProblemSolvingSkillFields(formGroup, isChecked);
              }
            });
          }, 100);
          if (existingRound.interviewType === 1) {
            const hasCustomQuestionDistribution = this.hasExistingRoundCustomQuestionDistributions(existingRound);
            const hasExistingQuestionCountsFromDb = existingRound?.jobPostBotInterviewRoundSkillDetails?.some(
              (s: any) => (Number(s.beginner) || 0) + (Number(s.intermediate) || 0) + (Number(s.expert) || 0) > 0
            );
            if (!hasCustomQuestionDistribution && !hasExistingQuestionCountsFromDb) {
              setTimeout(() => {
                this.recalculateQuestionDistribution(existingRound);
              }, 100);
            }
          }
        }
        if (existingRound?.interviewRoundSkills?.length > 0) {
          this.interviewRoundFromArray.clear();
          existingRound.interviewRoundSkills.forEach(
            (x: any) => {
              this.addInterviewRoundArray(x, x.isMandatory);
            }
          );
        }
        
        if (existingRound?.interviewType === 2 && existingRound?.interviewingType === 'Non-Technical' && existingRound?.relevantSkillsForRound?.length > 0) {
          this.relevantSkillsForRoundArray.clear();
          const skillsToFetch: any[] = [];
          existingRound.relevantSkillsForRound.forEach(
            (skill: any) => {
              this.relevantSkillsForRoundArray.push(this.createRelevantSkillRow({
                skillID: skill.skillID,
                requiredExperience: skill.requiredExperience
              }));
              
              if (skill.skillID) {
                const existingSkill = this.skillOptions.find((s: any) => s.skillID === skill.skillID);
                
                // First, check if skillName is provided in the API response
                if (skill.skillName) {
                  const skillObject = {
                    skillID: skill.skillID,
                    skillName: skill.skillName
                  };
                  
                  // Add to cache
                  this.skillCacheService.addSkillToCache(skillObject);
                  
                  // Update or add to skillOptions
                  if (existingSkill) {
                    existingSkill.skillName = skill.skillName;
                  } else {
                    this.skillOptions.push(skillObject);
                  }
                } else if (!existingSkill || !existingSkill.skillName) {
                  // Fallback: check cache if skillName not in API response
                  const cachedSkills = this.skillCacheService.getCachedSkills();
                  const cachedSkill = cachedSkills.find((s: any) => s.skillID === skill.skillID);
                  if (cachedSkill && cachedSkill.skillName) {
                    if (!existingSkill) {
                      this.skillOptions.push(cachedSkill);
                    } else {
                      existingSkill.skillName = cachedSkill.skillName;
                    }
                  } else {
                    // If not found, add empty and fetch
                    if (!existingSkill) {
                      this.skillOptions.push({
                        skillID: skill.skillID,
                        skillName: '' 
                      });
                    }
                    
                    skillsToFetch.push(skill.skillID);
                  }
                }
              }
            }
          );
          
          if (skillsToFetch.length > 0) {
            this.fetchMissingSkillNames(skillsToFetch);
          }
          
          setTimeout(() => {
            this.cdr.detectChanges();
          }, 0);
        }
        this.populateFormForEdit(selectedFormGroup, selectedData);
        if (existingRound) {
          setTimeout(() => {
            if (existingRound.communication) {
              selectedFormGroup.get('communication')?.setValue(existingRound.communication);
            }
            if (existingRound.technicalAbilty) {
              selectedFormGroup.get('technicalAbilty')?.setValue(existingRound.technicalAbilty);
            }
            if (existingRound.attitude) {
              selectedFormGroup.get('attitude')?.setValue(existingRound.attitude);
            }
            if (existingRound.appearance) {
              selectedFormGroup.get('appearance')?.setValue(existingRound.appearance);
            }
            if (existingRound.presentation) {
              selectedFormGroup.get('presentation')?.setValue(existingRound.presentation);
            }
            if (existingRound.interviewType === 1 && existingRound.difficultyLevel && !selectedFormGroup.get('difficultyLevels')?.value) {
              selectedFormGroup.get('difficultyLevels')?.setValue(existingRound.difficultyLevel);
            }
            if (existingRound.interviewType === 1 && this.botAutoLevel) {
              const difficultyMapping: { [ key: string ]: string } = {
                'beginner': 'Beginner',
                'intermediate': 'Intermediate',
                'expert': 'Expert'
              };
              const displayValue = difficultyMapping[ this.botAutoLevel ];
              if (displayValue) {
                selectedFormGroup.get('difficultyLevels')?.setValue(displayValue);
              }
              if (this.botQuestionMode === 'automatic') {
                setTimeout(() => {
                  this.updatePassPercentageForBotDifficultyLevel(this.botAutoLevel!);
                  this.cdr.detectChanges();
                }, 100);
              }
            }
            if ((existingRound as any).selectedInternalInterviewers && Array.isArray((existingRound as any).selectedInternalInterviewers) && (existingRound as any).selectedInternalInterviewers.length > 0) {
              this.selectedInternalInterviewers = [ ...(existingRound as any).selectedInternalInterviewers ];
              const ids = this.selectedInternalInterviewers.map((user: ICompanyUser) => user.userID);
              selectedFormGroup.get('internalInterviewerIds')?.setValue(ids);
              if (this.companyUsers && this.companyUsers.length > 0) {
                this.reorderOptions();
              }
            } else if (existingRound.internalInterviewerIds && Array.isArray(existingRound.internalInterviewerIds) && existingRound.internalInterviewerIds.length > 0) {
              const normalizedIds = existingRound.internalInterviewerIds.map((id: any) => {
                if (typeof id === 'object' && id !== null && id.userID !== undefined) {
                  return id.userID;
                }
                return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
              }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
              selectedFormGroup.get('internalInterviewerIds')?.setValue(normalizedIds);
              if (normalizedIds.length > 0 && this.companyUsers && this.companyUsers.length > 0) {
                this.selectedInternalInterviewers = normalizedIds
                  .map((id: number) => this.companyUsers.find((user: ICompanyUser) => user.userID === id))
                  .filter((user: ICompanyUser | undefined): user is ICompanyUser => user !== undefined);
              } else {
                this.selectedInternalInterviewers = [];
              }
              if (this.companyUsers && this.companyUsers.length > 0) {
                this.reorderOptions();
              }
            } else {
              this.selectedInternalInterviewers = [];
              selectedFormGroup.get('internalInterviewerIds')?.setValue([]);
            }
            this.cdr.detectChanges();
            setTimeout(() => {
              if (existingRound.interviewType === 1 && this.botAutoLevel) {
                if (this.botDifficultyLevelsOptions && this.botDifficultyLevelsOptions.length > 0) {
                  const selectedOption = this.botDifficultyLevelsOptions.find(option => option.value === this.botAutoLevel);
                  if (selectedOption) {
                    selectedFormGroup.get('difficultyLevels')?.setValue(selectedOption.label);
                    const currentBotAutoLevel = this.botAutoLevel;
                    this.botAutoLevel = null;
                    setTimeout(() => {
                      this.botAutoLevel = currentBotAutoLevel;
                      this.cdr.detectChanges();
                    }, 50);
                  }
                }
              }
            }, 100);
          }, 0);
        } else {
          this.setDefaultRadio();
        }
        if (existingRound.interviewType === 1) {
          this.ensureBotSkillsAreComplete();
          this.removeDuplicateBotSkills();
          const hasExistingQuestionCounts = existingRound?.jobPostBotInterviewRoundSkillDetails?.some(
            (s: any) => (Number(s.beginner) || 0) + (Number(s.intermediate) || 0) + (Number(s.expert) || 0) > 0
          );
          if (!hasExistingQuestionCounts) {
            const { required, desired } = this.getRequiredAndDesiredQuestionsFromRound(existingRound);
            const level =
              (existingRound.botAutoLevel || 'intermediate') as
                'beginner' | 'intermediate' | 'expert';

            const problemSolvingSkills: any[] = [];
            const regularSkills: any[] = [];
            this.botInterviewRoundFromArray.controls.forEach(ctrl => {
              const skillName = ctrl.get('skillName')?.value?.toLowerCase();
              if (skillName?.includes('problem solving')) {
                problemSolvingSkills.push(ctrl);
              } else {
                regularSkills.push(ctrl);
              }
            });

            this.distributeQuestionsIntelligently(
              regularSkills,
              problemSolvingSkills,
              required,
              desired,
              level
            );
          }
        }
        if (existingRound.interviewType !== 1 && existingRound?.interviewRoundSkills?.length > 0) {
          setTimeout(() => {
            this.cdr.detectChanges();
            const overallExperience = this.jobPostInterviewFormGroup.get('interviewerExperence')?.value;
            this.interviewRoundFromArray.controls.forEach((control: any) => {
              if (control instanceof FormGroup) {
                const intRelExpControl = control.get('intRelExp');
                if (intRelExpControl && !intRelExpControl.value) {
                  const candRelExp = control.get('candRelExperience')?.value || 0;
                  const candidateYears = Math.round((candRelExp || 0) / 12);
                  const defaultInterviewerExp = candidateYears ? (candidateYears + 3) : (overallExperience || 4);
                  intRelExpControl.setValue(defaultInterviewerExp);
                }
              }
            });
            if (existingRound.interviewType === 4) {
              this.interviewRoundFromArray.controls.forEach((control: any) => {
                if (control instanceof FormGroup) {
                  const intRelExpControl = control.get('intRelExp');
                  if (intRelExpControl && !intRelExpControl.value) {
                    const candRelExp = control.get('candRelExperience')?.value || 0;
                    const candidateYears = Math.round((candRelExp || 0) / 12);
                    const defaultInterviewerExp = candidateYears ? (candidateYears + 3) : (overallExperience || 4);
                    intRelExpControl.setValue(defaultInterviewerExp);
                  }
                }
              });
            }
          }, 100);
        } else if (existingRound.interviewType !== 1 && (!existingRound?.interviewRoundSkills || existingRound.interviewRoundSkills.length === 0)) {
          this.ensureNonBotSkillsAreComplete(existingRound);
        } else if (existingRound.interviewType !== 1 && existingRound?.interviewRoundSkills?.length > 0) {
          this.ensureNonBotSkillsAreComplete(existingRound);
        }
        this.sortBotInterviewRoundArray();
        this.cdr.detectChanges();
        setTimeout(() => {
        }, 100);
        break;
      case 'Location':
        this.locationDisplay = true;
        this.isEditing = true;
        this.idEditLoadedFirst = true;
        this.selectedDataIndexWhileEditing = index;
        this.populateFormForEdit(selectedFormGroup, selectedData);
        this.states = this.masterData?.states?.filter((dat: any) => {
          return dat?.countryID == selectedData?.countryID;
        });
        this.cities = this.masterData?.cities?.filter((dat: any) => {
          return dat?.stateID == selectedData?.stateID;
        });
        break;
    }
  }
  updateLocation(data: any, index: any) {
    this.locationDisplay = true;
  }
  populateFormForEdit(selectedFormGroup: FormGroup, selectedData: any) {
    if (selectedFormGroup == this.locationFormGroup) {
      this.isEditing = true;
      selectedFormGroup.patchValue(selectedData);
      return;
    }
    const { intMedia, skillMedia } = selectedData;
    selectedFormGroup.patchValue(intMedia);
    if (intMedia?.communication !== undefined) {
      selectedFormGroup.get('communication')?.setValue(intMedia.communication);
    }
    if (intMedia?.technicalAbilty !== undefined) {
      selectedFormGroup.get('technicalAbilty')?.setValue(intMedia.technicalAbilty);
    }
    if (intMedia?.attitude !== undefined) {
      selectedFormGroup.get('attitude')?.setValue(intMedia.attitude);
    }
    if (intMedia?.appearance !== undefined) {
      selectedFormGroup.get('appearance')?.setValue(intMedia.appearance);
    }
    if (intMedia?.presentation !== undefined) {
      selectedFormGroup.get('presentation')?.setValue(intMedia.presentation);
    }
    if (intMedia?.maxCandidatesAccept) {
      selectedFormGroup.get('maxCandidatesAccept')?.setValue(intMedia.maxCandidatesAccept);
    }
    if (intMedia?.interviewerExperence) {
      selectedFormGroup.get('interviewerExperence')?.setValue(intMedia.interviewerExperence);
    }
    if (intMedia?.hourlyRate) {
      selectedFormGroup.get('hourlyRate')?.setValue(intMedia.hourlyRate);
    }
    let difficultyValue = null;
    // For E-bot interviews, prioritize botAutoLevel over difficultyLevel to reflect card changes
    if (intMedia?.interviewType === 1 && intMedia?.botAutoLevel) {
      const botDifficultyMapping: { [ key: string ]: string } = {
        'beginner': 'Beginner',
        'intermediate': 'Intermediate',
        'expert': 'Expert'
      };
      difficultyValue = botDifficultyMapping[ intMedia.botAutoLevel ] || intMedia.botAutoLevel;
    } else if (intMedia?.difficultyLevel) {
      difficultyValue = intMedia.difficultyLevel;
    } else if (intMedia?.difficultyLevels) {
      difficultyValue = intMedia.difficultyLevels;
    } else if (intMedia?.autoLevel) {
      if (intMedia.interviewType === 1) {
        const botDifficultyMapping: { [ key: string ]: string } = {
          'beginner': 'Beginner',
          'intermediate': 'Intermediate',
          'expert': 'Expert'
        };
        difficultyValue = botDifficultyMapping[ intMedia.autoLevel ] || intMedia.autoLevel;
      }
    }
    if (difficultyValue) {
      if ((intMedia.interviewType === 2 && intMedia.interviewingType === 'Technical') || intMedia.interviewType === 4) {
        const botInterviewValues = [ 'Beginner', 'Intermediate', 'Expert' ];
        if (botInterviewValues.includes(difficultyValue)) {
          const difficultyMapping: { [ key: string ]: string } = {
            'Beginner': 'Beginner',
            'Intermediate': 'Intermediate',
            'Expert': 'Expert'
          };
          const mappedValue = difficultyMapping[ difficultyValue ];
          if (mappedValue) {
            difficultyValue = mappedValue;
            const roundIndex = this.jobInterviewRounds.findIndex(r => r === intMedia);
            if (roundIndex !== -1) {
              this.jobInterviewRounds[ roundIndex ].difficultyLevels = mappedValue;
              this.jobInterviewRounds[ roundIndex ].difficultyLevel = null;
            }
          }
        }
      }
      selectedFormGroup.get('difficultyLevels')?.setValue(difficultyValue);
    }
    this.ExternalInterviewer = intMedia?.includeExternalInterviewer || false;
    this.IsVerifiedExternalInterviewer = intMedia?.isIdVerifiedInterviewer || false;
    this.isAutomatic = intMedia?.isAutomatic !== undefined ? intMedia.isAutomatic : true;
    this.isAutomaticOriginalState = this.isAutomatic;
    this.byPassSkillSet = intMedia?.byPassSkillSet || false;
    this.isFacialTracking = intMedia?.isFacialTracking || false;
    if (intMedia?.codingInterviewTime !== undefined && intMedia?.codingInterviewTime !== null) {
      selectedFormGroup.get('codingInterviewTime')?.setValue(intMedia.codingInterviewTime);
    }
    if (intMedia?.codingTestPassPercentage !== undefined && intMedia?.codingTestPassPercentage !== null) {
      selectedFormGroup.get('codingTestPassPercentage')?.setValue(intMedia.codingTestPassPercentage);
    }
    if (intMedia?.codingTestAttempts !== undefined && intMedia?.codingTestAttempts !== null) {
      selectedFormGroup.get('codingTestAttempts')?.setValue(intMedia.codingTestAttempts);
    }
    if (intMedia?.interviewType === 4) {
      this.isCodingTestEnabled = true;
      selectedFormGroup.get('isCodeTest')?.setValue(true);
      selectedFormGroup.get('interviewingType')?.setValue('Technical');
    } else {
      this.isCodingTestEnabled = intMedia?.isCodeTest || false;
    }
    if (intMedia?.interviewType === 4) {
      const difficultyControl = selectedFormGroup.get('difficultyLevels');
      if (difficultyControl) {
        difficultyControl.setValidators([ Validators.required ]);
        difficultyControl.updateValueAndValidity();
      }
    }
    if (intMedia?.interviewType === 1) {
      intMedia.isFacialTracking = intMedia.isFacialTracking !== undefined ? intMedia.isFacialTracking : false;
    }
    if (intMedia?.botQuestionMode) {
      this.botQuestionMode = intMedia.botQuestionMode;
    } else if (intMedia?.interviewType === 1 && intMedia?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
      const skillDetails = intMedia.jobPostBotInterviewRoundSkillDetails[ 0 ];
      if (skillDetails && (skillDetails.beginner > 0 || skillDetails.intermediate > 0 || skillDetails.expert > 0)) {
        if (intMedia.difficultyLevel || intMedia.autoLevel) {
          this.botQuestionMode = 'automatic';
        } else {
          this.botQuestionMode = 'manual';
        }
      }
    }
    if (intMedia?.interviewType === 1) {
      if (intMedia?.botAutoLevel) {
        this.botAutoLevel = intMedia.botAutoLevel;
        const botDifficultyMapping: { [ key: string ]: string } = {
          'beginner': 'Beginner',
          'intermediate': 'Intermediate',
          'expert': 'Expert'
        };
        const displayValue = botDifficultyMapping[ intMedia.botAutoLevel ];
        if (displayValue) {
          // Only set if not already set correctly from the earlier block
          const currentValue = selectedFormGroup.get('difficultyLevels')?.value;
          if (currentValue !== displayValue) {
            selectedFormGroup.get('difficultyLevels')?.setValue(displayValue);
          }
        }
      } else if (intMedia?.autoLevel) {
        this.autoLevel = intMedia.autoLevel;
        this.botAutoLevel = intMedia.autoLevel;
        const botDifficultyMapping: { [ key: string ]: string } = {
          'beginner': 'Beginner',
          'intermediate': 'Intermediate',
          'expert': 'Expert'
        };
        const displayValue = botDifficultyMapping[ intMedia.autoLevel ];
        if (displayValue) {
          selectedFormGroup.get('difficultyLevels')?.setValue(displayValue);
        }
      } else if (intMedia?.difficultyLevel) {
        const botDifficultyMapping: { [ key: string ]: 'beginner' | 'intermediate' | 'expert' } = {
          'Beginner': 'beginner',
          'Intermediate': 'intermediate',
          'Expert': 'expert'
        };
        this.botAutoLevel = botDifficultyMapping[ intMedia.difficultyLevel ] || null;
        if (intMedia.difficultyLevel) {
          selectedFormGroup.get('difficultyLevels')?.setValue(intMedia.difficultyLevel);
        }
      }
    } else {
      if (intMedia?.autoLevel) {
        this.autoLevel = intMedia.autoLevel;
      } else if (intMedia?.difficultyLevel) {
        const difficultyMapping: { [ key: string ]: 'beginner' | 'intermediate' | 'expert' } = {
          'Beginner': 'beginner',
          'Intermediate': 'intermediate',
          'Expert': 'expert'
        };
        this.autoLevel = difficultyMapping[ intMedia.difficultyLevel ] || null;
      }
    }
    if (intMedia?.relatedSkillMode) {
      this.relatedSkillMode = intMedia.relatedSkillMode;
    }
    if (intMedia?.interviewingType) {
      selectedFormGroup.get('interviewingType')?.setValue(intMedia.interviewingType);
    }
    if (intMedia?.interviewType === 1 && this.botQuestionMode === 'automatic' && this.botAutoLevel) {
      const totalQuestionsFromRound = intMedia.totalQuestions ?? intMedia.botInterviewTotalQuestion ?? 20;
      if (intMedia?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
        this.botInterviewRoundFromArray.clear();
        intMedia.jobPostBotInterviewRoundSkillDetails.forEach((skillDetail: any) => {
          this.addBotInterviewRoundArray(skillDetail, skillDetail.isRequired);
        });
        setTimeout(() => {
          const totalQuestions = totalQuestionsFromRound;
          const hasCustomDistributions = this.botInterviewRoundFromArray.controls.some((ctrl: any) => {
            const beginnerCount = ctrl.get('beginner')?.value || 0;
            const intermediateCount = ctrl.get('intermediate')?.value || 0;
            const expertCount = ctrl.get('expert')?.value || 0;
            return [ beginnerCount, intermediateCount, expertCount ].filter(count => count > 0).length > 1;
          });
          if (hasCustomDistributions && this.isEditing) {
          } else {
            this.prefillTableForBotLevel(this.botAutoLevel!, totalQuestions);
          }
          this.updatePassPercentageForBotDifficultyLevel(this.botAutoLevel!);
          this.cdr.detectChanges();
        }, 100);
      } else {
        setTimeout(() => {
          const hasCustomDistributions = this.botInterviewRoundFromArray.controls.some((ctrl: any) => {
            const beginnerCount = ctrl.get('beginner')?.value || 0;
            const intermediateCount = ctrl.get('intermediate')?.value || 0;
            const expertCount = ctrl.get('expert')?.value || 0;
            return [ beginnerCount, intermediateCount, expertCount ].filter(count => count > 0).length > 1;
          });
          if (hasCustomDistributions && this.isEditing) {
          } else {
            this.prefillTableForBotLevel(this.botAutoLevel!, totalQuestionsFromRound);
          }
        }, 50);
      }
    }
    if (skillMedia) {
      selectedFormGroup.patchValue(skillMedia);
    }
  }
  setStates(countryId: number | null): void {
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length)
      this.setCities(this.currentCompany?.stateID ?? this.states[ 0 ].stateID);
    this.locationFormGroup.get('zipCode')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
  }
  onCountryChange(): void {
    this.cities = [];
    this.locationFormGroup.controls.zipCode.setValue('');
    this.locationFormGroup.controls.cityID.setValue(null);
  }
  setCities(country: any): void {
    const countryId = country?.countryID;
    const matchingStates = this.masterData?.states?.filter(
      (state) => state.countryID === countryId
    );
    const stateIds = matchingStates?.map((state) => state.stateID) || [];
    const matchingCities = this.masterData?.cities?.filter(
      (city) => stateIds.includes(city.stateID)
    );
    this.cities = matchingCities?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }
  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.[ 'required' ] && fieldControl?.[ 'touched' ]
      ? true
      : false;
  }
  bindMasterData(): void {
    this.store
      .pipe(
        select(selectCurrentCompany),
        take(1),
        switchMap((companyData: ICompany | null) => {
          return this.store.pipe(select(selectMasterData), take(1)).pipe(
            map((masterData) => {
              this.jobPostFormGroup.controls.status.setValue('REOPEN');
              this.masterData = masterData;
              this.benefits = companyData?.benefits ?? [];
              this.addLocation();
              this.addQualification();
              this.jobPostFormGroup.controls.aboutCompany.setValue(
                companyData?.aboutCompany ?? ''
              );
            })
          );
        })
      )
      .subscribe();
    this.payScalePeriods = this.jobPostService.getPayScalePeriodMasterData();
    this.joiningPeriods = this.jobPostService.getJoiningPeriodMasterData();
    this.workPlaceTypes = this.jobPostService.getWorkPlaceMasterData();
    this.allSkills = [];
    this.interviewTypes = this.jobPostService.getInterviewTypesMasterData();
    this.interviewingTypes =
      this.jobPostService.getInterviewingTypesMasterData();
    this.interviewingRoles =
      this.jobPostService.getInterviewingRolesMasterData();
    this.categories = this.jobPostService.getCatagoriesMasterData();
  }
  checkForAIModeAndLoadData(): void {
    const aiMode = this.activatedRoute.snapshot.queryParams[ 'aiMode' ];
    if (aiMode === 'true') {
      const mappedJobData = sessionStorage.getItem('mappedJobData');
      if (mappedJobData) {
        try {
          const jobData = JSON.parse(mappedJobData);
          this.prepopulateFormWithCopilotData(jobData);
          sessionStorage.removeItem('mappedJobData');
          sessionStorage.removeItem('copilotJobData');
        } catch (error) {
          console.error('Error parsing mapped job data:', error);
        }
      }
    }
  }
  private prepopulateFormWithCopilotData(jobData: any): void {
    this.store.pipe(
      select(selectMasterData),
      take(1)
    ).subscribe((masterData) => {
      if (masterData) {
        this.masterData = masterData;
        if (jobData.jobTitle) {
          this.jobPostFormGroup.patchValue({
            jobTitle: jobData.jobTitle
          });
        }
        if (jobData.jobDescription) {
          this.jobPostFormGroup.patchValue({
            jobDescription: jobData.jobDescription
          });
        }
        if (jobData.compensationMin !== undefined || jobData.compensationMax !== undefined) {
          this.jobPostFormGroup.patchValue({
            compensationMin: jobData.compensationMin || 0,
            compensationMax: jobData.compensationMax || jobData.compensation || 0
          });
        }
        if (jobData.currency) {
          const normalizedCurrency = this.normalizeCurrencyValue(jobData.currency);
          const fallbackCurrency = this.normalizeCurrencyValue(this.jobPostFormGroup?.get('currency')?.value) ?? CurrencyCode.USD;
          this.jobPostFormGroup.patchValue({
            currency: normalizedCurrency ?? fallbackCurrency
          });
        }
        if (jobData.payScalePeriod) {
          this.jobPostFormGroup.patchValue({
            payScalePeriod: jobData.payScalePeriod
          });
        }
        if (jobData.joiningPeriod) {
          this.jobPostFormGroup.patchValue({
            joiningPeriod: jobData.joiningPeriod
          });
        }
        if (jobData.interviewRound) {
          this.jobPostFormGroup.patchValue({
            interviewRound: jobData.interviewRound
          });
        }
        if (jobData.requirement) {
          this.jobPostFormGroup.patchValue({
            requirement: jobData.requirement
          });
        }
        if (jobData.industry) {
          this.jobPostFormGroup.patchValue({
            industry: jobData.industry
          });
        }
        if (jobData.departmentID) {
          this.jobPostFormGroup.patchValue({
            departmentID: jobData.departmentID
          });
        }
        if (jobData.jobType) {
          this.jobPostFormGroup.patchValue({
            jobType: jobData.jobType
          });
        }
        if (jobData.workPlace) {
          this.jobPostFormGroup.patchValue({
            workPlace: jobData.workPlace
          });
        }
        if (jobData.expiryDate) {
          let expiryDate: Date;
          if (jobData.expiryDate instanceof Date) {
            expiryDate = jobData.expiryDate;
          } else {
            expiryDate = new Date(jobData.expiryDate);
          }
          if (isNaN(expiryDate.getTime())) {
            expiryDate = new Date();
            expiryDate.setDate(expiryDate.getDate() + 30);
          }
          if (expiryDate < this.minDate) {
            expiryDate = new Date(this.minDate);
          }
          setTimeout(() => {
            const expiryControl = this.jobPostFormGroup.get('expiryDate');
            expiryControl?.setValue(expiryDate);
            expiryControl?.markAsTouched();
            expiryControl?.updateValueAndValidity();
            this.cdr.detectChanges();
          }, 500);
        }
        if (jobData.requiredSkills && jobData.requiredSkills.length > 0) {
          this.mapSkillsToForm(jobData.requiredSkills, 'required').catch(error => {
            console.error('Error mapping required skills:', error);
          });
        }
        if (jobData.desiredSkills && jobData.desiredSkills.length > 0) {
          this.mapSkillsToForm(jobData.desiredSkills, 'desired').catch(error => {
            console.error('Error mapping desired skills:', error);
          });
        }
        if (jobData.jobPostLocations && jobData.jobPostLocations.length > 0) {
          setTimeout(() => {
            this.mapLocationsToForm(jobData.jobPostLocations);
          }, 100);
        }
        if (jobData.qualification || jobData.specialization) {
          this.mapQualificationsToForm(jobData.qualification, jobData.specialization);
        }
      }
    });
  }
  private async mapSkillsToForm(skills: any[], type: 'required' | 'desired'): Promise<void> {
    if (!skills || skills.length === 0) {
      return;
    }
    const skillsToCheck: any[] = [];
    const processedSkills: any[] = [];
    
    skills.forEach(skill => {
      if (skill.skillID && skill.skillID > 0 && skill.skillName) {
        const existingSkill = this.skillOptions.find((s: any) => s.skillID === skill.skillID);
        if (!existingSkill) {
          this.skillOptions.push({
            skillID: skill.skillID,
            skillName: skill.skillName
          });
        }
        processedSkills.push({
          skillID: skill.skillID,
          skillName: skill.skillName,
          experience: skill.yearsOfExperience || 0
        });
      }
      else if (skill.skillName && (!skill.skillID || skill.skillID === null || skill.skillID === 0)) {
        const existingSkillByName = this.skillOptions.find((s: any) => 
          s.skillName?.toLowerCase().trim() === skill.skillName.toLowerCase().trim()
        );
        
        if (existingSkillByName && existingSkillByName.skillID > 0) {
          processedSkills.push({
            skillID: existingSkillByName.skillID,
            skillName: existingSkillByName.skillName,
            experience: skill.yearsOfExperience || 0
          });
        } else {
          skillsToCheck.push({
            skillName: skill.skillName.trim(),
            experience: skill.yearsOfExperience || 0
          });
        }
      }
    });
    
    // For AI job creation: Check skills via API first, then create if not found
    if (skillsToCheck.length > 0) {
      this.loadingService.showLoading();
      const checkSkillPromises = skillsToCheck.map(async (skillData) => {
        try {
          return new Promise<{ skillID: number; skillName: string; experience: number }>((resolve, reject) => {
            this.commonService.getSkills(skillData.skillName).subscribe({
              next: (skillsResponse: any) => {
                const skillsFromAPI = skillsResponse?.data || [];
                const matchedSkill = skillsFromAPI.find(
                  (e: any) => e?.skillName?.trim().toLowerCase() === skillData.skillName.toLowerCase()
                );
                
                if (matchedSkill && matchedSkill.skillID) {
                  if (!this.skillOptions.find((s: any) => s.skillID === matchedSkill.skillID)) {
                    this.skillOptions.push({
                      skillID: matchedSkill.skillID,
                      skillName: matchedSkill.skillName
                    });
                  }
                  resolve({
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                    experience: skillData.experience
                  });
                } else {
                 
                  const payload = {
                    skillName: skillData.skillName,
                    skillCategoryID: 0,
                    createdBy: this.loginData?.email || 'system',
                  };
                  
                  this.jobPostService.getAddSkill(payload).subscribe({
                    next: (createResponse: any) => {
                      if (createResponse?.success) {
                        
                        this.commonService.getSkills(skillData.skillName).subscribe({
                          next: (newSkillsResponse: any) => {
                            const newSkills = newSkillsResponse?.data || [];
                            const newMatchedSkill = newSkills.find(
                              (e: any) => e?.skillName?.trim().toLowerCase() === skillData.skillName.toLowerCase()
                            );
                            
                            if (newMatchedSkill && newMatchedSkill.skillID) {
                              if (!this.skillOptions.find((s: any) => s.skillID === newMatchedSkill.skillID)) {
                                this.skillOptions.push({
                                  skillID: newMatchedSkill.skillID,
                                  skillName: newMatchedSkill.skillName
                                });
                              }
                              resolve({
                                skillID: newMatchedSkill.skillID,
                                skillName: newMatchedSkill.skillName,
                                experience: skillData.experience
                              });
                            } else {
                              const tempSkill = {
                                skillID: createResponse.data?.skillID || 0,
                                skillName: skillData.skillName,
                                experience: skillData.experience
                              };
                              if (!this.skillOptions.find((s: any) => s.skillName?.toLowerCase() === skillData.skillName.toLowerCase())) {
                                this.skillOptions.push({
                                  skillID: tempSkill.skillID,
                                  skillName: tempSkill.skillName
                                });
                              }
                              resolve(tempSkill);
                            }
                          },
                          error: () => {
                            const tempSkill = {
                              skillID: createResponse.data?.skillID || 0,
                              skillName: skillData.skillName,
                              experience: skillData.experience
                            };
                            if (!this.skillOptions.find((s: any) => s.skillName?.toLowerCase() === skillData.skillName.toLowerCase())) {
                              this.skillOptions.push({
                                skillID: tempSkill.skillID,
                                skillName: tempSkill.skillName
                              });
                            }
                            resolve(tempSkill);
                          }
                        });
                      } else {
                        reject(new Error('Failed to create skill'));
                      }
                    },
                    error: (error) => {
                      console.error('Error creating skill:', error);
                      reject(error);
                    }
                  });
                }
              },
              error: (error) => {
                console.error('Error checking skill via API:', error);
                
                const payload = {
                  skillName: skillData.skillName,
                  skillCategoryID: 0,
                  createdBy: this.loginData?.email || 'system',
                };
                
                this.jobPostService.getAddSkill(payload).subscribe({
                  next: (createResponse: any) => {
                    if (createResponse?.success) {
                      const tempSkill = {
                        skillID: createResponse.data?.skillID || 0,
                        skillName: skillData.skillName,
                        experience: skillData.experience
                      };
                      if (!this.skillOptions.find((s: any) => s.skillName?.toLowerCase() === skillData.skillName.toLowerCase())) {
                        this.skillOptions.push({
                          skillID: tempSkill.skillID,
                          skillName: tempSkill.skillName
                        });
                      }
                      resolve(tempSkill);
                    } else {
                      reject(new Error('Failed to create skill'));
                    }
                  },
                  error: (createError) => {
                    console.error('Error creating skill:', createError);
                    reject(createError);
                  }
                });
              }
            });
          });
        } catch (error) {
          console.error('Error in checkSkillPromise:', error);
          return {
            skillID: 0,
            skillName: skillData.skillName,
            experience: skillData.experience
          };
        }
      });
      
      try {
        const checkedSkills = await Promise.all(checkSkillPromises);
        processedSkills.push(...checkedSkills);
        this.commonService.getMasterData().subscribe({
          next: (masterData: any) => {
            this.store.dispatch(loadMasterDataAction({ masterData }));
            this.masterData = masterData;
            if (masterData?.skills) {
              masterData.skills.forEach((skill: any) => {
                if (!this.skillOptions.find((s: any) => s.skillID === skill.skillID)) {
                  this.skillOptions.push({
                    skillID: skill.skillID,
                    skillName: skill.skillName
                  });
                }
              });
            }
          },
          error: (error) => {
            console.error('Error refreshing master data:', error);
          }
        });
      } catch (error) {
        console.error('Error creating some skills:', error);
      } finally {
        this.loadingService.hideLoading();
      }
    }
    let skillsToMap: any[] = processedSkills;
    if (type === 'desired' && this.reqSkillSelectionList?.length > 0) {
      const requiredIds = new Set(
        this.reqSkillSelectionList
          .filter((s: any) => s?.skillID != null)
          .map((s: any) => (typeof s.skillID === 'object' ? s.skillID?.skillID : s.skillID) ?? 0)
      );
      const requiredNames = new Set(
        this.reqSkillSelectionList
          .filter((s: any) => {
            const id = typeof s.skillID === 'object' ? s.skillID?.skillID : s.skillID;
            return !id || id === 0;
          })
          .map((s: any) => (typeof s.skillID === 'object' ? s.skillID?.skillName : '')?.toString().trim().toLowerCase())
          .filter((n: string) => n)
      );
      skillsToMap = processedSkills.filter((s: any) => {
        const id = s.skillID;
        const name = (s.skillName || '').toString().trim().toLowerCase();
        if (id && id > 0 && requiredIds.has(id)) return false;
        if (name && requiredNames.has(name)) return false;
        return true;
      });
    }
    if (type === 'required' && this.desSkillSelectionList?.length > 0) {
      const desiredIds = new Set(
        this.desSkillSelectionList
          .filter((s: any) => s?.skillID != null)
          .map((s: any) => (typeof s.skillID === 'object' ? s.skillID?.skillID : s.skillID) ?? 0)
      );
      const desiredNames = new Set(
        this.desSkillSelectionList
          .filter((s: any) => {
            const id = typeof s.skillID === 'object' ? s.skillID?.skillID : s.skillID;
            return !id || id === 0;
          })
          .map((s: any) => (typeof s.skillID === 'object' ? s.skillID?.skillName : '')?.toString().trim().toLowerCase())
          .filter((n: string) => n)
      );
      skillsToMap = processedSkills.filter((s: any) => {
        const id = s.skillID;
        const name = (s.skillName || '').toString().trim().toLowerCase();
        if (id && id > 0 && desiredIds.has(id)) return false;
        if (name && desiredNames.has(name)) return false;
        return true;
      });
    }

    const skillRows = this.mapISkillsToSkillRows(skillsToMap);
    if (type === 'required') {
      this.reqSkillSelectionList = skillRows;
    } else {
      this.desSkillSelectionList = skillRows;
    }
    this.checkDuplicateSkills();
  }
  private mapLocationsToForm(locations: any[]): void {
    if (locations && locations.length > 0) {
      this.locations = [];
      this.companyLocations = [];
      this.jobPostLocations = [];
      locations.forEach((location) => {
        const newFormControlData: any = {
          country: new FormControl<number | null>(location.countryID || 0),
          state: new FormControl<number | null>(location.stateID || 0),
          city: new FormControl<number | null>(location.cityID || 0),
          streetAddress: new FormControl<string | null>(location.streetAddress || ''),
          zipCode: new FormControl<string | null>(location.zipCode || ''),
          countryOptions: this.masterData?.countries ?? [],
          stateOptions: this.masterData?.states ?? [],
          cityOptions: this.masterData?.cities ?? [],
        };
        this.locations.push(newFormControlData);
        this.companyLocations.push(location);
        this.jobPostLocations.push(location);
      });
    }
  }
  private mapQualificationsToForm(qualificationId: number, specializationId: number): void {
    if (qualificationId || specializationId) {
      this.qualifications = [];
      const newFormControlData: any = {
        qualification: new FormControl(qualificationId || null, Validators.required),
        specialization: new FormControl<number | null>(specializationId || null),
        qualificationOptions: this.masterData?.qualifications ?? [],
        specializationOptions: this.masterData?.specializations ?? [],
      };
      this.qualifications.push(newFormControlData);
    }
  }
  checkExistingData(data: any) {
    for (const e of this.companyLocations) {
      if (
        e.countryID == data.countryID &&
        e.stateID == data.stateID &&
        e.cityID == data.cityID &&
        e.streetAddress == data.streetAddress &&
        e.zipCode == data.zipCode
      ) {
        return true;
      }
    }
    return false;
  }
  ngAfterViewInit() {
    this.locationFormGroup.reset();
    if (this.jobPostInterviewFormGroup) {
      this.setDefaultRadio();
    }
  }
  public async addLocation(isFromAddMore = false) {
    if (this.isLocationValid()) return;
    let result: any = true;
    const data = {
      ...this.locationFormGroup.getRawValue(),
      ...{
        companyLocationID: 0,
        companyID: 0,
        isPrimary: !!this.companyLocations.length ? false : true,
      },
    };
    const index = this.companyLocations.findIndex(
      (e) =>
        e.countryID == data.countryID &&
        e.stateID == data.stateID &&
        e.cityID == data.cityID &&
        e.streetAddress == data.streetAddress &&
        e.zipCode == data.zipCode &&
        e.companyLocationID == data.companyLocationID &&
        e.companyID == data.companyID
    );
    if (this.checkExistingData(data)) {
      if (this.isEditing) {
        if (
          !(
            this.companyLocations[ index ]?.countryID ==
            this.companyLocations[ this.selectedDataIndexWhileEditing ]
              ?.countryID &&
            this.companyLocations[ index ]?.stateID ==
            this.companyLocations[ this.selectedDataIndexWhileEditing ]
              ?.stateID &&
            this.companyLocations[ index ]?.cityID ==
            this.companyLocations[ this.selectedDataIndexWhileEditing ]
              ?.cityID &&
            this.companyLocations[ index ]?.streetAddress ==
            this.companyLocations[ this.selectedDataIndexWhileEditing ]
              ?.streetAddress &&
            this.companyLocations[ index ]?.zipCode ==
            this.companyLocations[ this.selectedDataIndexWhileEditing ]
              ?.zipCode &&
            this.companyLocations[ index ]?.companyLocationID ==
            this.companyLocations[ this.selectedDataIndexWhileEditing ]
              ?.companyLocationID &&
            this.companyLocations[ index ]?.companyID ==
            this.companyLocations[ this.selectedDataIndexWhileEditing ]
              ?.companyID
          )
        ) {
          this.toastService.add({
            summary: 'Location',
            severity: 'error',
            detail: 'Location already exists.',
          });
          this.locationFormGroup.reset();
          this.locationSuggestionList = [];
          this.showSuggestionDropdown = false;
          this.currentSelectedLocation = null;
          return;
        }
      } else {
        this.toastService.add({
          summary: 'Location',
          severity: 'error',
          detail: 'Location already exists.',
        });
        this.locationSuggestionList = [];
        this.showSuggestionDropdown = false;
        this.currentSelectedLocation = null;
        this.locationFormGroup.reset();
        return;
      }
    }
    this.validLocation = 'true';
    if (!this.isEditing) {
      this.companyLocations.push(data);
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail: 'Location has been added successfully.',
      });
    } else {
      this.companyLocations[ this.selectedDataIndexWhileEditing ] = data;
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail: 'Location has been edited successfully.',
      });
    }
    this.locationFormGroup.reset();
    this.locationSuggestionList = [];
    this.showSuggestionDropdown = false;
    this.currentSelectedLocation = null;
    this.locationFormGroup.patchValue({ countryID: this.countryId });
  }
  countryId: number = 0;
  addQualification(): void {
    this.qualifications.push(
      this.jobPostService.getQualificationControls(
        this.masterData.qualifications
      )
    );
  }
  setSpecializations(index: number): void {
    const selectedQualification = this.qualifications[ index ].qualification.value;
    let qualificationID: number | string | null;
    if (selectedQualification === null || selectedQualification === undefined) {
      qualificationID = null;
    } else if (typeof selectedQualification === 'object' && 'qualificationID' in selectedQualification) {
      qualificationID = (selectedQualification as { qualificationID: number }).qualificationID;
    } else {
      qualificationID = selectedQualification;
    }
    this.qualifications[ index ].specializationOptions =
      this.masterData.specializations.filter(
        (f) => f.qualificationID === Number(qualificationID)
      );
  }
  ckeckSpecializations(index: any, control: FormControl, event: any) {
    let temp = this.qualifications.map((e: any) => {
      return {
        qID: e.qualification.value,
        sID: e.specialization.value
      }
    });
    let eventValue = event.value;
    const result = temp.some((item, index) =>
      temp.some((otherItem, otherIndex) =>
        index !== otherIndex && item.qID === otherItem.qID && item.sID === otherItem.sID && item.sID === eventValue
      )
    );
    if (result) {
      control.setValue(null);
      this.toastService.add({
        summary: 'Add specialization ',
        severity: 'error',
        detail: 'Specialization already added.',
      });
    }
  }
  private getExperience(skillType: string): number {
    if (skillType === 'required') {
      return Number(
        (this.jobPostFormGroup.controls.requiredExperience.value !== null
          ? this.jobPostFormGroup.controls.requiredExperience.value * 12
          : 0) +
        (this.jobPostFormGroup.controls.requiredExperienceMonths.value !== null
          ? this.jobPostFormGroup.controls.requiredExperienceMonths.value
          : 0)
      );
    } else {
      return Number(
        (this.jobPostFormGroup.controls.desiredExperience.value !== null
          ? this.jobPostFormGroup.controls.desiredExperience.value * 12
          : 0) +
        (this.jobPostFormGroup.controls.desiredExperienceMonths.value !== null
          ? this.jobPostFormGroup.controls.desiredExperienceMonths.value
          : 0)
      );
    }
  }
  requiredSkillError: string = '';
  desiredSkillError: string = '';
  addSkill(skillType: string): void {
    let skillID: number | null = 0;
    let experience = this.getExperience(skillType);
    const isRequiredSkillType = skillType === 'required';
    if (isRequiredSkillType) {
      skillID = Number(this.jobPostFormGroup.controls.requiredSkills.value);
    } else {
      skillID = Number(this.jobPostFormGroup.controls.desiredSkills.value);
    }
    this.requiredSkillError = '';
    this.desiredSkillError = '';
    const getOtherSkillId = (s: any) => (typeof s.skillID === 'object' ? s.skillID?.skillID : s.skillID) ?? null;
    const existsInOppositeList = isRequiredSkillType
      ? this.desSkillSelectionList.some((s) => getOtherSkillId(s) === skillID)
      : this.reqSkillSelectionList.some((s) => getOtherSkillId(s) === skillID);
    if (existsInOppositeList) {
      this.requiredSkillError = isRequiredSkillType ? 'Skill already added.' : '';
      this.desiredSkillError = isRequiredSkillType ? '' : 'Skill already added.';
      return;
    }
    if (!skillID || skillID === 0) {
      if (isRequiredSkillType) {
        this.showSkillRequiredError = true;
      } else {
        this.showSkillDesiredError = true;
      }
      return;
    }
    if (isRequiredSkillType) {
      this.showSkillRequiredError = false;
    } else {
      this.showSkillDesiredError = false;
    }
    const existingData = isRequiredSkillType
      ? this.reqSkillSelectionList.find((s) => s.skillID === skillID)
      : this.desSkillSelectionList.find((f) => f.skillID === skillID);
    if (existingData) {
      existingData.experience = experience;
    } else {
      const years = Math.floor((experience || 0) / 12);
      const months = (experience || 0) % 12;
      const newSkillRow: SkillRow = {
        skillID,
        years: { label: years.toString(), value: years },
        months: { label: months.toString(), value: months },
        experience,
      };
      const newIntSkill: IJobPostInterviewerSkills = {
        skillID,
        skillName: this.skillOptions.find((f: any) => f.skillID === Number(skillID))?.skillName || '',
        candRelExperience: experience,
        intRelExp: 0,
        isMandatory: isRequiredSkillType,
        isRequired: isRequiredSkillType,
      };
      if (isRequiredSkillType) {
        this.reqSkillSelectionList.push(newSkillRow);
        this.jobPostInterviewerSkillsData.push(newIntSkill);
        this.jobPostInterviewModel.forEach((x) =>
          x.interviewRoundSkills.push(newIntSkill)
        );
      } else {
        this.desSkillSelectionList.push(newSkillRow);
        this.jobPostInterviewerSkillsData.push(newIntSkill);
        this.jobPostInterviewModel.forEach((x) =>
          x.interviewRoundSkills.push(newIntSkill)
        );
      }
    }
    const newSkillFormGroup = new FormGroup({
      skillID: new FormControl(skillID),
      candRelExperience: new FormControl(experience),
      intRelExp: new FormControl(0),
      isMandatory: new FormControl(isRequiredSkillType)
    });
    this.interviewRoundFromArray.push(newSkillFormGroup);
    this.resetFormFields();
  }
  resetFormFields(): void {
    this.jobPostFormGroup.controls.requiredSkills.setValue(null);
    this.jobPostFormGroup.controls.requiredExperience.setValue(1);
    this.jobPostFormGroup.controls.requiredExperienceMonths.setValue(0);
    this.jobPostFormGroup.controls.desiredSkills.setValue(null);
    this.jobPostFormGroup.controls.desiredExperience.setValue(1);
    this.jobPostFormGroup.controls.desiredExperienceMonths.setValue(0);
  }
  updateInterviewRoundArray(data: any, isRequired: any) {
    let itemMatch = this.existingDataChecker(data, isRequired);
    if (itemMatch.matched) {
      this.updateInterviewArray(data, itemMatch.index);
    } else {
      this.addInterviewRoundArray(data, isRequired);
      this.addBotInterviewRoundArray(data, isRequired);
    }
  }
  updateInterviewArray(data: any, index: any) {
    if (this.interviewRoundFromArray.controls[ index ]) {
      this.interviewRoundFromArray.controls[ index ]
        .get('candRelExperience')
        ?.setValue(data.experience);
      this.jobInterviewRounds.forEach((x: any) => {
        if (x.interviewType == 1) {
          x.jobPostBotInterviewRoundSkillDetails.find((x: any) => x.skillID == data.skillID).candRelExperience = data.experience
        } else {
          x.interviewRoundSkills.find((x: any) => x.skillID == data.skillID).candRelExperience = data.experience
        }
      })
    } else {
    }
  }
  removeSkill(skill: SkillRow, type: string): void {
    if (type === 'required') {
      this.reqSkillSelectionList = this.reqSkillSelectionList.filter(s => s !== skill);
      if (this.reqSkillSelectionList.length === 0) this.addRequiredSkillRow();
    } else {
      this.desSkillSelectionList = this.desSkillSelectionList.filter(s => s !== skill);
      if (this.desSkillSelectionList.length === 0) this.addDesiredSkillRow();
    }
    this.checkDuplicateSkills();
    if (this.checkurl === 'clone-jobs' && skill && skill.skillID) {
      const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
      this.updateJobInterviewRondsForType2({ skillID: skillIdValue }, type);
    }
    this.redistributeQuestionsForAllRounds();
    if (this.checkurl === 'clone-jobs') {
      this.syncType1RoundsFromFormArray();
    }
  }
  updateJobInterviewRondsForType2(skill: any, type: any) {
    if (this.jobInterviewRounds.length >= 1) {
      for (let i = 0; i < this.jobInterviewRounds.length; i++) {
        let round = this.jobInterviewRounds[ i ];
        if (round.interviewType !== 1 && round.interviewRoundSkills) {
          for (let j = round.interviewRoundSkills.length - 1; j >= 0; j--) {
            let item = round.interviewRoundSkills[ j ];
            if (item.skillID === skill.skillID) {
              round.interviewRoundSkills.splice(j, 1);
              if (round.Mandatory && round.Mandatory.length > j) {
                round.Mandatory.splice(j, 1);
              }
              if (round.interviewerRelevantExperience && round.interviewerRelevantExperience.length > j) {
                round.interviewerRelevantExperience.splice(j, 1);
              }
              if (round.skills) {
                const skillIndex = round.skills.indexOf(skill.skillID);
                if (skillIndex !== -1) {
                  round.skills.splice(skillIndex, 1);
                }
              }
            }
          }
        }
      }
    }
  }
  syncType1RoundsFromFormArray() {
    this.jobInterviewRounds.forEach((round: any) => {
      if (round.interviewType === 1) {
        if (!round.jobPostBotInterviewRoundSkillDetails) {
          round.jobPostBotInterviewRoundSkillDetails = [];
        }
        const formArraySkillIds = this.botInterviewRoundFromArray.controls.map(control =>
          control.get('skillID')?.value
        );
        round.jobPostBotInterviewRoundSkillDetails = round.jobPostBotInterviewRoundSkillDetails.filter((item: any) =>
          formArraySkillIds.includes(item.skillID)
        );
        this.botInterviewRoundFromArray.controls.forEach((control: any) => {
          if (control instanceof FormGroup) {
            const skillID = control.get('skillID')?.value;
            const existingSkill = round.jobPostBotInterviewRoundSkillDetails.find((item: any) => item.skillID === skillID);
            const formValue = control.value;
            if (existingSkill) {
              Object.assign(existingSkill, {
                skillID: formValue.skillID,
                skillName: formValue.skillName,
                candRelExperience: formValue.candRelExperience || formValue.experience || 0,
                isRequired: formValue.isRequired,
                beginner: formValue.beginner,
                intermediate: formValue.intermediate,
                expert: formValue.expert,
                passPercentage: formValue.passPercentage,
                beginnerWeightage: formValue.beginnerWeightage,
                intermediateWeightage: formValue.intermediateWeightage,
                expertWeightage: formValue.expertWeightage,
                beginnerTimeDuration: formValue.beginnerTimeDuration,
                intermediateTimeDuration: formValue.intermediateTimeDuration,
                expertTimeDuration: formValue.expertTimeDuration
              });
            } else {
              round.jobPostBotInterviewRoundSkillDetails.push({
                skillID: formValue.skillID,
                skillName: formValue.skillName,
                candRelExperience: formValue.candRelExperience || formValue.experience || 0,
                isRequired: formValue.isRequired,
                beginner: formValue.beginner || 0,
                intermediate: formValue.intermediate || 0,
                expert: formValue.expert || 0,
                passPercentage: formValue.passPercentage || 50,
                beginnerWeightage: formValue.beginnerWeightage,
                intermediateWeightage: formValue.intermediateWeightage,
                expertWeightage: formValue.expertWeightage,
                beginnerTimeDuration: formValue.beginnerTimeDuration,
                intermediateTimeDuration: formValue.intermediateTimeDuration,
                expertTimeDuration: formValue.expertTimeDuration
              });
            }
            if (!round.skills) {
              round.skills = [];
            }
            if (!round.skills.includes(skillID)) {
              round.skills.push(skillID);
            }
          }
        });
        if (round.skills) {
          round.skills = round.skills.filter((skillId: any) => formArraySkillIds.includes(skillId));
        }
      }
    });
  }
  addSkillToExistingRoundsForType2(skill: any, isRequired: boolean) {
    if (this.checkurl !== 'clone-jobs' || !skill || !skill.skillID) {
      return;
    }
    const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
    const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
    let experienceValue = 0;
    if (typeof skill.experience === 'number') {
      experienceValue = skill.experience;
    } else if (skill.years && skill.months) {
      experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
    }
    if (this.jobInterviewRounds.length >= 1) {
      for (let i = 0; i < this.jobInterviewRounds.length; i++) {
        let round = this.jobInterviewRounds[ i ];
        if (round.interviewType !== 1) {
          if (!round.interviewRoundSkills) {
            round.interviewRoundSkills = [];
          }
          const existingSkill = round.interviewRoundSkills.find((item: any) => item.skillID === skillIdValue);
          if (!existingSkill) {
          const overallExperience = round.interviewerExperence || 0;
          const candidateYears = Math.round((experienceValue || 0) / 12);
          const defaultInterviewerExp = (candidateYears ? (candidateYears + 3) : overallExperience || 4);
            const newInterviewSkill = {
              skillID: skillIdValue,
              skillName: skillNameValue,
              candRelExperience: experienceValue,
            intRelExp: defaultInterviewerExp,
              isMandatory: isRequired,
            interviewerRelativeExperience: this.applyMonthsToYearAndMonths(defaultInterviewerExp * 12),
              candidateRelativeExperience: this.applyMonthsToYearAndMonths(experienceValue)
            };
            round.interviewRoundSkills.push(newInterviewSkill);
            if (!round.Mandatory) {
              round.Mandatory = [];
            }
            round.Mandatory.push(isRequired);
            if (!round.interviewerRelevantExperience) {
              round.interviewerRelevantExperience = [];
            }
          round.interviewerRelevantExperience.push(this.applyMonthsToYearAndMonths(defaultInterviewerExp * 12));
            if (!round.skills) {
              round.skills = [];
            }
            if (!round.skills.includes(skillIdValue)) {
              round.skills.push(skillIdValue);
            }
          }
        }
      }
    }
  }
  updateSkillExperienceInRounds(skill: any, isRequired: boolean) {
    if (this.checkurl !== 'clone-jobs' || !skill || !skill.skillID) {
      return;
    }
    const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
    let experienceValue = 0;
    if (typeof skill.experience === 'number') {
      experienceValue = skill.experience;
    } else if (skill.years && skill.months) {
      experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
    }
    if (this.jobInterviewRounds.length >= 1) {
      for (let i = 0; i < this.jobInterviewRounds.length; i++) {
        let round = this.jobInterviewRounds[ i ];
        if (round.interviewType === 1 && round.jobPostBotInterviewRoundSkillDetails) {
          const botSkill = round.jobPostBotInterviewRoundSkillDetails.find((item: any) => item.skillID === skillIdValue);
          if (botSkill) {
            botSkill.candRelExperience = experienceValue;
          }
        }
        if (round.interviewType !== 1 && round.interviewRoundSkills) {
          const interviewSkill = round.interviewRoundSkills.find((item: any) => item.skillID === skillIdValue);
          if (interviewSkill) {
            interviewSkill.candRelExperience = experienceValue;
            interviewSkill.candidateRelativeExperience = this.applyMonthsToYearAndMonths(experienceValue);
          }
        }
      }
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
  applyMonthsToYearAndMonths(year: number): string {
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
    return result || '';
  }
  setValidators(): void {
    const dynamicAndOptionalControls = [
      'jobTitle',
      'jobType',
      'payScalePeriod',
      'industry',
      'workPlace',
      'pointOfContact',
      'departmentID',
      'jobDescription',
      'expiryDate'
    ];
    dynamicAndOptionalControls.forEach((key) => {
      this.jobPostFormGroup.controls[
        key as keyof IJobPostFormGroup
      ].setValidators([ Validators.required ]);
    });
    this.jobPostFormGroup.controls.requirement.setValidators([
      (control: AbstractControl) => {
        const value = control.value;
        if (value == null || value === '' || isNaN(value) || +value < 1 || !/^[1-9][0-9]*$/.test(value.toString())) {
          return { required: true };
        }
        return null;
      }
    ]);
  }
  checkZero(ev: number) {
    if (ev === 0) {
      this.jobPostFormGroup.patchValue({ requirement: 1 });
    }
  }
  isValidFormData(): boolean {
    if (this.activeTab === 2) {
      return this.jobInterviewRounds && this.jobInterviewRounds.length > 0;
    }
    let isValid = true;
    if (!this.isRemoteMode) {
      if (!this.locationFormGroup.controls.countryID.value || !this.locationFormGroup.controls.cityID.value) {
        return false;
      }
    }
    if (
      this.qualifications.length === 0 ||
      this.qualifications.some(
        (qualification) =>
          !qualification.qualification.value || qualification.qualification.value === null
      )
    ) {
      return false;
    }
    const validRequiredSkills = this.reqSkillSelectionList.filter(
      (skill) => {
        if (skill.skillID === null || skill.skillID === undefined) return false;
        if (typeof skill.skillID === 'object') {
          return skill.skillID.skillID !== null && skill.skillID.skillID !== undefined;
        }
        return true;
      }
    );
    const validDesiredSkills = this.desSkillSelectionList.filter(
      (skill) => {
        if (skill.skillID === null || skill.skillID === undefined) return false;
        if (typeof skill.skillID === 'object') {
          return skill.skillID.skillID !== null && skill.skillID.skillID !== undefined;
        }
        return true;
      }
    );
    if (validRequiredSkills.length === 0 || validDesiredSkills.length === 0) {
      return false;
    }
    const compensationMinValue = this.jobPostFormGroup.value.compensationMin;
    const compensationMaxValue = this.jobPostFormGroup.value.compensationMax;
    const hasValidCompensation = compensationMinValue !== null &&
      compensationMinValue !== undefined &&
      compensationMaxValue !== null &&
      compensationMaxValue !== undefined &&
      compensationMaxValue >= compensationMinValue;
    if (
      !this.jobInterviewRounds?.length ||
      !this.jobPostFormGroup.value.jobType ||
      !this.jobPostFormGroup.value.jobTitle ||
      !this.jobPostFormGroup.value.industry ||
      !this.jobPostFormGroup.value.payScalePeriod ||
      !this.jobPostFormGroup.value.workPlace ||
      !this.jobPostFormGroup.value.departmentID ||
      !this.jobPostFormGroup.value.expiryDate ||
      !this.jobPostFormGroup.value.requirement ||
      !this.jobPostFormGroup.value.jobDescription ||
      !this.jobPostFormGroup.value.currency ||
      !hasValidCompensation
    ) {
      return false;
    }
    return isValid;
  }
  checkDuplicateQualificationAndSpecialization(data: any[]): boolean {
    const seenCombinations = new Set();
    for (let item of data) {
      const combo = `${item.specialization.value}-${item.qualification.value}`;
      if (seenCombinations.has(combo)) {
        return true;
      }
      seenCombinations.add(combo);
    }
    return false;
  }
  isSkillMissing(reqSkills: any, jobInterviewRounds: any) {
    return reqSkills.some((reqSkill: any) => {
      const roundSkill = jobInterviewRounds.find(
        (round: any) => round.skillID === reqSkill.skillID && "intRelExp" in round
      );
      return !roundSkill;
    });
  }
  save(): void {
    if (this.checkDuplicateQualificationAndSpecialization(this.qualifications)) {
      this.toastService.add({
        summary: 'Create JobPost',
        severity: 'error',
        detail: 'Duplicate qualifications detected!',
      });
      return;
    }
    if (this.isValidFormData()) {
      this.isDraftJob = false;
      const draft = this.isDraftJob;
      this.jobPostFormGroup.get('isDraftJob')?.setValue(draft);
      this.jobPostFormGroup.get('status')?.setValue('ACTIVE');
      this.jobPostFormGroup.get('interviewRound')?.setValue(this.countRound);
      this.jobPostFormGroup.patchValue({
        aboutCompany: this.aboutCompanyy,
      });
      this.fixInterviewRoundValues();
      const params = {
        formGroup: this.jobPostFormGroup,
        jobPostLocations: this.jobPostLocations,
        locations: this.jobPostLocations,
        qualifications: this.mapQualificationsForPayload(this.qualifications),
        reqSkillSelectionList: this.mapSkillRowsToISkills(this.reqSkillSelectionList, this.skillOptions),
        desSkillSelectionList: this.mapSkillRowsToISkills(this.desSkillSelectionList, this.skillOptions),
        jobPostInterviewDetails: this.jobInterviewRounds,
      } as ICreateJobPostParams;
      const CompanyID = this.companyyID;
      let missingSkills = false;
      for (const x of params.jobPostInterviewDetails) {
        if (x.interviewType === 1) {
          this.refreshAllBotInterviewPassPercentages();
          if (!x.jobPostBotInterviewRoundSkillDetails || !Array.isArray(x.jobPostBotInterviewRoundSkillDetails)) {
            this.toastService.add({
              summary: 'Create Job',
              severity: 'error',
              detail: 'Bot interview round skill details are missing or invalid!',
            });
            return;
          }
          const roundData = x as any;
          const botQuestionMode = (roundData.botQuestionMode || '').toString().toLowerCase();
          const hasSkillQuestions = x.jobPostBotInterviewRoundSkillDetails.some((skill: any) =>
            (Number(skill.beginner) || 0) + (Number(skill.intermediate) || 0) + (Number(skill.expert) || 0) > 0
          );
          const hasRoundQuestionCount = (Number(roundData.totalQuestions) || Number(roundData.botInterviewTotalQuestion) || 0) > 0;
          const isAutomaticBotMode = botQuestionMode === 'automatic' || (!hasSkillQuestions && hasRoundQuestionCount);
          if (!isAutomaticBotMode) {
            const skillsWithoutQuestions = x.jobPostBotInterviewRoundSkillDetails.filter((skill: any) => {
              if (skill.skillName === 'Problem Solving' && !skill.checked) {
                return false;
              }
              const beginnerQuestions = Number(skill.beginner) || 0;
              const intermediateQuestions = Number(skill.intermediate) || 0;
              const expertQuestions = Number(skill.expert) || 0;
              const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
              return totalQuestions === 0;
            });
            if (skillsWithoutQuestions.length > 0) {
              const skillNames = skillsWithoutQuestions.map((skill: any) => skill.skillName || 'Unknown Skill').join(', ');
              this.toastService.add({
                summary: 'Create Job',
                severity: 'error',
                detail: `The following skills must have at least one question assigned: ${skillNames}`,
              });
              return;
            }
            const skillsWithoutPassPercentage = x.jobPostBotInterviewRoundSkillDetails.filter((skill: any) => {
              if (skill.skillName === 'Problem Solving' && !skill.checked) {
                return false;
              }
              const beginnerQuestions = Number(skill.beginner) || 0;
              const intermediateQuestions = Number(skill.intermediate) || 0;
              const expertQuestions = Number(skill.expert) || 0;
              const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
              const passPercentage = Number(skill.passPercentage) || 0;
              return totalQuestions > 0 && passPercentage === 0;
            });
            if (skillsWithoutPassPercentage.length > 0) {
              const skillNames = skillsWithoutPassPercentage.map((skill: any) => skill.skillName || 'Unknown Skill').join(', ');
              this.toastService.add({
                summary: 'Create Job',
                severity: 'error',
                detail: `The following skills must have a pass percentage set: ${skillNames}`,
              });
              return;
            }
          }
          const hasAllSkills = params.reqSkillSelectionList.every((skill: any) =>
            x.jobPostBotInterviewRoundSkillDetails.some((item: any) => item.skillID === skill.skillID)
          );
          if (!hasAllSkills) {
            this.toastService.add({
              summary: 'Create Job',
              severity: 'error',
              detail: 'Required skill data missing in interview rounds!',
            });
            return;
          }
        } else if ((x.interviewType == 2 && x.interviewingType == "Technical") || x.interviewType == 4) {
          if (!x.interviewRoundSkills) {
            this.toastService.add({
              summary: 'Create Job',
              severity: 'error',
              detail: 'Interview round skills are missing!',
            });
            return;
          }
          if (this.isSkillMissing(params.reqSkillSelectionList, x.interviewRoundSkills)) {
            this.toastService.add({
              summary: 'Create Job',
              severity: 'error',
              detail: 'Required skill data missing in interview rounds!',
            });
            return;
          }
        }
      }
      this.loadingService.showLoading();
      this.jobPostService
        .getCreateJobPostPayload(params, CompanyID)
        .pipe(
          switchMap((payload: IJobPost) => {
            return this.jobPostService.createJobPost(payload);
          }),
          map((response) => {
            if (response.statusCode === 200) {
              setTimeout(() => {
                this.toastService.add({
                  summary: 'Create Job',
                  severity: 'success',
                  detail: 'Job created successfully.',
                });
              });
              this.loadingService.hideLoading();
            } else {
              setTimeout(() => {
                this.toastService.add({
                  summary: 'Create Job',
                  severity: 'error',
                  detail: 'Job creation failed.',
                });
              });
              this.loadingService.hideLoading();
            }
            return response.statusCode === 200;
          })
        )
        .subscribe({
          next: (response: boolean) => {
            if (response) this.router.navigate([ '../company/jobs' ]);
          },
          error: (error) => {
            let errorMessage = '';
            if (error?.error?.message) {
              errorMessage = error.error.message;
            } else if (typeof error === 'string') {
              errorMessage = error;
            } else if (error?.message) {
              errorMessage = error.message;
            } else {
              errorMessage = sessionStorage.getItem('errorMassage') || 'Job creation failed. Please try again.';
            }
            this.jobPostService?.checkCreditSufficient(this.loginData.companyCode, 'CREATEJOB').subscribe({
              next: (res: any) => {
                if (res.data) {
                } else {
                  this.isSufficientCreditJobModal = true;
                  return;
                }
              }, error: (err: Error) => {
              }
            });
            if (!this.isSufficientCreditJobModal) {
              setTimeout(() => {
                this.toastService.add({
                  severity: 'error',
                  detail: errorMessage,
                  summary: 'Create job post',
                  life: 3000,
                });
              });
            }
            this.loadingService.hideLoading();
          },
        });
    }
  }
  saveDraft(): void {
    try {
      this.isDraftJob = true;
      const draft = this.isDraftJob;
      this.jobPostFormGroup.get('isDraftJob')?.setValue(draft);
      this.jobPostFormGroup.get('status')?.setValue('Drafted');
      this.jobPostFormGroup.get('interviewRound')?.setValue(this.countRound);
      this.jobPostFormGroup.patchValue({
        aboutCompany: this.aboutCompanyy,
      });
      this.fixInterviewRoundValues();
      const qualifications = this.qualifications || [];
      const reqSkillSelectionList = this.reqSkillSelectionList || [];
      const desSkillSelectionList = this.desSkillSelectionList || [];
      const jobPostLocations = this.jobPostLocations || [];
      const skillOptions = this.skillOptions || [];
      const jobInterviewRounds = this.jobInterviewRounds || [];
      const mappedQualifications = this.mapQualificationsForPayload(qualifications);
      const mappedReqSkills = this.mapSkillRowsToISkills(reqSkillSelectionList, skillOptions);
      const mappedDesSkills = this.mapSkillRowsToISkills(desSkillSelectionList, skillOptions);
      const params = {
        formGroup: this.jobPostFormGroup,
        locations: jobPostLocations,
        qualifications: mappedQualifications,
        reqSkillSelectionList: mappedReqSkills,
        desSkillSelectionList: mappedDesSkills,
        jobPostInterviewDetails: jobInterviewRounds,
      } as ICreateJobPostParams;
      const CompanyID = this.companyyID;
      this.loadingService.showLoading();
      try {
        this.jobPostService
          .getCreateJobPostPayload(params, CompanyID)
          .pipe(
            switchMap((payload: IJobPost) => {
              return this.jobPostService.createJobPost(payload);
            }),
            map((response) => {
              if (response.statusCode === 200) {
                setTimeout(() => {
                  this.toastService.add({
                    summary: 'JobPost in draft',
                    severity: 'success',
                    detail: 'Job saved as draft..',
                  });
                });
                this.loadingService.hideLoading();
              } else {
                setTimeout(() => {
                  this.toastService.add({
                    summary: 'JobPost in draft',
                    severity: 'error',
                    detail: 'Job failed to save..',
                  });
                });
                this.loadingService.hideLoading();
              }
              return response.statusCode === 200;
            })
          )
          .subscribe({
            next: (response: boolean) => {
              if (response) this.router.navigate([ '/company/jobs' ]);
            },
            error: (error) => {
              setTimeout(() => {
                this.toastService.add({
                  severity: 'error',
                  summary: 'Create JobPost',
                  detail: error?.message || 'Unknown error occurred',
                  life: 3000,
                });
              });
              this.loadingService.hideLoading();
            },
          });
      } catch (error) {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Save Draft Error',
          detail: 'Error setting up service call: ' + ((error as any)?.message || 'Unknown error'),
          life: 3000,
        });
      }
    } catch (error: any) {
      this.toastService.add({
        severity: 'error',
        summary: 'Save Draft Error',
        detail: 'Error preparing draft data: ' + (error?.message || 'Unknown error'),
        life: 3000,
      });
      return;
    }
  }
  fixInterviewRoundValues(): void {
    if (!this.jobInterviewRounds || !Array.isArray(this.jobInterviewRounds)) {
      return;
    }
    this.jobInterviewRounds.forEach((round: any, index: number) => {
      if (round && round.interviewType === 4) {
        round.interviewingType = 'Technical';
        round.isCodeTest = true;
      } else if (round && round.interviewType === 2) {
        if (!round.interviewingType || round.interviewingType === 'undefined') {
          round.interviewingType = 'Technical';
        }
        if (round.isCodeTest === undefined || round.isCodeTest === null) {
          round.isCodeTest = false;
        }
      }
      if (round.interviewType === 1 && (round.isFacialTracking === undefined || round.isFacialTracking === null)) {
        round.isFacialTracking = false;
      }
      if (round.interviewType === 1 && round.botAutoLevel && this.botInterviewRoundFromArray) {
        const totalQuestions = round.totalQuestions || round.botInterviewTotalQuestion || 20;
        this.updateRoundDataWithNewQuestionDistribution(index, round.botAutoLevel, totalQuestions);
      }
      if (round.interviewType === 1 && round.jobPostBotInterviewRoundSkillDetails) {
        round.jobPostBotInterviewRoundSkillDetails.forEach((skill: any) => {
          if (skill.skillName === 'Problem Solving') {
            const beginnerQuestions = Number(skill.beginner) || 0;
            const intermediateQuestions = Number(skill.intermediate) || 0;
            const expertQuestions = Number(skill.expert) || 0;
            const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
            const hasQuestions = totalQuestions > 0;
            skill.checked = hasQuestions;
          }
        });
      }
      if (round.internalInterviewerIds !== undefined && round.internalInterviewerIds !== null) {
        if (Array.isArray(round.internalInterviewerIds)) {
          round.internalInterviewerIds = round.internalInterviewerIds.map((id: any) => {
            if (typeof id === 'object' && id !== null && id.userID !== undefined) {
              return id.userID;
            }
            return typeof id === 'number' ? id : (typeof id === 'string' ? parseInt(id, 10) : id);
          }).filter((id: any) => !isNaN(id) && id !== null && id !== undefined);
        } else if (typeof round.internalInterviewerIds === 'object' && round.internalInterviewerIds !== null) {
          const userId = round.internalInterviewerIds.userID;
          if (userId !== undefined && userId !== null) {
            round.internalInterviewerIds = [ userId ];
          } else {
            round.internalInterviewerIds = [];
          }
        } else {
          const userId = typeof round.internalInterviewerIds === 'number'
            ? round.internalInterviewerIds
            : (typeof round.internalInterviewerIds === 'string' ? parseInt(round.internalInterviewerIds, 10) : null);
          round.internalInterviewerIds = userId !== null && !isNaN(userId) ? [ userId ] : [];
        }
      } else {
        round.internalInterviewerIds = [];
      }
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
  }
  onCancel() {
    this.router.navigate([ 'company', 'jobs' ]);
  }
  public closePopup() {
    this.interviewModelDisplay = false;
    this.locationDisplay = false;
    this.locationFormGroup.reset();
    if (this.isEditing) {
      this.isEditing = false;
      this.selectedDataIndexWhileEditing = 0;
    }
    this.isCodingTestEnabled = false;
    this.IsVerifiedExternalInterviewer = false;
    this.botInterviewRoundFromArray.clear();
  }
  updateRate(particularFormGroup?: FormGroup) {
    if (this.interviewerRateResp.data < 1) {
      this.resetRateData();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    }
  }
  cancel(particularFormGroup?: FormGroup) {
    this.interviewModelDisplay = false;
    this.isEditing = false;
    this.selectedDataIndexWhileEditing = 0;
    this.jobPostInterviewFormGroup.get('interviewType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewingType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    this.jobPostInterviewFormGroup.get('maxCandidatesAccept')?.reset();
    this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
    this.jobPostInterviewFormGroup.get('difficultyLevels')?.reset();
    this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.reset();
    this.jobPostInterviewFormGroup.get('isFacialTracking')?.reset();
    this.ExternalInterviewer = false;
    this.IsVerifiedExternalInterviewer = false;
    this.isAutomatic = this.isAutomaticOriginalState;
    this.byPassSkillSet = false;
    this.isCodingTestEnabled = false;
    this.isFacialTracking = false;
    this.botQuestionMode = 'automatic';
    this.autoLevel = null;
    this.botAutoLevel = null;
    this.relatedSkillMode = 'manual';
    this.jobPostInterviewFormGroup.patchValue({
      isAutomatic: this.isAutomatic,
    });
    this.setDefaultRadio();
    this.interviewRoundFromArray.clear();
    this.botInterviewRoundFromArray.clear();
    this.botInterview = {
      beginnerWeightage: 1,
      intermediateWeightage: 2,
      expertWeightage: 3,
      beginnerTimeDuration: 30,
      intermediateTimeDuration: 60,
      expertTimeDuration: 90,
    };
    if (!this.isEditing) {
      let defaultSkills = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');
      defaultSkills.forEach((e: any) => {
        const hasExistingValues = e?.beginner > 0 || e?.intermediate > 0 || e?.expert > 0 || e?.passPercentage > 0;
        const problemSolvingData = { ...e, checked: hasExistingValues };
        this.addBotInterviewRoundArray(problemSolvingData, false);
      });
      this.desSkillSelectionList.forEach((e: any) => {
        const skillIdValue = typeof e.skillID === 'object' ? e.skillID.skillID : e.skillID;
        const skillNameValue = e.skillName || (typeof e.skillID === 'object' ? e.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
        let experienceValue = 0;
        if (typeof e.experience === 'number') {
          experienceValue = e.experience;
        } else if (e.years && e.months) {
          experienceValue = (e.years.value || 0) * 12 + (e.months.value || 0);
        }
        this.addBotInterviewRoundArray({ ...e, skillID: skillIdValue, skillName: skillNameValue, experience: experienceValue }, false);
      });
      this.reqSkillSelectionList.forEach((e: any) => {
        const skillIdValue = typeof e.skillID === 'object' ? e.skillID.skillID : e.skillID;
        const skillNameValue = e.skillName || (typeof e.skillID === 'object' ? e.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
        let experienceValue = 0;
        if (typeof e.experience === 'number') {
          experienceValue = e.experience;
        } else if (e.years && e.months) {
          experienceValue = (e.years.value || 0) * 12 + (e.months.value || 0);
        }
        this.addBotInterviewRoundArray({ ...e, skillID: skillIdValue, skillName: skillNameValue, experience: experienceValue }, true);
      });
    }
  }
  resetControl(index: any) {
    const control = this.botInterviewRoundFromArray.controls[ index ];
    const skillName = control?.get('skillName')?.value?.toLowerCase();
    if (skillName?.includes('problem solving')) {
      control?.get('beginner')?.setValue('');
      control?.get('intermediate')?.setValue('');
      control?.get('expert')?.setValue('');
      control?.get('passPercentage')?.setValue('');
    } else {
      control?.get('beginner')?.setValue(null);
      control?.get('intermediate')?.setValue(null);
      control?.get('expert')?.setValue(null);
      control?.get('passPercentage')?.setValue(null);
    }
  }
  deleteLocation(index: number): void {
    if (this.locations.length > 0) {
      this.locations.splice(index, 1);
    }
  }
  deleteQualification(index: number): void {
    this.qualifications.splice(index, 1);
  }
  closeModal() {
    if (this.isLocationValid()) return;
    let result: any = null;
    this.validLocation = 'true';
    this.addLocation();
    this.locationDisplay = false;
  }
  isLocationValid() {
    this.locationFormGroup.get('countryID')?.markAsTouched();
    this.locationFormGroup.get('streetAddress')?.markAsTouched();
    this.locationFormGroup.get('cityID')?.markAsTouched();
    this.locationFormGroup.get('stateID')?.markAsTouched();
    this.locationFormGroup.get('zipCode')?.markAsTouched();
    if (
      this.locationFormGroup.invalid ||
      this.locationFormGroup.get('countryID')?.value === null ||
      this.locationFormGroup.get('cityID')?.value === null ||
      this.locationFormGroup.get('stateID')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === null
    ) {
      return true;
    }
    return false;
  }
  getMandatorySkills(skills: any, mandatory: any, exp: any, interviewType: any) {
    this.store.select(selectMasterData).subscribe((data) => {
      this.masterData = data;
    });
    if (interviewType == 1) {
      return '';
    }
    let temp: any[] = [];
    skills.forEach((skill: any, index: number) => {
      if (
        mandatory[ index ] &&
        exp[ index ] != 'null yrs' &&
        exp[ index ] != 'undefined yrs'
      ) {
        let skillName =
          this.skillOptions.find((c: any) => c.skillID === skills[ index ])
            ?.skillName ?? '';
        let experienceWithYrAndMonth;
        if (interviewType == 2) {
          experienceWithYrAndMonth = this.applyMonthsToYearAndMonths(exp[ index ] * 12)
        } else {
          experienceWithYrAndMonth = this.applyMonthsToYearAndMonths(exp[ index ] * 12)
        }
        temp.push(` ${skillName}(${experienceWithYrAndMonth})`);
      }
    });
    return temp.toString();
  }
  checkskill(skillArray: any) {
    if (this.jobPostInterviewFormGroup.get('interviewType')?.value == 1) {
      if (this.botInterviewRoundFromArray.value.find((x: any) => (x.beginner > 0 && (this.botInterview.beginnerWeightage <= 0 || this.botInterview.beginnerTimeDuration <= 0)) || (x.intermediate > 0 && (this.botInterview.intermediateWeightage <= 0 || this.botInterview.intermediateTimeDuration <= 0)) || (x.expert > 0 && (this.botInterview.expertWeightage <= 0 || this.botInterview.expertTimeDuration <= 0)))) {
        return true
      }
      return this.botInterviewRoundFromArray.value.some((skill: any) => {
        if (skill.checked && skill.isRequired) {
          if ((skill.beginner == 0 || skill.beginner == null) && (skill.intermediate == 0 || skill.intermediate == null) && (skill.expert == 0 || skill.expert == null) && (skill.passPercentage == 0 || skill.passPercentage == null)) {
            return true
          } else if ((skill.beginner > 0 || skill.beginner != null || skill.intermediate > 0 || skill.intermediate != null || skill.expert > 0 || skill.expert != null) && (skill.passPercentage == 0 || skill.passPercentage == null)) {
            return true
          } else if ((skill.passPercentage > 0 || skill.passPercentage != null) && ((skill.beginner == 0 || skill.beginner == null) && (skill.intermediate == 0 || skill.intermediate == null) && (skill.expert == 0 || skill.expert == null) && (skill.passPercentage == 0 || skill.passPercentage == null))) {
            return true;
          } else return false
        }
        if (skill.checked) {
          if (skill.skillName == 'Problem Solving') {
            const totalQuestions = (Number(skill.beginner) || 0) + (Number(skill.intermediate) || 0) + (Number(skill.expert) || 0);
            if (totalQuestions === 0) {
              return true;
            }
          }
          if ((skill.passPercentage > 0 || skill.passPercentage != null) && ((skill.beginner == 0 || skill.beginner == null) && (skill.intermediate == 0 || skill.intermediate == null) && (skill.expert == 0 || skill.expert == null) && (skill.passPercentage == 0 || skill.passPercentage == null))) {
            return true
          } else if ((skill.beginner > 0 || skill.beginner != null || skill.intermediate > 0 || skill.intermediate != null || skill.expert > 0 || skill.expert != null) && (skill.passPercentage == 0 || skill.passPercentage == null)) {
            return true
          }
        }
        return false;
      });
    } else if (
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
    } else {
      if (this.jobPostInterviewFormGroup.invalid) {
        if (this.jobPostInterviewFormGroup.get('interviewType')?.value === 4) {
          Object.keys(this.jobPostInterviewFormGroup.controls).forEach(key => {
            const control = this.jobPostInterviewFormGroup.get(key);
            if (control?.errors) {
            }
          });
        }
        return true;
      } else if (
        this.jobPostInterviewFormGroup.valid &&
        (this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Technical' ||
          this.jobPostInterviewFormGroup.get('interviewType')?.value === 4)
      ) {
        if (skillArray && skillArray.length > 0) {
          if (skillArray.find((skill: any) => !skill.intRelExp)) {
            return true;
          } else {
            return false;
          }
        } else {
          return true;
        }
      } else {
        return false;
      }
    }
  }
  validateBotInterviewSkills(): { isValid: boolean; errors: string[]; invalidSkills: any[] } {
    const errors: string[] = [];
    const invalidSkills: any[] = [];
    if (!this.botInterviewRoundFromArray || this.botInterviewRoundFromArray.length === 0) {
      return { isValid: false, errors: [ 'No skills found in bot interview round' ], invalidSkills: [] };
    }
    this.botInterviewRoundFromArray.controls.forEach((control: any, index: number) => {
      if (control instanceof FormGroup) {
        const skill = control.value;
        const skillName = skill.skillName || `Skill ${index + 1}`;
        if (skill.skillName === 'Problem Solving' && !skill.checked) {
          return;
        }
        const beginnerQuestions = Number(skill.beginner) || 0;
        const intermediateQuestions = Number(skill.intermediate) || 0;
        const expertQuestions = Number(skill.expert) || 0;
        const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
        if (totalQuestions === 0) {
          if (skill.skillName === 'Problem Solving') {
            control.get('passPercentage')?.setValue('');
          } else {
            control.get('passPercentage')?.setValue(0);
          }
        }
        const passPercentage = Number(skill.passPercentage) || 0;
        if (totalQuestions > 0 && passPercentage === 0) {
          errors.push(`${skillName} must have a pass percentage set when questions are assigned`);
          invalidSkills.push({ index, skillName, control });
        }
      }
    });
    return {
      isValid: errors.length === 0,
      errors,
      invalidSkills
    };
  }
  onChangeInterviewRound(event: any) {
    if (this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Non-Technical') {
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.updateValueAndValidity();
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.addValidators([ Validators.maxLength(5) ])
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
        this.interviewRoundFromArray.controls[ index ]
          .get('intRelExp')
          ?.setValue(null);
      });
    } else {
      this.resetInterviewRoundArray();
    }
  }
  editable = false;
  addlocationmodal() {
    this.locationDisplay = true;
    this.filter = true;
    this.editable = true;
    this.onCountryChange();
    this.states = []
  }
  states: any = [];
  cities: any = [];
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
    this.loadingService.showLoading();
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
      let countryListTemp: any = this.countries;
      let selectedCountry: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('country')) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCountry.length > 0) {
            this.locationFormGroup
              .get('countryID')
              ?.setValue(selectedCountry[ 0 ]?.countryID);
            this.setStates(selectedCountry[ 0 ]?.countryID);
          }
        }
      });
      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountry[ 0 ]?.countryID;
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
              ?.setValue(selectedState[ 0 ].stateID);
            this.setCities(selectedState[ 0 ].stateID);
          }
        }
      });
      let cityList: any = this.masterData?.cities?.filter((dat: any) => {
        return dat?.stateID == selectedState[ 0 ]?.stateID;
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
              ?.setValue(selectedCity[ 0 ].cityID);
            break;
          }
        }
      }
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('postal_code')) {
          this.locationFormGroup.get('zipCode')?.setValue(e?.long_name);
        }
      });
    } catch {
    } finally {
      this.loadingService.hideLoading()
    }
  }
  async serachLocations(data: any) {
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data?.replace(/,/g, '%2c')?.replace(/ /g, '%20')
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
  removeLocation(location: ILocation): void {
    const index = this.companyLocations.indexOf(location);
    if (index > -1) {
      this.companyLocations.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Location',
      severity: 'success',
      detail: 'Location has been removed successfully.',
    });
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
    let countyName: any = this.countries.filter((e: any) => {
      return e.countryID == this.locationFormGroup.get('countryID')?.value;
    });
    let stateName: any = this.masterData?.states?.filter((e: any) => {
      return e.stateID == this.locationFormGroup.get('stateID')?.value;
    });
    const Address = `${this.locationFormGroup.get('streetAddress')?.value},${this.locationFormGroup.get('zipCode')?.value
      },${countyName[ 0 ]?.countryName},${stateName[ 0 ]?.stateName},${cityname[ 0 ]?.cityName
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
    temp[ 0 ]?.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes('postal_code')) {
        if (e?.long_name == this.locationFormGroup.get('zipCode')?.value) {
          validAddress = true;
          return;
        }
      }
    });
    return validAddress;
  }
  interviewTypeChange(): void {
    const selectedTypeID = this.jobPostInterviewFormGroup.get('interviewType')?.value;
    const difficultyControl = this.jobPostInterviewFormGroup.get('difficultyLevels');
    if (selectedTypeID === 1) {
      this.jobPostInterviewFormGroup.patchValue({
        isCodeTest: false,
        difficultyLevels: null
      });
      difficultyControl?.clearValidators();
      difficultyControl?.updateValueAndValidity();
      this.showDifficultyLevel = false;
      this.sortBotInterviewRoundArray();
      return;
    }
    const isCodeTest = selectedTypeID === 4 || (selectedTypeID === 2 && this.isCodingTestEnabled);
    this.jobPostInterviewFormGroup.patchValue({
      isCodeTest: isCodeTest,
      difficultyLevels: isCodeTest ? this.jobPostInterviewFormGroup.get('difficultyLevels')?.value : null,
      interviewingType: selectedTypeID === 4 ? 'Technical' : this.jobPostInterviewFormGroup.get('interviewingType')?.value
    });
    if (isCodeTest) {
      difficultyControl?.setValidators([ Validators.required ]);
      this.showDifficultyLevel = true;
    } else {
      difficultyControl?.clearValidators();
      this.jobPostInterviewFormGroup.patchValue({ difficultyLevels: null });
      this.showDifficultyLevel = false;
    }
    difficultyControl?.updateValueAndValidity();
    if (selectedTypeID === 2 && this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Technical') {
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.removeValidators(Validators.required);
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.updateValueAndValidity();
    }
    if (selectedTypeID === 2 || selectedTypeID === 4) {
      this.resetInterviewRoundArray();
      setTimeout(() => {
        this.updateExistingSkillsMandatoryStatus();
      }, 100);
    }
  }
  balanceOK() {
    this.router.navigate([ '/company/jobs' ]);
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
  addCandidateIdVerified() {
    this.jobPostFormGroup.patchValue({
      IsVerifiedCandidate: this.IsVerifiedCandidate,
    });
  }
  addExternalInterviewerIdVerified() {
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
      selectedIds = [ (formValue as any).userID ];
    } else {
      const numericId = typeof formValue === 'number' ? formValue : (typeof formValue === 'string' ? parseInt(formValue, 10) : null);
      selectedIds = numericId !== null && !isNaN(numericId) ? [ numericId ] : [];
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
    if (!this.interviewerRateModelDisplay) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    }
    if (isNaN(Number(value))) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    } else if (Number(value) > 250) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ maxRateExceeded: true });
    } else {
      formControl?.setValue(Number(value));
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
  resetRateData() {
    this.interviewerRateModelDisplay = false;
    this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
    this.interviewerRateResp = null;
  }
  resetValidRate(e: any, formControl: AbstractControl | null) {
    this.isHourlyRateValid = false;
  }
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
      requiredSkills: [ ...requiredSkills ],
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
  doValidateRequiredExperience() {
    if (this.jobPostFormGroup.controls[ 'requiredExperience' ].value == 0
      && this.jobPostFormGroup.controls[ 'requiredExperienceMonths' ].value == 0) {
      return true;
    }
    if (this.jobPostFormGroup.controls[ 'requiredExperience' ].value == null
      || this.jobPostFormGroup.controls[ 'requiredExperienceMonths' ].value == null) {
      return true;
    }
    return false;
  }
  doValidateDesiredExperience() {
    if (this.jobPostFormGroup.controls[ 'desiredExperience' ].value == 0
      && this.jobPostFormGroup.controls[ 'desiredExperienceMonths' ].value == 0) {
      return true;
    }
    if (this.jobPostFormGroup.controls[ 'desiredExperience' ].value == null
      || this.jobPostFormGroup.controls[ 'desiredExperienceMonths' ].value == null) {
      return true;
    }
    return false;
  }
  hourlyRateValidator(control: AbstractControl): ValidationErrors | null {
    if (!this.isHourlyRateValid) {
      return { isHourlyRateValid: true };
    }
    return null;
  }
  goToNextTab(): void {
    this.validationErrors = {};
    this.fieldErrorMessages = {};
    let canProceed = false;
    let missingFields: string[] = [];
    if (this.activeTab === 0) {
      missingFields = this.getPage0MissingFields();
      canProceed = missingFields.length === 0;
      if (!canProceed) {
        this.setPage0ValidationErrors(missingFields);
        return;
      }
    } else if (this.activeTab === 1) {
      missingFields = this.getPage1MissingFields();
      canProceed = missingFields.length === 0;
      if (!canProceed) {
        this.setPage1ValidationErrors(missingFields);
        return;
      }
    }
    this.activeTab++;
  }
  goToPreviousTab(): void {
    if (this.activeTab === 0) {
      this.router.navigate([ '/company/jobs' ]);
    } else {
      this.activeTab--;
    }
  }
  setPage0ValidationErrors(missingFields: string[]): void {
    const fg = this.jobPostFormGroup.controls;
    if (missingFields.includes('Job Title')) {
      this.validationErrors[ 'jobTitle' ] = true;
      this.fieldErrorMessages[ 'jobTitle' ] = 'This field cannot be left blank.';
    }
    if (missingFields.includes('Job Type')) {
      this.validationErrors[ 'jobType' ] = true;
      this.fieldErrorMessages[ 'jobType' ] = 'This field cannot be left blank.';
    }
    if (missingFields.includes('Currency')) {
      this.validationErrors[ 'currency' ] = true;
      this.fieldErrorMessages[ 'currency' ] = 'This field cannot be left blank.';
    }
    if (missingFields.includes('Open Positions')) {
      this.validationErrors[ 'requirement' ] = true;
      this.fieldErrorMessages[ 'requirement' ] = 'This field cannot be left blank.';
    }
    if (missingFields.includes('Work Mode')) {
      this.validationErrors[ 'workPlace' ] = true;
      this.fieldErrorMessages[ 'workPlace' ] = 'This field cannot be left blank.';
    }
    if (missingFields.includes('Location')) {
      this.validationErrors[ 'location' ] = true;
      this.fieldErrorMessages[ 'location' ] = 'This field cannot be left blank.';
    }
    if (missingFields.includes('Job Description')) {
      this.validationErrors[ 'jobDescription' ] = true;
      this.fieldErrorMessages[ 'jobDescription' ] = 'This field cannot be left blank.';
    }
    if (missingFields.includes('Valid till')) {
      this.validationErrors[ 'expiryDate' ] = true;
      this.fieldErrorMessages[ 'expiryDate' ] = 'This field cannot be left blank.';
    }
  }
  setPage1ValidationErrors(missingFields: string[]): void {
    if (missingFields.includes('Qualification(s)')) {
      this.validationErrors[ 'qualifications' ] = true;
      this.fieldErrorMessages[ 'qualifications' ] = 'This field cannot be left blank.';
    }
  }
  clearFieldError(fieldName: string): void {
    this.validationErrors[ fieldName ] = false;
    delete this.fieldErrorMessages[ fieldName ];
  }
  clearAllValidationErrors(): void {
    this.validationErrors = {};
    this.fieldErrorMessages = {};
  }
  getPage0MissingFields(): string[] {
    const fg = this.jobPostFormGroup.controls;
    const missing: string[] = [];
    if (!fg.jobTitle.value) missing.push('Job Title');
    if (!fg.jobType.value) missing.push('Job Type');
    if (!fg.currency.value) missing.push('Currency');
    if (fg.requirement.value === null || fg.requirement.value === undefined) missing.push('Open Positions');
    if (!fg.workPlace.value) missing.push('Work Mode');
    if (
      fg.workPlace.value !== RemoteLocationId &&
      (!this.jobPostLocations ||
        this.jobPostLocations.length === 0 ||
        !this.jobPostLocations.some(
          (loc: any) => loc.cityID
        ))
    ) {
      missing.push('Location');
    }
    if (!fg.jobDescription.value) missing.push('Job Description');
    if (!fg.expiryDate.value) missing.push('Valid till');
    return missing;
  }
  getPage1MissingFields(): string[] {
    const missing: string[] = [];
    if (
      this.qualifications.length === 0 ||
      this.qualifications.some(
        (qualification) =>
          !qualification.qualification.value || qualification.qualification.value === null
      )
    ) {
      missing.push('Qualification(s)');
    }
    const incompleteRequiredSkills = this.getIncompleteSkillRows('required');
    const incompleteDesiredSkills = this.getIncompleteSkillRows('desired');
    this.checkDuplicateSkills();
    const duplicateRequiredSkills = this.getDuplicateSkillRows('required');
    const duplicateDesiredSkills = this.getDuplicateSkillRows('desired');
    if (incompleteRequiredSkills.length > 0) {
      missing.push('Required Skill(s)');
      this.setIndividualSkillValidationErrors('required', incompleteRequiredSkills);
    }
    if (incompleteDesiredSkills.length > 0) {
      missing.push('Desired Skill(s)');
      this.setIndividualSkillValidationErrors('desired', incompleteDesiredSkills);
    }
    if (duplicateRequiredSkills.length > 0) {
      missing.push('Required Skill(s)');
      this.setDuplicateSkillValidationErrors('required', duplicateRequiredSkills);
    }
    if (duplicateDesiredSkills.length > 0) {
      missing.push('Desired Skill(s)');
      this.setDuplicateSkillValidationErrors('desired', duplicateDesiredSkills);
    }
    return missing;
  }
  getIncompleteSkillRows(skillType: 'required' | 'desired'): number[] {
    const skillList = skillType === 'required' ? this.reqSkillSelectionList : this.desSkillSelectionList;
    const incompleteIndices: number[] = [];
    skillList.forEach((skill, index) => {
      const isSkillNameMissing = skill.skillID === null || skill.skillID === undefined ||
        (typeof skill.skillID === 'object' && (skill.skillID.skillID === null || skill.skillID.skillID === undefined));
      const isYearsMissing = skill.years === null || skill.years === undefined;
      const isMonthsMissing = skill.months === null || skill.months === undefined;
      if (isSkillNameMissing || isYearsMissing || isMonthsMissing) {
        incompleteIndices.push(index);
      }
    });
    return incompleteIndices;
  }
  setIndividualSkillValidationErrors(skillType: 'required' | 'desired', incompleteIndices: number[]): void {
    const skillList = skillType === 'required' ? this.reqSkillSelectionList : this.desSkillSelectionList;
    incompleteIndices.forEach(index => {
      const skill = skillList[ index ];
      const isSkillNameMissing = skill.skillID === null || skill.skillID === undefined ||
        (typeof skill.skillID === 'object' && (skill.skillID.skillID === null || skill.skillID.skillID === undefined));
      const isYearsMissing = skill.years === null || skill.years === undefined;
      const isMonthsMissing = skill.months === null || skill.months === undefined;
      if (isSkillNameMissing) {
        this.validationErrors[ `${skillType}Skill_${index}` ] = true;
        this.fieldErrorMessages[ `${skillType}Skill_${index}` ] = 'Please select a skill';
      }
      if (isYearsMissing) {
        this.validationErrors[ `${skillType}Years_${index}` ] = true;
        this.fieldErrorMessages[ `${skillType}Years_${index}` ] = 'Please select years of experience';
      }
      if (isMonthsMissing) {
        this.validationErrors[ `${skillType}Months_${index}` ] = true;
        this.fieldErrorMessages[ `${skillType}Months_${index}` ] = 'Please select months of experience';
      }
    });
  }
  clearSkillFieldError(skillType: 'required' | 'desired', fieldType: 'skill' | 'years' | 'months', index: number): void {
    const fieldKey = `${skillType}${fieldType.charAt(0).toUpperCase() + fieldType.slice(1)}_${index}`;
    this.validationErrors[ fieldKey ] = false;
    delete this.fieldErrorMessages[ fieldKey ];
  }
  hasSkillFieldError(skillType: 'required' | 'desired', fieldType: 'skill' | 'years' | 'months', index: number): boolean {
    const fieldKey = `${skillType}${fieldType.charAt(0).toUpperCase() + fieldType.slice(1)}_${index}`;
    return this.validationErrors[ fieldKey ] === true;
  }
  getSkillFieldErrorMessage(skillType: 'required' | 'desired', fieldType: 'skill' | 'years' | 'months', index: number): string {
    const fieldKey = `${skillType}${fieldType.charAt(0).toUpperCase() + fieldType.slice(1)}_${index}`;
    return this.fieldErrorMessages[ fieldKey ] || '';
  }
  getDuplicateSkillRows(skillType: 'required' | 'desired'): number[] {
    const skillList = skillType === 'required' ? this.reqSkillSelectionList : this.desSkillSelectionList;
    const duplicateIndices: number[] = [];
    skillList.forEach((skill, index) => {
      if (skill.isDuplicate) {
        duplicateIndices.push(index);
      }
    });
    return duplicateIndices;
  }
  setDuplicateSkillValidationErrors(skillType: 'required' | 'desired', duplicateIndices: number[]): void {
    duplicateIndices.forEach(index => {
      this.validationErrors[ `${skillType}Duplicate_${index}` ] = true;
      this.fieldErrorMessages[ `${skillType}Duplicate_${index}` ] = 'Skill already added.';
    });
  }
  hasDuplicateSkillError(skillType: 'required' | 'desired', index: number): boolean {
    const fieldKey = `${skillType}Duplicate_${index}`;
    return this.validationErrors[ fieldKey ] === true;
  }
  getDuplicateSkillErrorMessage(skillType: 'required' | 'desired', index: number): string {
    const fieldKey = `${skillType}Duplicate_${index}`;
    return this.fieldErrorMessages[ fieldKey ] || '';
  }
  clearDuplicateSkillError(skillType: 'required' | 'desired', index: number): void {
    const fieldKey = `${skillType}Duplicate_${index}`;
    this.validationErrors[ fieldKey ] = false;
    delete this.fieldErrorMessages[ fieldKey ];
  }
  addRequiredSkillRow() {
    this.reqSkillSelectionList.push({
      skillID: null,
      years: { label: '1', value: 1 },
      months: { label: '0', value: 0 },
      isDuplicate: false
    });
  }
  addDesiredSkillRow() {
    this.desSkillSelectionList.push({
      skillID: null,
      years: { label: '1', value: 1 },
      months: { label: '0', value: 0 },
      isDuplicate: false
    });
  }
  onRequiredSkillChange(event: any, i: number) {
    if (event && event.isNew) {
      this.addNewSkill('required', event.label, i);
    } else {
      if (event && event.skillID !== undefined) {
        this.reqSkillSelectionList = this.reqSkillSelectionList.map((skill, idx) => {
          if (idx === i) {
            return {
              ...skill,
              skillID: event,
              selectionOrder: skill.selectionOrder === undefined ? ++this.globalSkillSelectionOrder : skill.selectionOrder
            };
          }
          return skill;
        });
      } else {
        const found = this.skillOptions.find((s: any) => s.skillID === event);
        const skillToSet = found || event;
        this.reqSkillSelectionList = this.reqSkillSelectionList.map((skill, idx) => {
          if (idx === i) {
            return {
              ...skill,
              skillID: skillToSet,
              selectionOrder: skill.selectionOrder === undefined ? ++this.globalSkillSelectionOrder : skill.selectionOrder
            };
          }
          return skill;
        });
      }
      if (this.checkurl === 'clone-jobs' && this.reqSkillSelectionList[ i ].skillID) {
        this.addSkillToExistingRoundsForType2(this.reqSkillSelectionList[ i ], true);
      }
    }
    this.checkDuplicateSkills();
    this.redistributeQuestionsForAllRounds();
    if (this.checkurl === 'clone-jobs') {
      this.syncType1RoundsFromFormArray();
    }
  }
  onRequiredYearsChange(event: any, i: number) {
    this.reqSkillSelectionList[ i ].years = event;
    this.updateRequiredExperience(i);
  }
  onRequiredMonthsChange(event: any, i: number) {
    if (event && event.value !== undefined && (event.value < 0 || event.value > 11)) {
      this.reqSkillSelectionList[ i ].months = { label: '0', value: 0 };
    } else {
      if (event && event.label && event.label.startsWith('0') && event.label.length > 1) {
        const numericValue = parseInt(event.label, 10);
        if (numericValue >= 0 && numericValue <= 11) {
          this.reqSkillSelectionList[ i ].months = { label: numericValue.toString(), value: numericValue };
        } else {
          this.reqSkillSelectionList[ i ].months = { label: '0', value: 0 };
        }
      } else {
        this.reqSkillSelectionList[ i ].months = event;
      }
    }
    this.updateRequiredExperience(i);
  }
  updateRequiredExperience(i: number) {
    const years = this.reqSkillSelectionList[ i ].years?.value || 0;
    const months = this.reqSkillSelectionList[ i ].months?.value || 0;
    this.reqSkillSelectionList[ i ].experience = years * 12 + months;
    if (this.checkurl === 'clone-jobs' && this.reqSkillSelectionList[ i ].skillID) {
      this.updateSkillExperienceInRounds(this.reqSkillSelectionList[ i ], true);
    }
  }
  onDesiredSkillChange(event: any, i: number) {
    if (event && event.isNew) {
      this.addNewSkill('desired', event.label, i);
    } else {
      if (event && event.skillID !== undefined) {
        this.desSkillSelectionList = this.desSkillSelectionList.map((skill, idx) => {
          if (idx === i) {
            return {
              ...skill,
              skillID: event,
              selectionOrder: skill.selectionOrder === undefined ? ++this.globalSkillSelectionOrder : skill.selectionOrder
            };
          }
          return skill;
        });
      } else {
        const found = this.skillOptions.find((s: any) => s.skillID === event);
        const skillToSet = found || event;
        this.desSkillSelectionList = this.desSkillSelectionList.map((skill, idx) => {
          if (idx === i) {
            return {
              ...skill,
              skillID: skillToSet,
              selectionOrder: skill.selectionOrder === undefined ? ++this.globalSkillSelectionOrder : skill.selectionOrder
            };
          }
          return skill;
        });
      }
      if (this.checkurl === 'clone-jobs' && this.desSkillSelectionList[ i ].skillID) {
        this.addSkillToExistingRoundsForType2(this.desSkillSelectionList[ i ], false);
      }
    }
    this.checkDuplicateSkills();
    this.redistributeQuestionsForAllRounds();
    if (this.checkurl === 'clone-jobs') {
      this.syncType1RoundsFromFormArray();
    }
  }
  onDesiredYearsChange(event: any, i: number) {
    this.desSkillSelectionList[ i ].years = event;
    this.updateDesiredExperience(i);
  }
  onDesiredMonthsChange(event: any, i: number) {
    if (event && event.value !== undefined && (event.value < 0 || event.value > 11)) {
      this.desSkillSelectionList[ i ].months = { label: '0', value: 0 };
    } else {
      if (event && event.label && event.label.startsWith('0') && event.label.length > 1) {
        const numericValue = parseInt(event.label, 10);
        if (numericValue >= 0 && numericValue <= 11) {
          this.desSkillSelectionList[ i ].months = { label: numericValue.toString(), value: numericValue };
        } else {
          this.desSkillSelectionList[ i ].months = { label: '0', value: 0 };
        }
      } else {
        this.desSkillSelectionList[ i ].months = event;
      }
    }
    this.updateDesiredExperience(i);
  }
  updateDesiredExperience(i: number) {
    const years = this.desSkillSelectionList[ i ].years?.value || 0;
    const months = this.desSkillSelectionList[ i ].months?.value || 0;
    this.desSkillSelectionList[ i ].experience = years * 12 + months;
    if (this.checkurl === 'clone-jobs' && this.desSkillSelectionList[ i ].skillID) {
      this.updateSkillExperienceInRounds(this.desSkillSelectionList[ i ], false);
    }
  }
  private mapSkillRowsToISkills(skillRows: SkillRow[], masterData: any[]): ISkill[] {
    if (!skillRows || !Array.isArray(skillRows) || !masterData || !Array.isArray(masterData)) {
      return [];
    }
    return skillRows
      .filter(row => {
        if (!row) return false;
        if (row.skillID !== null) {
          if (typeof row.skillID === 'object' && (row.skillID as any)?.skillName) {
            return true; 
          }
          return true;
        }
        return false;
      })
      .map(row => {
        const skillID = typeof row.skillID === 'number' ? row.skillID : (row.skillID as any)?.skillID;
        const skillNameFromRow = typeof row.skillID === 'object' ? (row.skillID as any)?.skillName : null;
        const skillObj = masterData.find((s: any) => s.skillID === skillID);
        
        const skillName = skillNameFromRow || (skillObj ? skillObj.skillName : '');
        
        return {
          skillID: skillID || 0,
          skillName: skillName || '',
          experience: (row.years?.value || 0) * 12 + (row.months?.value || 0),
        };
      });
  }
  private mapISkillsToSkillRows(iSkills: Array<{ skillID: number, skillName?: string, experience: number }>): SkillRow[] {
    return iSkills.map((s, index) => {
      const years = Math.floor((s.experience || 0) / 12);
      const months = (s.experience || 0) % 12;
      const skillID = typeof s.skillID === 'number' && s.skillID > 0 ? s.skillID : null;
      
      let skillIDValue: any;
      if (skillID && s.skillName) {
        skillIDValue = { skillID: skillID, skillName: s.skillName };
      } else if (!skillID && s.skillName) {
        skillIDValue = { skillID: 0, skillName: s.skillName };
      } else {
        skillIDValue = skillID;
      }
      
      return {
        skillID: skillIDValue,
        years: { label: years.toString(), value: years },
        months: { label: months.toString(), value: months },
        experience: s.experience,
        isDuplicate: false,
        selectionOrder: index + 1,
      };
    });
  }
  resetInterviewRoundArray() {
    while (this.interviewRoundFromArray.length > 0) {
      this.interviewRoundFromArray.removeAt(0);
    }
    const currentInterviewType = this.jobPostInterviewFormGroup.get('interviewType')?.value;
    const isCodingTest = currentInterviewType === 4;
    const isVirtualTechnical = currentInterviewType === 2 && this.jobPostInterviewFormGroup.get('interviewingType')?.value === 'Technical';
    const defaultInterviewerExp = 4;
    this.reqSkillSelectionList.forEach(skill => {
      let experienceValue = typeof skill.experience === 'number'
        ? skill.experience
        : (skill.years?.value || 0) * 12 + (skill.months?.value || 0);
      let skillIdValue = skill && typeof skill.skillID === 'object' ? skill.skillID?.skillID ?? null : skill.skillID ?? null;
      if (skillIdValue == null) return;
      let skillNameValue = (skill as any).skillName || (typeof skill.skillID === 'object' ? skill.skillID?.skillName ?? '' : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
      const intRelExp = (isCodingTest || isVirtualTechnical) ? defaultInterviewerExp : null;
      this.addInterviewRoundArray({
        ...skill,
        skillID: skillIdValue,
        skillName: skillNameValue,
        experience: experienceValue,
        intRelExp: intRelExp
      }, 'required');
    });
    this.desSkillSelectionList.forEach(skill => {
      let experienceValue = typeof skill.experience === 'number'
        ? skill.experience
        : (skill.years?.value || 0) * 12 + (skill.months?.value || 0);
      let skillIdValue = skill && typeof skill.skillID === 'object' ? skill.skillID?.skillID ?? null : skill.skillID ?? null;
      if (skillIdValue == null) return;
      let skillNameValue = (skill as any).skillName || (typeof skill.skillID === 'object' ? skill.skillID?.skillName ?? '' : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
      const intRelExp = (isCodingTest || isVirtualTechnical) ? defaultInterviewerExp : null;
      this.addInterviewRoundArray({
        ...skill,
        skillID: skillIdValue,
        skillName: skillNameValue,
        experience: experienceValue,
        intRelExp: intRelExp
      }, '');
    });
  }
  addCity(city: any) {
    if (!city || !city.id) return;
    if (this.isRemoteMode) return;
    if (this.jobPostLocations.some((loc: any) => loc.cityID === city.id)) return;
    let cityData = this.cityDataCache.get(city.id);
    if (!cityData) {
      cityData = this.masterData.cities.find((c: any) => c.cityID === city.id);
      if (cityData) {
        this.cityDataCache.set(city.id, cityData);
      }
    }
    if (!cityData) return;
    const stateData = this.masterData.states.find((s: any) => s.stateID === cityData.stateID);
    const countryData = stateData ? this.countries.find((c: any) => c.countryID === stateData.countryID) : null;
    this.jobPostLocations.push({
      jobPostID: 0,
      countryID: countryData ? countryData.countryID : 0,
      stateID: stateData ? stateData.stateID : 0,
      cityID: city.id,
      streetAddress: '',
      zipCode: ''
    });
  }
  getCityName(cityID: number): string {
    if (this.cityNameCache.has(cityID)) {
      return this.cityNameCache.get(cityID)!;
    }
    const formatted = this.formattedCity.find((c: any) => c.id === cityID);
    if (formatted) {
      const cityName = formatted.name.split('-')[ 0 ];
      this.cityNameCache.set(cityID, cityName);
      return cityName;
    }
    const city = this.masterData.cities?.find((c: any) => c.cityID === cityID);
    const result = city ? city.cityName : String(cityID);
    this.cityNameCache.set(cityID, result);
    return result;
  }
  removeCity(cityID: any) {
    this.jobPostLocations = this.jobPostLocations.filter((loc: any) => loc.cityID !== cityID);
  }
  private buildFormattedCityData(): void {
    if (!this.masterData?.cities || !this.masterData?.states || !this.masterData?.countries) {
      this.formattedCity = [];
      return;
    }
    const stateMap = new Map(this.masterData.states.map(state => [ state.stateID, state ]));
    const countryMap = new Map(this.countries.map(country => [ country.countryID, country ]));
    this.formattedCity = this.masterData.cities.map((cityData: any) => {
      const stateData = stateMap.get(cityData.stateID);
      const countryData = stateData ? countryMap.get(stateData.countryID) : null;
      if (!stateData || !countryData) {
        return { name: cityData.cityName, id: cityData.cityID, city: cityData.cityName };
      }
      return {
        name: `${cityData.cityName}-${stateData.stateName}-${countryData.countryName}`,
        id: cityData.cityID,
        city: cityData.cityName
      };
    });
    this.cityNameCache.clear();
    this.cityDataCache.clear();
  }
  public onCompensationMinInput(event: Event) {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/^0+/, '');
    if (value === '' || isNaN(+value) || +value < 0) {
      value = '0';
    }
    this.jobPostFormGroup.controls.compensationMin.setValue(+value);
    input.value = value;
    this.jobPostFormGroup.controls.compensationMin.markAsTouched();
    this.validateCompensationRange();
  }
  public onCompensationMaxInput(event: Event) {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/^0+/, '');
    if (value === '' || isNaN(+value) || +value < 0) {
      value = '0';
    }
    this.jobPostFormGroup.controls.compensationMax.setValue(+value);
    input.value = value;
    this.jobPostFormGroup.controls.compensationMax.markAsTouched();
    this.validateCompensationRange();
  }
  private validateCompensationRange(): void {
    const minValue = this.jobPostFormGroup.controls.compensationMin.value || 0;
    const maxValue = this.jobPostFormGroup.controls.compensationMax.value || 0;
    if (maxValue > 0 && minValue > maxValue) {
      this.jobPostFormGroup.controls.compensationMax.setErrors({ rangeInvalid: true });
    } else {
      const currentErrors = this.jobPostFormGroup.controls.compensationMax.errors;
      if (currentErrors && currentErrors[ 'rangeInvalid' ]) {
        delete currentErrors[ 'rangeInvalid' ];
        this.jobPostFormGroup.controls.compensationMax.setErrors(
          Object.keys(currentErrors).length > 0 ? currentErrors : null
        );
      }
    }
  }
  public onCompensationMinKeydown(event: KeyboardEvent) {
    const input = event.target as HTMLInputElement;
    const currentValue = parseInt(input.value) || 0;
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const newValue = currentValue + 100;
      this.jobPostFormGroup.controls.compensationMin.setValue(newValue);
      input.value = newValue.toString();
      this.validateCompensationRange();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      const newValue = Math.max(0, currentValue - 100);
      this.jobPostFormGroup.controls.compensationMin.setValue(newValue);
      input.value = newValue.toString();
      this.validateCompensationRange();
    }
  }
  public onCompensationMaxKeydown(event: KeyboardEvent) {
    const input = event.target as HTMLInputElement;
    const currentValue = parseInt(input.value) || 0;
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const newValue = currentValue + 100;
      this.jobPostFormGroup.controls.compensationMax.setValue(newValue);
      input.value = newValue.toString();
      this.validateCompensationRange();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      const newValue = Math.max(0, currentValue - 100);
      this.jobPostFormGroup.controls.compensationMax.setValue(newValue);
      input.value = newValue.toString();
      this.validateCompensationRange();
    }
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
  }
  getPOCName(userID: number | string): string {
    const user = this.companyUsers.find(u => String(u.userID) === String(userID));
    if (user) {
      if (user.fullName) {
        return user.fullName;
      } else if (user.poc) {
        return user.poc.split(' (')[ 0 ];
      }
    }
    return '';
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
        return user.poc.split(' (')[ 0 ];
      }
    }
    return '';
  }
  addJobBenefit(selected: any) {
    const benefitID = typeof selected === 'object' && selected !== null ? selected.benefitID : selected;
    if (benefitID && !this.selectedJobBenefitIDs.includes(benefitID)) {
      this.selectedJobBenefitIDs.push(benefitID);
      this.jobPostFormGroup.controls.jobBenefits.setValue(this.selectedJobBenefitIDs);
      this.jobPostFormGroup.controls.jobBenefits.markAsDirty();
    }
  }
  removeJobBenefit(benefitID: number) {
    this.selectedJobBenefitIDs = this.selectedJobBenefitIDs.filter(id => id !== benefitID);
    this.jobPostFormGroup.controls.jobBenefits.setValue(this.selectedJobBenefitIDs);
    this.jobPostFormGroup.controls.jobBenefits.markAsDirty();
  }
  getJobBenefitName(benefitID: number | string): string {
    const benefit = this.benefits.find(b => String(b.benefitID) === String(benefitID));
    return benefit ? benefit.benefitName : '';
  }
  onTabClick(targetTab: number): void {
    if (targetTab === this.activeTab) return;
    this.clearAllValidationErrors();
    if (this.activeTab === 0 && targetTab === 2) {
      const missingFields = this.getPage0MissingFields();
      if (missingFields.length > 0) {
        this.setPage0ValidationErrors(missingFields);
        return;
      }
      return;
    }
    if (targetTab > this.activeTab) {
      let canProceed = false;
      let missingFields: string[] = [];
      if (this.activeTab === 0) {
        missingFields = this.getPage0MissingFields();
        canProceed = missingFields.length === 0;
        if (!canProceed) {
          this.setPage0ValidationErrors(missingFields);
          return;
        }
      } else if (this.activeTab === 1) {
        missingFields = this.getPage1MissingFields();
        canProceed = missingFields.length === 0;
        if (!canProceed) {
          this.setPage1ValidationErrors(missingFields);
          return;
        }
      } else {
        canProceed = true;
      }
      if (canProceed) {
        this.activeTab = targetTab;
      }
    } else {
      this.activeTab = targetTab;
    }
  }
  isTabAccessible(tabIndex: number): boolean {
    if (tabIndex <= this.activeTab) return true;
    for (let i = 0; i < tabIndex; i++) {
      if (i === 0) {
        const missingFields = this.getPage0MissingFields();
        if (missingFields.length > 0) return false;
      } else if (i === 1) {
        const missingFields = this.getPage1MissingFields();
        if (missingFields.length > 0) return false;
      }
    }
    return true;
  }
  isTabCompleted(tabIndex: number): boolean {
    if (tabIndex >= this.activeTab) return false;
    if (tabIndex === 0) {
      const missingFields = this.getPage0MissingFields();
      return missingFields.length === 0;
    } else if (tabIndex === 1) {
      const missingFields = this.getPage1MissingFields();
      return missingFields.length === 0;
    }
    return false;
  }
  prefillTableForLevel(level: 'beginner' | 'intermediate' | 'expert', totalQuestions: number = 20) {
    return;
  }
  prefillTableForBotLevel(level: 'beginner' | 'intermediate' | 'expert', requiredQuestions?: number, desiredQuestions?: number) {
    if (!this.botInterviewRoundFromArray) {
      return;
    }
    const currentRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
    let reqQ: number;
    let desQ: number;
    if (requiredQuestions != null && desiredQuestions == null) {
      const total = requiredQuestions;
      const reqCount = this.getRequiredSkillCountForRound(currentRound);
      const desCount = this.getDesiredSkillCountForRound(currentRound);
      const totalCount = reqCount + desCount;
      if (totalCount === 0) {
        reqQ = total;
        desQ = 0;
      } else {
        reqQ = Math.round((reqCount / totalCount) * total);
        desQ = total - reqQ;
      }
    } else {
      reqQ = requiredQuestions ?? currentRound?.requiredSkillsQuestions ?? this.getDefaultRequiredSkillsQuestions(currentRound);
      desQ = desiredQuestions ?? currentRound?.desiredSkillsQuestions ?? this.getDefaultDesiredSkillsQuestions(currentRound);
    }
    const totalQuestions = reqQ + desQ;
    const hasExistingCustomValues = this.botInterviewRoundFromArray.controls.some((ctrl: any) => {
      const ctrlTotal = (ctrl.get('beginner')?.value || 0) +
        (ctrl.get('intermediate')?.value || 0) +
        (ctrl.get('expert')?.value || 0);
      return ctrlTotal > 0;
    });
    const currentFormTotal = this.getTotalQuestionsFromForm();
    const hasCustomDistributions = currentRound?.jobPostBotInterviewRoundSkillDetails?.some((skill: any) => {
      const beginnerCount = skill.beginner || 0;
      const intermediateCount = skill.intermediate || 0;
      const expertCount = skill.expert || 0;
      const isCustom = [ beginnerCount, intermediateCount, expertCount ].filter(count => count > 0).length > 1;
      return isCustom;
    }) || false;
    const originalSkillCount = currentRound?.jobPostBotInterviewRoundSkillDetails?.length || 0;
    const currentSkillCount = this.botInterviewRoundFromArray.controls.length;
    const skillCountChanged = originalSkillCount !== currentSkillCount;
    if (hasExistingCustomValues && this.isEditing && !skillCountChanged && (currentFormTotal === totalQuestions || hasCustomDistributions)) {
      return;
    }
    this.botInterview.beginnerWeightage = 1;
    this.botInterview.intermediateWeightage = 2;
    this.botInterview.expertWeightage = 3;
    this.botInterview.beginnerTimeDuration = 30;
    this.botInterview.intermediateTimeDuration = 60;
    this.botInterview.expertTimeDuration = 90;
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
    this.distributeQuestionsIntelligently(regularSkills, problemSolvingSkills, reqQ, desQ, level);
    this.botInterviewRoundFromArray.controls.forEach(ctrl => {
      this.updatePassPercentageForSkill(ctrl);
    });
    if (this.isEditing && this.selectedDataIndexWhileEditing !== undefined) {
      this.updateTotalQuestionsFromForm();
    }
  }
  distributeQuestionsIntelligently(
    regularSkills: any[],
    problemSolvingSkills: any[],
    requiredQuestions: number,
    desiredQuestions: number,
    level: 'beginner' | 'intermediate' | 'expert'
  ) {
    const difficultyMapping: { [ key: string ]: string } = {
      'beginner': 'Beginner',
      'intermediate': 'Intermediate',
      'expert': 'Expert',
    };

    const difficultyLevel = difficultyMapping[ level ];
    const passPercentage = this.difficultyLevelPassPercentages[ difficultyLevel ] || 50;

    const requiredSkills = regularSkills.filter(
      (ctrl: any) => ctrl.get('isRequired')?.value === true || ctrl.get('isRequired')?.value === 'isRequired'
    );
    const desiredSkills = regularSkills.filter(
      (ctrl: any) => !ctrl.get('isRequired')?.value && ctrl.get('isRequired')?.value !== 'isRequired'
    );

    const distributeToSkills = (skills: any[], totalQ: number) => {
      if (skills.length === 0 || totalQ <= 0) return;
      skills.forEach((ctrl: any) => {
        ctrl.patchValue({
          beginner: 0,
          intermediate: 0,
          expert: 0,
          passPercentage: passPercentage,
        });
      });
      const baseQuestions = Math.floor(totalQ / skills.length);
      let remainingQuestions = totalQ - (baseQuestions * skills.length);

      skills.forEach((ctrl: any) => {
        let totalQuestionsForThisSkill = baseQuestions;
        if (remainingQuestions > 0) {
          totalQuestionsForThisSkill += 1;
          remainingQuestions -= 1;
        }

        const questionDistribution = this.getQuestionDistributionForLevel(
          level,
          totalQuestionsForThisSkill
        );

        ctrl.patchValue({
          beginner: questionDistribution.beginner,
          intermediate: questionDistribution.intermediate,
          expert: questionDistribution.expert,
          passPercentage: totalQuestionsForThisSkill > 0 ? passPercentage : 0,
        });
      });
    };

    distributeToSkills(requiredSkills, requiredQuestions);
    distributeToSkills(desiredSkills, desiredQuestions);

    if (this.botInterviewRoundFromArray) {
      this.botInterviewRoundFromArray.markAsDirty();
      this.botInterviewRoundFromArray.markAsTouched();
    }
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
  updatePassPercentageForSkill(control: any) {
    const beginnerQuestions = Number(control.get('beginner')?.value) || 0;
    const intermediateQuestions = Number(control.get('intermediate')?.value) || 0;
    const expertQuestions = Number(control.get('expert')?.value) || 0;
    const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
    if (totalQuestions === 0) {
      const skillName = control.get('skillName')?.value?.toLowerCase();
      if (skillName?.includes('problem solving')) {
        control.get('passPercentage')?.setValue('');
      } else {
        control.get('passPercentage')?.setValue(0);
      }
    }
  }
  handleBotQuestionInput(event: Event, control: any): void {
    this.handleNumberInput(event);
    this.updatePassPercentageForSkill(control);
  }
  refreshAllBotInterviewPassPercentages(): void {
    if (!this.botInterviewRoundFromArray) return;
    this.botInterviewRoundFromArray.controls.forEach(ctrl => {
      this.updatePassPercentageForSkill(ctrl);
    });
  }
  setBotQuestionMode(mode: 'automatic' | 'manual') {
    this.botQuestionMode = mode;
    if (mode === 'manual') {
      if (!this.isEditing || !this.selectedDataIndexWhileEditing) {
        this.clearBotInterviewTableFields();
      }
      this.botAutoLevel = null;
      setTimeout(() => {
        this.refreshAllBotInterviewPassPercentages();
      }, 100);
    } else if (mode === 'automatic' && this.botAutoLevel) {
      if (this.isEditing && this.selectedDataIndexWhileEditing !== undefined) {
        const existingRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
        const { required, desired } = this.getRequiredAndDesiredQuestionsFromRound(existingRound);
        const hasExistingCustomValues = this.botInterviewRoundFromArray?.controls.some((ctrl: any) => {
          const ctrlTotal = (ctrl.get('beginner')?.value || 0) +
            (ctrl.get('intermediate')?.value || 0) +
            (ctrl.get('expert')?.value || 0);
          return ctrlTotal > 0;
        });
        if (!hasExistingCustomValues) {
          this.prefillTableForBotLevel(this.botAutoLevel, required, desired);
        }
      }
    }
  }
  onAutoLevelChange(option: any) {
    this.botAutoLevel = option?.value || null;
    if (this.botAutoLevel) {
      if (this.isEditing && this.selectedDataIndexWhileEditing !== undefined) {
        const existingRound = this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ];
        const { required, desired } = this.getRequiredAndDesiredQuestionsFromRound(existingRound);
        const hasExistingCustomValues = this.botInterviewRoundFromArray?.controls.some((ctrl: any) => {
          const ctrlTotal = (ctrl.get('beginner')?.value || 0) +
            (ctrl.get('intermediate')?.value || 0) +
            (ctrl.get('expert')?.value || 0);
          return ctrlTotal > 0;
        });
        if (!hasExistingCustomValues) {
          this.prefillTableForBotLevel(this.botAutoLevel, required, desired);
        } else {
          this.updateQuestionDistributionForDifficultyLevel(this.botAutoLevel, required, desired);
        }
        this.updatePassPercentageForBotDifficultyLevel(this.botAutoLevel);
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].totalQuestions = required + desired;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].requiredSkillsQuestions = required;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].desiredSkillsQuestions = desired;
        this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].difficultyLevel = this.botAutoLevel;
        this.cdr.detectChanges();
      } else {
        const required = this.getDefaultRequiredSkillsQuestions(this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ]);
        const desired = this.getDefaultDesiredSkillsQuestions(this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ]);
        const hasExistingCustomValues = this.botInterviewRoundFromArray?.controls.some((ctrl: any) => {
          const ctrlTotal = (ctrl.get('beginner')?.value || 0) +
            (ctrl.get('intermediate')?.value || 0) +
            (ctrl.get('expert')?.value || 0);
          return ctrlTotal > 0;
        });
        if (!hasExistingCustomValues) {
          this.prefillTableForBotLevel(this.botAutoLevel, required, desired);
        } else {
          this.updateQuestionDistributionForDifficultyLevel(this.botAutoLevel, required, desired);
        }
      }
    }
    if (this.jobPostInterviewFormGroup && this.botAutoLevel) {
      const difficultyMapping: { [ key: string ]: string } = {
        'beginner': 'Beginner',
        'intermediate': 'Intermediate',
        'expert': 'Expert'
      };
      this.jobPostInterviewFormGroup.controls.difficultyLevels.setValue(difficultyMapping[ this.botAutoLevel ]);
    }
  }
  updateQuestionDistributionForDifficultyLevel(level: 'beginner' | 'intermediate' | 'expert', requiredQ?: number, desiredQ?: number): void {
    if (!this.botInterviewRoundFromArray) {
      return;
    }
    const currentRoundIndex = this.jobInterviewRounds.findIndex(round =>
      round.interviewType === 1 && round.botAutoLevel === level
    );
    const round = currentRoundIndex >= 0 ? this.jobInterviewRounds[ currentRoundIndex ] : null;
    const { required, desired } = requiredQ != null && desiredQ != null
      ? { required: requiredQ, desired: desiredQ }
      : this.getRequiredAndDesiredQuestionsFromRound(round || this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ]);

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
    this.distributeQuestionsIntelligently(regularSkills, problemSolvingSkills, required, desired, level);

    regularSkills.forEach(ctrl => {
      ctrl.markAsDirty();
      ctrl.markAsTouched();
    });

    this.botInterviewRoundFromArray.markAsDirty();
    this.botInterviewRoundFromArray.markAsTouched();
    this.updatePassPercentageForBotDifficultyLevel(level);

    if (currentRoundIndex !== -1) {
      const roundTotalQuestions = required + desired;
      this.updateRoundDataWithNewQuestionDistribution(currentRoundIndex, level, roundTotalQuestions);
    }
    if (this.isEditing && this.selectedDataIndexWhileEditing !== undefined) {
      this.updateTotalQuestionsFromForm();
    }
    this.cdr.detectChanges();
  }
  getTotalQuestionsFromForm(): number {
    const { required, desired } = this.getRequiredDesiredQuestionsFromForm();
    return required + desired || 20;
  }
  private getRequiredDesiredQuestionsFromForm(): { required: number; desired: number } {
    if (!this.botInterviewRoundFromArray) {
      return { required: 10, desired: 10 };
    }
    let required = 0;
    let desired = 0;
    this.botInterviewRoundFromArray.controls.forEach((control: any) => {
      if (control instanceof FormGroup) {
        const q = (Number(control.get('beginner')?.value) || 0) +
          (Number(control.get('intermediate')?.value) || 0) +
          (Number(control.get('expert')?.value) || 0);
        const isReq = control.get('isRequired')?.value === true || control.get('isRequired')?.value === 'isRequired';
        if (isReq) required += q;
        else desired += q;
      }
    });
    return { required: required || 0, desired: desired || 0 };
  }
  getAutoInterviewerExp(candExp: number): number {
    const c = Number(candExp / 12);
    return Math.round((isNaN(c) ? 0 : c) + 3);
  }
  setRelatedSkillMode(mode: 'automatic' | 'manual') {
    this.relatedSkillMode = mode;
    if (mode === 'automatic') {
      this.interviewRoundFromArray.controls.forEach((ctrl, idx) => {
        const candExp = Number(ctrl.get('candRelExperience')?.value) || 0;
        const autoExp = this.getAutoInterviewerExp(candExp);
        ctrl.get('intRelExp')?.setValue(autoExp);
      });
    } else {
      this.interviewRoundFromArray.controls.forEach(ctrl => {
        ctrl.get('intRelExp')?.setValue(null);
      });
    }
  }
  private mapQualificationsForPayload(qualifications: any[]): any[] {
    if (!qualifications || !Array.isArray(qualifications)) {
      return [];
    }
    return qualifications
      .filter(q => q && q.qualification && q.specialization)
      .map(q => ({
        qualificationID: typeof q.qualification.value === 'object' && q.qualification.value !== null
          ? q.qualification.value.qualificationID
          : q.qualification.value,
        specializationID: typeof q.specialization.value === 'object' && q.specialization.value !== null
          ? q.specialization.value.specializationID
          : q.specialization.value,
      }));
  }
  checkDuplicateSkills() {
    const getSkillId = (s: any) => (typeof s.skillID === 'object' ? s.skillID?.skillID : s.skillID) ?? null;
    const getSkillName = (s: any) => {
      const name = (typeof s.skillID === 'object' ? s.skillID?.skillName : null) ||
        (this.skillOptions.find((o: any) => o.skillID === getSkillId(s))?.skillName || '');
      return (name || '').toString().trim().toLowerCase();
    };

    // Reset all duplicate flags
    this.reqSkillSelectionList.forEach(row => row.isDuplicate = false);
    this.desSkillSelectionList.forEach(row => row.isDuplicate = false);

    const requiredIds = new Set(this.reqSkillSelectionList.map(getSkillId).filter((id: any) => id != null && id > 0));
    const requiredNames = new Set(this.reqSkillSelectionList.map(getSkillName).filter((n: string) => n));
    const desiredIds = new Set(this.desSkillSelectionList.map(getSkillId).filter((id: any) => id != null && id > 0));
    const desiredNames = new Set(this.desSkillSelectionList.map(getSkillName).filter((n: string) => n));

    this.reqSkillSelectionList.forEach((skill, index) => {
      const currentSkillID = getSkillId(skill);
      const currentSkillName = getSkillName(skill);
      const withinListDup = this.reqSkillSelectionList.some((otherSkill, otherIndex) => {
        if (index === otherIndex) return false;
        const otherSkillID = getSkillId(otherSkill);
        const otherSkillName = getSkillName(otherSkill);
        if (currentSkillID && currentSkillID > 0 && otherSkillID && otherSkillID > 0) return currentSkillID === otherSkillID;
        if ((currentSkillID && currentSkillID > 0) || (otherSkillID && otherSkillID > 0)) return false;
        return currentSkillName && otherSkillName && currentSkillName === otherSkillName;
      });
      const crossListDup = (currentSkillID && desiredIds.has(currentSkillID)) ||
        (currentSkillName && desiredNames.has(currentSkillName));
      skill.isDuplicate = withinListDup || crossListDup;
    });
    this.desSkillSelectionList.forEach((skill, index) => {
      const currentSkillID = getSkillId(skill);
      const currentSkillName = getSkillName(skill);
      const withinListDup = this.desSkillSelectionList.some((otherSkill, otherIndex) => {
        if (index === otherIndex) return false;
        const otherSkillID = getSkillId(otherSkill);
        const otherSkillName = getSkillName(otherSkill);
        if (currentSkillID && currentSkillID > 0 && otherSkillID && otherSkillID > 0) return currentSkillID === otherSkillID;
        if ((currentSkillID && currentSkillID > 0) || (otherSkillID && otherSkillID > 0)) return false;
        return currentSkillName && otherSkillName && currentSkillName === otherSkillName;
      });
      const crossListDup = (currentSkillID && requiredIds.has(currentSkillID)) ||
        (currentSkillName && requiredNames.has(currentSkillName));
      skill.isDuplicate = withinListDup || crossListDup;
    });
  }
  onLocationChange($event: any) {
    this.selectedLocations = Array.isArray($event) ? $event : [ $event ];
    this.jobPostLocations = this.selectedLocations.map(loc => ({
      jobPostID: 0,
      countryID: this.getCountryIdForCity(loc.id),
      stateID: this.getStateIdForCity(loc.id),
      cityID: loc.id,
      streetAddress: '',
      zipCode: ''
    }));
  }
  getCountryIdForCity(cityID: number): number {
    const city = this.masterData.cities.find((c: any) => c.cityID === cityID);
    if (!city) return 0;
    const state = this.masterData.states.find((s: any) => s.stateID === city.stateID);
    if (!state) return 0;
    const country = this.countries.find((c: any) => c.countryID === state.countryID);
    return country ? country.countryID : 0;
  }
  getStateIdForCity(cityID: number): number {
    const city = this.masterData.cities.find((c: any) => c.cityID === cityID);
    return city ? city.stateID : 0;
  }
  onRequirementInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    if (!value || isNaN(+value) || +value < 1 || !/^[1-9][0-9]*$/.test(value)) {
      this.jobPostFormGroup.controls.requirement.setValue(null);
      this.jobPostFormGroup.controls.requirement.setErrors({ required: true });
    } else {
      this.jobPostFormGroup.controls.requirement.setValue(+value);
      this.jobPostFormGroup.controls.requirement.setErrors(null);
    }
  }
  onMaxCandidatesInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    if (!value || isNaN(+value) || +value < 1 || !/^[1-9][0-9]*$/.test(value)) {
      this.jobPostInterviewFormGroup.controls.maxCandidatesAccept.setValue(null);
      this.jobPostInterviewFormGroup.controls.maxCandidatesAccept.setErrors({ required: true });
    } else {
      this.jobPostInterviewFormGroup.controls.maxCandidatesAccept.setValue(+value);
      this.jobPostInterviewFormGroup.controls.maxCandidatesAccept.setErrors(null);
    }
  }
  onInterviewerExperienceInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    if (!value || isNaN(+value) || +value < 1 || !/^[1-9][0-9]*$/.test(value)) {
      this.jobPostInterviewFormGroup.controls.interviewerExperence.setValue(null);
      this.jobPostInterviewFormGroup.controls.interviewerExperence.setErrors({ required: true });
    } else {
      this.jobPostInterviewFormGroup.controls.interviewerExperence.setValue(+value);
      this.jobPostInterviewFormGroup.controls.interviewerExperence.setErrors(null);
      this.updateAllSkillInterviewerExperience(+value);
    }
  }
  updateTotalQuestionsFromForm() {
    if (!this.botInterviewRoundFromArray || this.selectedDataIndexWhileEditing === undefined) return;
    const { required, desired } = this.getRequiredDesiredQuestionsFromForm();
    const totalQuestions = required + desired;
    this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].totalQuestions = totalQuestions;
    this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].requiredSkillsQuestions = required;
    this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].desiredSkillsQuestions = desired;
    this.jobInterviewRounds[ this.selectedDataIndexWhileEditing ].botInterviewTotalQuestion = totalQuestions;
    this.cdr.detectChanges();
  }
  handleNumberInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    value = value.replace(/[^0-9]/g, '');
    if (value.length > 1 && value.startsWith('0')) {
      value = value.substring(1);
    }
    input.value = value;
    if (this.botQuestionMode === 'manual' && this.isEditing && this.selectedDataIndexWhileEditing !== undefined) {
      setTimeout(() => {
        this.updateTotalQuestionsFromForm();
      }, 100);
    }
  }
  handleInterviewerExpInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;
    value = value.replace(/[^0-9]/g, '');
    if (value.length > 1 && value.startsWith('0')) {
      value = value.substring(1);
    }
    if (value && parseInt(value) < 1) {
      value = '1';
    }
    input.value = value;
    const formControl = input.getAttribute('formControlName');
    if (formControl) {
      const control = this.interviewRoundFromArray.get(formControl);
      if (control) {
        control.setValue(value ? parseInt(value) : null);
      }
    }
  }
  updateAllSkillInterviewerExperience(overallExperience: number): void {
    this.interviewRoundFromArray.controls.forEach((control: any) => {
      if (control instanceof FormGroup) {
        const intRelExpControl = control.get('intRelExp');
        if (intRelExpControl) {
          intRelExpControl.setValue(overallExperience);
        }
      }
    });
  }
  onDragStart(event: DragEvent, roundOption: any): void {
    this.draggedRound = roundOption;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
      event.dataTransfer.setData('text/plain', JSON.stringify(roundOption));
    }
    const target = event.target as HTMLElement;
    if (target) {
      target.classList.add('dragging');
    }
  }
  onDragEnd(event: DragEvent): void {
    const allElements = document.querySelectorAll('.dragging');
    allElements.forEach(el => el.classList.remove('dragging'));
    this.draggedRound = null;
  }
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = true;
    if (event.dataTransfer) {
      if (this.draggedConfiguredRound !== null) {
        event.dataTransfer.dropEffect = 'move';
      } else {
        event.dataTransfer.dropEffect = 'copy';
      }
    }
  }
  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    const allCards = document.querySelectorAll('.configured-round-card');
    allCards.forEach(c => c.classList.remove('drop-target'));
    if (this.draggedRound) {
      this.addRoundFromOption(this.draggedRound);
    } else if (this.draggedConfiguredRound !== null) {
      const dropTarget = event.target as HTMLElement;
      const configuredRoundCard = dropTarget.closest('.configured-round-card');
      if (configuredRoundCard) {
        this.reorderConfiguredRounds(event);
      } else {
        const targetIndex = this.getDropIndex(event);
        if (targetIndex !== this.draggedConfiguredRoundIndex) {
          const rounds = [ ...this.jobInterviewRounds ];
          const [ movedRound ] = rounds.splice(this.draggedConfiguredRoundIndex, 1);
          rounds.splice(targetIndex, 0, movedRound);
          rounds.forEach((round, index) => {
            round.round = index + 1;
          });
          this.jobInterviewRounds = rounds;
          this.cdr.detectChanges();
        }
      }
    }
  }
  onConfiguredRoundDragStart(event: DragEvent, round: any, index: number): void {
    this.draggedConfiguredRound = round;
    this.draggedConfiguredRoundIndex = index;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', JSON.stringify({ round, index }));
    }
    const target = event.target as HTMLElement;
    if (target) {
      target.classList.add('dragging');
    }
  }
  onConfiguredRoundDragEnd(event: DragEvent): void {
    const allCards = document.querySelectorAll('.configured-round-card');
    allCards.forEach(c => c.classList.remove('drop-target'));
    const allElements = document.querySelectorAll('.dragging');
    allElements.forEach(el => el.classList.remove('dragging'));
    this.draggedConfiguredRound = null;
    this.draggedConfiguredRoundIndex = -1;
  }
  onDragLeave(event: DragEvent): void {
    const dropZone = event.target as HTMLElement;
    if (dropZone.classList.contains('rounds-drop-zone')) {
      this.isDragOver = false;
    }
  }
  onCardDragOver(event: DragEvent): void {
    if (this.draggedConfiguredRound !== null) {
      const card = event.target as HTMLElement;
      const configuredCard = card.closest('.configured-round-card');
      if (configuredCard) {
        const allCards = document.querySelectorAll('.configured-round-card');
        allCards.forEach(c => c.classList.remove('drop-target'));
        configuredCard.classList.add('drop-target');
      }
    }
  }
  onCardDragLeave(event: DragEvent): void {
    if (this.draggedConfiguredRound !== null) {
      const card = event.target as HTMLElement;
      const configuredCard = card.closest('.configured-round-card');
      if (configuredCard) {
        configuredCard.classList.remove('drop-target');
      }
    }
  }
  addRoundFromOption(roundOption: any): void {
    if ((roundOption.interviewType === 2 && roundOption.name === 'Virtual Technical') ||
      (roundOption.interviewType === 4 && roundOption.name === 'Coding Test')) {
      const hasRequiredSkills = this.reqSkillSelectionList && this.reqSkillSelectionList.length > 0 && this.reqSkillSelectionList.some(skill => skill && skill.skillID !== null);
      const hasDesiredSkills = this.desSkillSelectionList && this.desSkillSelectionList.length > 0 && this.desSkillSelectionList.some(skill => skill && skill.skillID !== null);
      if (!hasRequiredSkills && !hasDesiredSkills) {
        this.toastService.add({
          summary: 'Job Interview Details',
          severity: 'error',
          detail: 'Please add at least one required or desired skill before creating a Virtual Technical or Coding Test interview round.',
        });
        return;
      }
    }
    const newRound = this.createPreFilledRound(roundOption);
    this.jobInterviewRounds.push(newRound);
    this.countRound = this.jobInterviewRounds.length;
    if (roundOption.interviewType === 1) {
      const addedRound = this.jobInterviewRounds[ this.jobInterviewRounds.length - 1 ];
      if (addedRound && addedRound.jobPostBotInterviewRoundSkillDetails) {
        this.botInterviewRoundFromArray.clear();
        addedRound.jobPostBotInterviewRoundSkillDetails.forEach((skillDetail: any) => {
          const formGroup = this.createBotInterviewRoundFromArray(skillDetail, skillDetail.isRequired === true);
          this.botInterviewRoundFromArray.push(formGroup);
        });
      }
    } else if ((roundOption.interviewType === 2 && roundOption.name === 'Virtual Technical') ||
      (roundOption.interviewType === 4 && roundOption.name === 'Coding Test')) {
      const addedRound = this.jobInterviewRounds[ this.jobInterviewRounds.length - 1 ];
      if (addedRound && addedRound.interviewRoundSkills) {
        this.interviewRoundFromArray.clear();
        addedRound.interviewRoundSkills.forEach((skillDetail: any) => {
          const formGroup = this.createinterviewRoundFromArray(skillDetail, skillDetail.isMandatory);
          this.interviewRoundFromArray.push(formGroup);
        });
      }
    }
    this.cdr.detectChanges();
  }
  createPreFilledRound(roundOption: any): any {
    // Calculate default interviewer experience from candidate skills (max experience + 3)
    let defaultInterviewerExp = 4; // fallback
    const allSkills = [ ...this.reqSkillSelectionList, ...this.desSkillSelectionList ];
    if (allSkills.length > 0) {
      let maxCandidateYears = 0;
      allSkills.forEach((skill: any) => {
        if (skill && skill.skillID !== null) {
          let experienceValue = 0;
          if (typeof skill.experience === 'number') {
            experienceValue = skill.experience;
          } else if (skill.years && skill.months) {
            experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
          }
          const candidateYears = Math.round((experienceValue || 0) / 12);
          if (candidateYears > maxCandidateYears) {
            maxCandidateYears = candidateYears;
          }
        }
      });
      if (maxCandidateYears > 0) {
        defaultInterviewerExp = maxCandidateYears + 3;
      }
    }
    const baseRound = {
      round: this.jobInterviewRounds.length + 1,
      interviewType: roundOption.interviewType,
      isAutomatic: true,
      byPassSkillSet: false,
      includeExternalInterviewer: false,
      isIdVerifiedInterviewer: false,
      hourlyRate: 0,
      interviewerExperence: defaultInterviewerExp,
      maxCandidatesAccept: 0,
      difficultyLevel: 'Intermediate',
      difficultyLevels: 'Intermediate',
      totalQuestions: 20,
      isFacialTracking: false,
      isCodeTest: false,
      IsVerifiedExternalInterviewer: false,
      communication: 3,
      technicalAbilty: 3,
      attitude: 3,
      presentation: 3,
      appearance: 3,
      codingInterviewTime: null,
      codingTestPassPercentage: null,
      codingTestAttempts: null
    };
    switch (roundOption.interviewType) {
      case 1:
        const botSkillDetails: any[] = [];
        const difficultyLevel = 'intermediate' as 'beginner' | 'intermediate' | 'expert';
        const problemSolvingSkills: any[] = [];
        const requiredSkills: any[] = [];
        const desiredSkills: any[] = [];
        [ ...this.reqSkillSelectionList, ...this.desSkillSelectionList ].forEach((skill: any) => {
          if (skill && skill.skillID !== null) {
            const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
            const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
            if (skillNameValue.toLowerCase().includes('problem solving')) {
              problemSolvingSkills.push({ ...skill, skillID: skillIdValue, skillName: skillNameValue });
            } else if (this.reqSkillSelectionList.some(reqSkill => {
              if (!reqSkill.skillID) return false;
              const reqSkillId = typeof reqSkill.skillID === 'object' ? reqSkill.skillID.skillID : reqSkill.skillID;
              return reqSkillId === skillIdValue;
            })) {
              requiredSkills.push({ ...skill, skillID: skillIdValue, skillName: skillNameValue });
            } else {
              desiredSkills.push({ ...skill, skillID: skillIdValue, skillName: skillNameValue });
            }
          }
        });
        if (problemSolvingSkills.length === 0) {
          const defaultProblemSolvingSkills = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');
          defaultProblemSolvingSkills.forEach((skill: any) => {
            problemSolvingSkills.push({
              skillID: skill.skillID,
              skillName: skill.skillName,
              experience: 0,
              years: { label: '0', value: 0 },
              months: { label: '0', value: 0 }
            });
          });
        }
        const questionsPerRequired = this.questionsPerRequiredSkill;
        const questionsPerDesired = this.questionsPerDesiredSkill;
        requiredSkills.forEach((skill: any, index: number) => {
          let experienceValue = 0;
          if (typeof skill.experience === 'number') {
            experienceValue = skill.experience;
          } else if (skill.years && skill.months) {
            experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
          }
          const skillQuestionDistribution = this.getQuestionDistributionForLevel(difficultyLevel as any, questionsPerRequired);
          botSkillDetails.push({
            jobPostInterviewRoundSkillDetailsID: 0,
            jobPostInterviewerSkillID: null,
            jobPostInterviewDetailID: null,
            skillID: skill.skillID,
            skillName: skill.skillName,
            beginner: skillQuestionDistribution.beginner,
            intermediate: skillQuestionDistribution.intermediate,
            expert: skillQuestionDistribution.expert,
            beginnerWeightage: this.botInterview.beginnerWeightage,
            intermediateWeightage: this.botInterview.intermediateWeightage,
            expertWeightage: this.botInterview.expertWeightage,
            beginnerTimeDuration: this.botInterview.beginnerTimeDuration,
            intermediateTimeDuration: this.botInterview.intermediateTimeDuration,
            expertTimeDuration: this.botInterview.expertTimeDuration,
            passPercentage: 50,
            isRequired: true,
            candRelExperience: experienceValue,
            checked: true
          });
        });
        desiredSkills.forEach((skill: any, index: number) => {
          let experienceValue = 0;
          if (typeof skill.experience === 'number') {
            experienceValue = skill.experience;
          } else if (skill.years && skill.months) {
            experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
          }
          const skillQuestionDistribution = this.getQuestionDistributionForLevel(difficultyLevel as any, questionsPerDesired);
          botSkillDetails.push({
            jobPostInterviewRoundSkillDetailsID: 0,
            jobPostInterviewerSkillID: null,
            jobPostInterviewDetailID: null,
            skillID: skill.skillID,
            skillName: skill.skillName,
            beginner: skillQuestionDistribution.beginner,
            intermediate: skillQuestionDistribution.intermediate,
            expert: skillQuestionDistribution.expert,
            beginnerWeightage: this.botInterview.beginnerWeightage,
            intermediateWeightage: this.botInterview.intermediateWeightage,
            expertWeightage: this.botInterview.expertWeightage,
            beginnerTimeDuration: this.botInterview.beginnerTimeDuration,
            intermediateTimeDuration: this.botInterview.intermediateTimeDuration,
            expertTimeDuration: this.botInterview.expertTimeDuration,
            passPercentage: 50,
            isRequired: false,
            candRelExperience: experienceValue,
            checked: true
          });
        });
        problemSolvingSkills.forEach((skill: any) => {
          let experienceValue = 0;
          if (typeof skill.experience === 'number') {
            experienceValue = skill.experience;
          } else if (skill.years && skill.months) {
            experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
          }
          const problemSolvingDistribution = this.getQuestionDistributionForLevel(difficultyLevel, 0);
          const hasQuestions = problemSolvingDistribution.beginner > 0 || problemSolvingDistribution.intermediate > 0 || problemSolvingDistribution.expert > 0;
          botSkillDetails.push({
            jobPostInterviewRoundSkillDetailsID: 0,
            jobPostInterviewerSkillID: null,
            jobPostInterviewDetailID: null,
            skillID: skill.skillID,
            skillName: skill.skillName,
            beginner: hasQuestions ? problemSolvingDistribution.beginner : '',
            intermediate: hasQuestions ? problemSolvingDistribution.intermediate : '',
            expert: hasQuestions ? problemSolvingDistribution.expert : '',
            beginnerWeightage: this.botInterview.beginnerWeightage,
            intermediateWeightage: this.botInterview.intermediateWeightage,
            expertWeightage: this.botInterview.expertWeightage,
            beginnerTimeDuration: this.botInterview.beginnerTimeDuration,
            intermediateTimeDuration: this.botInterview.intermediateTimeDuration,
            expertTimeDuration: this.botInterview.expertTimeDuration,
            passPercentage: hasQuestions ? 50 : '',
            isRequired: false,
            candRelExperience: experienceValue,
            checked: hasQuestions
          });
        });
        const requiredSkillsQuestions = requiredSkills.length * this.questionsPerRequiredSkill;
        const desiredSkillsQuestions = desiredSkills.length * this.questionsPerDesiredSkill;
        const totalQuestions = requiredSkillsQuestions + desiredSkillsQuestions;
        return {
          ...baseRound,
          totalQuestions: totalQuestions,
          requiredSkillsQuestions,
          desiredSkillsQuestions,
          isFacialTracking: false,
          byPassSkillSet: false,
          jobPostBotInterviewRoundSkillDetails: botSkillDetails,
          interviewRoundSkills: [],
          skills: botSkillDetails.map((skill: any) => skill.skillID),
          interviewerRelevantExperience: botSkillDetails.map((skill: any) => skill.candRelExperience),
          Mandatory: botSkillDetails.map((skill: any) => skill.isRequired),
          botInterviewTotalQuestion: totalQuestions,
          botInterviewQualifyingMarks: totalQuestions * 0.5,
          botInterviewTotalMarks: totalQuestions * 3,
          difficultyLevel: 'Intermediate',
          autoLevel: 'intermediate',
          botQuestionMode: 'automatic',
          relatedSkillMode: 'manual'
        };
      case 2:
        const isTechnical = roundOption.name === 'Virtual Technical';
        const interviewRoundSkills: any[] = [];
        if (isTechnical) {
          this.reqSkillSelectionList.forEach((skill: any) => {
            if (!skill || skill.skillID === null) {
              return;
            }
            const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
            const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
            let experienceValue = 0;
            if (typeof skill.experience === 'number') {
              experienceValue = skill.experience;
            } else if (skill.years && skill.months) {
              experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
            }
            const candidateYears = Math.round((experienceValue || 0) / 12);
            const defaultInterviewerExp = candidateYears + 3;
            interviewRoundSkills.push({
              skillID: skillIdValue,
              skillName: skillNameValue,
              candRelExperience: experienceValue,
              intRelExp: defaultInterviewerExp,
              isMandatory: true,
              isRequired: true,
              candidateRelativeExperience: experienceValue,
              interviewerRelativeExperience: defaultInterviewerExp,
              isActive: true,
              isDeleted: false,
              jobPostInterviewDetailID: 0,
              jobPostInterviewRoundSkillDetailsID: 0
            });
          });
          this.desSkillSelectionList.forEach((skill: any) => {
            if (!skill || skill.skillID === null) {
              return;
            }
            const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
            const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
            let experienceValue = 0;
            if (typeof skill.experience === 'number') {
              experienceValue = skill.experience;
            } else if (skill.years && skill.months) {
              experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
            }
            const candidateYears = Math.round((experienceValue || 0) / 12);
            const defaultInterviewerExp = candidateYears + 3;
            interviewRoundSkills.push({
              skillID: skillIdValue,
              skillName: skillNameValue,
              candRelExperience: experienceValue,
              intRelExp: defaultInterviewerExp,
              isMandatory: false,
              isRequired: false,
              candidateRelativeExperience: experienceValue,
              interviewerRelativeExperience: defaultInterviewerExp,
              isActive: true,
              isDeleted: false,
              jobPostInterviewDetailID: 0,
              jobPostInterviewRoundSkillDetailsID: 0
            });
          });
        }
        return {
          ...baseRound,
          interviewingType: isTechnical ? 'Technical' : 'Non-Technical',
          isCodeTest: isTechnical,
          includeExternalInterviewer: false,
          IsVerifiedExternalInterviewer: false,
          interviewRoundSkills: interviewRoundSkills,
          jobPostInterviewRoundSkillDetails: interviewRoundSkills,
          skills: interviewRoundSkills.map((skill: any) => skill.skillID),
          interviewerRelevantExperience: interviewRoundSkills.map((skill: any) => skill.intRelExp),
          Mandatory: interviewRoundSkills.map((skill: any) => skill.isMandatory),
          difficultyLevels: 'Intermediate',
          jobPostID: 0,
          jobPostInterviewDetailID: 0,
          botInterviewLevel: null,
          botInterviewOptions: null,
          botInterviewQualifyingMarks: null,
          botInterviewTopic: null,
          botInterviewTotalMarks: null,
          botInterviewTotalQuestion: null,
          internalInterviewerIds: []
        };
      case 3:
        return {
          ...baseRound,
          includeExternalInterviewer: false,
          IsVerifiedExternalInterviewer: false,
          difficultyLevels: 'Intermediate',
          jobPostID: 0,
          jobPostInterviewDetailID: 0,
          botInterviewLevel: null,
          botInterviewOptions: null,
          botInterviewQualifyingMarks: null,
          botInterviewTopic: null,
          botInterviewTotalMarks: null,
          botInterviewTotalQuestion: null,
          internalInterviewerIds: []
        };
      case 4:
        const codingTestSkills: any[] = [];
        this.reqSkillSelectionList.forEach((skill: any) => {
          if (!skill || skill.skillID === null) {
            return;
          }
          const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
          const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
          let experienceValue = 0;
          if (typeof skill.experience === 'number') {
            experienceValue = skill.experience;
          } else if (skill.years && skill.months) {
            experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
          }
          const candidateYears = Math.round((experienceValue || 0) / 12);
          const defaultInterviewerExp = candidateYears + 3;
          codingTestSkills.push({
            skillID: skillIdValue,
            skillName: skillNameValue,
            candRelExperience: experienceValue,
            intRelExp: defaultInterviewerExp,
            isMandatory: true,
            isRequired: true,
            candidateRelativeExperience: experienceValue,
            interviewerRelativeExperience: defaultInterviewerExp,
            isActive: true,
            isDeleted: false,
            jobPostInterviewDetailID: 0,
            jobPostInterviewRoundSkillDetailsID: 0
          });
        });
        this.desSkillSelectionList.forEach((skill: any) => {
          if (!skill || skill.skillID === null) {
            return;
          }
          const skillIdValue = typeof skill.skillID === 'object' ? skill.skillID.skillID : skill.skillID;
          const skillNameValue = skill.skillName || (typeof skill.skillID === 'object' ? skill.skillID.skillName : this.skillOptions.find((s: any) => s.skillID === skillIdValue)?.skillName) || '';
          let experienceValue = 0;
          if (typeof skill.experience === 'number') {
            experienceValue = skill.experience;
          } else if (skill.years && skill.months) {
            experienceValue = (skill.years.value || 0) * 12 + (skill.months.value || 0);
          }
          const candidateYears = Math.round((experienceValue || 0) / 12);
          const defaultInterviewerExp = candidateYears + 3;
          codingTestSkills.push({
            skillID: skillIdValue,
            skillName: skillNameValue,
            candRelExperience: experienceValue,
            intRelExp: defaultInterviewerExp,
            isMandatory: false,
            isRequired: false,
            candidateRelativeExperience: experienceValue,
            interviewerRelativeExperience: defaultInterviewerExp,
            isActive: true,
            isDeleted: false,
            jobPostInterviewDetailID: 0,
            jobPostInterviewRoundSkillDetailsID: 0
          });
        });
        return {
          ...baseRound,
          interviewingType: 'Technical',
          isCodeTest: true,
          includeExternalInterviewer: false,
          IsVerifiedExternalInterviewer: false,
          interviewRoundSkills: codingTestSkills,
          jobPostInterviewRoundSkillDetails: codingTestSkills,
          skills: codingTestSkills.map((skill: any) => skill.skillID),
          interviewerRelevantExperience: codingTestSkills.map((skill: any) => skill.intRelExp),
          Mandatory: codingTestSkills.map((skill: any) => skill.isMandatory),
          difficultyLevels: 'Intermediate',
          codingInterviewTime: 30,
          codingTestPassPercentage: 50,
          codingTestAttempts: 1,
          jobPostID: 0,
          jobPostInterviewDetailID: 0,
          botInterviewLevel: null,
          botInterviewOptions: null,
          botInterviewQualifyingMarks: null,
          botInterviewTopic: null,
          botInterviewTotalMarks: null,
          botInterviewTotalQuestion: null,
          internalInterviewerIds: []
        };
      case 5:
        const defaultTelephonicQuestions = [
          { questionID: null, question: 'Tell me about yourself.', answer: '', isDefault: true, timePerQuestion: null },
          { questionID: null, question: 'Why are you interested in this position?', answer: '', isDefault: true, timePerQuestion: null },
          { questionID: null, question: 'What are your strengths and weaknesses?', answer: '', isDefault: true, timePerQuestion: null },
          { questionID: null, question: 'Why do you want to leave your current job?', answer: '', isDefault: true, timePerQuestion: null },
          { questionID: null, question: 'Where do you see yourself in 5 years?', answer: '', isDefault: true, timePerQuestion: null },
          { questionID: null, question: 'What is your expected salary?', answer: '', isDefault: true, timePerQuestion: null },
          { questionID: null, question: 'Do you have any questions for us?', answer: '', isDefault: true, timePerQuestion: null }
        ];
        return {
          ...baseRound,
          interviewingType: 'HR',
          telephonicInterviewQuestions: defaultTelephonicQuestions,
          welcomeInterviewMessage: null,
          interviewRoundSkills: [],
          jobPostBotInterviewRoundSkillDetails: [],
          includeExternalInterviewer: false,
          IsVerifiedExternalInterviewer: false,
          difficultyLevels: 'Intermediate',
          jobPostID: 0,
          jobPostInterviewDetailID: 0,
          botInterviewLevel: null,
          botInterviewOptions: null,
          botInterviewQualifyingMarks: null,
          botInterviewTopic: null,
          botInterviewTotalMarks: null,
          botInterviewTotalQuestion: null,
          internalInterviewerIds: []
        };
      default:
        return baseRound;
    }
  }
  reorderConfiguredRounds(event: DragEvent): void {
    if (this.draggedConfiguredRoundIndex === -1) return;
    const dropTarget = event.target as HTMLElement;
    const configuredRoundCard = dropTarget.closest('.configured-round-card');
    const dropZone = dropTarget.closest('.rounds-drop-zone');
    if (configuredRoundCard && dropZone) {
      const configuredRoundsContainer = dropZone.querySelector('.configured-rounds');
      if (configuredRoundsContainer) {
        const cards = Array.from(configuredRoundsContainer.children);
        const targetIndex = cards.indexOf(configuredRoundCard);
        if (targetIndex !== -1 && targetIndex !== this.draggedConfiguredRoundIndex) {
          const rounds = [ ...this.jobInterviewRounds ];
          const [ movedRound ] = rounds.splice(this.draggedConfiguredRoundIndex, 1);
          rounds.splice(targetIndex, 0, movedRound);
          rounds.forEach((round, index) => {
            round.round = index + 1;
          });
          this.jobInterviewRounds = rounds;
          this.cdr.detectChanges();
        }
      }
    }
  }
  getDropIndex(event: DragEvent): number {
    const dropTarget = event.target as HTMLElement;
    const dropZone = dropTarget.closest('.rounds-drop-zone');
    if (!dropZone) return -1;
    const configuredRoundsContainer = dropZone.querySelector('.configured-rounds');
    if (!configuredRoundsContainer) return -1;
    const cards = Array.from(configuredRoundsContainer.children);
    const rect = configuredRoundsContainer.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[ i ] as HTMLElement;
      const cardRect = card.getBoundingClientRect();
      const cardLeft = cardRect.left - rect.left;
      const cardRight = cardLeft + card.offsetWidth;
      if (mouseX >= cardLeft && mouseX <= cardRight) {
        return i;
      }
    }
    if (cards.length > 0) {
      const firstCard = cards[ 0 ] as HTMLElement;
      const lastCard = cards[ cards.length - 1 ] as HTMLElement;
      const firstCardLeft = firstCard.getBoundingClientRect().left - rect.left;
      const lastCardRight = lastCard.getBoundingClientRect().right - rect.left;
      if (mouseX < firstCardLeft) {
        return 0;
      } else if (mouseX > lastCardRight) {
        return cards.length;
      }
    }
    return cards.length;
  }
  getRoundIcon(interviewType: number): string {
    const roundOption = this.availableRoundOptions.find(option => option.interviewType === interviewType);
    return roundOption ? roundOption.icon : 'assets/images-v2/default.svg';
  }
  getRoundIconWithType(interviewType: number, interviewingType?: string): string {
    if (interviewType === 2) {
      if (interviewingType === 'Non-Technical') {
        const nonTechnicalOption = this.availableRoundOptions.find(option =>
          option.interviewType === 2 && option.name === 'Virtual Non-technical'
        );
        return nonTechnicalOption ? nonTechnicalOption.icon : 'assets/images-v2/default.svg';
      } else {
        const technicalOption = this.availableRoundOptions.find(option =>
          option.interviewType === 2 && option.name === 'Virtual Technical'
        );
        return technicalOption ? technicalOption.icon : 'assets/images-v2/default.svg';
      }
    }
    const roundOption = this.availableRoundOptions.find(option => option.interviewType === interviewType);
    return roundOption ? roundOption.icon : 'assets/images-v2/default.svg';
  }
  getRoundName(interviewType: number, interviewingType?: string): string {
    if (interviewType === 2) {
      return interviewingType === 'Non-Technical' ? 'Virtual Non-technical' : 'Virtual Technical';
    }
    const roundOption = this.availableRoundOptions.find(option => option.interviewType === interviewType);
    return roundOption ? roundOption.name : 'Unknown Round';
  }
  updateRoundSetting(round: any, property: string, value: any): void {
    let actualValue = value;
    if (value && typeof value === 'object' && value.value !== undefined) {
      actualValue = value.value;
    } else if (value && typeof value === 'object' && value.label !== undefined) {
      actualValue = value.label;
    }
    round[ property ] = actualValue;
    if (round.interviewType === 4 && property === 'difficultyLevel' && this.jobPostInterviewFormGroup) {
      this.jobPostInterviewFormGroup.get('difficultyLevels')?.setValue(actualValue);
    }
  }
  getRoundOrder(): string {
    if (this.jobInterviewRounds.length === 0) {
      return 'No rounds configured';
    }
    const roundNames = this.jobInterviewRounds.map((round, index) =>
      `Round ${index + 1}: ${this.getRoundName(round.interviewType, round.interviewingType)}`
    );
    return roundNames.join(' → ');
  }
  getDefaultRequiredSkillsQuestions(round: any): number {
    const count = this.getRequiredSkillCountForRound(round);
    return count * this.questionsPerRequiredSkill;
  }
  getDefaultDesiredSkillsQuestions(round: any): number {
    const count = this.getDesiredSkillCountForRound(round);
    return count * this.questionsPerDesiredSkill;
  }
  private skillIdsMatch(a: any, b: any): boolean {
    const toId = (v: any) => (v != null && typeof v === 'object' && 'skillID' in v) ? v.skillID : v;
    const idA = toId(a);
    const idB = toId(b);
    if (idA == null && idB == null) return true;
    if (idA == null || idB == null) return false;
    const na = Number(idA);
    const nb = Number(idB);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na === nb;
    return idA === idB;
  }
  private getRequiredSkillCountForRound(round: any): number {
    if (!round) return 0;
    if (round.jobPostBotInterviewRoundSkillDetails?.length) {
      return round.jobPostBotInterviewRoundSkillDetails.filter(
        (s: any) => s.isRequired === true || s.isRequired === 'isRequired' || s.IsRequired === true
      ).length;
    }
    return this.reqSkillSelectionList.filter(s => s?.skillID !== null).length;
  }
  private getDesiredSkillCountForRound(round: any): number {
    if (!round) return 0;
    if (round.jobPostBotInterviewRoundSkillDetails?.length) {
      return round.jobPostBotInterviewRoundSkillDetails.filter(
        (s: any) => !s.isRequired && s.isRequired !== 'isRequired' && s.IsRequired !== true
      ).length;
    }
    return this.desSkillSelectionList.filter(s => s?.skillID !== null).length;
  }
  private getRequiredAndDesiredQuestionsFromRound(round: any): { required: number; desired: number } {
    const storedRequired = round?.requiredSkillsQuestions ?? round?.RequiredSkillsQuestions;
    const storedDesired = round?.desiredSkillsQuestions ?? round?.DesiredSkillsQuestions;
    if (storedRequired != null && storedDesired != null) {
      return { required: Number(storedRequired), desired: Number(storedDesired) };
    }
    const details = round?.jobPostBotInterviewRoundSkillDetails || [];
    let requiredSum = 0;
    let desiredSum = 0;
    details.forEach((s: any) => {
      const q = (Number(s.beginner) || 0) + (Number(s.intermediate) || 0) + (Number(s.expert) || 0);
      const isRequired = s.isRequired === true || s.isRequired === 'isRequired' || s.IsRequired === true;
      if (isRequired) {
        requiredSum += q;
      } else {
        desiredSum += q;
      }
    });
    if (requiredSum > 0 || desiredSum > 0) {
      return { required: requiredSum, desired: desiredSum };
    }
    const total = round?.totalQuestions ?? round?.botInterviewTotalQuestion ?? 20;
    const reqCount = this.getRequiredSkillCountForRound(round);
    const desCount = this.getDesiredSkillCountForRound(round);
    const totalCount = reqCount + desCount;
    if (totalCount === 0) return { required: total, desired: 0 };
    const required = Math.round((reqCount / totalCount) * total);
    return { required, desired: total - required };
  }
  getCardDisplayValue(round: any, property: string, defaultValue: any): any {
    if (round) {
      if (property === 'requiredSkillsQuestions') {
        const value = round.requiredSkillsQuestions ?? round.RequiredSkillsQuestions ?? round[ property ] ?? defaultValue;
        return value;
      }
      if (property === 'desiredSkillsQuestions') {
        const value = round.desiredSkillsQuestions ?? round.DesiredSkillsQuestions ?? round[ property ] ?? defaultValue;
        return value;
      }
      if (property === 'totalQuestions') {
        const value = round.botInterviewTotalQuestion || round[ property ] || defaultValue;
        return value;
      }
      if (property === 'difficultyLevel') {
        const value = round[ property ] || round.difficultyLevels || defaultValue;
        return value;
      }
      if (property === 'difficultyLevels') {
        const value = round[ property ] || round.difficultyLevel || defaultValue;
        return value;
      }
      const value = round[ property ] !== undefined && round[ property ] !== null ? round[ property ] : defaultValue;
      return value;
    }
    return defaultValue;
  }
  getSelectedOptionForDropdown(round: any, property: string, options: any[], defaultValue: any): any {
    if (round) {
      let currentValue = round[ property ];
      if (property === 'difficultyLevel' && !currentValue && round.difficultyLevels) {
        currentValue = round.difficultyLevels;
      } else if (property === 'difficultyLevels' && !currentValue && round.difficultyLevel) {
        currentValue = round.difficultyLevel;
      }
      if (currentValue !== undefined && currentValue !== null) {
        let selectedOption;
        if (typeof currentValue === 'object' && currentValue !== null) {
          if (currentValue.value !== undefined) {
            selectedOption = options.find(option => option.value === currentValue.value);
          } else if (currentValue.label !== undefined) {
            selectedOption = options.find(option => option.label === currentValue.label);
          }
        } else {
          selectedOption = options.find(option => option.value === currentValue || option.label === currentValue);
          if (!selectedOption && (round.interviewType === 2 || round.interviewType === 4) && property === 'difficultyLevels') {
            const botInterviewValues = [ 'Beginner', 'Intermediate', 'Expert' ];
            if (botInterviewValues.includes(currentValue)) {
              const difficultyMapping: { [ key: string ]: string } = {
                'Beginner': 'Beginner',
                'Intermediate': 'Intermediate',
                'Expert': 'Expert'
              };
              const mappedValue = difficultyMapping[ currentValue ];
              if (mappedValue) {
                selectedOption = options.find(option => option.value === mappedValue || option.label === mappedValue);
              }
            }
          }
        }
        return selectedOption || defaultValue;
      }
    }
    return defaultValue;
  }
  toggleSetting(round: any, property: string, value: any): void {
    const boolValue = Boolean(value);
    const roundIndex = this.jobInterviewRounds.findIndex(r => r === round);
    if (roundIndex !== -1) {
      this.jobInterviewRounds[ roundIndex ][ property ] = boolValue;
      if (property === 'isCodeTest') {
        this.isCodingTestEnabled = boolValue;
      }
      if (property === 'isFacialTracking') {
        this.isFacialTracking = boolValue;
      }
      if (property === 'includeExternalInterviewer') {
        if (!boolValue) {
          this.jobInterviewRounds[ roundIndex ][ 'isIdVerifiedInterviewer' ] = false;
          this.jobInterviewRounds[ roundIndex ][ 'hourlyRate' ] = 0;
          this.jobInterviewRounds[ roundIndex ][ 'selectedExternalInterviewers' ] = [];
        } else {
          this.jobInterviewRounds[ roundIndex ][ 'hourlyRate' ] = 30;
          this.selectedDataIndexWhileEditing = roundIndex;
          this.ExternalInterviewer = true;
          if (this.jobInterviewRounds[ roundIndex ][ 'selectedExternalInterviewers' ]) {
            this.selectedInterviewers = [ ...this.jobInterviewRounds[ roundIndex ][ 'selectedExternalInterviewers' ] ];
          } else {
            this.selectedInterviewers = [];
          }
          setTimeout(() => {
            this.openExternalInterviewersDialog();
          }, 100);
        }
      }
      if (property === 'isFacialTracking' && this.jobPostInterviewFormGroup) {
        this.jobPostInterviewFormGroup.get('isFacialTracking')?.setValue(boolValue);
      }
      if (round.interviewType === 1 && boolValue) {
        const totalQuestions = round.totalQuestions || 20;
        const difficultyLevel = round.botAutoLevel || 'intermediate';
        const hasProblemSolvingQuestions = this.botInterviewRoundFromArray?.controls.some((ctrl: any) => {
          if (this.isProblemSolvingSkill(ctrl.value)) {
            const beginnerValue = ctrl.get('beginner')?.value;
            const intermediateValue = ctrl.get('intermediate')?.value;
            const expertValue = ctrl.get('expert')?.value;
            const hasBeginnerQuestions = beginnerValue && beginnerValue !== '' && Number(beginnerValue) > 0;
            const hasIntermediateQuestions = intermediateValue && intermediateValue !== '' && Number(intermediateValue) > 0;
            const hasExpertQuestions = expertValue && expertValue !== '' && Number(expertValue) > 0;
            return hasBeginnerQuestions || hasIntermediateQuestions || hasExpertQuestions;
          }
          return false;
        });
        if (!hasProblemSolvingQuestions) {
          setTimeout(() => {
            this.prefillTableForBotLevel(difficultyLevel, totalQuestions);
          }, 100);
        }
      }
      const propertyName = this.getPropertyDisplayName(property);
      this.toastService.add({
        summary: 'Setting Updated',
        severity: 'success',
        detail: `${propertyName} has been ${boolValue ? 'enabled' : 'disabled'} for Round ${roundIndex + 1}`,
        life: 2000
      });
      this.cdr.detectChanges();
    }
  }
  updateRoundSettingFromCard(round: any, property: string, value: any): void {
    let actualValue = value;
    if (value && typeof value === 'object' && value.value !== undefined) {
      actualValue = value.value;
    } else if (value && typeof value === 'object' && value.label !== undefined) {
      actualValue = value.label;
    }
    if (property === 'totalQuestions' && typeof actualValue === 'string') {
      if (actualValue.trim() === '') {
        actualValue = 20;
      } else {
        const parsedValue = parseInt(actualValue, 10);
        if (isNaN(parsedValue) || parsedValue < 1) {
          actualValue = 20;
        } else if (parsedValue > 100) {
          actualValue = 100;
        } else {
          actualValue = parsedValue;
        }
      }
    }
    const roundIndex = this.jobInterviewRounds.findIndex(r => r === round);
    if (roundIndex !== -1) {
      this.jobInterviewRounds[ roundIndex ][ property ] = actualValue;
      if (this.jobPostInterviewFormGroup && this.jobPostInterviewFormGroup.get(property)) {
        this.jobPostInterviewFormGroup.get(property)?.setValue(actualValue);
      }
      if (property === 'requiredSkillsQuestions' || property === 'desiredSkillsQuestions') {
        if (round.interviewType === 1) {
          this.jobInterviewRounds[ roundIndex ][ property ] = actualValue;
          const r = this.jobInterviewRounds[ roundIndex ];
          const requiredQ = property === 'requiredSkillsQuestions' ? actualValue : (r.requiredSkillsQuestions ?? this.getDefaultRequiredSkillsQuestions(round));
          const desiredQ = property === 'desiredSkillsQuestions' ? actualValue : (r.desiredSkillsQuestions ?? this.getDefaultDesiredSkillsQuestions(round));
          this.jobInterviewRounds[ roundIndex ].totalQuestions = requiredQ + desiredQ;
          this.jobInterviewRounds[ roundIndex ].botInterviewTotalQuestion = requiredQ + desiredQ;
          this.jobInterviewRounds[ roundIndex ].forceRecalculateBotDistribution = true;
          if (round.botQuestionMode === 'automatic' && round.botAutoLevel) {
            setTimeout(() => {
              if (this.botInterviewRoundFromArray && this.botInterviewRoundFromArray.controls.length > 0) {
                this.prefillTableForBotLevel(round.botAutoLevel, requiredQ, desiredQ);
              }
            }, 100);
          }
        }
      } else if (property === 'difficultyLevel' || property === 'difficultyLevels') {
        if (round.interviewType === 1) {
          const difficultyMapping: { [ key: string ]: 'beginner' | 'intermediate' | 'expert' } = {
            'Beginner': 'beginner',
            'Intermediate': 'intermediate',
            'Expert': 'expert',
            'beginner': 'beginner',
            'intermediate': 'intermediate',
            'expert': 'expert'
          };
          const mappedLevel = difficultyMapping[ actualValue ] || null;
          this.jobInterviewRounds[ roundIndex ].autoLevel = mappedLevel;
          this.jobInterviewRounds[ roundIndex ].botAutoLevel = mappedLevel;
          this.jobInterviewRounds[ roundIndex ].difficultyLevel = actualValue;
          if (this.jobPostInterviewFormGroup) {
            this.jobPostInterviewFormGroup.get('difficultyLevels')?.setValue(actualValue);
          }
          if (!round.botQuestionMode) {
            round.botQuestionMode = 'automatic';
            this.jobInterviewRounds[ roundIndex ].botQuestionMode = 'automatic';
          }
          if (round.botQuestionMode === 'automatic' && this.jobInterviewRounds[ roundIndex ].botAutoLevel) {
            const { required, desired } = this.getRequiredAndDesiredQuestionsFromRound(this.jobInterviewRounds[ roundIndex ]);
            const totalQuestions = required + desired;
            setTimeout(() => {
              if (this.botInterviewRoundFromArray && this.botInterviewRoundFromArray.controls.length > 0) {
                this.updateQuestionDistributionForDifficultyLevel(this.jobInterviewRounds[ roundIndex ].botAutoLevel, required, desired);
                this.updatePassPercentageForBotDifficultyLevel(this.jobInterviewRounds[ roundIndex ].botAutoLevel);
                this.updateRoundDataWithNewQuestionDistribution(roundIndex, this.jobInterviewRounds[ roundIndex ].botAutoLevel, totalQuestions);
              }
            }, 100);
          }
        } else if (round.interviewType === 4) {
          this.jobInterviewRounds[ roundIndex ].difficultyLevels = actualValue;
          if (this.jobPostInterviewFormGroup) {
            this.jobPostInterviewFormGroup.get('difficultyLevels')?.setValue(actualValue);
          }
        } else if (round.interviewType === 2) {
          this.jobInterviewRounds[ roundIndex ].difficultyLevels = actualValue;
          this.jobInterviewRounds[ roundIndex ].difficultyLevel = null;
          this.jobInterviewRounds[ roundIndex ].autoLevel = null;
          this.jobInterviewRounds[ roundIndex ].botAutoLevel = null;
          if (this.jobPostInterviewFormGroup) {
            this.jobPostInterviewFormGroup.get('difficultyLevels')?.setValue(actualValue);
          }
        }
      }
      this.cdr.detectChanges();
    }
  }
  onQuestionsInputFocus(event: any): void {
    event.target.select();
  }
  onRequiredSkillsQuestionsInput(event: any, round: any): void {
    const value = event.target.value;
    if (value === '' || value === null || value === undefined) return;
    const parsedValue = parseInt(value.toString(), 10);
    if (!isNaN(parsedValue) && parsedValue >= 0 && parsedValue <= 100) {
      this.updateRoundSettingFromCard(round, 'requiredSkillsQuestions', parsedValue);
    }
  }
  onDesiredSkillsQuestionsInput(event: any, round: any): void {
    const value = event.target.value;
    if (value === '' || value === null || value === undefined) return;
    const parsedValue = parseInt(value.toString(), 10);
    if (!isNaN(parsedValue) && parsedValue >= 0 && parsedValue <= 100) {
      this.updateRoundSettingFromCard(round, 'desiredSkillsQuestions', parsedValue);
    }
  }
  validateAndUpdateRequiredSkillsQuestions(round: any, value: any): void {
    const defaultVal = this.getDefaultRequiredSkillsQuestions(round);
    let finalValue = defaultVal;
    if (value !== null && value !== undefined && value.toString().trim() !== '') {
      const parsedValue = parseInt(value.toString(), 10);
      if (!isNaN(parsedValue) && parsedValue >= 0 && parsedValue <= 100) {
        finalValue = parsedValue;
      }
    }
    this.updateRoundSettingFromCard(round, 'requiredSkillsQuestions', finalValue);
  }
  validateAndUpdateDesiredSkillsQuestions(round: any, value: any): void {
    const defaultVal = this.getDefaultDesiredSkillsQuestions(round);
    let finalValue = defaultVal;
    if (value !== null && value !== undefined && value.toString().trim() !== '') {
      const parsedValue = parseInt(value.toString(), 10);
      if (!isNaN(parsedValue) && parsedValue >= 0 && parsedValue <= 100) {
        finalValue = parsedValue;
      }
    }
    this.updateRoundSettingFromCard(round, 'desiredSkillsQuestions', finalValue);
  }
  private hasExistingCustomQuestionDistributions(): boolean {
    if (!this.botInterviewRoundFromArray?.controls) return false;
    return this.botInterviewRoundFromArray.controls.some((ctrl: any) => {
      const totalQuestions = (ctrl.get('beginner')?.value || 0) +
        (ctrl.get('intermediate')?.value || 0) +
        (ctrl.get('expert')?.value || 0);
      return totalQuestions > 0;
    });
  }
  private hasExistingRoundCustomQuestionDistributions(existingRound: any): boolean {
    if (!existingRound?.jobPostBotInterviewRoundSkillDetails?.length) {
      return false;
    }
    const result = existingRound.jobPostBotInterviewRoundSkillDetails.some((skill: any) => {
      const skillName = skill.skillName?.toLowerCase();
      const isProblemSolving = skillName?.includes('problem solving');
      let totalQuestions: number;
      if (isProblemSolving) {
        const beginnerValue = skill.beginner && skill.beginner !== '' ? Number(skill.beginner) : 0;
        const intermediateValue = skill.intermediate && skill.intermediate !== '' ? Number(skill.intermediate) : 0;
        const expertValue = skill.expert && skill.expert !== '' ? Number(skill.expert) : 0;
        totalQuestions = beginnerValue + intermediateValue + expertValue;
      } else {
        totalQuestions = (skill.beginner || 0) + (skill.intermediate || 0) + (skill.expert || 0);
      }
      if (totalQuestions === 0) return false;
      const beginnerCount = skill.beginner || 0;
      const intermediateCount = skill.intermediate || 0;
      const expertCount = skill.expert || 0;
      const hasMultipleLevels = [ beginnerCount, intermediateCount, expertCount ].filter(count => count > 0).length > 1;
      const skills = existingRound.jobPostBotInterviewRoundSkillDetails.length;
      const expectedPerSkill = Math.floor(existingRound.totalQuestions / skills);
      const isEvenlyDistributed = Math.abs(totalQuestions - expectedPerSkill) <= 2;
      const isCustom = !isEvenlyDistributed || hasMultipleLevels;
      return isCustom;
    });
    return result;
  }
  getPropertyDisplayName(property: string): string {
    const propertyNames: { [ key: string ]: string } = {
      'isAutomatic': 'Automatic Schedule',
      'byPassSkillSet': 'Bypass Skillset',
      'isFacialTracking': 'Facial Expression Tracking',
      'includeExternalInterviewer': 'Include Freelance Interviewer',
      'isCodeTest': 'Coding Test',
      'isIdVerifiedInterviewer': 'ID Verified Interviewers',
      'totalQuestions': 'Total Questions',
      'requiredSkillsQuestions': 'Required Skills Questions',
      'desiredSkillsQuestions': 'Desired Skills Questions',
      'difficultyLevel': 'Difficulty Level'
    };
    return propertyNames[ property ] || property;
  }
  getEvaluationCriteriaDisplayText(round: any): string {
    if (!round) return 'Intermediate';
    const communication = Number(round.communication) || 3;
    const technicalAbility = Number(round.technicalAbilty) || 3;
    const attitude = Number(round.attitude) || 3;
    const presentation = Number(round.presentation) || 3;
    if (communication === technicalAbility &&
      technicalAbility === attitude &&
      attitude === presentation) {
      const difficulty = this.getDifficultyLabel(communication);
      return difficulty;
    } else {
      return 'Customised';
    }
  }
  private getDifficultyLabel(value: number): string {
    switch (value) {
      case 1: return 'Very Easy';
      case 2: return 'Easy';
      case 3: return 'Medium';
      case 4: return 'Hard';
      case 5: return 'Very Hard';
      default: return 'Medium';
    }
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
        this.difficultyLevelPassPercentages[ difficultyLevel ] = passPercentage;
      }
    });
    const questionsPerRequired = this.clientConfigurations.find(
      c => c.paramType === 'QUESTIONS_PER_REQUIRED_SKILL'
    );
    const questionsPerDesired = this.clientConfigurations.find(
      c => c.paramType === 'QUESTIONS_PER_DESIRED_SKILL'
    );
    this.questionsPerRequiredSkill = questionsPerRequired?.paramValue
      ? Math.max(1, parseInt(questionsPerRequired.paramValue, 10) || 5)
      : 5;
    this.questionsPerDesiredSkill = questionsPerDesired?.paramValue
      ? Math.max(0, parseInt(questionsPerDesired.paramValue, 10) ?? 3)
      : 3;
  }
  updatePassPercentageForBotDifficultyLevel(level: 'beginner' | 'intermediate' | 'expert'): void {
    const difficultyMapping: { [ key: string ]: string } = {
      'beginner': 'Beginner',
      'intermediate': 'Intermediate',
      'expert': 'Expert'
    };
    const difficultyLevel = difficultyMapping[ level ];
    const defaultPassPercentage = this.difficultyLevelPassPercentages[ difficultyLevel ] || 50;
    this.botInterviewRoundFromArray.controls.forEach((control: any) => {
      if (control instanceof FormGroup) {
        const beginnerQuestions = Number(control.get('beginner')?.value) || 0;
        const intermediateQuestions = Number(control.get('intermediate')?.value) || 0;
        const expertQuestions = Number(control.get('expert')?.value) || 0;
        const totalQuestions = beginnerQuestions + intermediateQuestions + expertQuestions;
        const currentPassPercentage = control.get('passPercentage')?.value;
        const skillName = control.get('skillName')?.value;
        if (totalQuestions > 0) {
          if (!currentPassPercentage || currentPassPercentage === 50 || currentPassPercentage === '') {
            control.get('passPercentage')?.setValue(defaultPassPercentage);
          } else {
          }
        } else {
          const skillNameLower = skillName?.toLowerCase();
          if (skillNameLower?.includes('problem solving')) {
            control.get('passPercentage')?.setValue('');
          } else {
            control.get('passPercentage')?.setValue(0);
          }
        }
      }
    });
  }
  updateRoundDataWithNewQuestionDistribution(roundIndex: number, level: 'beginner' | 'intermediate' | 'expert', totalQuestions: number): void {
    if (!this.botInterviewRoundFromArray || roundIndex < 0 || roundIndex >= this.jobInterviewRounds.length) {
      return;
    }
    const round = this.jobInterviewRounds[ roundIndex ];
    if (!round.jobPostBotInterviewRoundSkillDetails) {
      round.jobPostBotInterviewRoundSkillDetails = [];
    }
    round.jobPostBotInterviewRoundSkillDetails = [];
    this.botInterviewRoundFromArray.controls.forEach((ctrl: any) => {
      const skillName = ctrl.get('skillName')?.value?.toLowerCase();
      const isProblemSolving = skillName?.includes('problem solving');
      const skillDetail = {
        skillID: ctrl.get('skillID')?.value,
        skillName: ctrl.get('skillName')?.value,
        beginner: isProblemSolving ? (ctrl.get('beginner')?.value || '') : (Number(ctrl.get('beginner')?.value) || 0),
        intermediate: isProblemSolving ? (ctrl.get('intermediate')?.value || '') : (Number(ctrl.get('intermediate')?.value) || 0),
        expert: isProblemSolving ? (ctrl.get('expert')?.value || '') : (Number(ctrl.get('expert')?.value) || 0),
        passPercentage: isProblemSolving ? (ctrl.get('passPercentage')?.value || '') : (ctrl.get('passPercentage')?.value !== undefined ? ctrl.get('passPercentage')?.value : 50),
        isRequired: ctrl.get('isRequired')?.value || false,
        checked: ctrl.get('checked')?.value,
        candRelExperience: ctrl.get('candRelExperience')?.value || 0,
        beginnerWeightage: this.botInterview.beginnerWeightage,
        intermediateWeightage: this.botInterview.intermediateWeightage,
        expertWeightage: this.botInterview.expertWeightage,
        beginnerTimeDuration: this.botInterview.beginnerTimeDuration,
        intermediateTimeDuration: this.botInterview.intermediateTimeDuration,
        expertTimeDuration: this.botInterview.expertTimeDuration,
      };
      round.jobPostBotInterviewRoundSkillDetails.push(skillDetail);
    });
    round.difficultyLevels = level.charAt(0).toUpperCase() + level.slice(1);
    round.botAutoLevel = level;
    round.autoLevel = level;
  }
  updatePassPercentageForDifficultyLevel(difficultyLevel: string): void {
    const passPercentage = this.difficultyLevelPassPercentages[ difficultyLevel ];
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
  onDifficultyLevelChange(selectedLevel: any): void {
    if (selectedLevel) {
      const difficultyValue = selectedLevel.value || selectedLevel;
      this.updatePassPercentageForDifficultyLevel(difficultyValue);
    }
  }
  onBotDifficultyLevelChange(selectedLevel: any): void {
    if (selectedLevel && selectedLevel.value) {
      const newLevel = selectedLevel.value as 'beginner' | 'intermediate' | 'expert';
      this.botAutoLevel = newLevel;
      const { required, desired } = this.getRequiredDesiredQuestionsFromForm();
      this.updateQuestionDistributionForDifficultyLevel(newLevel, required, desired);
      this.updatePassPercentageForBotDifficultyLevel(newLevel);
      if (this.jobPostInterviewFormGroup) {
        const difficultyMapping: { [ key: string ]: string } = {
          'beginner': 'Beginner',
          'intermediate': 'Intermediate',
          'expert': 'Expert'
        };
        this.jobPostInterviewFormGroup.controls.difficultyLevels.setValue(difficultyMapping[ newLevel ]);
      }
      this.cdr.detectChanges();
    }
  }
  refreshQuestionDistribution(): void {
    if (this.botAutoLevel) {
      const { required, desired } = this.getRequiredDesiredQuestionsFromForm();
      this.updateQuestionDistributionForDifficultyLevel(this.botAutoLevel, required, desired);
    }
  }
}
