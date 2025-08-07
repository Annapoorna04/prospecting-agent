import { Component, Inject, Input, OnInit, PLATFORM_ID } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../../core/store/core.state';
import { ActivatedRoute, Router } from '@angular/router';
import { JobPostService } from '../job-post.service';
import { CommonService } from '../../../../shared/services/common.service';
import {
  ICompanyBenefit,
  IJobPostLocationControls,
  IJobPostQualificationControls,
  IJobPostSkill,
} from '../models/job-post.model';
import { forkJoin, map, take, switchMap, Observable, EMPTY } from 'rxjs';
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

@Component({
  selector: 'hb-view-jobs',
  templateUrl: './view-jobs.component.html',
  styleUrls: ['./view-jobs.component.scss'],
})
export class ViewJobsComponent implements OnInit {
  @Input() user: string = 'company';
  @Input() isApplied: boolean = false;
  @Input() clientPage: boolean = false;
  showResumePopup = false

  isJobExpired: boolean = false;
  qualificationList: IQualification[] = [];
  specializationList: ISpecialization[] = [];
  jobPostData: any = null;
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
  jobDataMap: { [key: string]: { [key: number]: string } } = {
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
        ['bold', 'italic', 'underline', 'strike'],
        ['blockquote', 'code-block'],
        [{ 'header': [1, 2, 3, 4] }],
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        [{ 'script': 'sub' }, { 'script': 'super' }],
        [{ 'indent': '-1' }, { 'indent': '+1' }],
        [{ 'direction': 'rtl' }],
        [{ 'size': ['small', false, 'large', 'huge'] }],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'font': [] }],
        [{ 'align': [] }],
        ['clean'],
        ['link'],
        ['image']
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

  constructor(
    private store: Store<IAppState>,
    private activatedRoute: ActivatedRoute,
    private jobPostService: JobPostService,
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
    
    // Initialize the form in constructor
    this.applyForm = new FormGroup({
      email: new FormControl({ value: null, disabled: true }, [Validators.required, Validators.email]),
      mobile: new FormControl({ value: null, disabled: true }, [Validators.required]),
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
  }

  private initializeJobData() {
    this.checkurl = this.activatedRoute.snapshot.url[1].path;
    this.loadingService.showLoading();
    this.workPlaceTypes = this.jobPostService.getWorkPlaceMasterData();

    this.activatedRoute.queryParamMap.subscribe((params: any) => {
      if (params?.params?.activeTab) {
        this.activeTabIndex = params?.params?.activeTab
      }
      if (params?.params?.subTab) {
        this.activeTabSubIndex = params?.params?.subTab
      }
    })
    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.jobPostCode = params.jobPosCode
    
    })
    this.activatedRoute.queryParams.subscribe((params:any)=>{

    })
    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.searchParameter = params.searchParameter
    })
    

    this.activatedRoute.params
      .pipe(
        switchMap((params) => {
          this.jobPostID = params['jobpost_id'];
          this.jobPostCode = this.jobPostCode;
          return forkJoin({
            jobPosts: this.clientPage ? this.jobPostService.getJobPostByJobPostIdClient(this.jobPostID) : this.jobPostService.getJobPostByJobPostId(this.jobPostID),
            masterData: this.store.pipe(select(selectMasterData), take(1)),
            companyData: this.store.pipe(select(selectCurrentCompany), take(1)),
          }).pipe(
            map((resp) => {
              this.jobPostData = resp.jobPosts.data;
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
              if (!this.clientPage) {
                this.fetchCompanyUsers(this.companyId);
              }
            })
          );
        })
      )
      .subscribe({
        next: () => {
          this.loadingService.hideLoading();
        },
        error: (err) => {
          const errorMessage = this.userService.getErrorMassage();
          const result = errorMessage === "undefined" ? 'occurred.' : errorMessage;
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'View Jobs',
            severity: 'error',
            detail: `Error ${result}`,
          });
        }
      }
      );
    if (this.user === 'candidate') {
      this.candidateInfo = this.clientPage ? {} : {
        name: this.candidateService.getFullName(),
        email: this.candidateService.getUserEmail(),
        city: this.candidateService.getUserCity(),
        country: this.candidateService.getCountryID(),
        mobile: this.candidateService.getUserMobile().split('-')
      }
      this.setupApplyForm();
      this.loadingService.showLoading();

      if (!this.clientPage) {

        this.candidateService.getCandidateData().subscribe({
          next: (data: any) => {
            this.loggedInCandidate = data.data
            this.uploadedFileName = this.loggedInCandidate.user.resume.split('.')[0]

            if (this.loggedInCandidate.user.resume.split('.')[1] == 'pdf') {
              this.uploadedFileType = 'application/pdf'
            }
            this.loadingService.hideLoading();
          }
        })
      }
      else {
        this.loadingService.hideLoading();
      }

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
    const file = event.target?.files[0];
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
    else if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)) {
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
    // Update form values instead of creating new form
    this.applyForm.patchValue({
      email: this.clientPage ? null : this.candidateInfo?.email,
      mobile: this.clientPage ? null : this.candidateInfo?.mobile[1]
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
    this.masterMapData[type] = mData.reduce(
      (map: { [x: string]: any }, obj: any) => {
        map[obj[keyProp]] = obj[valueProp];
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
    this.companyService.getCompanyUsersByID(companyID).subscribe({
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
    return EMPTY;
  }
  openApplyJobModal() {
    this.modalOptions.show = true;
    this.modalOptions.title = this.jobPostData.companyName;
    this.modalOptions.jobPostID = this.jobPostData.jobPostID;
  }

  getMandatorySkills(skills: any, interviewType: any) {
    if(interviewType == 1){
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
    this.activeTabIndex = index.index
    if(index.index == 2){
      this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=${index.index}&subTab=0`)
    }else{
      this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=${index.index}`)
    }
  }
  changeSubIndex(event: any){
    this.activeTabSubIndex = event.index
    this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobPostID}?activeTab=2&subTab=${event.index}`)
  }

  checkRole(): boolean {
    if (this.loginData?.userType && this.loginData?.userType[0] == 'COMPANY_USER') {
      let poc = this.jobPostData?.jobPostPOCDTOs?.find((x: any) => x.userId == this.loginData.userID);
      if(poc){
        return true
      }
      return this.companySerice.getRoleManagementPrivilege(2, 'View Job Details', true);
    } else return true;
  }

  checkPOC(){
    let poc = this.jobPostData?.jobPostPOCDTOs?.find((x: any) => x.userId == this.loginData.userID);
    if(poc){
      return true
    } else return false; 
  }

  ngOnDestroy(){
    if(isPlatformBrowser(this.platformId)){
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
    // Remove all <p> and </p> tags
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
    
    const uniqueCountryIds = [...new Set(this.jobPostData.jobPostLocations.map((location: any) => location.countryID))];
    const countryNames = uniqueCountryIds.map(countryId => 
      this.masterMapData['countries']?.[countryId as number]
    );
    
    return countryNames.join(', ');
  }

  getLocationNames(): string {
    if (!this.jobPostData?.jobPostLocations || this.jobPostData.jobPostLocations.length === 0) {
      return '—';
    }
    
    const cityNames = this.jobPostData.jobPostLocations.map((location: any) => {
      const cityName = this.masterMapData['cities']?.[location.cityID];
      return cityName;
    });
    
    return cityNames.join(', ');
  }
}