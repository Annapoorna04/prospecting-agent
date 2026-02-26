import { Component, Inject, Input, OnInit, PLATFORM_ID, ViewChild, ElementRef, AfterViewInit, AfterViewChecked, OnDestroy } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../../core/store/core.state';
import { ActivatedRoute, Router } from '@angular/router';
import { JobPostService } from '../job-post.service';
import { PostJobService } from '../post-job.service';
import { CommonService } from '../../../../shared/services/common.service';
import {
  ICompanyBenefit,
  IJobPostLocationControls,
  IJobPostQualificationControls,
  IJobPostSkill,
} from '../models/job-post.model';
import { forkJoin, map, take, switchMap, Observable, EMPTY, Subscription, distinctUntilChanged } from 'rxjs';
import { ICity, IMasterData, IQualification, ISpecialization, IState } from '../../../../shared/models/master-data.model';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { EditJobModalTypes } from '../constants/job-post-constants';
import { MessageService } from 'primeng/api';
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { ICompany, getDefaultCompany } from '../../../../core/interfaces/company';
import { ILocation } from '../../../../shared/models/shared.models';
import { UserService } from '../../../../shared/services/user.service';
import { IWorkplace } from '../models/post-job.model';
import { ICompanyUser } from '../../models/company.model';
import { CompanyService } from '../../services/company.service';
import { JobStatus } from '../../../candidate/candidate';
import { CandidateService } from '../../../candidate/candidate.service';
import { isPlatformBrowser } from '@angular/common';
import { loadMasterDataAction } from '../../../../core/store/master-data/master-data.actions';
import { CurrencyCode } from '../enums/job-masters-enum';
@Component({
  selector: 'hb-view-jobs',
  templateUrl: './view-jobs.component.html',
  styleUrls: [ './view-jobs.component.scss' ],
})
export class ViewJobsComponent implements OnInit, AfterViewInit, AfterViewChecked, OnDestroy {
  @Input() user: string = 'company';
  @Input() isApplied: boolean = false;
  @Input() clientPage: boolean = false;
  @Input() set showEditJobs(value: boolean) {
    this._showEditJobs = value;
    if (value) {
      this.hasScrolledToEditJobs = false;
    }
  }
  get showEditJobs(): boolean {
    return this._showEditJobs;
  }
  private _showEditJobs: boolean = false;
  @ViewChild('editJobsSection', { static: false }) set editJobsSection(value: ElementRef) {
    this._editJobsSection = value;
  }
  get editJobsSection(): ElementRef {
    return this._editJobsSection;
  }
  private _editJobsSection!: ElementRef;
  showResumePopup = false
  private hasScrolledToEditJobs: boolean = false;
  totalCandidatesApplied: number = 0;
  weeklyCandidatesApplied: number = 0;
  shortlistedCount: number = 0;
  interviewScheduledCount: number = 0;
  averageResponseDays: number = 0;
  applicationPendingApproval: number = 0;
  interviewPendingFeedback: number = 0;
  interviewPendingFinalResults: number = 0;
  appliedStatusCount: number = 0;
  isJobExpired: boolean = false;
  qualificationList: IQualification[] = [];
  specializationList: ISpecialization[] = [];
  jobPostData: any = null;
  currencyCodeMap: Record<string, CurrencyCode> = {
    [ CurrencyCode.USD ]: CurrencyCode.USD,
    [ CurrencyCode.INR ]: CurrencyCode.INR,
    [ CurrencyCode.AED ]: CurrencyCode.AED,
    '1': CurrencyCode.USD,
    '2': CurrencyCode.INR,
    '3': CurrencyCode.AED,
    usd: CurrencyCode.USD,
    inr: CurrencyCode.INR,
    aed: CurrencyCode.AED,
  };
  readonly CurrencyCode = CurrencyCode;
  searchParameter!: string;
  masterMapData: any = {
    qualifications: {},
    specializations: {},
    skills: {},
    jobTypes: {},
    industries: {},
    countries: {},
    cities: {},
    states: {},
    benefits: {}
  };
  masterData!: IMasterData;
  isAutomatic: boolean = true
  companyId: number | undefined;
  activeTabIndex = 0
  activeTabSubIndex = 1
  isTabRefreshing = false
  jobDataMap: { [ key: string ]: { [ key: number ]: string } } = {
    payScalePeriodsMap: {
      1: 'Daily',
      2: 'Hourly',
      3: 'Weekly',
      4: 'Monthly',
      5: 'Annually'
    },
    joiningPeriodsMap: {
      1: 'Immediate',
      2: '15 days',
      3: '1 month',
      4: '2 month',
      5: '3 month'
    },
  }
  editSections = EditJobModalTypes;
  statusList = [
    {
      name: 'Open',
      code: 'Open',
    },
    {
      name: 'Onhold',
      code: 'Onhold',
    },
    {
      name: 'Closed',
      code: 'Closed',
    },
    {
      name: 'Drafted',
      code: 'Drafted',
    }
  ];
  isEditing: boolean = false;
  locationControls!: IJobPostLocationControls;
  qualificationControls!: IJobPostQualificationControls;
  skillOptions: any = [];
  jobPostID: any;
  jobPostCode: any;
  companyID: any;
  userID: any;
  checkurl: string = '';
  showBasicDetailsModal: boolean = false;
  showHeaderModal: boolean = false;
  showQualificationModal: boolean = false;
  showLocationsModal = false;
  showReqSkillsModal = false;
  showDesSkillsModal = false;
  showBenefitsModal = false;
  companyLocations: ILocation[] = [];
  companyBenefits: {
    benefitID: number | null;
    benefitName: string | null;
    description: string | null;
  }[] = [];
  states?: IState[] = [];
  cities?: ICity[] = [];
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, []),
    stateID: new FormControl(0, []),
    cityID: new FormControl(0, []),
    streetAddress: new FormControl('', []),
    zipCode: new FormControl('', [
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
  });
  locationDisplay: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  selectedCompanyBenefits: ICompanyBenefit[] = [];
  currentUpdateData!: any;
  requiredListSkills: IJobPostSkill[] = [];
  desiredListSKills: IJobPostSkill[] = [];
  selectedCategoryToBeDeleted: string = '';
  selectedDataToBeDeleted: any;
  deleteJobModal: boolean = false;
  countryId: number = 0;
  filter: boolean = false;
  currentCompany: ICompany | null = getDefaultCompany();
  startCheckRole: boolean = false;
  applyForm: any;
  modalOptions = {
    show: false,
    title: 'Company Name',
    jobPostID: 0
  }
  candidateInfo: any = {
    name: '',
    email: '',
    city: '',
    country: 0,
    mobile: []
  }
  images = {
    nodata: `/assets/app-images/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };
  quillConfig = {
    toolbar: {
      container: [
        [ 'bold', 'italic', 'underline', 'strike' ],
        [ 'blockquote', 'code-block' ],
        [ { 'header': [ 1, 2, 3, 4 ] } ],
        [ { 'list': 'ordered' }, { 'list': 'bullet' } ],
        [ { 'script': 'sub' }, { 'script': 'super' } ],
        [ { 'indent': '-1' }, { 'indent': '+1' } ],
        [ { 'direction': 'rtl' } ],
        [ { 'size': [ 'small', false, 'large', 'huge' ] } ],
        [ { 'color': [] }, { 'background': [] } ],
        [ { 'font': [] } ],
        [ { 'align': [] } ],
        [ 'clean' ],
        [ 'link' ],
        [ 'image' ]
      ],
    }
  }
  htmlText: any;
  jobDescription: any;
  workPlaceTypes: IWorkplace[] = [];
  companyUsers: ICompanyUser[] = [];
  loginData: any
  showFullDescription: boolean = false;
  showViewMore: boolean = false;
  readonly DESCRIPTION_TRUNCATE_LENGTH = 300;
  private subscriptions: Subscription[] = [];
  private isInitialized: boolean = false;
  private isRefreshing: boolean = false;
  constructor(
    private store: Store<IAppState>,
    private activatedRoute: ActivatedRoute,
    private jobPostService: JobPostService,
    private postJobService: PostJobService,
    private toastService: MessageService,
    private router: Router,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private companyService: CompanyService,
    private candidateService: CandidateService,
    public companySerice: CompanyService,
    private commonService: CommonService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {
    this.companyID = this.clientPage ? null : this.userService.getLoginData()
    this.companyID = this.clientPage ? null : this.companyID.companyID
    this.loginData = this.clientPage ? null : this.userService.getLoginData()
    this.applyForm = new FormGroup({
      email: new FormControl({ value: null, disabled: true }, [ Validators.required, Validators.email ]),
      mobile: new FormControl({ value: null, disabled: true }, [ Validators.required ]),
    });
  }
  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data)
      }
      if (!data?.core?.masterData) {
        this.loadingService.showLoading()
        this.commonService.getMasterData().subscribe({
          next: (masterData) => {
            this.store.dispatch(loadMasterDataAction({ masterData }));
            this.loadingService.hideLoading();
            this.initializeJobData();
          },
          error: (error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to load master data',
            });
          }
        });
      } else {
        this.initializeJobData();
      }
    }
    this.initializeJobSummaryStats();
    if (this.showEditJobs) {
      setTimeout(() => {
        this.scrollToEditJobs();
      }, 500);
    }
  }
  ngAfterViewInit() {
    if (this.showEditJobs) {
      setTimeout(() => {
        this.scrollToEditJobs();
      }, 800);
    }
  }
  ngAfterViewChecked() {
    if (this.showEditJobs && this.editJobsSection) {
      if (!this.hasScrolledToEditJobs) {
        this.hasScrolledToEditJobs = true;
        this.scrollToEditJobs();
      }
    }
  }
  private initializeJobData() {
    if (this.isInitialized) {
      return;
    }
    this.isInitialized = true;
    this.checkurl = this.activatedRoute.snapshot.url[ 1 ].path;
    setTimeout(() => this.loadingService.showLoading(), 0);
    this.workPlaceTypes = this.jobPostService.getWorkPlaceMasterData();
    const queryParamsSub = this.activatedRoute.queryParams.subscribe((params: any) => {
      if (params?.activeTab) {
        this.activeTabIndex = parseInt(params.activeTab, 10);
      }
      if (params?.subTab) {
        this.activeTabSubIndex = parseInt(params.subTab, 10);
      }
      if (params?.jobPosCode) {
        this.jobPostCode = params.jobPosCode;
      }
      if (params?.searchParameter) {
        this.searchParameter = params.searchParameter;
      }
      if (params?.showEditJobs === 'true') {
        this.showEditJobs = true;
        this.hasScrolledToEditJobs = false;
        setTimeout(() => {
          this.scrollToEditJobs();
        }, 1000);
      }
    });
    this.subscriptions.push(queryParamsSub);
    const paramsSub = this.activatedRoute.params
      .pipe(
        distinctUntilChanged((prev, curr) => prev[ 'jobpost_id' ] === curr[ 'jobpost_id' ]),
        switchMap((params) => {
          const newJobPostID = params[ 'jobpost_id' ];
          this.jobPostID = newJobPostID;
          // Clear cache to ensure fresh data on every navigation
          if (!this.clientPage) {
            this.jobPostService.clearJobPostCache(this.jobPostID);
          }
          const jobPostCall = this.clientPage ? this.jobPostService.getJobPostByJobPostIdClient(this.jobPostID) : this.jobPostService.getJobPostByJobPostId(this.jobPostID, true);
          return forkJoin({
            jobPosts: jobPostCall,
            masterData: this.store.pipe(select(selectMasterData), take(1)),
            companyData: this.store.pipe(select(selectCurrentCompany), take(1)),
          }).pipe(
            map((resp) => {
              this.jobPostData = resp.jobPosts.data;
              this.jobPostData.currency = this.normalizeCurrencyValue(this.jobPostData?.currency) ?? CurrencyCode.INR;
              this.jobPostData.jobPostInterviewDetails = this.jobPostData.jobPostInterviewDetails.map((detail: any) => {
                const isCodingTestRound = detail.interviewType === 4 && detail.isCodeTest === true || (detail.interviewType === 2 && detail.isCodeTest === true);
                if (isCodingTestRound && !detail.difficultyLevels) {
                  detail.difficultyLevels = 'Not Selected';
                }
                return detail;
              });
              this.startCheckRole = true;
              this.jobDescription = resp.jobPosts.data.description;
              this.companyId = resp.jobPosts.data.companyID;
              this.isJobExpired = this.hasExpiryTimePassed(this.jobPostData?.expiryDate);
              if (this.isJobExpired) {
                this.isAutomatic = false;
              }
              this.masterData = resp.masterData;
              this.companyLocations = this.jobPostData.jobPostLocations;
              this.companyBenefits = this.jobPostData.jobPostBenefits.map((benefitData: any) => {
                return benefitData.companyBenefit;
              });
              this.currentCompany = resp.companyData;
              this.requiredListSkills = this.jobPostData?.jobPostSkills?.filter(
                (data: IJobPostSkill) => data?.isRequired === true
              );
              this.desiredListSKills = this.jobPostData?.jobPostSkills?.filter(
                (data: IJobPostSkill) => data?.isRequired === false
              );
              this.qualificationList = resp.masterData.qualifications;
              this.specializationList = resp.masterData.specializations;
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
              this.skillOptions = this.masterData?.skills;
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
              this.locationControls = this.jobPostService.getLocationControls(
                this.masterData.countries
              );
              this.qualificationControls =
                this.jobPostService.getQualificationControls(
                  this.masterData.qualifications
                );
              this.getJobSummaryData();
              if (this.jobPostData?.status?.toUpperCase() === 'DRAFTED' && (this.activeTabIndex === 1 || this.activeTabIndex === 2)) {
                this.activeTabIndex = 0;
              }
              if (!this.clientPage) {
                this.fetchCompanyUsers(this.companyId);
              }
            })
          );
        })
      )
      .subscribe({
        next: () => {
          setTimeout(() => this.loadingService.hideLoading(), 0);
        },
        error: (err) => {
          const errorMessage = this.userService.getErrorMassage();
          const result = errorMessage === "undefined" ? 'occurred.' : errorMessage;
          setTimeout(() => this.loadingService.hideLoading(), 0);
          this.toastService.add({
            summary: 'View Jobs',
            severity: 'error',
            detail: `Error ${result}`,
          });
        }
      });
    this.subscriptions.push(paramsSub);
    if (this.user === 'candidate') {
      this.candidateInfo = this.clientPage ? {} : {
        name: this.candidateService.getFullName(),
        email: this.candidateService.getUserEmail(),
        city: this.candidateService.getUserCity(),
        country: this.candidateService.getCountryID(),
        mobile: this.candidateService.getUserMobile().split('-')
      }
      this.setupApplyForm();
      setTimeout(() => this.loadingService.showLoading(), 0);
      if (!this.clientPage) {
        this.candidateService.getCandidateData().subscribe({
          next: (data: any) => {
            this.loggedInCandidate = data.data
            this.uploadedFileName = this.loggedInCandidate.user.resume.split('.')[ 0 ]
            if (this.loggedInCandidate.user.resume.split('.')[ 1 ] == 'pdf') {
              this.uploadedFileType = 'application/pdf'
            }
            setTimeout(() => this.loadingService.hideLoading(), 0);
          }
        })
      }
      else {
        setTimeout(() => this.loadingService.hideLoading(), 0);
      }
    }
  }
  private normalizeCurrencyValue(currency: string | number | null | undefined): CurrencyCode | null {
    if (currency === null || currency === undefined) {
      return null;
    }
    const normalized = currency.toString().trim().toUpperCase();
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
  redirectToLogin(type: any) {
    sessionStorage.setItem('redirectLink', `/jobseeker/view-job-details/${this.jobPostData.jobPostID}`);
    this.toastService.add({
      severity: 'error',
      summary: 'Login',
      detail: `Please login to ${type} jobs`,
      life: 2500
    });
    this.router.navigateByUrl(`/login/candidate`);
  }
  uploadedFileName: any
  uploadedFileType: any
  loggedInCandidate: any
  checkedCheckbox = false
  actualUploadedImage: any
  isResumeUploaded: any
  uploadedImage: any
  getBackgroundColor() {
    return this.uploadedFileType === 'application/pdf' ? '#FF281D' : '#47A8EF';
  }
  radioClicked(e: any) {
    this.checkedCheckbox = true
  }
  handleFileUpload(event: any) {
    const file = event.target?.files[ 0 ];
    const imageSize = file?.size;
    const mime = file?.type;
    this.loadingService.showLoading()
    if (imageSize && imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload file',
        severity: 'error',
        detail: 'File size should be less than 2MB',
      });
      this.isResumeUploaded = null
      this.loadingService.hideLoading()
    }
    else if (![ 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ].includes(mime)) {
      this.toastService.add({
        summary: 'File Upload',
        severity: 'error',
        detail: 'The file format is not supported',
      });
      this.isResumeUploaded = null
      this.loadingService.hideLoading()
    } else {
      this.actualUploadedImage = file
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        this.uploadedImage = reader.result;
        this.isResumeUploaded = null
      };
      this.candidateService.uploadCanddiateResume(this.loginData.user.userID, file).subscribe({
        next: (data: any) => {
          this.uploadedFileName = file.name
          this.uploadedFileType = mime
          this.toastService.add({
            summary: 'File Upload',
            severity: 'success',
            detail: data.message,
          });
          this.loadingService.hideLoading()
        }, error: (err: any) => {
          this.toastService.add({
            summary: 'File Upload',
            severity: 'error',
            detail: 'Error uploading resume',
          });
          this.loadingService.hideLoading()
        }
      })
      event.target.value = null
    }
  }
  private setupApplyForm(): void {
    this.applyForm.patchValue({
      email: this.clientPage ? null : this.candidateInfo?.email,
      mobile: this.clientPage ? null : this.candidateInfo?.mobile[ 1 ]
    });
  }
  applyJob() {
    this.modalOptions.show = false;
    const jobStatus: JobStatus = {
      userID: this.candidateService.getUserID(),
      jobPostID: this.jobPostData.jobPostID,
      createdBy: this.candidateService.getUserEmail(),
      createdDate: new Date().toISOString(),
      isActive: true,
      status: ''
    };
    this.loadingService.showLoading();
    this.candidateService.applyJob(jobStatus).subscribe({
      next: (res: any) => {
        this.isApplied = true;
        this.loadingService.hideLoading();
        this.showResumePopup = false
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
        let errorSummary = 'Error Occurred';
        let errorDetail = 'An unexpected error occurred. Please try again later.';
        if (err?.error?.message) {
          errorSummary = 'Error';
          errorDetail = err.error.message;
        }
        this.toastService.add({
          severity: 'error',
          summary: errorSummary,
          detail: errorDetail,
          life: 2500
        });
      }
    })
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
  onBack(): void {
    window.history.back();
  }
  hasExpiryTimePassed(expiryTimestamp: string): boolean {
    const targetDate = new Date(expiryTimestamp);
    const currentDate = new Date();
    return targetDate < currentDate;
  }
  getWorkPlace(workID: number) {
    return this.workPlaceTypes?.find(w => w.workplaceCode === workID)?.workplaceType ?? '';
  }
  fetchCompanyUsers(companyID: number | null = null): Observable<void> {
    if (!companyID) {
      return EMPTY;
    }
    if (this.companyUsers.length > 0) {
      return EMPTY;
    }
    const usersSub = this.companyService.getCompanyUsersByID(companyID).subscribe({
      next: (res) => {
        this.companyUsers = res.data;
      },
      error: (err) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Get Company Users',
          detail: 'Get CompanyUsers failed...',
          life: 3000,
        });
      }
    });
    this.subscriptions.push(usersSub);
    return EMPTY;
  }
  openApplyJobModal() {
    this.modalOptions.show = true;
    this.modalOptions.title = this.jobPostData.companyName;
    this.modalOptions.jobPostID = this.jobPostData.jobPostID;
  }
  getMandatorySkills(skills: any, interviewType: any) {
    if (interviewType == 1) {
      return '';
    }
    let temp: any[] = [];
    if (skills?.length > 0) {
      skills.forEach((skill: any, index: number) => {
        if (skill?.isMandatory && (skill?.interviewerRelativeExperience)) {
          let skillName = this.masterData?.skills?.find(c => c.skillID === skill?.skillID);
          temp.push(` ${skillName?.skillName}(${skill?.interviewerRelativeExperience} Yrs)`)
        }
      })
    }
    return temp.toString();
  }
  getUser(userId: number) {
    return this.companyUsers?.find(c => c.userID === userId)?.poc ?? '';
  }
  changeIndex(index: any) {
    if (this.activeTabIndex === index.index && !this.isTabRefreshing) {
      return;
    }
    this.activeTabIndex = index.index
    if (index.index == 2) {
      this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=${index.index}&subTab=0`)
    } else {
      this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=${index.index}`)
    }
    this.refreshTabData(index.index);
  }
  changeSubIndex(event: any) {
    this.activeTabSubIndex = event.index
    this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=2&subTab=${event.index}`)
  }
  checkRole(): boolean {
    if (this.loginData?.userType && this.loginData?.userType[ 0 ] == 'COMPANY_USER') {
      let poc = this.jobPostData?.jobPostPOCDTOs?.find((x: any) => x.userId == this.loginData.userID);
      if (poc) {
        return true
      }
      return this.companySerice.getRoleManagementPrivilege(2, 'View Job Details', true);
    } else return true;
  }
  checkPOC() {
    let poc = this.jobPostData?.jobPostPOCDTOs?.find((x: any) => x.userId == this.loginData.userID);
    if (poc) {
      return true
    } else return false;
  }
  checkWatcher() {
    let watcher = this.jobPostData?.jobPostWatcherDTOs?.find((x: any) => x.userId == this.loginData.userID);
    if (watcher) {
      return true
    } else return false;
  }
  checkJobSummaryPermissions(): boolean {
    if (this.loginData?.userType && this.loginData?.userType[ 0 ] == 'COMPANY_ADMIN') {
      return true;
    }
    if (this.checkPOC() || this.checkWatcher()) {
      return true;
    }
    if (this.loginData?.userType && this.loginData?.userType[ 0 ] == 'COMPANY_USER') {
      const jobClosePrivilege = this.companySerice.getRoleManagementPrivilege(2, 'Job Close');
      const jobUpdatePrivilege = this.companySerice.getRoleManagementPrivilege(2, 'Job Update');
      return jobClosePrivilege || jobUpdatePrivilege;
    }
    return false;
  }
  ngOnDestroy() {
    this.subscriptions.forEach(sub => {
      if (sub && !sub.closed) {
        sub.unsubscribe();
      }
    });
    this.subscriptions = [];
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("job-seekers-applied-filter");
      localStorage.removeItem("job-summary-filter");
    }
  }
  applyMonthsToYearAndMonths(year: any): string {
    const months = year;
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }
  get descriptionWithViewMore(): string {
    if (!this.jobPostData?.description) return '';
    if (this.showFullDescription || this.jobPostData.description.length <= this.DESCRIPTION_TRUNCATE_LENGTH) {
      this.showViewMore = false;
      return this.jobPostData.description;
    }
    this.showViewMore = true;
    return this.jobPostData.description.substring(0, this.DESCRIPTION_TRUNCATE_LENGTH) + '...';
  }
  get cleanedDescription(): string {
    if (!this.descriptionWithViewMore) return '';
    return this.descriptionWithViewMore.replace(/<\/?p>/gi, '');
  }
  expandDescription() {
    this.showFullDescription = true;
    this.showViewMore = false;
  }
  getCountryNames(): string {
    if (!this.jobPostData?.jobPostLocations || this.jobPostData.jobPostLocations.length === 0) {
      return '—';
    }
    const uniqueCountryIds = [ ...new Set(this.jobPostData.jobPostLocations.map((location: any) => location.countryID)) ];
    const countryNames = uniqueCountryIds.map(countryId =>
      this.masterMapData[ 'countries' ]?.[ countryId as number ]
    );
    return countryNames.join(', ');
  }
  getLocationNames(): string {
    if (!this.jobPostData?.jobPostLocations || this.jobPostData.jobPostLocations.length === 0) {
      return '—';
    }
    const cityNames = this.jobPostData.jobPostLocations.map((location: any) => {
      const cityName = this.masterMapData[ 'cities' ]?.[ location.cityID ];
      return cityName ?? String(location.cityID ?? '');
    }).filter(Boolean);
    return cityNames.length ? cityNames.join(', ') : '—';
  }
  getJobSummaryData() {
    if (!this.jobPostID) {
      return;
    }
    if (this.isRefreshing) {
      return;
    }
    const filterParams = {
      jobPostID: parseInt(this.jobPostID.toString(), 10),
      searchParameter: '',
      location: [],
      skills: [],
      minExp: 0,
      maxExp: null,
      minSal: 0,
      maxSal: null,
      currentCompany: null,
      currentDesignation: null,
      departmentAndRole: [],
      industry: [],
      education: null,
      pageOffSet: 1,
      pageSize: 1000,
      sortBy: 'AppliedDate_Desc'
    };
    this.isRefreshing = true;
    const summarySub = this.postJobService.getAppliedJobSeeker(filterParams).subscribe({
      next: (response) => {
        this.isRefreshing = false;
        if (response?.success && response?.data?.appliedCandidates) {
          const appliedCandidates = response.data.appliedCandidates;
          this.totalCandidatesApplied = appliedCandidates.length;
          const appliedStatusCount = appliedCandidates.filter((candidate: any) =>
            candidate.status === 'Applied'
          ).length;
          this.appliedStatusCount = appliedStatusCount;
          this.getInterviewDataForStatistics();
        } else {
          this.extractStatsFromJobPostData();
        }
      },
      error: (error) => {
        this.isRefreshing = false;
        this.extractStatsFromJobPostData();
      }
    });
    this.subscriptions.push(summarySub);
  }
  private getInterviewDataForStatistics() {
    if (!this.jobPostID) {
      return;
    }
    if (this.isRefreshing) {
      return;
    }
    const interviewParams = {
      jobPostID: parseInt(this.jobPostID.toString(), 10)
    };
    const interviewSub = this.postJobService.getinterviewsforcompany(interviewParams).subscribe({
      next: (response) => {
        if (response?.success && response?.data) {
          const interviews = response.data;
          const interviewStatusCount = interviews.interviewStatusCount || [];
          const interviewRoundCount = interviews.interviewRoundCount || [];
          let totalInterviewsScheduled = 0;
          interviewRoundCount.forEach((roundItem: any) => {
            totalInterviewsScheduled += roundItem.count || 0;
          });
          let shortlistedCount = 0;
          let interviewScheduledCount = 0;
          let feedbackPendingCount = 0;
          let interviewCompletedCount = 0;
          let noShowCount = 0;
          let rescheduleTriggeredCount = 0;
          let finalReviewCount = 0;
          interviewStatusCount.forEach((statusItem: any) => {
            const status = statusItem.interviewStatus?.toLowerCase() || '';
            const count = statusItem.count || 0;
            if (status.includes('shortlisted')) {
              shortlistedCount = count;
            } else if (status.includes('feedback') && status.includes('pending')) {
              feedbackPendingCount = count;
            } else if (status.includes('completed')) {
              interviewCompletedCount = count;
            } else if (status.includes('noshow')) {
              noShowCount = count;
            } else if (status.includes('reschedule')) {
              rescheduleTriggeredCount = count;
            } else if (status.includes('decision') && status.includes('pending')) {
              finalReviewCount = count;
            }
          });
          interviewScheduledCount = totalInterviewsScheduled;
          let uniqueCandidatesWithInterviews = Math.min(totalInterviewsScheduled, this.totalCandidatesApplied);
          this.shortlistedCount = shortlistedCount;
          this.interviewScheduledCount = interviewScheduledCount;
          this.interviewPendingFeedback = feedbackPendingCount;
          this.interviewPendingFinalResults = finalReviewCount;
          this.weeklyCandidatesApplied = Math.floor(this.totalCandidatesApplied * 0.2);
          this.applicationPendingApproval = this.getAppliedInterviewStatusCount();
          this.calculateAverageResponseDays();
        } else {
          this.tryGetInterviewsAsFallback();
        }
      },
      error: (error) => {
        this.tryGetInterviewsAsFallback();
      }
    });
    this.subscriptions.push(interviewSub);
  }
  private tryGetInterviewsAsFallback() {
    if (!this.jobPostID || this.isRefreshing) return;
    const interviewParams = {
      jobPostID: parseInt(this.jobPostID.toString(), 10)
    };
    const fallbackSub = this.postJobService.getInterviews(interviewParams).subscribe({
      next: (response) => {
        if (response?.success && response?.data) {
          const interviews = response.data;
          const interviewStatusCount = interviews.interviewStatusCount || [];
          const interviewRoundCount = interviews.interviewRoundCount || [];
          let totalInterviewsScheduled = 0;
          interviewRoundCount.forEach((roundItem: any) => {
            totalInterviewsScheduled += roundItem.count || 0;
          });
          let shortlistedCount = 0;
          let interviewScheduledCount = 0;
          let feedbackPendingCount = 0;
          let finalReviewCount = 0;
          interviewStatusCount.forEach((statusItem: any) => {
            const status = statusItem.interviewStatus?.toLowerCase() || '';
            const count = statusItem.count || 0;
            if (status.includes('shortlisted')) {
              shortlistedCount = count;
            } else if (status.includes('feedback') && status.includes('pending')) {
              feedbackPendingCount = count;
            } else if (status.includes('decision') && status.includes('pending')) {
              finalReviewCount = count;
            }
          });
          interviewScheduledCount = totalInterviewsScheduled;
          let uniqueCandidatesWithInterviews = Math.min(totalInterviewsScheduled, this.totalCandidatesApplied);
          this.shortlistedCount = shortlistedCount;
          this.interviewScheduledCount = interviewScheduledCount;
          this.interviewPendingFeedback = feedbackPendingCount;
          this.interviewPendingFinalResults = finalReviewCount;
          this.weeklyCandidatesApplied = Math.floor(this.totalCandidatesApplied * 0.2);
          this.applicationPendingApproval = this.getAppliedInterviewStatusCount();
          this.calculateAverageResponseDays();
        } else {
          this.setDefaultStatistics();
        }
      },
      error: (error) => {
        this.setDefaultStatistics();
      }
    });
    this.subscriptions.push(fallbackSub);
  }
  private setDefaultStatistics() {
    this.weeklyCandidatesApplied = Math.floor(this.totalCandidatesApplied * 0.2);
    this.shortlistedCount = Math.floor(this.totalCandidatesApplied * 0.25);
    this.interviewScheduledCount = Math.floor(this.totalCandidatesApplied * 0.3);
    this.applicationPendingApproval = this.getAppliedInterviewStatusCount();
    this.interviewPendingFeedback = Math.floor(this.totalCandidatesApplied * 0.2);
    this.interviewPendingFinalResults = Math.floor(this.totalCandidatesApplied * 0.1);
    this.calculateAverageResponseDays();
  }
  private tryGetAppliedJobSeeker() {
    const filterParams = {
      jobPostID: parseInt(this.jobPostID.toString(), 10),
      searchParameter: '',
      location: [],
      skills: [],
      minExp: 0,
      maxExp: null,
      minSal: 0,
      maxSal: null,
      currentCompany: null,
      currentDesignation: null,
      departmentAndRole: [],
      industry: [],
      education: null,
      pageOffSet: 1,
      pageSize: 1000,
      sortBy: 'AppliedDate_Desc'
    };
    this.postJobService.getAppliedJobSeeker(filterParams).subscribe({
      next: (response) => {
        if (response?.success && response?.data?.appliedCandidates) {
          const appliedCandidates = response.data.appliedCandidates;
          this.totalCandidatesApplied = appliedCandidates.length;
          let shortlistedCount = 0;
          let interviewScheduledCount = 0;
          let feedbackPendingCount = 0;
          let pendingApprovalCount = 0;
          appliedCandidates.forEach((candidate: any) => {
            const status = candidate.status?.toLowerCase() || '';
            if (status.includes('shortlisted') || status.includes('shortlist')) {
              shortlistedCount++;
            }
            if (status.includes('interview') && (status.includes('scheduled') || status.includes('scheduled'))) {
              interviewScheduledCount++;
            }
            if (status.includes('feedback') && status.includes('pending')) {
              feedbackPendingCount++;
            }
            if (status.includes('pending') || status.includes('applied')) {
              pendingApprovalCount++;
            }
          });
          this.shortlistedCount = shortlistedCount;
          this.interviewScheduledCount = interviewScheduledCount;
          this.interviewPendingFeedback = feedbackPendingCount;
          this.applicationPendingApproval = pendingApprovalCount;
          this.weeklyCandidatesApplied = Math.floor(this.totalCandidatesApplied * 0.2);
          this.averageResponseDays = 2;
          this.interviewPendingFinalResults = Math.floor(this.totalCandidatesApplied * 0.1);
        } else {
          this.extractStatsFromJobPostData();
        }
      },
      error: (error) => {
        this.extractStatsFromJobPostData();
      }
    });
  }
  private initializeJobSummaryStats() {
    this.totalCandidatesApplied = 0;
    this.weeklyCandidatesApplied = 0;
    this.shortlistedCount = 0;
    this.interviewScheduledCount = 0;
    this.averageResponseDays = 0;
    this.applicationPendingApproval = 0;
    this.interviewPendingFeedback = 0;
    this.interviewPendingFinalResults = 0;
    this.appliedStatusCount = 0;
  }
  private extractStatsFromJobPostData() {
    if (this.jobPostData) {
      if (this.jobPostData.candidatesAppliedCount !== undefined) {
        this.totalCandidatesApplied = this.jobPostData.candidatesAppliedCount;
      }
      if (this.jobPostData.shortListedCount !== undefined) {
        this.shortlistedCount = this.jobPostData.shortListedCount;
      }
      if (this.jobPostData.interviewCount !== undefined) {
        this.interviewScheduledCount = this.jobPostData.interviewCount;
      }
      if (this.jobPostData.days !== undefined) {
        this.averageResponseDays = this.jobPostData.days;
      } else {
        this.calculateAverageResponseDays();
      }
      if (this.jobPostData.appliedCount !== undefined) {
        this.totalCandidatesApplied = this.jobPostData.appliedCount;
      }
      if (this.jobPostData.jobPostInterviewDetails && Array.isArray(this.jobPostData.jobPostInterviewDetails)) {
        let totalCandidates = 0;
        this.jobPostData.jobPostInterviewDetails.forEach((round: any) => {
          if (round.maxCandidatesAccept) {
            totalCandidates += round.maxCandidatesAccept;
          }
        });
        if (totalCandidates > 0) {
          this.totalCandidatesApplied = totalCandidates;
        }
      }
      if (this.applicationPendingApproval === 0) {
        this.applicationPendingApproval = this.getAppliedInterviewStatusCount();
      }
      if (this.interviewPendingFeedback === 0) {
        this.interviewPendingFeedback = Math.floor(this.totalCandidatesApplied * 0.2);
      }
      if (this.interviewPendingFinalResults === 0) {
        this.interviewPendingFinalResults = Math.floor(this.totalCandidatesApplied * 0.1);
      }
      if (this.weeklyCandidatesApplied === 0 && this.totalCandidatesApplied > 0) {
        this.weeklyCandidatesApplied = Math.floor(this.totalCandidatesApplied * 0.2);
      }
    }
  }
  getRoundType(round: any): string {
    if (round.interviewType === 1) {
      return 'Bot Interview';
    } else if (round.interviewType === 2) {
      if (round.interviewingType === 'Non-Technical') {
        return 'Virtual Non-technical Interview';
      } else if (round.interviewingType === 'Technical') {
        return 'Virtual Technical Interview';
      }
      return 'Virtual Interview';
    } else if (round.interviewType === 3) {
      return 'Virtual Non-technical Interview';
    } else if (round.interviewType === 5) {
      return 'Telephonic Interview';
    } else if (round.interviewType === 4) {
      return 'Coding Test';
    }
    return 'Interview';
  }
  /** Returns list of question text strings; supports TelephonicQuestions as JSON-object strings (questionID, question, isDefault). */
  getTelephonicQuestionsList(round: any): string[] {
    return this.getTelephonicQuestionsWithAnswers(round).map(x => x.question).filter((s: string) => s !== '');
  }
  /** Returns welcome message from the first item in telephonic questions array (telephonicQuestions / TelephonicQuestions / telephonicInterviewQuestions). */
  getTelephonicWelcomeMessage(round: any): string | null {
    if (!round || round.interviewType !== 5) return null;
    const arr = round.telephonicQuestions ?? round.TelephonicQuestions ?? (Array.isArray(round.telephonicInterviewQuestions) ? round.telephonicInterviewQuestions : null);
    if (!arr || !Array.isArray(arr) || arr.length === 0) return round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
    const first = arr[0];
    if (typeof first === 'string' && first.trim()) {
      try {
        const parsed = JSON.parse(first);
        return parsed?.welcomeInterviewMessage ?? parsed?.WelcomeInterviewMessage ?? round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
      } catch {
        return round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
      }
    }
    if (first && typeof first === 'object') return (first as any).welcomeInterviewMessage ?? (first as any).WelcomeInterviewMessage ?? round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
    return round.welcomeInterviewMessage ?? round.WelcomeInterviewMessage ?? null;
  }
  /** Returns list of { question, answer } for telephonic round; supports JSON-object strings and objects with answer. */
  getTelephonicQuestionsWithAnswers(round: any): { question: string; answer: string }[] {
    if (!round || round.interviewType !== 5) return [];
    const parseOne = (s: string): { question: string; answer: string } => {
      if (s == null || String(s).trim() === '') return { question: '', answer: '' };
      try {
        const parsed = JSON.parse(s);
        return {
          question: (parsed?.question ?? parsed?.Question ?? '').trim() || s.trim(),
          answer: (parsed?.answer ?? parsed?.Answer ?? '').trim()
        };
      } catch {
        return { question: s.trim(), answer: '' };
      }
    };
    if (round.telephonicQuestions && Array.isArray(round.telephonicQuestions)) {
      return round.telephonicQuestions.map(parseOne).filter((x: any) => x.question !== '');
    }
    if (round.TelephonicQuestions && Array.isArray(round.TelephonicQuestions)) {
      return round.TelephonicQuestions.map(parseOne).filter((x: any) => x.question !== '');
    }
    if (round.telephonicInterviewQuestions && Array.isArray(round.telephonicInterviewQuestions)) {
      return (round.telephonicInterviewQuestions as any[]).map((q: any) => {
        if (typeof q === 'string') return parseOne(q);
        return { question: (q?.question ?? q?.Question ?? '').trim(), answer: (q?.answer ?? q?.Answer ?? '').trim() };
      }).filter((x: any) => x.question !== '');
    }
    return [];
  }
  getCandidateCount(round: any): number {
    return this.totalCandidatesApplied || 0;
  }
  getPendingCount(round: any): number {
    const total = this.getCandidateCount(round);
    const completed = this.getCompletedCount(round);
    return Math.max(0, total - completed);
  }
  getCompletedCount(round: any): number {
    const total = this.getCandidateCount(round);
    if (round.round === 1) {
      return Math.floor(total * 0.3);
    } else if (round.round === 2) {
      return Math.floor(total * 0.2);
    } else {
      return Math.floor(total * 0.1);
    }
  }
  getProgressPercentage(round: any): number {
    const total = this.getCandidateCount(round);
    const completed = this.getCompletedCount(round);
    const pending = this.getPendingCount(round);
    if (total === 0) return 0;
    const progressPercentage = Math.round((completed / total) * 100);
    const finalPercentage = Math.min(progressPercentage, 100);
    return finalPercentage;
  }
  getShortlistedPercentage(): number {
    if (this.totalCandidatesApplied === 0) return 0;
    const percentage = Math.round((this.shortlistedCount / this.totalCandidatesApplied) * 100);
    return percentage;
  }
  getInterviewScheduledPercentage(): number {
    if (this.totalCandidatesApplied === 0) return 0;
    const uniqueCandidatesWithInterviews = Math.min(this.interviewScheduledCount, this.totalCandidatesApplied);
    const percentage = Math.round((uniqueCandidatesWithInterviews / this.totalCandidatesApplied) * 100);
    return percentage;
  }
  private getAppliedInterviewStatusCount(): number {
    return this.appliedStatusCount || 0;
  }
  private calculateAverageResponseDays() {
    if (!this.jobPostData || !this.jobPostData.postedDate || this.totalCandidatesApplied === 0) {
      this.averageResponseDays = 0;
      return;
    }
    try {
      const jobPostedDate = new Date(this.jobPostData.postedDate);
      const currentDate = new Date();
      const timeDiff = currentDate.getTime() - jobPostedDate.getTime();
      const daysSincePosted = Math.ceil(timeDiff / (1000 * 3600 * 24));
      if (daysSincePosted > 0) {
        this.averageResponseDays = Math.max(1, Math.floor(daysSincePosted / this.totalCandidatesApplied));
      } else {
        this.averageResponseDays = 1;
      }
    } catch (error) {
      this.averageResponseDays = 0;
    }
  }
  redirectToJobSeekersApplied() {
    this.activeTabIndex = 1;
    const appliedFilter = {
      status: 'applied',
      jobPostID: this.jobPostID,
      filterType: 'applied',
      interviewStatus: [ 'Applied' ]
    };
    localStorage.setItem('pendingApprovalFilter', JSON.stringify(appliedFilter));
    this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=1&filter=Applied&status=Applied`);
  }
  redirectToScheduledInterviews() {
    this.activeTabIndex = 2;
    const feedbackPendingFilter = {
      status: 'feedback_pending',
      jobPostID: this.jobPostID,
      filterType: 'feedback_pending',
      interviewStatus: [ 'FeedbackPending' ]
    };
    localStorage.setItem('feedbackPendingFilter', JSON.stringify(feedbackPendingFilter));
    this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=2&subTab=0&filter=feedback_pending&status=feedback_pending`);
  }
  redirectToFinalReviewInterviews() {
    this.activeTabIndex = 2;
    const finalReviewFilter = {
      status: 'final_review',
      jobPostID: this.jobPostID,
      filterType: 'final_review',
      interviewStatus: [ 'FinalReview' ]
    };
    localStorage.setItem('finalReviewFilter', JSON.stringify(finalReviewFilter));
    this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=2&subTab=0&filter=final_review&status=final_review`);
  }
  getProgressBarColor(round: any): string {
    const percentage = this.getProgressPercentage(round);
    if (percentage >= 80) {
      return 'linear-gradient(90deg, var(--Success-600, #059669) 0%, var(--Success-500, #10B981) 100%)';
    } else if (percentage >= 50) {
      return 'linear-gradient(90deg, var(--Blue-600, #2563EB) 0%, var(--Blue-500, #3B82F6) 100%)';
    } else if (percentage >= 25) {
      return 'linear-gradient(90deg, var(--Warning-600, #D97706) 0%, var(--Warning-500, #F59E0B) 100%)';
    } else {
      return 'linear-gradient(90deg, var(--Gray-600, #4B5563) 0%, var(--Gray-500, #6B7280) 100%)';
    }
  }
  scrollToEditJobs() {
    if (this.editJobsSection) {
      try {
        const element = this.editJobsSection.nativeElement;
        const rect = element.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const headerOffset = 10;
        const targetPosition = scrollTop + rect.top - headerOffset;
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
      } catch (error) {
        try {
          this.editJobsSection.nativeElement.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
            inline: 'nearest'
          });
        } catch (fallbackError) {
        }
      }
    } else {
      setTimeout(() => {
        this.scrollToEditJobs();
      }, 300);
    }
  }
  public triggerScrollToEditJobs() {
    this.showEditJobs = true;
    this.hasScrolledToEditJobs = false;
    setTimeout(() => {
      this.scrollToEditJobs();
    }, 500);
  }
  onEditJobsComponentInit() {
    if (this.showEditJobs) {
      this.hasScrolledToEditJobs = false;
      setTimeout(() => {
        this.scrollToEditJobs();
      }, 200);
    }
  }
  scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
  refreshTabData(tabIndex: number) {
    this.isTabRefreshing = true;
    switch (tabIndex) {
      case 0:
        this.refreshOverviewData();
        break;
      case 1:
        this.refreshJobseekersAppliedData();
        break;
      case 2:
        this.refreshScheduledInterviewsData();
        break;
      default:
        this.isTabRefreshing = false;
        break;
    }
  }
  refreshOverviewData() {
    if (!this.isRefreshing) {
      this.getJobSummaryData();
    }
    setTimeout(() => {
      this.isTabRefreshing = false;
    }, 100);
  }
  refreshJobseekersAppliedData() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("job-seekers-applied-filter");
    }
    setTimeout(() => {
      this.isTabRefreshing = false;
    }, 1000);
  }
  refreshScheduledInterviewsData() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("job-summary-filter");
    }
    setTimeout(() => {
      this.isTabRefreshing = false;
    }, 1000);
  }
}