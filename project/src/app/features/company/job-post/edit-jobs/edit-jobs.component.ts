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
import { loadMasterDataAction } from '../../../../core/store/master-data/master-data.actions';
import { NewSkillUtilService } from '../../../../shared/new-skill-util.service';
import { IClientConfiguration } from '../../models/company.model';
@Component({
  selector: 'hb-edit-jobs',
  templateUrl: './edit-jobs.component.html',
  styleUrls: ['./edit-jobs.component.scss'],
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
  remoteLocationId = RemoteLocationId;
  jobPostFormGroup = new FormGroup({
    industry: new FormControl(0, []),
    jobTitle: new FormControl('', []),
    jobType: new FormControl(0, []),
    compensation: new FormControl(0, []),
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

  // Validation error properties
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

  // Skills arrays for modal management
  requiredSkills: any[] = [];
  desiredSkills: any[] = [];
  // Add properties for duplicate skill validation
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
    // {
    //   name: 'Open',
    //   code: 'REOPEN',
    // },
    {
      name: 'Onhold',
      code: 'ONHOLD',
    },
    {
      name: 'Close',
      code: 'CLOSED',
    },
    // {
    //   name: 'Draft',
    //   code: 'DRAFTED',
    // },
    {
      name: 'Open',
      code: 'ACTIVE',
    },
    // {
    //   name: 'Inactive',
    //   code: 'Inactive'
    // },
    // {
    //   name: 'Cancelled',
    //   code: 'CANCELLED',
    // },
  ];
  countRound: number = 0;
  isEditing: boolean = false;
  locationControls!: IJobPostLocationControls;
  qualificationControls!: IJobPostQualificationControls;
  qualifications: IJobPostQualificationControls[] = [];
  skillOptions: any = [];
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
  particularDataForCheckingChange: any = {};
  quillValue: any = '';
  quillConfig = {
    //toolbar: '.toolbar',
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

  // Description truncation properties
  isDescriptionExpanded: boolean = false;
  readonly MAX_DESCRIPTION_LENGTH: number = 400;

  // Client configuration properties for dynamic pass percentages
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

    this.checkurl = this.activatedRoute.snapshot.url[1].path;
    this.loadingService.showLoading();
    // this.currentCompany = this.jobPostService.getCurrentCompany();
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



              // Format cities with state and country names like in post-job component
              this.formattedCity = [];
              this.masterData?.cities?.forEach((cityData: any) => {
                let stateTemp: any = this.masterData.states.filter((stateData: any) => stateData.stateID == cityData.stateID);
                let counterTemp: any = this.masterData.countries.filter((countryData: any) => countryData.countryID == stateTemp[0].countryID);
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

              this.requiredListSkills = this.jobPostData?.jobPostSkills?.filter(
                (data: IJobPostSkill) => data?.isRequired === true
              );
              this.desiredListSKills = this.jobPostData?.jobPostSkills?.filter(
                (data: IJobPostSkill) => data?.isRequired === false
              );

              this.jobInterviewRounds.forEach((jobInterviewRounds: any) => {
                
                jobInterviewRounds.jobPostInterviewDetailID =
                  jobInterviewRounds?.jobPostInterviewDetailID ?? 0;
                jobInterviewRounds.jobPostID =
                  jobInterviewRounds?.jobPostID ?? this.jobPostID;
                if (jobInterviewRounds.interviewType == 1) {
                  jobInterviewRounds.jobPostInterviewRoundSkillDetails = []
                } else {
                  jobInterviewRounds.jobPostBotInterviewRoundSkillDetails = []
                }
                jobInterviewRounds['interviewRoundSkills'] =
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
                  console.log('Processing interview round skill:', val);
                  val.intRelExp = val.interviewerRelativeExperience;
                  val.candRelExperience = val.candidateRelativeExperience;
                  console.log('After processing - intRelExp:', val.intRelExp, 'candRelExperience:', val.candRelExperience);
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

                      const matchedSkill = this.masterData.skills.find(
                        (masterSkill) =>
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


                  // Sort the array based on the "experience" value, moving "null yrs" to the end
                  pairedArray.sort((a: any, b: any) => {
                    if (a.experience === 'null yrs') return 1; // move 'null yrs' to the end
                    if (b.experience === 'null yrs') return -1;

                    // Otherwise, compare numeric part of experience (e.g., '2 yrs')
                    let aYears = parseInt(a.experience);
                    let bYears = parseInt(b.experience);
                    return aYears - bYears;
                  });

                  // Unpair the sorted array into two separate arrays again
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
              // this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup(
              //   resp.jobPosts.data
              // );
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
                  // First, sort by isRequired in descending order (true comes first)
                  if (a.isRequired && !b.isRequired) {
                    return -1;
                  } else if (!a.isRequired && b.isRequired) {
                    return 1;
                  }

                  // If isRequired values are the same, sort by jobSkillID in ascending order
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
                  'compensation',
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
              this.skillOptions = this.masterData?.skills;
              this.filteredSkillsDesired = JSON.parse(
                JSON.stringify(this.skillOptions)
              );
              this.filteredSkillsRequired = JSON.parse(
                JSON.stringify(this.skillOptions)
              );
              // this.skillOptions =
              //   this.jobPostService.getSkillOptionsMasterData();
              this.bindMasterDataToMap(
                this.skillOptions,
                'skills',
                'skillID',
                'skillName'
              );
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
              // this.setSpecializations();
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
      // {
      //   title: 'Interviewer Designation',
      //   field: 'interviewingRole',
      // },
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

  // Description truncation methods
  getTruncatedDescription(): string {
    if (!this.jobPostData?.description) {
      return '';
    }

    const description = this.jobPostData.description;
    if (description.length <= this.MAX_DESCRIPTION_LENGTH) {
      return description;
    }

    // Remove HTML tags for length calculation
    const plainText = description.replace(/<[^>]*>/g, '');
    if (plainText.length <= this.MAX_DESCRIPTION_LENGTH) {
      return description;
    }

    // Truncate and add ellipsis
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

  fetchCompanyUsers(companyID: number | null = null): void {
    this.companyService.getCompanyUsersByID(companyID).subscribe({
      next: (res) => {
        this.companyUsers = res.data;
        this.reorderedCompanyUsers = res.data;
        this.availableWatchers = res.data;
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
      //  this.removeInterviewDetails(event.data);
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
    // this.latestValueofParticularSection = this.jobPostInterviewModel;
    this.isEditing = false;
    this.isAutomatic = true;
    this.byPassSkillSet = false;
    this.interviewModelDisplay = true;
    
    // Reset the form to ensure jobPostInterviewDetailID is 0 for new rounds
    this.jobPostInterviewFormGroup.reset();
    this.jobPostInterviewFormGroup.patchValue({
      jobPostInterviewDetailID: 0,
      round: 1
    });
    
    this.jobPostInterviewFormGroup.get('isFacialTracking')?.reset();
    
    // Reset coding test toggle and difficulty level for new rounds
    this.isCodingTestEnabled = false;
    this.showDifficultyLevel = false;
    this.jobPostInterviewFormGroup.patchValue({
      isCodeTest: false,
      difficultyLevels: null
    });
    
    // this.ExternalInterviewer = false;

    let temp = this.jobInterviewRounds.filter((data: any) => {
      if (!data.isDeleted) {
        return data;
      }
    });
    this.countRound = temp.length;
    this.resetRadio();
    
    // Populate skills for new interview round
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

  onCodingTestToggleChange(): void {
    const difficultyControl = this.jobPostInterviewFormGroup.get('difficultyLevels');

    this.showDifficultyLevel = this.isCodingTestEnabled;
    this.jobPostInterviewFormGroup.patchValue({
      isCodeTest: this.isCodingTestEnabled
    });

    if (this.isCodingTestEnabled) {
      difficultyControl?.setValidators([Validators.required]);
      
      // If we're editing and there's already a difficulty level, keep it
      if (this.isEditing && difficultyControl?.value) {
        // Keep the existing value
      } else {
        // Set default difficulty level for new coding tests
        difficultyControl?.setValue('Medium');
      }
    } else {
      difficultyControl?.setValue(null);
      difficultyControl?.clearValidators();
    }

    difficultyControl?.updateValueAndValidity();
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

  // addInterviewDetails(isFromAddMore = false) {
  //   this.isNotUpdating = false;
  //   let obtainInterviewDetailsFormGroupValue =
  //     this.jobPostInterviewFormGroup.getRawValue() as any;
  //   let data = {
  //     ...obtainInterviewDetailsFormGroupValue,
  //     round: +obtainInterviewDetailsFormGroupValue.round || 0,
  //     appearance: +obtainInterviewDetailsFormGroupValue.appearance,
  //     attitude: +obtainInterviewDetailsFormGroupValue.attitude,
  //     communication: +obtainInterviewDetailsFormGroupValue.communication,
  //     presentation: +obtainInterviewDetailsFormGroupValue.presentation,
  //     technicalAbilty: +obtainInterviewDetailsFormGroupValue.technicalAbilty,
  //     jobPostID: this.jobPostID,
  //     isDeleted: false,
  //     isActive: true
  //   };
  //   this.isNotUpdating = false;
  //   if (!this.isEditing) {
  //     this.countRound = this.jobPostInterviewModel.length + 1;
  //     data = { ...data, jobPostInterviewDetailID: 0, round: this.countRound }
  //     // const count = this.countRound + 1;
  //     this.jobPostInterviewFormGroup.get('round')?.setValue(this.countRound);
  //     this.jobPostInterviewFormGroup.controls.includeExternalInterviewer.setValue(
  //       this.ExternalInterviewer
  //     );
  //     this.jobPostInterviewModel.push(data);
  //     this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails.push(data);
  //     this.jobInterviewRounds = this.jobPostInterviewModel.map((prop) => {
  //       return {
  //         ...prop,
  //         interviewType: this.masterMapData.interviewTypes[prop.interviewType],
  //         interviewingRole:
  //           this.masterMapData.interviewerDesignations[prop.interviewingRole],

  //       };
  //     });
  //     this.countRound = this.jobPostInterviewModel.length;
  //     this.interviewRoundsLength = this.jobPostInterviewModel.length;
  //     // this.jobPostInterviewFormGroup.reset();
  //     if (isFromAddMore) {
  //       this.toastService.add({
  //         summary: 'jobPostInterviewDetails',
  //         severity: 'success',
  //         detail: 'jobPostInterviewDetails has been added successfully. Please click on Update button to save changes.',
  //       });
  //     } else {
  //       this.toastService.add({
  //         summary: 'jobPostInterviewDetails',
  //         severity: 'success',
  //         detail: 'jobPostInterviewDetails has been added successfully. Please click on Update button to save changes.',
  //       });
  //     }
  //   } else {
  //     this.jobPostInterviewModel[this.selectedDataIndexWhileEditing] = {
  //       ...this.jobPostInterviewModel[this.selectedDataIndexWhileEditing],
  //       ...data,
  //       round: this.selectedDataIndexWhileEditing + 1
  //     };
  //     let setIndexCloneUPdateOneForPayloadToo =
  //       this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails.findIndex(
  //         (item: any) =>
  //           item.jobPostInterviewDetailID ===
  //           this.jobPostInterviewModel[this.selectedDataIndexWhileEditing]
  //             .jobPostInterviewDetailID
  //       );
  //     this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails[
  //       setIndexCloneUPdateOneForPayloadToo
  //     ] = this.jobPostInterviewModel[this.selectedDataIndexWhileEditing];

  //     this.jobInterviewRounds = this.jobPostInterviewModel.map((prop: any) => {
  //       return {
  //         ...prop,
  //         interviewType: this.masterMapData.interviewTypes[prop.interviewType],
  //         interviewingRole:
  //           this.masterMapData.interviewerDesignations[prop.interviewingRole],
  //       };
  //     });
  //     this.toastService.add({
  //       summary: 'jobPostInterviewDetails',
  //       severity: 'success',
  //       detail: 'jobPostInterviewDetails has been edited successfully. Please click on Update button to save changes.',
  //     });
  //   }
  //   // this.jobPostInterviewFormGroup.reset();
  //   if (!isFromAddMore) {
  //     this.interviewModelDisplay = false;
  //   }
  // }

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
              totalPassmark + control.get('passPercentage')?.value;
            totalQuestion =
              totalQuestion +
              control.get('beginner')?.value +
              control.get('expert')?.value +
              control.get('intermediate')?.value;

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
      data['jobPostBotInterviewRoundSkillDetails'] = botData;
      data['interviewRoundSkills'] = [];
      data.botInterviewTotalQuestion = totalQuestion;
      data.botInterviewQualifyingMarks = Math.ceil(
        totalPassmark / botData.length
      );
      data.botInterviewTotalMarks =
        beginerMarks + expertmarks + intermediateMarks;
      data.includeExternalInterviewer = false;
      data.IsVerifiedExternalInterviewer = false;
      data.isFacialTracking = this.jobPostInterviewFormGroup.get('isFacialTracking')?.value ?? false;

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
        
        // Add to jobInterviewRounds
        this.jobInterviewRounds.push({ ...data, round: temp.length + 1 });
        
        // Add to cloned data for payload preparation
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
        // Update existing round
        this.jobInterviewRounds[this.selectedDataIndexWhileEditing] = data;
        
        // Update in cloned data
        let setIndexCloneUPdateOneForPayloadToo =
          this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails.findIndex(
            (item: any) =>
              item.jobPostInterviewDetailID ===
              this.jobInterviewRounds[this.selectedDataIndexWhileEditing]
                .jobPostInterviewDetailID
          );
        
        if (setIndexCloneUPdateOneForPayloadToo !== -1) {
          this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails[
            setIndexCloneUPdateOneForPayloadToo
          ] = { ...data, isDeleted: false, isActive: true };
        }
        
        this.toastService.add({
          summary: 'Job Interview Details',
          severity: 'success',
          detail: 'Job Interview Details has been edited successfully.',
        });
      }
      this.ExternalInterviewer = false;
      data.includeExternalInterviewer = false;
      this.IsVerifiedExternalInterviewer = false;
      data.IsVerifiedExternalInterviewer = false;

      console.log('Bot interview round data:', { data });
      console.log('Updated jobInterviewRounds:', this.jobInterviewRounds);
      console.log('Updated cloned data:', this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails);

    } else {
      (data['interviewRoundSkills'] = this.interviewRoundFromArray.value),
        (data.Mandatory = data.interviewRoundSkills.map(
          (val: any) => val.isMandatory
        ));

      data.interviewerRelevantExperience = data.interviewRoundSkills.map(
        (val: any) => val.intRelExp
      );
      data.includeExternalInterviewer = this.ExternalInterviewer;
      data.IsVerifiedExternalInterviewer = this.IsVerifiedExternalInterviewer;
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

    console.log('Final jobInterviewRounds:', this.jobInterviewRounds);
    console.log('Final cloned data:', this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails);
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

    // Initialize bot difficulty levels options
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
    }
    else {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.clearValidators();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.updateValueAndValidity();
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
        return '#5cb85c'; // Green
      case 'REOPEN':
        return '#5cb85c'; // Green
      case 'ACTIVE':
        return '#5cb85c'; // Green
      case 'CLOSED':
        return '#d9534f'; // Red
      case 'CANCELLED':
        return '#d9534f'; // Red
      case 'ONHOLD':
        return '#f0ad4e'; // Orange
      case 'Inactive':
        return '#f0ad4e'; // Orange
      case 'DRAFTED':
        return '#5bc0de'; // Blue
      default:
        return '#ffffff'; // Default to white
    }
  }

  setJobDataObtained() {
    this.jobPostFormGroup.patchValue({
      industry: this.jobPostData ? this.jobPostData?.industryID : 0,
      jobTitle: this.jobPostData ? this.jobPostData?.title : '',
      jobType: this.jobPostData ? this.jobPostData?.jobTypeID : 0,
      compensation: this.jobPostData ? this.jobPostData?.maxPay : 0,
      interviewRound: this.jobPostData ? this.jobPostData?.rounds : 0,
      payScalePeriod: this.jobPostData ? this.jobPostData?.payScalePeriod : 0,
      joiningPeriod: this.jobPostData ? this.jobPostData?.joiningPeriod : 0,
      jobDescription: this.jobPostData ? this.jobPostData?.description : '',
      workPlace: this.jobPostData ? this.jobPostData?.modeOfWork : null,
      pointOfContact: this.jobPostData ? this.jobPostData?.poc : 0,
      // jobBenefits: this.jobPostData?.jobPostBenefits,
      aboutCompany: this.jobPostData ? this.jobPostData.aboutCompany : '',
      status: this.jobPostData ? this.jobPostData.status : null,
      departmentID: this.jobPostData ? this.jobPostData?.departmentID : 0,
      expiryDate: this.jobPostData?.expiryDate ? new Date(this.jobPostData.expiryDate) : null,
      requirement: this.jobPostData ? this.jobPostData?.requirement : null,
      POCIDs: this.jobPostData ? this.jobPostData?.jobPostPOCDTOs?.map((poc: any) => poc.userId ?? poc.userID) : null,
      IsVerifiedCandidate: this.jobPostData ? this.jobPostData?.IsVerifiedCandidate : false,
      watcherIDs: this.jobPostData ? this.jobPostData?.jobPostWatchers?.map((watcher: any) => watcher.userID || watcher.userId) || [] : [],
    });

    // Initialize watchers data
    this.selectedWatcherIDs = this.jobPostData?.jobPostWatchers?.map((watcher: any) => watcher.userID || watcher.userId) || [];
    this.availableWatchers = this.companyUsers || [];

    // Set country ID in location form group if available
    if (this.jobPostData?.jobPostLocations && this.jobPostData.jobPostLocations.length > 0) {
      this.locationFormGroup.patchValue({
        countryID: this.jobPostData.jobPostLocations[0]?.countryID || 0
      });
    }

    // this.jobPostData.expiryDate = new Date(this.jobPostFormGroup.get('expiryDate')?.value || '');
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
      // jobPostInterviewDetails = [...this.clonedjobDetailsUpdatingForPayload.jobPostInterviewDetails];
      jobPostInterviewDetails = [];
      let roundCountManage = 0;
      // jobPostInterviewDetails = jobPostInterviewDetails.map((jInterviewData: any) => {
      //   if (jInterviewData.isDeleted == false)
      //     roundCountManage++;
      //   return {
      //     ...jInterviewData,
      //     round: roundCountManage
      //   }
      // })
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
      //For Benefits payload workout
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
    // Add validation for all mandatory fields
    this.jobPostFormGroup.controls.jobTitle.setValidators(Validators.required);
    this.jobPostFormGroup.controls.status.setValidators(Validators.required);
    this.jobPostFormGroup.controls.jobDescription.setValidators(Validators.required);
    this.jobPostFormGroup.controls.interviewRound.setValidators(Validators.required);
    this.jobPostFormGroup.controls.desiredSkills.setValidators(Validators.required);
    this.jobPostFormGroup.controls.requiredSkills.setValidators(Validators.required);
    this.jobPostFormGroup.controls.requiredExperience.setValidators(Validators.required);
    this.jobPostFormGroup.controls.desiredExperience.setValidators(Validators.required);
    
    // Fields marked with red asterisk (*) in the HTML template
    this.jobPostFormGroup.controls.jobType.setValidators(Validators.required);
    this.jobPostFormGroup.controls.compensation.setValidators([Validators.required, Validators.min(1)]);
    this.jobPostFormGroup.controls.requirement.setValidators(Validators.required);
    this.jobPostFormGroup.controls.expiryDate.setValidators(Validators.required);
    this.jobPostFormGroup.controls.workPlace.setValidators(Validators.required);
    
    // Remove validation from non-required fields
    this.jobPostFormGroup.controls.industry.clearValidators();
    this.jobPostFormGroup.controls.departmentID.clearValidators();
    this.jobPostFormGroup.controls.jobBenefits.clearValidators();
    
    // Update validators for all affected controls
    this.jobPostFormGroup.controls.jobTitle.updateValueAndValidity();
    this.jobPostFormGroup.controls.status.updateValueAndValidity();
    this.jobPostFormGroup.controls.jobDescription.updateValueAndValidity();
    this.jobPostFormGroup.controls.interviewRound.updateValueAndValidity();
    this.jobPostFormGroup.controls.desiredSkills.updateValueAndValidity();
    this.jobPostFormGroup.controls.requiredSkills.updateValueAndValidity();
    this.jobPostFormGroup.controls.requiredExperience.updateValueAndValidity();
    this.jobPostFormGroup.controls.desiredExperience.updateValueAndValidity();
    this.jobPostFormGroup.controls.jobType.updateValueAndValidity();
    this.jobPostFormGroup.controls.compensation.updateValueAndValidity();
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
    // this.locationDisplay = false;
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
      // this.companyLocations.forEach((loc: any) => {
      //   if(loc.countryID == data.countryID && loc.cityID == data.cityID && loc.streetAddress == data.streetAddress && loc.stateID == data.stateID && loc.zipCode == data.zipCode){

      //   }
      // })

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

  addCity(city: any) {
    if (!city || !city.id) return;

    // Check if city already exists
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
        this.jobPostData.maxPay =
          this.jobPostFormGroup.controls.compensation.value || 0;
        this.jobPostData.compensation =
          this.jobPostFormGroup.controls.compensation.value || 0;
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
        this.jobPostData.poc =
          this.jobPostFormGroup.controls.pointOfContact.value;
        const selectedPOCIDs = this.jobPostFormGroup.controls.POCIDs.value;
        this.pocIdPayload = selectedPOCIDs;
        this.jobPostData.jobPostPOCDTOs = selectedPOCIDs?.map((pocID: any) => {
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
        this.jobPostFormGroup.patchValue({
          expiryDate: this.jobPostData.expiryDate,
        });
        this.jobPostData.IsVerifiedCandidate = this.jobPostFormGroup.controls.IsVerifiedCandidate.value;
        const {
          jobPostID,
          industryID,
          jobTypeID,
          minpay,
          maxPay,
          minPay,
          rounds,
          payScalePeriod,
          joiningPeriod,
          modeOfWork,
          poc,
          jobPostPOCDTOs,
          aboutCompany,
          expiryDate,
          requirement,
          compensation,
          departmentID,
          IsVerifiedCandidate,
        } = this.jobPostData;
        this.updatedBasicDetailParts = {
          jobPostID,
          industryID,
          jobTypeID,
          minpay,
          maxPay,
          minPay,
          rounds,
          payScalePeriod,
          joiningPeriod,
          modeOfWork,
          poc,
          jobPostPOCDTOs,
          aboutCompany,
          expiryDate,
          requirement,
          compensation,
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
        // Validate the form before saving
        if (!this.validateHeaderForm()) {
          return; // Don't proceed if validation fails
        }

        // this.isNotUpdating = false;
        const controls = this.jobPostFormGroup.controls;
        this.jobPostData.title = controls.jobTitle.value;
        this.jobPostData.description = this.quillValue; // Use quillValue instead of form control
        this.jobPostData.status = controls.status.value;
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
        // Validate all qualifications first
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

        // Check for duplicates within the current qualifications array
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
          // In edit mode, replace all existing qualifications
          // First mark existing qualifications as deleted
          this.jobPostData.jobPostQualifications.forEach((existingQual: any) => {
            const clonedIndex = this.clonedjobDetailsUpdatingForPayload.jobPostQualifications.findIndex(
              (q: any) => q.jobPostQualificationID === existingQual.jobPostQualificationID
            );
            if (clonedIndex > -1) {
              this.clonedjobDetailsUpdatingForPayload.jobPostQualifications[clonedIndex].isDeleted = true;
            }
          });

          // Clear existing qualifications by setting length to 0 to preserve array reference
          this.jobPostData.jobPostQualifications.length = 0;
        }

        // Add all qualifications from the modal
        for (const qual of this.qualifications) {
          // Extract the ID values properly - handle both object and primitive values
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

        // Force change detection to refresh the display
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

          // Handle required skills from the new array structure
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
                // Update existing skill
                this.requiredListSkills[existingIndex] = skillData;
                const payloadIndex = this.clonedjobDetailsUpdatingForPayload.jobPostSkills.findIndex(
                  (item: any) => item.jobSkillID === this.requiredListSkills[existingIndex].jobSkillID
                );
                if (payloadIndex !== -1) {
                  this.clonedjobDetailsUpdatingForPayload.jobPostSkills[payloadIndex] = skillData;
                }
              } else {
                // Add new skill
                this.requiredListSkills.push(skillData);
                this.clonedjobDetailsUpdatingForPayload.jobPostSkills.push(skillData);
              }
            }
          });

          this.showReqSkillsModal = false;

          // Force change detection to update the UI
          this.cdr.detectChanges();

          this.toastService.add({
            summary: 'Required skills',
            severity: 'success',
            detail: 'Job required skills added successfully. Please click on Update button to save changes.',
          });

          // Update interview rounds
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

          // Refresh interview round experiences after updating
          this.refreshInterviewRoundExperiences();
        } else {
          // Handle desired skills from the new array structure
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
                // Update existing skill
                this.desiredListSKills[existingIndex] = skillData;
                const payloadIndex = this.clonedjobDetailsUpdatingForPayload.jobPostSkills.findIndex(
                  (item: any) => item.jobSkillID === this.desiredListSKills[existingIndex].jobSkillID
                );
                if (payloadIndex !== -1) {
                  this.clonedjobDetailsUpdatingForPayload.jobPostSkills[payloadIndex] = skillData;
                }
              } else {
                // Add new skill
                this.desiredListSKills.push(skillData);
                this.clonedjobDetailsUpdatingForPayload.jobPostSkills.push(skillData);
              }
            }
          });

          this.showDesSkillsModal = false;

          // Force change detection to update the UI
          this.cdr.detectChanges();

          this.toastService.add({
            summary: 'Desired skills',
            severity: 'success',
            detail: 'Job desired skills added successfully. Please click on Update button to save changes.',
          });

          // Update interview rounds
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

          // Refresh interview round experiences after updating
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

      // Update the candidate experience field with formatted experience
      const formattedExperience = this.applyMonthsToYearAndMonths(data.yearsOfExperience);
      this.interviewRoundFromArray.controls[index]
        .get('candRelExperience')
        ?.setValue(formattedExperience);

      // If mode is automatic, recalculate and update the interviewer experience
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
      if (
        [
          this.jobPostData?.jobPostQualifications.length,
          this.requiredListSkills.length,
          this.desiredListSKills.length,
          this.jobInterviewRounds.filter((x: any) => !x.isDeleted).length,
        ].includes(0)
      ) {
        this.toastService.add({
          summary: 'Edit Job',
          severity: 'error',
          detail: 'Please fill up all the required fields.',
        });
        return;
      }

      if (!this.jobPostFormGroup.value.aboutCompany?.length) {
        err += 'About Company, ';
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
      // if (!this.jobPostData.expiryDate) {
      //   err += 'Expiry Date, ';
      // }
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

    // let missingSkills = false;
    this.jobInterviewRounds = this.jobInterviewRounds.filter((x: any) => !x.isDeleted);
    for (const x of this.jobInterviewRounds) {
      if (x.interviewType === 1) {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostBotInterviewRoundSkillDetails.some((item: any) => item.skillID === skill.skillID)
        );

        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return; // Exit the function entirely
        }
      } else if (x.interviewType == 2 && x.interviewingType == "Technical") {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostInterviewRoundSkillDetails.some((item: any) => item.skillID === skill.skillID)
        );

        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return; // Exit the function entirely
        }
      }
    }

    let finalPayload: any = this.preparePayload(
      this.updatedBasicDetailParts,
      this.updatedHeaderParts,
      this.jobPostData.jobPostLocations,
      this.jobPostData.jobPostQualifications
    );
    finalPayload.jobPostBasicDetails.POCIDs = this.pocIdPayload;
    finalPayload.jobPostBasicDetails.watcherIDs = this.selectedWatcherIDs;
    delete finalPayload.jobPostBasicDetails.jobPostPOCDTO

    // Use the current jobInterviewRounds directly instead of mixing with cloned data
    finalPayload.jobPostInterviewDetails = JSON.parse(JSON.stringify(this.jobInterviewRounds))

    finalPayload.jobPostInterviewDetails.forEach((val: any) => {
      // Clean up the interview detail object to only include necessary fields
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
        hourlyRate: val.hourlyRate,
        difficultyLevels: val.difficultyLevels,
        isFacialTracking: val.isFacialTracking,
        isVerifiedExternalInterviewer: val.IsVerifiedExternalInterviewer,
        jobPostBotInterviewRoundSkillDetails: [],
        jobPostInterviewRoundSkillDetails: []
      };

      if (val?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
        val.jobPostBotInterviewRoundSkillDetails?.forEach((bval: any) => {
          const cleanBotSkill = {
            jobPostBotInterviewRoundSkillDetailsID: bval?.jobPostBotInterviewRoundSkillDetailsID || 0,
            jobPostInterviewDetailID: val.jobPostInterviewDetailID,
            skillID: bval.skillID,
            isActive: bval.isActive !== false,
            isDeleted: bval.isDeleted || false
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

      // Replace the original object with the cleaned one
      Object.assign(val, cleanInterviewDetail);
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
                // dat.jobPostBotInterviewRoundSkillDetails.splice(index, 1);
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
                // dat.jobPostInterviewRoundSkillDetails.splice(index, 1);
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

    // return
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
        // Reset jobInterviewRounds to original state on error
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
      this.jobPostFormGroup.get('pointOfContact')?.value === null ||
      this.jobPostFormGroup.get('pointOfContact')?.value === 0 ||
      this.jobPostFormGroup.get('interviewRound')?.value === null ||
      this.jobPostFormGroup.get('interviewRound')?.value === 0 ||
      this.jobPostFormGroup.get('payScalePeriod')?.value === null ||
      this.jobPostFormGroup.get('payScalePeriod')?.value === 0 ||
      this.jobPostFormGroup.get('joiningPeriod')?.value === null ||
      this.jobPostFormGroup.get('joiningPeriod')?.value === 0 ||
      this.jobPostFormGroup.get('aboutCompany')?.value === null ||
      this.jobPostFormGroup.get('aboutCompany')?.value === ''
    ) {
      return true;
    }
    return false;
  }

  isQualificationValid() {
    // Check if any qualification in the array is invalid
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
    this.currentUpdateData = null; // Reset for edit mode since we're loading all qualifications

    if (mode === 'edit') {
      // Initialize qualifications array with ALL existing qualification data
      this.qualifications = [];

      // Load all existing qualifications into the modal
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



        // If no specialization options found, set to all specializations
        if (newFormControlData.specializationOptions.length === 0) {
          newFormControlData.specializationOptions = this.masterData?.specializations || [];
        }

        this.qualifications.push(newFormControlData);
      });

      // If no qualifications exist, add one empty qualification
      if (this.qualifications.length === 0) {
        this.qualifications.push(
          this.jobPostService.getQualificationControls(
            this.masterData.qualifications
          )
        );
      }
    } else {
      // Initialize qualifications array with one empty qualification
      this.qualifications = [
        this.jobPostService.getQualificationControls(
          this.masterData.qualifications
        )
      ];

      // Initialize specialization options for the first qualification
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

    // Initialize qualifications array with one empty qualification
    this.qualifications = [
      this.jobPostService.getQualificationControls(
        this.masterData.qualifications
      )
    ];

    // Initialize specialization options for the first qualification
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
    // Only reset controls if we're not in edit mode for qualifications
    if (this.mode !== 'edit') {
      this.resetControls();
    }
    // Close the combined skills modal when individual skill modals are closed
    if (!this.showReqSkillsModal && !this.showDesSkillsModal) {
      this.showSkillsModal = false;
    }

    // Clear duplicate errors when modals are closed
    this.duplicateSkillErrors = {};
    this.duplicateSkillMessages = {};
  }

  openRequiredSkillsModal() {
    this.showSkillsModal = false;
    this.showReqSkillsModal = true;

    // Clear any existing duplicate errors
    this.duplicateSkillErrors = {};
    this.duplicateSkillMessages = {};

    // Initialize required skills array if empty
    if (this.requiredSkills.length === 0) {
      this.requiredSkills = [{
        skill: new FormControl(null, []),
        experience: new FormControl(1, []),
        experienceMonths: new FormControl(0, [])
      }];
    }
  }

  openDesiredSkillsModal() {
    this.showSkillsModal = false;
    this.showDesSkillsModal = true;

    // Clear any existing duplicate errors
    this.duplicateSkillErrors = {};
    this.duplicateSkillMessages = {};

    // Initialize desired skills array if empty
    if (this.desiredSkills.length === 0) {
      this.desiredSkills = [{
        skill: new FormControl(null, []),
        experience: new FormControl(1, []),
        experienceMonths: new FormControl(0, [])
      }];
    }
  }

  addRequiredSkill() {
    const newSkill = {
      skill: new FormControl(null, []),
      experience: new FormControl(1, []),
      experienceMonths: new FormControl(0, [])
    };
    this.requiredSkills.push(newSkill);
    // Update duplicate error states after adding new skill
    this.updateDuplicateErrorStates('required');
  }

  addDesiredSkill() {
    const newSkill = {
      skill: new FormControl(null, []),
      experience: new FormControl(1, []),
      experienceMonths: new FormControl(0, [])
    };
    this.desiredSkills.push(newSkill);
    // Update duplicate error states after adding new skill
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

  // Validate experience years input (max 99)
  validateExperienceYears(event: any, skillCtrl: any) {
    const value = parseInt(event.target.value);
    if (isNaN(value)) {
      skillCtrl.experience.setValue(1);
      return;
    }
    if (value > 99) {
      skillCtrl.experience.setValue(99);
    } else if (value < 1) {
      skillCtrl.experience.setValue(1);
    }

    // Update interview round form array if mode is automatic
    this.updateInterviewRoundExperience(skillCtrl);
  }

  // Validate experience months input (max 11)
  validateExperienceMonths(event: any, skillCtrl: any) {
    const value = parseInt(event.target.value);
    if (isNaN(value)) {
      skillCtrl.experienceMonths.setValue(0);
      return;
    }
    if (value > 11) {
      skillCtrl.experienceMonths.setValue(11);
    } else if (value < 0) {
      skillCtrl.experienceMonths.setValue(0);
    }
  }

  // Update interview round experience when skill experience changes
  updateInterviewRoundExperience(skillCtrl: any) {
    if (this.relatedSkillMode === 'automatic' && this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
      // Find the corresponding skill in the interview round form array
      const skillID = skillCtrl.skill.value;
      const interviewRoundControl = this.interviewRoundFromArray.controls.find((ctrl: any) =>
        ctrl.get('skillID')?.value === skillID
      );

      if (interviewRoundControl) {
        // Calculate total months from years and months
        const years = skillCtrl.experience.value || 0;
        const months = skillCtrl.experienceMonths.value || 0;
        const totalMonths = (years * 12) + months;

        // Update the candidate experience in the interview round form
        const formattedExperience = this.applyMonthsToYearAndMonths(totalMonths);
        interviewRoundControl.get('candRelExperience')?.setValue(formattedExperience);

        // Recalculate and update the interviewer experience
        const autoExp = this.getAutoInterviewerExp(formattedExperience);
        interviewRoundControl.get('intRelExp')?.setValue(autoExp);
      }
    }
  }

  // Allow only numbers in input fields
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
      // this.isNotUpdating = true;
      return true;
    } else {
      // this.isNotUpdating = false;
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
        'compensation',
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
    const { jobTitle, jobDescription, status } =
      this.jobPostFormGroup.getRawValue();
    const updatedDataHeader = {
      title: jobTitle,
      description: jobDescription,
      status: status,
    };
    const cloneDataHeader = { ...this.latestValueofParticularSection };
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
    // this.jobPostFormGroup.controls.jobBenefits.setValue(null); //It shouldnot be reset since it is dropdown selected list
    this.jobPostFormGroup.markAsUntouched();
    this.currentUpdateData = null;
  }

  addQualification(): void {
    const newQualification = this.jobPostService.getQualificationControls(
      this.masterData.qualifications
    );

    // Initialize specialization options for the new qualification
    newQualification.specializationOptions = this.masterData?.specializations || [];

    // Set default values
    newQualification.qualification.setValue(null);
    newQualification.specialization.setValue(null);

    this.qualifications.push(newQualification);
  }

  removeQualificationFromModal(index: number): void {
    this.qualifications.splice(index, 1);
  }

  onQualificationChange(event: any, index: number): void {
    // Set the qualification value - extract the ID if it's an object
    const qualificationValue = event?.qualificationID || event;
    this.qualifications[index].qualification.setValue(qualificationValue);

    // Call setSpecializations to update the specialization options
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

      // Check if the current specialization is still valid for the new qualification
      const isSpecializationValid = this.qualifications[index].specializationOptions.some(
        (spec: any) => spec.specializationID === currentSpecialization
      );

      // Only reset if the current specialization is not valid for the new qualification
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
        'compensation',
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
    controls.jobTitle.setValue(title);
    controls.status.setValue(status);
    controls.jobDescription.setValue(description);
    this.quillValue = description;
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
      // Store the original data for later use
      const originalData = selectedData;
      
      // Use the original data instead of reassigning to preserve interviewRoundSkills
      if (originalData.interviewRoundSkills && originalData.interviewRoundSkills.length > 0) {
        selectedData = originalData;
      } else {
        selectedData = this.jobInterviewRounds[this.selectedDataIndexWhileEditing];
      }
      
      console.log('Selected data for editing:', selectedData);
      console.log('Interview round skills:', selectedData.interviewRoundSkills);
      
      // Handle coding test toggle and difficulty level for virtual interviews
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
          if (item.beginner == 0 && item.intermediate == 0 && item.expert == 0 && item.passPercentage == 0) {
            item.checked = false;
          }
        }
      });
    }

    this.populateFormForEdit(selectedFormGroup, selectedData);
    
    // After populating the form, ensure coding test toggle and difficulty level are properly set
    if (selectedDataKey === 'InterviewDetail') {
      // Set the coding test toggle state
      if (selectedData.interviewType === 2 && selectedData.isCodeTest) {
        this.isCodingTestEnabled = true;
        this.showDifficultyLevel = true;
        
        // Ensure the form has the correct values
        this.jobPostInterviewFormGroup.patchValue({
          isCodeTest: true,
          difficultyLevels: selectedData.difficultyLevels
        });
      }
    }
    
    // Populate interview round skills with existing data when editing
    if (selectedDataKey === 'InterviewDetail' && selectedData.interviewRoundSkills) {
      console.log('Editing interview round with skills:', selectedData.interviewRoundSkills);
      this.populateExistingInterviewRoundSkills(selectedData.interviewRoundSkills);
    } else if (selectedDataKey === 'InterviewDetail') {
      console.log('No interviewRoundSkills found in selectedData:', selectedData);
      console.log('Available properties:', Object.keys(selectedData));
      
      // Fallback: populate skills from jobPostSkills if interviewRoundSkills is empty
      if (this.jobPostData?.jobPostSkills && this.jobPostData.jobPostSkills.length > 0) {
        console.log('Falling back to jobPostSkills for candidate experience');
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
        this.ExternalInterviewer =
          selectedData.includeExternalInterviewer ? selectedData.includeExternalInterviewer : false;
        this.IsVerifiedExternalInterviewer =
          selectedData.IsVerifiedExternalInterviewer ? selectedData.IsVerifiedExternalInterviewer : false;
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
          this.botInterview = {
            beginnerWeightage:
              this.jobPostInterviewModel[index]
                ?.jobPostBotInterviewRoundSkillDetails?.[0]?.beginnerWeightage,
            intermediateWeightage:
              this.jobPostInterviewModel[index]
                ?.jobPostBotInterviewRoundSkillDetails?.[0]
                .intermediateWeightage,
            expertWeightage:
              this.jobPostInterviewModel[index]
                .jobPostBotInterviewRoundSkillDetails?.[0].expertWeightage,
            beginnerTimeDuration:
              this.jobPostInterviewModel[index]
                .jobPostBotInterviewRoundSkillDetails?.[0].beginnerTimeDuration,
            intermediateTimeDuration:
              this.jobPostInterviewModel[index]
                .jobPostBotInterviewRoundSkillDetails?.[0]
                .intermediateTimeDuration,
            expertTimeDuration:
              this.jobPostInterviewModel[index]
                .jobPostBotInterviewRoundSkillDetails?.[0].expertTimeDuration,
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
    this.ExternalInterviewer = false;
    this.isAutomatic = false;
    this.byPassSkillSet = false;
    this.resetRadio();
    this.interviewRoundFromArray.value.forEach((val: any, index: number) => {
      this.interviewRoundFromArray.controls[index]
        .get('intRelExp')
        ?.setValue(null);
      // this.interviewRoundFromArray.controls[index].get('isMandatory')?.setValue(false);
      // this.interviewRoundFromArray.controls[index].get('isRequired')?.setValue(false);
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
      // case 'removeInterviewDetails':
      //   this.removeInterviewDetails(selectedData);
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
    // Check if there are any skills in the requiredSkills array
    if (this.requiredSkills.length === 0) {
      return true; // Disable save if no skills
    }

    // Check if all skills have valid data
    for (let skillCtrl of this.requiredSkills) {
      if (!skillCtrl.skill.value) {
        return true; // Disable save if any skill is missing
      }

      // Check if experience years is 0 (should be at least 1)
      if (skillCtrl.experience.value === 0 || skillCtrl.experience.value === null) {
        return true; // Disable save if experience years is 0
      }
    }

    // Check for duplicate skills
    if (this.hasDuplicateSkills('required')) {
      return true; // Disable save if duplicates found
    }

    return false; // Enable save if all skills are valid
  }

  isDesiredSkillsValid() {
    // Check if there are any skills in the desiredSkills array
    if (this.desiredSkills.length === 0) {
      return true; // Disable save if no skills
    }

    // Check if all skills have valid data
    for (let skillCtrl of this.desiredSkills) {
      if (!skillCtrl.skill.value) {
        return true; // Disable save if any skill is missing
      }

      // Check if experience years is 0 (should be at least 1)
      if (skillCtrl.experience.value === 0 || skillCtrl.experience.value === null) {
        return true; // Disable save if experience years is 0
      }
    }

    // Check for duplicate skills
    if (this.hasDuplicateSkills('desired')) {
      return true; // Disable save if duplicates found
    }

    return false; // Enable save if all skills are valid
  }

  // Check for duplicate skills in the specified skill type
  hasDuplicateSkills(skillType: 'required' | 'desired'): boolean {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const skillNames = skills
      .map(skillCtrl => skillCtrl.skill.value?.skillName || skillCtrl.skill.value?.label)
      .filter(name => name); // Filter out undefined/null values

    const uniqueNames = new Set(skillNames);
    return skillNames.length !== uniqueNames.size;
  }

  // Get duplicate skill indices for the specified skill type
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

  // Check if a specific skill index has duplicates
  isSkillDuplicate(skillType: 'required' | 'desired', index: number): boolean {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const currentSkill = skills[index]?.skill.value;

    if (!currentSkill) return false;

    const currentName = currentSkill.skillName || currentSkill.label;
    if (!currentName) return false;

    // Find all indices where this skill name appears
    const duplicateIndices: number[] = [];
    skills.forEach((skillCtrl, idx) => {
      const skillName = skillCtrl.skill.value?.skillName || skillCtrl.skill.value?.label;
      if (skillName === currentName) {
        duplicateIndices.push(idx);
      }
    });

    // Only mark as duplicate if there are multiple occurrences AND this is the last occurrence
    const isDuplicate = duplicateIndices.length > 1 && index === duplicateIndices[duplicateIndices.length - 1];

    // Debug logging
    if (isDuplicate) {
      console.log(`Duplicate skill detected: ${currentName} in ${skillType} skills at index ${index} (last occurrence)`);
    }

    return isDuplicate;
  }

  // Clear duplicate errors when skills are changed
  clearDuplicateErrors(skillType: 'required' | 'desired', index: number) {
    const key = `${skillType}_${index}`;
    this.duplicateSkillErrors[key] = false;
    this.duplicateSkillMessages[key] = '';

    // Also clear any other errors for the same skill name since we only show errors on the last occurrence
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;
    const currentSkill = skills[index]?.skill.value;

    if (currentSkill) {
      const currentName = currentSkill.skillName || currentSkill.label;
      if (currentName) {
        // Clear errors for all instances of this skill name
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

  // Clear all duplicate errors for a specific skill type
  clearAllDuplicateErrors(skillType: 'required' | 'desired') {
    Object.keys(this.duplicateSkillErrors).forEach(key => {
      if (key.startsWith(skillType)) {
        this.duplicateSkillErrors[key] = false;
        this.duplicateSkillMessages[key] = '';
      }
    });
  }

  // Update duplicate error states for all skills of a specific type
  updateDuplicateErrorStates(skillType: 'required' | 'desired') {
    const skills = skillType === 'required' ? this.requiredSkills : this.desiredSkills;

    // First, clear all error states for this skill type
    Object.keys(this.duplicateSkillErrors).forEach(key => {
      if (key.startsWith(skillType)) {
        this.duplicateSkillErrors[key] = false;
        this.duplicateSkillMessages[key] = '';
      }
    });

    // Then, set error states only for the last occurrence of duplicate skills
    skills.forEach((skillCtrl, index) => {
      const key = `${skillType}_${index}`;
      const isDuplicate = this.isSkillDuplicate(skillType, index);

      this.duplicateSkillErrors[key] = isDuplicate;
      this.duplicateSkillMessages[key] = isDuplicate ? 'This skill is already added. Please select a different skill.' : '';
    });

    // Debug logging
    console.log(`${skillType} skills duplicate states:`, this.duplicateSkillErrors);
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

  get interviewRoundFromArray() {
    return this.jobPostInterviewFormGroup.get(
      'interviewRoundSkills'
    ) as FormArray;
  }

  addInterviewRoundArray(data: any, isRequired: any) {
    console.log('Adding interview round array with data:', data);
    
    const newSkillControl = this.createinterviewRoundFromArray(data, isRequired);
    this.interviewRoundFromArray.push(newSkillControl);

    // If mode is automatic, calculate interviewer experience automatically
    if (this.relatedSkillMode === 'automatic') {
      const formattedExperience = this.applyMonthsToYearAndMonths(data.yearsOfExperience || 0);
      const autoExp = this.getAutoInterviewerExp(formattedExperience);
      const intRelExpControl = newSkillControl.get('intRelExp');
      if (intRelExpControl) {
        intRelExpControl.setValue(autoExp);
      }
    } else {
      // Ensure intRelExp is set to the correct value from existing data
      const intRelExpControl = newSkillControl.get('intRelExp');
      if (intRelExpControl && !intRelExpControl.value) {
        // If intRelExp is not set, try to get it from the data
        const experienceValue = data.interviewerRelativeExperience || data.intRelExp;
        intRelExpControl.setValue(experienceValue);
      }
    }

    // Ensure candidate experience is preserved from existing data
    const candRelExpControl = newSkillControl.get('candRelExperience');
    if (candRelExpControl && !candRelExpControl.value) {
      const candidateExpValue = data.candRelExperience || data.candidateRelativeExperience;
      if (candidateExpValue) {
        console.log('Setting candidate experience to:', candidateExpValue);
        candRelExpControl.setValue(candidateExpValue);
      } else {
        console.log('No candidate experience value found in data');
      }
    }
    
    console.log('Final form control values:', {
      candRelExperience: newSkillControl.get('candRelExperience')?.value,
      intRelExp: newSkillControl.get('intRelExp')?.value
    });
  }

  removInterviewRoundArrayData(index: any) {
    this.interviewRoundFromArray.removeAt(index);
  }

  createinterviewRoundFromArray(data?: any, isRequired?: any) {
    console.log('Creating interview round form array with data:', data);
    console.log('Candidate experience data:', {
      candRelExperience: data?.candRelExperience,
      candidateRelativeExperience: data?.candidateRelativeExperience,
      yearsOfExperience: data?.yearsOfExperience,
      experience: data?.experience
    });
    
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
      // isRequired: new FormControl(false),
      candRelExperience: new FormControl(data?.candRelExperience ?? data?.candidateRelativeExperience ?? this.applyMonthsToYearAndMonths(data.yearsOfExperience ?? data.experience) ?? null),
    });
    
    console.log('Form group created with candRelExperience value:', formGroup.get('candRelExperience')?.value);
    
    return formGroup;
  }

  getMandatorySkills(skills: any, mandatory: any, exp: any, interviewType: any) {
    if (interviewType == 1) {
      return '';
    }

    let temp: any[] = [];

    if (skills?.length > 0 && mandatory?.length > 0 && exp?.length > 0) {
      skills.forEach((skill: any, index: number) => {
        if (
          mandatory[index] &&
          exp[index] != 'null yrs' &&
          exp[index] != 'undefined yrs'
        ) {
          let skillName =
            this.masterData?.skills?.find((c) => c.skillID === skills[index])
              ?.skillName ?? '';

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
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.addValidators([Validators.required, Validators.maxLength(5)])
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    } else {
      this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.removeValidators(Validators.required)
      this.jobPostInterviewFormGroup.get('interviewerExperence')?.addValidators(Validators.required)
    }
    if (event.value !== 'Technical') {
      this.interviewRoundFromArray.value.forEach((val: any, index: number) => {
        this.interviewRoundFromArray.controls[index]
          .get('intRelExp')
          ?.setValue(null);
        // this.interviewRoundFromArray.controls[index].get('isMandatory')?.setValue(false);
        // this.interviewRoundFromArray.controls[index].get('isRequired')?.setValue(false);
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

    // let temp = JSON.parse(JSON.stringify(this.jobInterviewRounds))
    let round = 1;
    // temp = temp.filter((data: any) => {
    //   return data.isDeleted == false
    // })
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

    // Sort arrays to ensure objects are compared in the same order
    const sortedArr1 = arr1.slice().sort((a, b) => a - b);
    const sortedArr2 = arr2.slice().sort((a, b) => a - b);

    // Iterate over each object in the arrays
    for (let i = 0; i < sortedArr1.length; i++) {
      const obj1 = sortedArr1[i];
      const obj2 = sortedArr2[i];

      // If objects are not deeply equal, arrays are not equal
      if (!this.objectsDeepEqual(obj1, obj2)) {
        return false;
      }
    }

    // If all objects are deeply equal, arrays are equal
    return true;
  }

  objectsDeepEqual(obj1: any, obj2: any): boolean {
    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);

    // If objects have different numbers of keys, they are not equal
    if (keys1.length !== keys2.length) {
      return false;
    }

    // Check if all keys and values are equal
    for (const key of keys1) {
      const val1 = obj1[key];
      const val2 = obj2[key];

      // If values are objects, recursively compare them
      if (typeof val1 === 'object' && typeof val2 === 'object') {
        if (!this.objectsDeepEqual(val1, val2)) {
          return false;
        }
      } else {
        // Otherwise, compare values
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
    if (
      [
        this.jobPostData?.jobPostQualifications.length,
        this.requiredListSkills.length,
        this.desiredListSKills.length,
        this.jobInterviewRounds.filter((x: any) => !x.isDeleted).length,
      ].includes(0)
    ) {
      this.toastService.add({
        summary: 'Edit Job',
        severity: 'error',
        detail: 'Please fill up all the required fields.',
      });
      return;
    }

    if (!this.jobPostFormGroup.value.aboutCompany?.length) {
      err += 'About Company, ';
    }
    if (!this.jobPostFormGroup.controls.pointOfContact.value) {
      err += 'Point of Contact, ';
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
      err += 'Expiry Date, ';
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
      if (x.interviewType === 1) {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostBotInterviewRoundSkillDetails.some((item: any) => item.skillID === skill.skillID)
        );

        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return; // Exit the function entirely
        }
      } else if (x.interviewType == 2 && x.interviewingType == "Technical") {
        const hasAllSkills = this.requiredListSkills.every((skill: any) =>
          x.jobPostInterviewRoundSkillDetails.some((item: any) => item.skillID === skill.skillID)
        );

        if (!hasAllSkills) {
          this.toastService.add({
            summary: 'Edit Job',
            severity: 'error',
            detail: 'Required skill data missing in interview rounds!',
          });
          return; // Exit the function entirely
        }
      }
    }

    this.jobPostFormGroup.patchValue({
      status: 'ACTIVE',
    });
    this.jobPostData.status = 'ACTIVE';
    this.onSave('header', false);

    let finalPayload: any = this.preparePayload(
      this.updatedBasicDetailParts,
      this.updatedHeaderParts,
      this.jobPostData.jobPostLocations,
      this.jobPostData.jobPostQualifications
    );
    finalPayload.jobPostBasicDetails.POCIDs = this.pocIdPayload;
    finalPayload.jobPostBasicDetails.watcherIDs = this.selectedWatcherIDs;
    delete finalPayload.jobPostBasicDetails.jobPostPOCDTOs;
    // Use the current jobInterviewRounds directly instead of mixing with cloned data
    finalPayload.jobPostInterviewDetails = JSON.parse(JSON.stringify(this.jobInterviewRounds))

    finalPayload.jobPostInterviewDetails.forEach((val: any) => {
      // Clean up the interview detail object to only include necessary fields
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
        hourlyRate: val.hourlyRate,
        difficultyLevels: val.difficultyLevels,
        isFacialTracking: val.isFacialTracking,
        isVerifiedExternalInterviewer: val.IsVerifiedExternalInterviewer,
        jobPostBotInterviewRoundSkillDetails: [],
        jobPostInterviewRoundSkillDetails: []
      };

      if (val?.jobPostBotInterviewRoundSkillDetails?.length > 0) {
        val.jobPostBotInterviewRoundSkillDetails?.forEach((bval: any) => {
          const cleanBotSkill = {
            jobPostBotInterviewRoundSkillDetailsID: bval?.jobPostBotInterviewRoundSkillDetailsID || 0,
            jobPostInterviewDetailID: val.jobPostInterviewDetailID,
            skillID: bval.skillID,
            isActive: bval.isActive !== false,
            isDeleted: bval.isDeleted || false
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

      // Replace the original object with the cleaned one
      Object.assign(val, cleanInterviewDetail);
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
                // dat.jobPostBotInterviewRoundSkillDetails.splice(index, 1);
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
                // dat.jobPostInterviewRoundSkillDetails.splice(index, 1);
              }
            })
          }
        })
      }
    })

    // return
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
            break; // Exit the loop once the condition is met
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
      checked: new FormControl(data?.checked ? data.checked : true),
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

    // Initialize `beginner` and `expert` fields based on the initial `checked` value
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
    // Cast controls to FormGroup
    let defaultSkills = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');
    const psID = defaultSkills.find((x: any) => x.skillName == 'Problem Solving').skillID;

    const sortedArray = this.botInterviewRoundFromArray.controls
      .map((control) => control as FormGroup) // Cast to FormGroup
      .sort((a: FormGroup, b: FormGroup) => {
        const isRequired_A = a.get('isRequired')?.value;
        const isRequired_B = b.get('isRequired')?.value;

        const skillID_A = a.get('skillID')?.value;
        const skillID_B = b.get('skillID')?.value;

        // Sort by `isRequired` first
        if (isRequired_A && !isRequired_B) return -1;
        if (!isRequired_A && isRequired_B) return 1;

        // Then, sort skill IDs 16 and 17 to the end
        if (skillID_A === psID) return 1;
        if (skillID_B === psID) return -1;

        return 0; // Maintain original order if neither of the conditions apply
      });

    // Clear and re-populate the FormArray with sorted values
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
  }

  populateInterviewRoundSkills() {
    // Clear existing skills
    while (this.interviewRoundFromArray.length > 0) {
      this.interviewRoundFromArray.removeAt(0);
    }

    // Add required skills with skill names
    this.requiredListSkills.forEach((skill: any) => {
      // Get skill name from master data
      const masterSkill = this.masterData?.skills?.find(
        (masterSkill) => masterSkill.skillID === skill.skillID
      );
      const skillWithName = {
        ...skill,
        skillName: masterSkill?.skillName || `Skill ${skill.skillID}`
      };
      this.addInterviewRoundArray(skillWithName, 'required');
    });

    // Add desired skills with skill names
    this.desiredListSKills.forEach((skill: any) => {
      // Get skill name from master data
      const masterSkill = this.masterData?.skills?.find(
        (masterSkill) => masterSkill.skillID === skill.skillID
      );
      const skillWithName = {
        ...skill,
        skillName: masterSkill?.skillName || `Skill ${skill.skillID}`
      };
      this.addInterviewRoundArray(skillWithName, '');
    });
  }

  populateExistingInterviewRoundSkills(existingSkills: any[]) {
    console.log('Populating existing interview round skills:', existingSkills);
    
    // Clear existing skills
    while (this.interviewRoundFromArray.length > 0) {
      this.interviewRoundFromArray.removeAt(0);
    }

    // Populate with existing skill details
    existingSkills.forEach((skill: any) => {
      console.log('Processing skill:', skill);
      console.log('Skill candidate experience:', skill.candRelExperience, skill.candidateRelativeExperience);
      
      // Get skill name from master data
      const masterSkill = this.masterData?.skills?.find(
        (masterSkill) => masterSkill.skillID === skill.skillID
      );
      
      // Try to get candidate experience from multiple sources
      let candidateExperience = skill.candRelExperience || 
                               skill.candidateRelativeExperience || 
                               skill.yearsOfExperience || 
                               skill.experience;
      
      // If we still don't have candidate experience, try to get it from jobPostSkills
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
        skillName: masterSkill?.skillName || `Skill ${skill.skillID}`,
        // Preserve existing candidate experience and interviewer experience
        candRelExperience: candidateExperience,
        intRelExp: skill.intRelExp || skill.interviewerRelativeExperience,
        yearsOfExperience: skill.yearsOfExperience || skill.experience
      };
      
      console.log('Skill with processed data:', skillWithData);
      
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
      if (this.botInterviewRoundFromArray.value.find((x: any) => (x.beginner > 0 && (this.botInterview.beginnerWeightage <= 0 || this.botInterview.beginnerTimeDuration <= 0)) || (x.intermediate > 0 && (this.botInterview.intermediateWeightage <= 0 || this.botInterview.intermediateTimeDuration <= 0)) || (x.expert > 0 && (this.botInterview.expertWeightage <= 0 || this.botInterview.expertTimeDuration <= 0)))) {
        return true
      }
      return this.botInterviewRoundFromArray.value.some((skill: any) => {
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
        if (
          this.jobPostInterviewFormGroup.controls.maxCandidatesAccept.invalid ||
          this.jobPostInterviewFormGroup.value.maxCandidatesAccept == 0
        ) {
          return true;
        }
        return false;
      });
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
  }

  interviewTypeChange(): void {
    const selectedTypeID = this.jobPostInterviewFormGroup.get('interviewType')?.value;
    const difficultyControl = this.jobPostInterviewFormGroup.get('difficultyLevels');

    this.showDifficultyLevel = false;
    this.showEvaluationCriteria = selectedTypeID !== 1;

    // Handle coding test toggle based on interview type and manual toggle state
    if (this.isCodingTestEnabled && selectedTypeID === 2) {
      this.jobPostInterviewFormGroup.patchValue({
        isCodeTest: true,
        interviewingType: 'Technical'
      });
      this.showDifficultyLevel = true;
      this.showEvaluationCriteria = false;
      difficultyControl?.setValidators([Validators.required]);
      
      // If no difficulty level is set, set a default
      if (!difficultyControl?.value) {
        difficultyControl?.setValue('Medium');
      }
    } else if (selectedTypeID === 4) {
      // For coding test interview type, always enable coding test
      this.isCodingTestEnabled = true;
      this.jobPostInterviewFormGroup.patchValue({
        isCodeTest: true,
        interviewingType: 'Technical'
      });
      this.showDifficultyLevel = true;
      this.showEvaluationCriteria = false;
      difficultyControl?.setValidators([Validators.required]);
      
      // If no difficulty level is set, set a default
      if (!difficultyControl?.value) {
        difficultyControl?.setValue('Medium');
      }
    } else {
      // For other interview types, respect the manual toggle state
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

    if (selectedTypeID === 1) {
      this.sortBotInterviewRoundArray();
      // For bot interview type 1, show difficulty level if automatic is selected
      if (this.botQuestionMode === 'automatic') {
        this.showDifficultyLevel = true;
      }
    }

    // If mode is automatic and interview type changed, recalculate interviewer experience for existing skills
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
    
    // For interview type 4 (coding test), always return true
    if (interviewType === 4) {
      return true;
    }
    
    // For interview type 2 (virtual), check both the toggle state and the form value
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

  // Helper method to convert experience string back to months (integer)
  convertExperienceStringToMonths(experienceString: string | null): number {
    if (!experienceString || typeof experienceString !== 'string') {
      return 0;
    }

    // Handle cases like "4 yrs", "1 yr", "2 yrs 3 months", etc.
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
    const selectedIds = this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value || [];
    this.reorderedCompanyUsers = [
      ...this.companyUsers.filter(user => selectedIds.includes(user.userID ? user.userID : 0)),
      ...this.companyUsers.filter(user => !selectedIds.includes(user.userID ? user.userID : 0))
    ];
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
    // Handle required skill selection change
    if (event && event.isNew) {
      this.addNewSkill('required', event.label, index).then(() => {
        // Update duplicate error states after adding new skill
        this.updateDuplicateErrorStates('required');
      });
    } else {
      if (event && this.requiredSkills[index]) {
        this.requiredSkills[index].skill.setValue(event);
        // Clear any previous duplicate errors for this skill
        this.clearDuplicateErrors('required', index);
        // Update duplicate error states for all required skills
        this.updateDuplicateErrorStates('required');
      }
    }
  }

  onDesiredSkillChange(event: any, index: number) {
    // Handle desired skill selection change
    if (event && event.isNew) {
      this.addNewSkill('desired', event.label, index).then(() => {
        // Update duplicate error states after adding new skill
        this.updateDuplicateErrorStates('desired');
      });
    } else {
      if (event && this.desiredSkills[index]) {
        this.desiredSkills[index].skill.setValue(event);
        // Clear any previous duplicate errors for this skill
        this.clearDuplicateErrors('desired', index);
        // Update duplicate error states for all desired skills
        this.updateDuplicateErrorStates('desired');
      }
    }
  }

  onNewSkillAdded(event: any, index: number) {
    // Handle new skill addition for required skills
    if (event && event.label) {
      this.addNewSkill('required', event.label, index).then(() => {
        // Update duplicate error states after adding new skill
        this.updateDuplicateErrorStates('required');
      });
    }
  }

  onNewDesiredSkillAdded(event: any, index: number) {
    // Handle new skill addition for desired skills
    if (event && event.label) {
      this.addNewSkill('desired', event.label, index).then(() => {
        // Update duplicate error states after adding new skill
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

            // Add to both filtered lists so it appears in both dropdowns
            if (!this.filteredSkillsRequired.some((skill: any) => skill.skillName === searchedSkill)) {
              this.filteredSkillsRequired = [...this.filteredSkillsRequired, tempSkill];
            }
            if (!this.filteredSkillsDesired.some((skill: any) => skill.skillName === searchedSkill)) {
              this.filteredSkillsDesired = [...this.filteredSkillsDesired, tempSkill];
            }

            // Update the form control with the new skill
            if (skillType === 'required' && this.requiredSkills[i]) {
              this.requiredSkills[i].skill.setValue(tempSkill);
            } else if (skillType === 'desired' && this.desiredSkills[i]) {
              this.desiredSkills[i].skill.setValue(tempSkill);
            }

            // Update duplicate error states after setting the temp skill
            this.updateDuplicateErrorStates(skillType);

            // Update master data
            this.commonService.getMasterData().subscribe({
              next: (masterData) => {
                this.store.dispatch(loadMasterDataAction({ masterData }));
                this.loadingService.hideLoading();

                const updatedSkills = masterData?.skills || [];
                const matchedSkill = updatedSkills.find(
                  (e: any) =>
                    e?.skillName?.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                );

                if (matchedSkill) {
                  const realSkill = {
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                  };

                  // Update the skill in both lists with the real skill data
                  this.filteredSkillsRequired = this.filteredSkillsRequired.map((skill: any) =>
                    skill.skillName === searchedSkill ? realSkill : skill
                  );
                  this.filteredSkillsDesired = this.filteredSkillsDesired.map((skill: any) =>
                    skill.skillName === searchedSkill ? realSkill : skill
                  );

                  // Update the form control with the real skill
                  if (skillType === 'required' && this.requiredSkills[i]) {
                    this.requiredSkills[i].skill.setValue(realSkill);
                  } else if (skillType === 'desired' && this.desiredSkills[i]) {
                    this.desiredSkills[i].skill.setValue(realSkill);
                  }
                }

                // Update duplicate error states after setting the skill
                this.updateDuplicateErrorStates(skillType);

                resolve();
              },
              error: (error) => {
                this.loadingService.hideLoading();
                console.error('Error updating master data:', error);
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
          console.error('Error adding new skill:', error);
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

  // Validation methods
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

    // Clear previous validation errors
    this.clearFieldError('jobTitle');
    this.clearFieldError('status');
    this.clearFieldError('jobDescription');

    // Validate Job Title
    if (!this.jobPostFormGroup.controls.jobTitle.value ||
      this.jobPostFormGroup.controls.jobTitle.value.trim() === '') {
      this.validationErrors['jobTitle'] = true;
      this.fieldErrorMessages['jobTitle'] = 'This field cannot be left blank.';
      isValid = false;
    }

    // Validate Status (only if not drafted)
    if (this.jobStatus.toLowerCase() !== 'drafted') {
      if (!this.jobPostFormGroup.controls.status.value ||
        this.jobPostFormGroup.controls.status.value === '') {
        this.validationErrors['status'] = true;
        this.fieldErrorMessages['status'] = 'This field cannot be left blank.';
        isValid = false;
      }
    }

    // Validate Job Description
    if (!this.quillValue || this.quillValue.trim() === '') {
      this.validationErrors['jobDescription'] = true;
      this.fieldErrorMessages['jobDescription'] = 'This field cannot be left blank.';
      isValid = false;
    }

    return isValid;
  }

  // Missing methods for Post Job component compatibility
  setRelatedSkillMode(mode: 'automatic' | 'manual') {
    this.relatedSkillMode = mode;
    console.log('setRelatedSkillMode called with:', mode);

    if (mode === 'automatic') {
      // Apply automatic interviewer experience calculation for all skills
      if (this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
        console.log('Applying automatic mode to', this.interviewRoundFromArray.controls.length, 'skills');
        this.interviewRoundFromArray.controls.forEach((ctrl, idx) => {
          const candExp = ctrl.get('candRelExperience')?.value || 0;
          const autoExp = this.getAutoInterviewerExp(candExp);
          const intRelExpControl = ctrl.get('intRelExp');
          console.log(`Skill ${idx}: candExp=${candExp}, autoExp=${autoExp}`);
          if (intRelExpControl) {
            intRelExpControl.setValue(autoExp);
          }
        });
      }
    } else {
      // Clear interviewer experience values when switching to manual mode
      if (this.interviewRoundFromArray && this.interviewRoundFromArray.controls) {
        this.interviewRoundFromArray.controls.forEach(ctrl => {
          ctrl.get('intRelExp')?.setValue(null);
        });
      }
    }
  }

  // Method to refresh all interview round experiences when skills are updated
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

    // If switching to manual mode, clear the bot auto level and hide difficulty level
    if (mode === 'manual') {
      this.botAutoLevel = null;
      this.showDifficultyLevel = false;
      // Clear bot interview fields
      this.clearBotInterviewTableFields();
    } else if (mode === 'automatic') {
      // If switching to automatic mode and interview type is 1, show difficulty level
      const selectedTypeID = this.jobPostInterviewFormGroup.get('interviewType')?.value;
      if (selectedTypeID === 1) {
        this.showDifficultyLevel = true;
      }
    }
  }

  onDifficultyLevelChange(event: any) {
    // Handle difficulty level change
  }

  onAutoLevelChange(event: any) {
    // This method is kept for backward compatibility
    // The main functionality is now handled by onBotDifficultyLevelChange
    if (event && event.value) {
      this.onBotDifficultyLevelChange(event);
    } else {
      this.botAutoLevel = event;
    }
  }

  handleInterviewerExpInput(event: any) {
    // Handle interviewer experience input
  }

  // Helper method to extract numeric years from formatted experience string
  private extractYearsFromFormattedExperience(experience: any): number {
    if (typeof experience === 'number') {
      return experience;
    }
    if (typeof experience === 'string') {
      // Extract numeric value from strings like "4 yrs", "1 yr", "2 yrs"
      const match = experience.match(/(\d+)\s*yr/);
      if (match) {
        return parseInt(match[1], 10);
      }
    }
    return 0;
  }

  getAutoInterviewerExp(experience: any): number {
    // Return automatic interviewer experience based on candidate experience
    const currentInterviewType = this.jobPostInterviewFormGroup?.get('interviewType')?.value;

    // Extract numeric years from the experience (could be number or formatted string)
    const candidateExpInYears = this.extractYearsFromFormattedExperience(experience);

    // Debug logging
    console.log('getAutoInterviewerExp called with:', {
      experience,
      currentInterviewType,
      candidateExpInYears,
      result: currentInterviewType === 2 || currentInterviewType === 4 ? Math.max(1, candidateExpInYears + 2) : Math.max(1, candidateExpInYears)
    });

    // For interview types 2 and 4, interviewer experience = candidate experience + 2 years
    if (currentInterviewType === 2 || currentInterviewType === 4) {
      return Math.max(1, candidateExpInYears + 2);
    }

    // For other interview types, use the original logic
    return Math.max(1, candidateExpInYears);
  }

  addInterviewerMandatory(event: any) {
    // Handle interviewer mandatory toggle
  }

  handleNumberInput(event: any) {
    // Handle number input for bot interview
  }

  handleBotQuestionInput(event: any, control: any) {
    // Handle bot question input
  }

  onProblemSolvingCheckboxChange(event: any, index: number) {
    const isChecked = event.target.checked;
    this.botInterviewRoundFromArray.controls[index].get('checked')?.setValue(isChecked);
  }

  isProblemSolvingSkill(skill: any): boolean {
    return skill.skillName === 'Problem Solving';
  }

  validateBotInterviewSkills(): { isValid: boolean } {
    // Validate bot interview skills
    const skills = this.botInterviewRoundFromArray.value;
    const hasValidSkills = skills.some((skill: any) =>
      skill.checked &&
      ((skill.beginner > 0 || skill.intermediate > 0 || skill.expert > 0) && skill.passPercentage > 0)
    );

    return { isValid: hasValidSkills };
  }

  closePopup() {
    this.interviewModelDisplay = false;
  }

  onInterviewerExperienceInput(event: any) {
    // Handle interviewer experience input
  }

  // Bot difficulty level handling methods
  onBotDifficultyLevelChange(selectedLevel: any): void {
    if (selectedLevel && selectedLevel.value) {
      const newLevel = selectedLevel.value as 'beginner' | 'intermediate' | 'expert';

      this.botAutoLevel = newLevel;
      // Use default 5 questions per skill as per requirement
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

    // Set 5 questions per skill for regular skills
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

    // For problem solving skills, uncheck by default as per requirement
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
      // Use default 5 questions per skill as per requirement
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
}