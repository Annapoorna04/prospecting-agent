import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnInit,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PostJobService } from '../../post-job.service';
import { Store, select } from '@ngrx/store';
import { IAppState } from '../../../../../core/store/core.state';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import {
  FormGroup,
  Validators,
  FormControl,
  FormBuilder,
  FormArray,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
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
import {
  Subscription,
  debounceTime,
  delay,
  lastValueFrom,
  map,
  switchMap,
  take,
} from 'rxjs';
import { ICompany } from '../../../../../core/interfaces/company';
import { selectMasterData } from '../../../../../core/store/master-data/master-data.selectors';
import { RemoteLocationId } from '../../job-post-constants';
import { CompanyService } from '../../../services/company.service';
import { UserService } from '../../../../../shared/services/user.service';
import { ILocation } from '../../../../../shared/models/shared.models';
import { ICompanyUser } from '../../../models/company.model';
import { loadMasterDataAction } from '../../../../../core/store/master-data/master-data.actions';
import { CommonService } from '../../../../../shared/services/common.service';

@Component({
  selector: 'hb-post-job',
  templateUrl: './post-job.component.html',
  styleUrl: './post-job.component.scss',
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
  filteredSkillsDesired: any = [];
  filteredSkillsRequired: any = [];
  pocIdPayload: number[] | null = null;
  jobPostData: any = [];
  reqSkillSelectionList: ISkill[] = [];
  desSkillSelectionList: ISkill[] = [];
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
    { label: 'Easy', value: 'Easy' },
    { label: 'Medium', value: 'Medium' },
    { label: 'Hard', value: 'Hard' }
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
  images = {
    nodata: `/assets/app-images/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };

  categories: ICatagories[] = [];
  ExternalInterviewer: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  interviewRoundsLength: number = this.jobPostInterviewModel.length;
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
  // Test Table
  products: any[] = [];
  jobPostInterviewerSkillsData: IJobPostInterviewerSkills[] = [];
  IsMandatory: boolean = false;
  relativeIntExp: number = 0;
  allowDecimals: boolean = false;
  noRecordsMessage: string = 'No matching records found';
  // jobPostInterviewSkillsFormGroup!: FormGroup<IJobPostInterviewDetailsControls>;
  //
  jobInterviewRounds: any[] = [];
  masterMapData: any = {};
  intData: any[] = [];
  quillValue: any = '';
  allSkills: any[] = [];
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
  currencyList: any[] = [
    { name: '$ Dollar', symbol: '$', value: "1" },
    // { name: 'Rs Rupee', symbol: 'Rs', value: "2" },
  ];
  currencyFilter = true;
  numberOfQuestions = [
    {
      label: 10,
    },
    {
      label: 15,
    },
    {
      label: 20,
    },
  ];
  htmlText: any;
  isSufficientCreditJobModal: boolean = false;

  botInterview: any = {
    beginnerWeightage: 0,
    intermediateWeightage: 0,
    expertWeightage: 0,
    beginnerTimeDuration: 0,
    intermediateTimeDuration: 0,
    expertTimeDuration: 0,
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
    private cdr: ChangeDetectorRef
  ) {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
      // setTimeout(() => {
      //   this.isSufficientCreditJobModal = true;
      // })
    }

    this.companyyID = this.loginData?.companyID;
    this.companyyCode = this.loginData?.companyCode;
    //console.log('Constructor CompanyID && CompanyCode:', this.companyyID, this.companyyCode);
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
    // this.jobPostLocationControls['country']
  }

  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [Validators.required]),
    stateID: new FormControl(0, [Validators.required]),
    cityID: new FormControl(0, [Validators.required]),
    streetAddress: new FormControl('', [
      Validators.required,
      Validators.maxLength(255),
    ]),
    zipCode: new FormControl('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
  });
  idEditLoadedFirst = true;

  @ViewChild('requiredDropdown', { read: ElementRef }) requiredDropdownRef!: ElementRef;
  @ViewChild('desiredDropdown', { read: ElementRef }) desiredDropdownRef!: ElementRef;

  ngOnInit() {
    this.obs = this.locationFormGroup.controls['streetAddress'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        //console.log("searched data", data);
        //console.log("existed selected data name", this.currentSelectedLocation?.name);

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
    this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup();
    this.jobPostInterviewFormGroup =
      this.jobPostService.getJobPostInterviewDetailsFormGroup();
    this.bindMasterData();
    this.setValidators();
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
      this.jobPostID = +this.activatedRoute.snapshot.url[2].path;
      this.jobPostService.getJobPostByJobPostId(this.jobPostID).subscribe({
        next: (res: any) => {
          console.log('la eta bata ho one')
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
                countryOptions: this.masterData?.countries ?? [],
                stateOptions: this.masterData?.states ?? [],
                cityOptions: this.masterData?.cities ?? [],
              };
              this.locations.push(newFormControlData);
            });
          }

          this.companyLocations = data?.jobPostLocations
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
          if (data?.jobPostSkills?.length) {
            let skillSet = data?.jobPostSkills.map((skill: any) => {
              skill.experience = skill.yearsOfExperience;
              return skill;
            });
            skillSet.forEach((skillSet: any) => {
              this.addInterviewRoundArray(
                skillSet,
                skillSet.isRequired ? 'required' : ''
              );
            });
          }

          this.requiredListSkills = res?.data.jobPostSkills?.filter(
            (data: IJobPostSkill) => data?.isRequired === true
          );
          this.reqSkillSelectionList = this.requiredListSkills?.map(
            (skill: IJobPostSkill) => {
              const matchedSkill = this.masterData?.skills?.find(
                (masterSkill) => masterSkill.skillID === skill.skillID
              );
              return {
                skillID: skill.skillID,
                skillName: matchedSkill ? matchedSkill.skillName : '', // You can set an appropriate default value or fetch it from somewhere
                experience: skill.yearsOfExperience,
              };
            }
          );
          this.desiredListSKills = res?.data.jobPostSkills?.filter(
            (data: IJobPostSkill) => data?.isRequired === false
          );
          this.desSkillSelectionList = this.desiredListSKills?.map(
            (skill: IJobPostSkill) => {
              const matchedSkill = this.masterData.skills.find(
                (masterSkill) => masterSkill.skillID === skill.skillID
              );
              return {
                skillID: skill.skillID,
                skillName: matchedSkill ? matchedSkill.skillName : '', // You can set an appropriate default value or fetch it from somewhere
                experience: skill.yearsOfExperience,
              };
            }
          );

          this.jobPostFormGroup.patchValue({
            requiredSkills: null,
            desiredSkills: null,
          });

          this.jobInterviewRounds.forEach((jobInterviewRounds: any) => {
            this.jobPostInterviewFormGroup.patchValue({
              difficultyLevels: jobInterviewRounds?.DifficultyLevels || null
            });
            jobInterviewRounds.jobPostInterviewDetailID = 0;
            jobInterviewRounds.jobPostID = 0;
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
                    (x: any) => x.skillID === mappingData.skillID
                  );
                  let reqInd: any = this.reqSkillSelectionList.findIndex(
                    (x: any) => x.skillID === mappingData.skillID
                  );

                  const matchedSkill = this.masterData.skills.find(
                    (masterSkill) => masterSkill.skillID === mappingData.skillID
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
                      `${this.reqSkillSelectionList[reqInd].experience}`
                    );
                    mappingData.isRequired = true;
                    mappingData.experience =
                      this.reqSkillSelectionList[reqInd].experience;
                  } else if (reqInd == -1) {
                    jobInterviewRounds.Mandatory.push(false);
                    mappingData.isRequired = false;
                    mappingData.experience =
                      this.desSkillSelectionList[desInd].experience;

                    jobInterviewRounds.interviewerRelevantExperience.push(
                      `${this.desSkillSelectionList[desInd].experience}`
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
                      jobInterviewRounds.jobPostBotInterviewRoundSkillDetails[
                      index
                      ],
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
          this.countRound = this.jobInterviewRounds?.length;

          this.requiredListSkills = res?.data.jobPostSkills?.filter(
            (data: IJobPostSkill) => data?.isRequired === true
          );
          this.reqSkillSelectionList = this.requiredListSkills?.map(
            (skill: IJobPostSkill) => {
              const matchedSkill = this.masterData?.skills?.find(
                (masterSkill) => masterSkill.skillID === skill.skillID
              );
              return {
                skillID: skill.skillID,
                skillName: matchedSkill ? matchedSkill.skillName : '', // You can set an appropriate default value or fetch it from somewhere
                experience: skill.yearsOfExperience,
              };
            }
          );
          // this.jobInterviewRounds = data?.jobPostInterviewDetails || [];
          this.countRound = this.jobInterviewRounds?.length;

          data.jobPostBenefits = data.jobPostBenefits?.map(
            (dataBenefit: any) => {
              return dataBenefit.companyBenefitID;
            }
          );
          this.jobPostInterviewModel = data?.jobPostInterviewDetails || [];
          // this.isAutomatic = data?.isAutomatic || false;
          this.jobPostFormGroup.patchValue({
            jobDescription: data?.description,
            payScalePeriod: data?.payScalePeriod,
            joiningPeriod: data?.joiningPeriod,
            industry: data?.industryID,
            jobType: data?.jobTypeID,
            status: data?.status,
            aboutCompany: data?.aboutCompany,
            jobTitle: data?.title,
            modeOfWork: data?.modeOfWork,
            pointOfContact: data?.poc,
            interviewRound: data?.rounds || 0,
            departmentID: data?.departmentID,
            compensation: data?.maxPay ? data?.maxPay : 0.0,
            // expiryDate: new Date(data?.expiryDate),
            isDraftJob: data?.isDraftJob,
            // isAutomatic: data?.isAutomatic,
            requirement: data?.requirement,
            workPlace: data?.modeOfWork,
            // companyCode:
            jobBenefits: data?.jobPostBenefits,
            POCIDs: data?.jobPostPOCDTOs?.map((poc: any) => poc.userId) || [],
            // requiredSkills: this.requiredListSkills,
            // requiredExperience:
            // desiredExperience:
            // desiredSkills:
            IsVerifiedCandidate: data?.IsVerifiedCandidate,
            IsVerifiedExternalInterviewer: data?.IsVerifiedExternalInterviewer,
          });
          this.jobPostFormGroup.controls.expiryDate.markAsTouched()
          const selectedPOCIDs = this.jobPostFormGroup.controls.POCIDs.value;
          this.pocIdPayload = selectedPOCIDs;
          this.jobPostData.jobPostPOCDTOs = selectedPOCIDs?.map((pocID: any) => {
            const pocData = this.companyUsers.find((user: any) => user.userID === pocID);
            return pocData;
          }) || [];
          this.IsVerifiedCandidate = data?.IsVerifiedCandidate
          this.IsVerifiedExternalInterviewer = data?.IsVerifiedExternalInterviewer
          this.updateFiterSkill();

          console.log(this.jobInterviewRounds);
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
      // {
      //   title: 'Interviewer Designation',
      //   field: 'interviewingRole',
      // },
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
  }

  deleteRoundData: any;
  changedEditor(ev: any) {
    // setTimeout(() => {
    //   this.jobPostFormGroup.patchValue({ jobDescription: this.quillValue });
    // }, 0);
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

  addNewSkill(skillType: 'required' | 'desired', searchedSkill: string): Promise<void> {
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
            this.commonService.getMasterData().subscribe({
              next: (masterData) => {
                this.store.dispatch(loadMasterDataAction({ masterData }));
                this.loadingService.hideLoading();
                setTimeout(() => {
                  let localState: any = localStorage.getItem('hiperbrains-state');
                  if (localState) {
                    localState = JSON.parse(localState);
                  }

                  const updatedSkills = localState?.core?.masterData?.skills || [];

                  const matchedSkill = updatedSkills.find(
                    (e: any) =>
                      e?.skillName?.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                  );

                  if (!matchedSkill) {
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Error',
                      detail: 'Skill not found in updated master data.',
                    });
                    return reject();
                  }

                  const newSkillOption = {
                    skillID: matchedSkill.skillID,
                    skillName: matchedSkill.skillName,
                  };

                  const formControl =
                    skillType === 'required'
                      ? this.jobPostFormGroup.controls.requiredSkills
                      : this.jobPostFormGroup.controls.desiredSkills;

                  formControl.setValue(matchedSkill.skillID);

                  if (skillType === 'required') {
                    this.filteredSkillsRequired = [
                      ...this.filteredSkillsRequired,
                      newSkillOption,
                    ];
                    this.placeholderRequired = 'Select Skill';
                    this.searchTerm = '';
                  } else {
                    this.filteredSkillsDesired = [
                      ...this.filteredSkillsDesired,
                      newSkillOption,
                    ];
                    this.placeholderDesired = 'Select Skill';
                    this.searchTermDesired = '';
                  }

                  this.skillOptions = updatedSkills;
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
  @HostListener('document:click', ['$event'])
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
        !this.filteredSkillsRequired?.some((skill: { skillName: string; }) =>
          skill.skillName.toLowerCase() === trimmedRequired.toLowerCase()
        )
      ) {
        await this.addNewSkill('required', trimmedRequired);
      }

      if (
        trimmedDesired &&
        !this.filteredSkillsDesired?.some((skill: { skillName: string; }) =>
          skill.skillName.toLowerCase() === trimmedDesired.toLowerCase()
        )
      ) {
        await this.addNewSkill('desired', trimmedDesired);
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
    this.masterMapData[type] = mData.reduce(
      (map: { [x: string]: any }, obj: any) => {
        map[obj[keyProp]] = obj[valueProp];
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
      this.jobPostInterviewFormGroup.get('hourlyRate')?.addValidators([Validators.required, this.hourlyRateValidator.bind(this)])
    }
    else {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.clearValidators();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.updateValueAndValidity();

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
  onCodingTestToggleChange(): void {
    this.interviewTypeChange();
  }

  get isCodingTest(): boolean {
    return this.jobPostInterviewFormGroup?.get('interviewType')?.value === 4;
  }

  get isVirtualWithCodingTest(): boolean {
    return this.jobPostInterviewFormGroup?.get('interviewType')?.value === 2 && this.isCodingTestEnabled;
  }


  addInterviewerRelativeExp(data: any) {
    this.jobPostInterviewerSkillsData[data.index].intRelExp =
      data.relativeIntExp ?? false;
    this.jobPostInterviewModel[data.index].interviewRoundSkills.find(
      (x) => x.intRelExp == data.relativeIntExp
    );
  }
  addInterviewerMandatory(data: any) {
    this.resetRateData()

    // this.jobPostInterviewerSkillsData[data.index].isMandatory = data.isMandatory ?? false;
    // this.jobPostInterviewModel[data.index].interviewRoundSkills.find(x => x.isMandatory == data.isMandatory ?? false);
    // this.jobPostInterviewerSkillsData.map((val) => {
    //   const Index = this.jobPostInterviewerSkillsData.indexOf(data.index);
    //   if(Index > -1) {
    //     val.isMandatory = data.isMandatory;
    //   }else{
    //     val.isMandatory = false;
    //   }
    // });
    //console.log('After Mandatory Change : ', this.jobPostInterviewerSkillsData);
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
    this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    this.jobPostInterviewFormGroup.get('maxCandidatesAccept')?.reset();
    this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.reset();
    this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();
    this.jobPostInterviewFormGroup.get('difficultylevels')?.reset();
    this.setDefaultRadio();
  }

  setDefaultRadio() {
    this.jobPostInterviewFormGroup.get('communication')?.setValue(4);
    this.jobPostInterviewFormGroup.get('technicalAbilty')?.setValue(4);
    this.jobPostInterviewFormGroup.get('attitude')?.setValue(4);
    this.jobPostInterviewFormGroup.get('appearance')?.setValue(4);
    this.jobPostInterviewFormGroup.get('presentation')?.setValue(4);
    this.resetBotArray();
  }

  resetBotArray() {
    this.botInterview = {
      beginnerWeightage: 1,
      intermediateWeightage: 2,
      expertWeightage: 3,
      beginnerTimeDuration: 10,
      intermediateTimeDuration: 20,
      expertTimeDuration: 30,
    };

    this.botInterviewRoundFromArray.controls.forEach(
      (control: any, index: number) => {
        this.removeBotInterviewRoundArrayData(index);
      }
    );

    while (this.botInterviewRoundFromArray.length > 0) {
      this.botInterviewRoundFromArray.removeAt(0);
    }

    console.log(this.botInterviewRoundFromArray.value);
    console.log("extra skill", this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving'))

    let defaultSkills = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');

    defaultSkills.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, false);
    });

    this.desSkillSelectionList.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, false);
    });

    this.reqSkillSelectionList.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, true);
    });
  }

  get interviewRoundFromArray() {
    return this.jobPostInterviewFormGroup.get(
      'interviewRoundSkills'
    ) as FormArray;
  }

  // createinterviewRoundFromArray(data?: any, isRequired?: any) {
  //   return new FormGroup({
  //     jobPostInterviewRoundSkillDetailsID: new FormControl(
  //       data.jobPostInterviewRoundSkillDetailsID ?? 0
  //     ),
  //     jobPostInterviewerSkillID: new FormControl(null),
  //     jobPostInterviewDetailID: new FormControl(null),
  //     skillID: new FormControl(data.skillID ?? null),
  //     skillName: new FormControl(data.skillName ?? null),
  //     candRelExperience: new FormControl(data.experience ?? 0),
  //     intRelExp: new FormControl(null),
  //     isMandatory: new FormControl(isRequired == 'required' ? true : false),
  //   });
  // }

  createinterviewRoundFromArray(data?: any, isRequired?: any, interviewType?: number, isCodeTest: boolean = false) {
    const difficultyValidators =
      interviewType === 4 && isCodeTest === true || (interviewType === 2 && isCodeTest)
        ? [Validators.required]
        : [];

    return new FormGroup({
      jobPostInterviewRoundSkillDetailsID: new FormControl(data?.jobPostInterviewRoundSkillDetailsID ?? 0),
      jobPostInterviewerSkillID: new FormControl(null),
      jobPostInterviewDetailID: new FormControl(null),
      skillID: new FormControl(data.skillID ?? null),
      skillName: new FormControl(data.skillName ?? null),
      candRelExperience: new FormControl(data.experience ?? 0),
      intRelExp: new FormControl(null),
      isMandatory: new FormControl(isRequired === 'required'),
      difficultyLevels: new FormControl(data.difficultyLevels ?? null, difficultyValidators)
    });
  }

  saveBotRounds() {
    // console.log(this.botInterview);
    // console.log(this.botInterviewRoundFromArray.value);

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
    console.log(this.botInterviewRoundFromArray.value);
  }

  get botInterviewRoundFromArray() {
    return this.jobPostInterviewFormGroup.get(
      'jobPostBotInterviewRoundSkillDetails'
    ) as FormArray;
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
    const formGroup = new FormGroup({
      jobPostInterviewRoundSkillDetailsID: new FormControl(
        data.jobPostInterviewRoundSkillDetailsID ?? 0
      ),
      jobPostInterviewerSkillID: new FormControl(null),
      jobPostInterviewDetailID: new FormControl(null),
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
      candRelExperience: new FormControl(data.experience ? data.experience : null),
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
    console.log(
      JSON.parse(JSON.stringify(this.botInterviewRoundFromArray.value))
    );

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

  addInterviewDetails(isFromAddMore = false) {
    const rawValue = this.jobPostInterviewFormGroup.getRawValue();

    const data = <any>{
      // jobPostInterviewDetailID: 0, // Example value, replace with actual value
      jobPostID: 0, // Example value, replace with actual value
      ...rawValue,
    };
    if (data.interviewType === 4) {
      data.interviewingType = 'Technical';
    }

    if (
      Number(this.jobPostInterviewFormGroup.get('interviewType')?.value) == 1
    ) {
      let totalPassmark = 0;
      let totalQuestion = 0;
      let beginerMarks = 0;
      let expertmarks = 0;
      let intermediateMarks = 0;
      let totalPassMarksCalc = 0;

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

            totalPassMarksCalc = totalPassMarksCalc + (control.get('beginner')?.value + control.get('expert')?.value + control.get('intermediate')?.value) * (control.get('passPercentage')?.value / 100)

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
      data.botInterviewQualifyingMarks = totalPassMarksCalc;
      data.botInterviewTotalMarks =
        beginerMarks + expertmarks + intermediateMarks;
      console.log(beginerMarks);
      console.log(expertmarks);
      console.log(intermediateMarks);
      console.log(data);
      console.log("totalPassMarksCalc", totalPassMarksCalc)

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
      data['jobPostBotInterviewRoundSkillDetails'] = [];
      data['interviewRoundSkills'] = interviewData;
      data.skills = data.interviewRoundSkills.map((val: any) => val.skillID);
      data.interviewerRelevantExperience = data.interviewRoundSkills.map(
        (val: any) => val.intRelExp
      );
      data.Mandatory = data.interviewRoundSkills.map(
        (val: any) => val.isMandatory
      );

    }
    data.internalInterviewerIds = this.jobPostInterviewFormGroup.controls.internalInterviewerIds ? this.jobPostInterviewFormGroup.controls.internalInterviewerIds.value : []
    data.includeExternalInterviewer = this.ExternalInterviewer;
    data.IsVerifiedExternalInterviewer = this.IsVerifiedExternalInterviewer;

    if (!this.isEditing) {
      let count = this.countRound + 1;
      data.round = count;
      this.jobInterviewRounds.push(data);
      this.countRound = this.jobInterviewRounds.length;
      this.interviewRoundsLength = this.jobInterviewRounds.length;
      this.toastService.add({
        summary: 'Job Interview Details',
        severity: 'success',
        detail: 'Job Interview Details has been added successfully.',
      });
    } else {
      this.jobInterviewRounds[this.selectedDataIndexWhileEditing] = data;
      this.toastService.add({
        summary: 'Job Interview Details',
        severity: 'success',
        detail: 'Job Interview Details has been edited successfully.',
      });
    }

    this.jobPostInterviewFormGroup.get('interviewType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewingType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    this.jobPostInterviewFormGroup.get('maxCandidateAcceptsKey')?.reset();
    this.jobPostInterviewFormGroup.get('internalInterviewerIds')?.reset();
    this.jobPostInterviewFormGroup.get('interviewType')?.reset();
    this.jobPostInterviewFormGroup.get('difficultyLevels')?.reset();
    this.jobPostInterviewFormGroup.get('isCodeTest')?.reset();

    this.ExternalInterviewer = false;
    this.isAutomatic = true;
    this.isAutomaticOriginalState = this.isAutomatic;
    this.setDefaultRadio();
    this.interviewRoundFromArray.value.forEach((val: any, index: number) => {
      this.interviewRoundFromArray.controls[index]
        .get('intRelExp')
        ?.setValue(null);
      // this.interviewRoundFromArray.controls[index].get('isMandatory')?.setValue(false);
      this.interviewRoundFromArray.controls[index]
        .get('isRequired')
        ?.setValue(false);
    });
    if (!isFromAddMore) {
      this.interviewModelDisplay = false;
    }
    console.log(this.jobInterviewRounds);
  }

  removeInterviewDetails(data: any): void {
    const index = this.jobInterviewRounds.indexOf(data);
    if (index > -1) {
      this.jobInterviewRounds.splice(index, 1);
      // this.jobPostInterviewModel.splice(index, 1);
      this.countRound = this.jobPostInterviewModel.length;
      this.jobInterviewRounds.forEach((element, i) => {
        element.round = i + 1;
      });
      this.jobPostInterviewModel.forEach((element, i) => {
        element.round = i + 1;
      });
      //console.log('Deleted jobInterviewRounds ##', this.jobInterviewRounds, 'JobPostModel ', this.jobPostInterviewModel)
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
    console.log('Selected Data $$ ', selectedData);

    switch (selectedDataKey) {
      case 'InterviewDetail':
        this.isEditing = true;
        this.selectedDataIndexWhileEditing = index;
        selectedData = {
          intMedia: this.jobInterviewRounds[this.selectedDataIndexWhileEditing],
          skillMedia:
            this.jobInterviewRounds[this.selectedDataIndexWhileEditing],
        };

        this.interviewModelDisplay = true;
        console.log(this.selectedDataIndexWhileEditing);
        if (
          selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails.length >
          0
        ) {
          this.botInterview = {
            beginnerWeightage:
              selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails[0]
                .beginnerWeightage,
            intermediateWeightage:
              selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails[0]
                .intermediateWeightage,
            expertWeightage:
              selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails[0]
                .expertWeightage,
            beginnerTimeDuration:
              selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails[0]
                .beginnerTimeDuration,
            intermediateTimeDuration:
              selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails[0]
                .intermediateTimeDuration,
            expertTimeDuration:
              selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails[0]
                .expertTimeDuration,
          };

        }
        this.byPassSkillSet = selectedData.skillMedia.byPassSkillSet
        if (
          selectedData.skillMedia?.jobPostBotInterviewRoundSkillDetails.length >
          0
        ) {
          this.botInterviewRoundFromArray.clear();

          // console.log(this.desiredListSKills);
          // console.log(this.requiredListSkills);
          // console.log(selectedData);
          // return;

          this.reqSkillSelectionList.forEach((reqSkil: any) => {
            let ind =
              selectedData.skillMedia.jobPostBotInterviewRoundSkillDetails.findIndex(
                (tempReqSkill: any) => tempReqSkill.skillID == reqSkil.skillID
              );
            if (ind == -1) {
              let fo = <any>{};
              fo.beginner = null;
              fo.beginnerTimeDuration = null;
              fo.beginnerWeightage = null;
              fo.expert = null;
              fo.experience = reqSkil.experience;
              fo.expertTimeDuration = null;
              fo.expertWeightage = null;
              fo.intermediate = null;
              fo.intermediateTimeDuration = null;
              fo.intermediateWeightage = null;
              fo.jobPostBotInterviewRoundSkillDetailsID = null;
              fo.jobPostInterviewDetailID = null;
              fo.passPercentage = null;
              fo.isRequired = true;
              fo.skillID = reqSkil.skillID;
              fo.skillName = reqSkil.skillName;
              selectedData.skillMedia.jobPostBotInterviewRoundSkillDetails.push(
                fo
              );
              selectedData.skillMedia.interviewerRelevantExperience.push(
                `${reqSkil.experience}`
              );
              selectedData.skillMedia.Mandatory.push(true);
              selectedData.skillMedia.skills.push(reqSkil.skillID);
            }
          });

          this.desSkillSelectionList.forEach((desired: any) => {
            let ind =
              selectedData.skillMedia.jobPostBotInterviewRoundSkillDetails.findIndex(
                (temDesired: any) => temDesired.skillID == desired.skillID
              );
            if (ind == -1) {
              let fo = <any>{};
              fo.beginner = null;
              fo.beginnerTimeDuration = null;
              fo.beginnerWeightage = null;
              fo.expert = null;
              fo.experience = desired.experience;
              fo.expertTimeDuration = null;
              fo.expertWeightage = null;
              fo.intermediate = null;
              fo.intermediateTimeDuration = null;
              fo.intermediateWeightage = null;
              fo.jobPostBotInterviewRoundSkillDetailsID = null;
              fo.jobPostInterviewDetailID = null;
              fo.passPercentage = null;
              fo.isRequired = false;
              fo.skillID = desired.skillID;
              fo.skillName = desired.skillName;
              selectedData.skillMedia.jobPostBotInterviewRoundSkillDetails.push(
                fo
              );
              selectedData.skillMedia.interviewerRelevantExperience.push(
                `${desired.experience}`
              );
              selectedData.skillMedia.Mandatory.push(false);
              selectedData.skillMedia.skills.push(desired.skillID);
            }
          });
          console.log(selectedData);

          selectedData.skillMedia.jobPostBotInterviewRoundSkillDetails.forEach(
            (x: any) => {
              this.addBotInterviewRoundArray(x, x.isRequired);
            }
          );
        }

        // this.editCount = this.jobPostInterviewModel[index].round;
        // this.editCount = this.jobPostInterviewModel[index].round;
        // this.jobPostInterviewModel.forEach((element, i) => {
        //   element.round = i + 1;
        // });
        this.populateFormForEdit(selectedFormGroup, selectedData);
        this.sortBotInterviewRoundArray();
        break;

      case 'Location':
        this.locationDisplay = true;

        this.isEditing = true;
        this.idEditLoadedFirst = true;
        this.selectedDataIndexWhileEditing = index;
        this.populateFormForEdit(selectedFormGroup, selectedData);

        //console.log(selectedData);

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
    console.log(data);
    console.log(index);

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
    this.ExternalInterviewer = intMedia?.includeExternalInterviewer;
    this.IsVerifiedExternalInterviewer = intMedia?.IsVerifiedExternalInterviewer;
    this.isAutomatic = intMedia?.isAutomatic;
    this.isAutomaticOriginalState = this.isAutomatic;
    if (skillMedia) {
      console.log({ selectedData });
      console.log(this.selectedDataIndexWhileEditing);
      console.log(selectedFormGroup);
      selectedFormGroup.patchValue(skillMedia);
    }
  }

  setStates(countryId: number | null): void {
    // //console.log(this.masterData?.countries,"pkpkpkpkpk");
    // this.masterData?.countries?.filter(c => //console.log(c.countryName))?.sort() ?? [];
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length)
      this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);

    this.locationFormGroup.get('zipCode')?.setValue(null);
    // this.locationFormGroup.get('streetAddress')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
    // this.companyProfileForm.controls.additionalDetails.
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

  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.['required'] && fieldControl?.['touched']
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
              //console.log('here', this.checkurl)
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
    this.skillOptions = this.masterData?.skills;
    this.filteredSkillsRequired = JSON.parse(JSON.stringify(this.skillOptions));
    this.filteredSkillsDesired = JSON.parse(JSON.stringify(this.skillOptions));
    // this.skillOptions = this.jobPostService.getSkillOptionsMasterData();
    this.interviewTypes = this.jobPostService.getInterviewTypesMasterData();
    this.interviewingTypes =
      this.jobPostService.getInterviewingTypesMasterData();
    this.interviewingRoles =
      this.jobPostService.getInterviewingRolesMasterData();
    this.categories = this.jobPostService.getCatagoriesMasterData();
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
            this.companyLocations[index]?.countryID ==
            this.companyLocations[this.selectedDataIndexWhileEditing]
              ?.countryID &&
            this.companyLocations[index]?.stateID ==
            this.companyLocations[this.selectedDataIndexWhileEditing]
              ?.stateID &&
            this.companyLocations[index]?.cityID ==
            this.companyLocations[this.selectedDataIndexWhileEditing]
              ?.cityID &&
            this.companyLocations[index]?.streetAddress ==
            this.companyLocations[this.selectedDataIndexWhileEditing]
              ?.streetAddress &&
            this.companyLocations[index]?.zipCode ==
            this.companyLocations[this.selectedDataIndexWhileEditing]
              ?.zipCode &&
            this.companyLocations[index]?.companyLocationID ==
            this.companyLocations[this.selectedDataIndexWhileEditing]
              ?.companyLocationID &&
            this.companyLocations[index]?.companyID ==
            this.companyLocations[this.selectedDataIndexWhileEditing]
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
      this.companyLocations[this.selectedDataIndexWhileEditing] = data;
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
    this.qualifications[index].specializationOptions =
      this.masterData.specializations.filter(
        (f) =>
          f.qualificationID ===
          Number(this.qualifications[index].qualification.value)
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

    const existsInOppositeList = isRequiredSkillType
    ? this.desSkillSelectionList.find((s) => s.skillID === skillID)
    : this.reqSkillSelectionList.find((s) => s.skillID === skillID);

  if (existsInOppositeList) {
    if (isRequiredSkillType) {
      this.requiredSkillError = 'This skill is already selected in Desired Skills.';
    } else {
      this.desiredSkillError = 'This skill is already selected in Required Skills.';
    }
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
      const newSkill: ISkill = {
        skillID,
        skillName: this.skillOptions.find((f: any) => f.skillID === Number(skillID))?.skillName || '',
        experience,
      };

      const newIntSkill: IJobPostInterviewerSkills = {
        skillID,
        skillName: newSkill.skillName,
        candRelExperience: experience,
        intRelExp: 0,
        isMandatory: isRequiredSkillType,
        isRequired: isRequiredSkillType,
      };

      if (isRequiredSkillType) {
        this.reqSkillSelectionList.push(newSkill);
        this.jobPostInterviewerSkillsData.push(newIntSkill);
        this.jobPostInterviewModel.forEach((x) =>
          x.interviewRoundSkills.push(newIntSkill)
        );
      } else {
        this.desSkillSelectionList.push(newSkill);
        this.jobPostInterviewerSkillsData.push(newIntSkill);
        this.jobPostInterviewModel.forEach((x) =>
          x.interviewRoundSkills.push(newIntSkill)
        );
      }
    }
    const newSkillFormGroup = new FormGroup({
      skillID: new FormControl(skillID),
      candRelExperience: new FormControl(experience),
      intRelExp: new FormControl(0), // Default interviewer experience
      isMandatory: new FormControl(isRequiredSkillType)
    });

    // Add to FormArray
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
    //console.log(this.existingDataChecker(data, isRequired))
    let itemMatch = this.existingDataChecker(data, isRequired);
    if (itemMatch.matched) {
      this.updateInterviewArray(data, itemMatch.index);
    } else {
      this.addInterviewRoundArray(data, isRequired);
      this.addBotInterviewRoundArray(data, isRequired);
    }
  }

  updateInterviewArray(data: any, index: any) {
    if (this.interviewRoundFromArray.controls[index]) {
      this.interviewRoundFromArray.controls[index]
        .get('candRelExperience')
        ?.setValue(data.experience);
      this.jobInterviewRounds.forEach((x: any) => {
        // x.interviewRoundSkills.find((skill: any) => skill.skillID == data.skillID).candRelExperience = data.experience;
        if (x.interviewType == 1) {
          x.jobPostBotInterviewRoundSkillDetails.find((x: any) => x.skillID == data.skillID).candRelExperience = data.experience
        } else {
          // x.jobPostInterviewRoundSkillDetails.find((x: any) => x.skillID == data.skillID).yearsOfExperience = data.yearsOfExperience
          x.interviewRoundSkills.find((x: any) => x.skillID == data.skillID).candRelExperience = data.experience
        }
      })
    } else {
      //console.log("Control not found at index", index);
    }
  }

  removeSkill(skill: ISkill, type: string): void {
    if (type === 'required') {
      this.reqSkillSelectionList = this.reqSkillSelectionList.filter(
        (f) => f.skillID !== skill.skillID
      );
    } else {
      this.desSkillSelectionList = this.desSkillSelectionList.filter(
        (f) => f.skillID !== skill.skillID
      );
    }

    if (this.jobInterviewRounds.length >= 1) {
      this.updateJobInterviewRonds(skill, type);

      this.jobInterviewRounds.forEach((round: any) => {
        const details = round.jobPostBotInterviewRoundSkillDetails;
        if (details?.length > 0) {
          const index = details.findIndex((it: any) => it.skillID === skill.skillID);
          if (index !== -1) {
            details.splice(index, 1);
          }

          round.Mandatory = details.map((item: any) => item.isRequired);
          round.skills = details.map((item: any) => item.skillID);
          round.interviewerRelevantExperience = details.map((item: any) =>
            item.experience ? `${item.experience}` : 'null yrs'
          );
        }
      });
    }

    if (this.interviewRoundFromArray.value.length >= 1) {
      const index = this.interviewRoundFromArray.value.findIndex(
        (item: any) => item.skillID === skill.skillID
      );
      if (index !== -1) this.interviewRoundFromArray.removeAt(index);
    }

    if (this.jobPostInterviewerSkillsData.length >= 1) {
      const index = this.jobPostInterviewerSkillsData.findIndex(
        (item: any) => item.skillID === skill.skillID
      );
      if (index !== -1) this.jobPostInterviewerSkillsData.splice(index, 1);
    }

    this.updateFiterSkill();
    this.resetBotArray();

    if (type === 'required') {
      this.jobPostFormGroup.controls.requiredSkills.setValue(null);
      this.placeholderRequired = 'Select Skill';
      this.searchTerm = '';
    } else {
      this.jobPostFormGroup.controls.desiredSkills.setValue(null);
      this.placeholderDesired = 'Select Skill';
      this.searchTermDesired = '';
    }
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
    //return year > 1 ? '(Yrs)' : '(Yr)';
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
      'requirement',
      'expiryDate'
    ];

    dynamicAndOptionalControls.forEach((key) => {
      this.jobPostFormGroup.controls[
        key as keyof IJobPostFormGroup
      ].setValidators([Validators.required]);
    });
  }
  checkZero(ev: number) {
    if (ev === 0) {
      this.jobPostFormGroup.patchValue({ requirement: 1 });
    }
  }
  isValidFormData(): boolean {
    let isValid = true;

    if (this.jobPostFormGroup.controls.workPlace.value !== RemoteLocationId) {
      // this.locations.forEach((locationControl) => {
      //   locationControl.country.markAsTouched();
      //   locationControl.state.markAsTouched();
      //   locationControl.city.markAsTouched();
      //   locationControl.streetAddress.markAsTouched();
      //   locationControl.zipCode.markAsTouched();
      //   isValid = !(
      //     locationControl.country.invalid ||
      //     locationControl.state.invalid ||
      //     locationControl.city.invalid ||
      //     locationControl.zipCode.invalid
      //   );
      // });
      if (!this.companyLocations?.length) {
        return false
      }
    }
    if (
      this.qualifications.find(
        (qualification) =>
          !qualification.qualification.value
      )
    ) {
      return false;
    }

    if (!this.reqSkillSelectionList.length ||
      !this.desSkillSelectionList.length || !this.jobInterviewRounds?.length || !this.jobPostFormGroup.value.jobType ||
      !this.jobPostFormGroup.value.jobTitle || !this.jobPostFormGroup.value.industry || !this.jobPostFormGroup.value.payScalePeriod ||
      !this.jobPostFormGroup.value.workPlace || !this.jobPostFormGroup.value.departmentID || !this.jobPostFormGroup.value.POCIDs || this.jobPostFormGroup.value.POCIDs.length === 0 || !this.jobPostFormGroup.value.expiryDate ||
      !this.jobPostFormGroup.value.requirement || !this.jobPostFormGroup.value.jobDescription || !this.jobPostFormGroup.value.currency) {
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
      // Find the corresponding skill in jobInterviewRounds
      const roundSkill = jobInterviewRounds.find(
        (round: any) => round.skillID === reqSkill.skillID && "intRelExp" in round
      );
      // Return true if no matching skill is found with intRelExp
      return !roundSkill;
    });
  }

  save(): void {
    //console.log('Save Post Job:', this.jobPostFormGroup);
    // if (this.companyLocations?.length == 0) {
    //   this.toastService.add({
    //     summary: 'Create JobPost',
    //     severity: 'error',
    //     detail: 'Please add location to continue.',
    //   });
    //   return
    // }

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
      const params = {
        formGroup: this.jobPostFormGroup,
        locations: this.companyLocations,
        qualifications: this.qualifications,
        reqSkillSelectionList: this.reqSkillSelectionList,
        desSkillSelectionList: this.desSkillSelectionList,
        jobPostInterviewDetails: this.jobInterviewRounds,
      } as ICreateJobPostParams;
      const CompanyID = this.companyyID;
      console.log(params.jobPostInterviewDetails, params.reqSkillSelectionList)
      console.log("params.formGroup:::" + params.formGroup)
      // return
      let missingSkills = false;

      for (const x of params.jobPostInterviewDetails) {
        if (x.interviewType === 1) {
          const hasAllSkills = params.reqSkillSelectionList.every((skill: any) =>
            x.jobPostBotInterviewRoundSkillDetails.some((item: any) => item.skillID === skill.skillID)
          );

          if (!hasAllSkills) {
            this.toastService.add({
              summary: 'Create Job',
              severity: 'error',
              detail: 'Required skill data missing in interview rounds!',
            });
            return; // Exit the function entirely
          }
        } else if (x.interviewType == 2 && x.interviewingType == "Technical") {

          if (this.isSkillMissing(params.reqSkillSelectionList, x.interviewRoundSkills)) {
            this.toastService.add({
              summary: 'Create Job',
              severity: 'error',
              detail: 'Required skill data missing in interview rounds!',
            });
            return; // Exit the function entirely
          }
        }
      }
      console.log(this.jobPostService.getCreateJobPostPayload(params, CompanyID))
      this.loadingService.showLoading();
      this.jobPostService
        .getCreateJobPostPayload(params, CompanyID)
        .pipe(
          switchMap((payload: IJobPost) => {

            console.log("payload from save click" + payload)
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
            if (response) this.router.navigate(['/company/jobs']);
          },
          error: (error) => {
            this.jobPostService?.checkCreditSufficient(this.loginData.companyCode, 'CREATEJOB').subscribe({
              next: (res: any) => {
                if (res.data) {

                } else {
                  this.isSufficientCreditJobModal = true;
                  return;
                }
              }, error: (err: Error) => {

              }
            })
            if (!this.isSufficientCreditJobModal) {
              setTimeout(() => {
                let errorMessage: any = sessionStorage.getItem('errorMassage');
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

  //Saving as Draft Job Post
  saveDraft(): void {
    this.isDraftJob = true;
    const draft = this.isDraftJob;
    this.jobPostFormGroup.get('isDraftJob')?.setValue(draft);
    this.jobPostFormGroup.get('status')?.setValue('Drafted');
    this.jobPostFormGroup.get('interviewRound')?.setValue(this.countRound);
    this.jobPostFormGroup.patchValue({
      aboutCompany: this.aboutCompanyy,
    });
    const params = {
      formGroup: this.jobPostFormGroup,
      locations: this.companyLocations,
      qualifications: this.qualifications,
      reqSkillSelectionList: this.reqSkillSelectionList,
      desSkillSelectionList: this.desSkillSelectionList,
      jobPostInterviewDetails: this.jobInterviewRounds,
    } as ICreateJobPostParams;
    //console.log('Draft FormGroup', this.jobPostFormGroup.getRawValue());
    const CompanyID = this.companyyID;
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
          if (response) this.router.navigate(['/company/jobs']);
        },
        error: (error) => {
          setTimeout(() => {
            this.toastService.add({
              severity: 'error',
              summary: 'Create JobPost',
              detail: error?.message,
              life: 3000,
            });
          });
          this.loadingService.hideLoading();
        },
      });
  }

  onCancel() {
    this.router.navigate(['company', 'jobs']);
  }

  public closePopup() {
    this.interviewModelDisplay = false;
    this.locationDisplay = false;
    this.locationFormGroup.reset();
  }

  updateRate(particularFormGroup?: FormGroup) {
    if (this.interviewerRateResp.data < 1) {
      this.resetRateData();
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    }
  }

  cancel(particularFormGroup?: FormGroup) {
    // particularFormGroup.reset();
    this.interviewModelDisplay = false;
    this.isEditing = false;
    this.jobPostInterviewFormGroup.get('interviewType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewingType')?.reset();
    this.jobPostInterviewFormGroup.get('interviewerExperence')?.reset();
    this.jobPostInterviewFormGroup.get('maxCandidateAcceptsKey')?.reset();
    this.jobPostInterviewFormGroup.get('hourlyRate')?.reset();

    this.ExternalInterviewer = false;
    // this.isAutomatic = false;
    this.isAutomatic = this.isAutomaticOriginalState;
    this.jobPostInterviewFormGroup.patchValue({
      isAutomatic: this.isAutomatic,
    });
    this.setDefaultRadio();
    this.interviewRoundFromArray.value.forEach((val: any, index: number) => {
      this.interviewRoundFromArray.controls[index]
        .get('intRelExp')
        ?.setValue(null);
      // this.interviewRoundFromArray.controls[index].get('isMandatory')?.setValue(false);
      // this.interviewRoundFromArray.controls[index].get('isRequired')?.setValue(false);
    });

    this.botInterview = {
      beginnerWeightage: 0,
      intermediateWeightage: 0,
      expertWeightage: 0,
      beginnerTimeDuration: 0,
      intermediateTimeDuration: 0,
      expertTimeDuration: 0,
    };

    this.botInterviewRoundFromArray.controls.forEach(
      (control: any, index: number) => {
        this.removeBotInterviewRoundArrayData(index);
      }
    );

    while (this.botInterviewRoundFromArray.length > 0) {
      this.botInterviewRoundFromArray.removeAt(0);
    }

    console.log(this.botInterviewRoundFromArray.value);

    let defaultSkills = this.skillOptions.filter((x: any) => x.skillName == 'Problem Solving');

    defaultSkills.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, false);
    });

    this.desSkillSelectionList.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, false);
    });

    this.reqSkillSelectionList.forEach((e: any) => {
      this.addBotInterviewRoundArray(e, true);
    });
  }

  resetControl(index: any) {
    console.log(this.botInterviewRoundFromArray.value);
    this.botInterviewRoundFromArray.controls[index]
      ?.get('beginner')
      ?.setValue(null);
    this.botInterviewRoundFromArray.controls[index]
      ?.get('expert')
      ?.setValue(null);
    this.botInterviewRoundFromArray.controls[index]
      ?.get('intermediate')
      ?.setValue(null);
    this.botInterviewRoundFromArray.controls[index]
      ?.get('passPercentage')
      ?.setValue(null);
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
    // result = await this.validateAddress()
    // //console.log(result);

    // if (!result) {
    //   this.validLocation = "false"
    //   this.toastService.add({
    //     summary: 'Error',
    //     severity: 'error',
    //     detail: 'Invalid Zip code',
    //   });
    //   this.locationSuggestionList = []
    //   this.showSuggestionDropdown = false
    //   this.currentSelectedLocation = null
    //   return
    // }
    // else {
    this.validLocation = 'true';
    this.addLocation();
    this.locationDisplay = false;
    // }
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
        mandatory[index] &&
        exp[index] != 'null yrs' &&
        exp[index] != 'undefined yrs'
      ) {
        let skillName =
          this.masterData?.skills?.find((c: any) => c.skillID === skills[index])
            ?.skillName ?? '';
        let experienceWithYrAndMonth;
        if (interviewType == 2) {
          experienceWithYrAndMonth = this.applyMonthsToYearAndMonths(exp[index] * 12)
        } else {
          experienceWithYrAndMonth = this.applyMonthsToYearAndMonths(exp[index] * 12)
        }
        temp.push(` ${skillName}(${experienceWithYrAndMonth})`);
      }
    });
    return temp.toString();
  }

  checkskill(skillArray: any) {
    if (this.jobPostInterviewFormGroup.get('interviewType')?.value == 1) {
      // console.log(this.botInterviewRoundFromArray.value);
      // console.log(this.botInterview);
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
          // const isNull = [
          //   skill.beginner,
          //   skill.intermediate,
          //   skill.expert,
          //   skill.passPercentage,
          // ].some(
          //   (value) => value === null || value === undefined || value === 0
          // );
          // if (isNull) {
          //   return true;
          // }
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
        // const isZero = [
        //   this.botInterview.beginnerWeightage,
        //   this.botInterview.intermediateWeightage,
        //   this.botInterview.expertWeightage,
        //   this.botInterview.beginnerTimeDuration,
        //   this.botInterview.intermediateTimeDuration,
        //   this.botInterview.expertTimeDuration,
        // ].some((value) => value === 0 || value === null || value === undefined);
        // return isZero;
      });
    } else {
      if (this.jobPostInterviewFormGroup.invalid) {
        return true;
      } else if (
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

  updateFiterSkill() {
    let skillIDsToRemoveRequired = this.reqSkillSelectionList.map(
      (skill: any) => skill.skillID
    );
    let skillIDsToRemoveDesired = this.desSkillSelectionList.map(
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
    //console.log("currentSelectedLocation", data);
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
      //console.log("place details data ", result);

      let temp = result?.result;

      let countryListTemp: any = this.masterData?.countries;
      let selectedCountry: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('country')) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase();
          });
          //console.log("selectd country", selectedCountry);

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
          //console.log("selectd selectedState", selectedState);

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
          //console.log("Selected city:", selectedCity);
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
    } catch {

    } finally {
      this.loadingService.hideLoading()
    }

  }

  async serachLocations(data: any) {
    //console.log("location data", data);
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data?.replace(/,/g, '%2c')?.replace(/ /g, '%20')
      )
    );
    //console.log("location search result", result);
    console.log(this.locationFormGroup.controls.streetAddress)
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
    //console.log(result);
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

    let countyName: any = this.masterData?.countries?.filter((e: any) => {
      return e.countryID == this.locationFormGroup.get('countryID')?.value;
    });

    let stateName: any = this.masterData?.states?.filter((e: any) => {
      return e.stateID == this.locationFormGroup.get('stateID')?.value;
    });

    //console.log(cityname, countyName, stateName);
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
          //console.log("valid address");
          validAddress = true;
          return;
        }
      }
    });

    return validAddress;
  }

  // interviewTypeChange() {
  //   console.log(this.botInterviewRoundFromArray);
  //   this.sortBotInterviewRoundArray()
  // }



  interviewTypeChange(): void {
    const selectedTypeID = this.jobPostInterviewFormGroup.get('interviewType')?.value;
    const difficultyControl = this.jobPostInterviewFormGroup.get('difficultyLevels');
    const selectedInterviewingTypeID = this.jobPostInterviewFormGroup.get('interviewingType')
    selectedInterviewingTypeID?.setValue(null);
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
      difficultyControl?.setValidators([Validators.required]);
      this.showDifficultyLevel = true;
    } else {
      difficultyControl?.clearValidators();
      this.jobPostInterviewFormGroup.patchValue({ difficultyLevels: null });
      this.showDifficultyLevel = false;
    }

    difficultyControl?.updateValueAndValidity();
  }

  balanceOK() {
    this.router.navigate(['/company/jobs']);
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
    if (!this.interviewerRateModelDisplay) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    }
    if (isNaN(Number(value))) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ invalidRate: true });
    } else if (Number(value) > 250) {
      this.jobPostInterviewFormGroup.get('hourlyRate')?.setErrors({ maxRateExceeded: true }); // ✅ added this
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
  doValidateRequiredExperience() {
    if (this.jobPostFormGroup.controls['requiredExperience'].value == 0
      && this.jobPostFormGroup.controls['requiredExperienceMonths'].value == 0) {
      return true;
    }
    if (this.jobPostFormGroup.controls['requiredExperience'].value == null
      || this.jobPostFormGroup.controls['requiredExperienceMonths'].value == null) {
      return true;
    }
    return false;
  }
  doValidateDesiredExperience() {
    if (this.jobPostFormGroup.controls['desiredExperience'].value == 0
      && this.jobPostFormGroup.controls['desiredExperienceMonths'].value == 0) {
      return true;
    }
    if (this.jobPostFormGroup.controls['desiredExperience'].value == null
      || this.jobPostFormGroup.controls['desiredExperienceMonths'].value == null) {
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
}
