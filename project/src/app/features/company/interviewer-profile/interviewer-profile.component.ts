import { Component, HostListener, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserData,UserEmployment, UserJobPreferences, UserEducation, UserWorkPermit, UserLocationPreference, CandidatePayload } from '../../candidate/candidate';
import { CandidateService } from '../../candidate/candidate.service';
import { ActivatedRoute, Router } from '@angular/router';
import { PostJobService } from '../job-post/post-job.service';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectMasterData } from "../../../core/store/master-data/master-data.selectors";
import { CommonService } from '../../../shared/services/common.service';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'hb-interviewer-profile',
  templateUrl: './interviewer-profile.component.html',
  styleUrl: './interviewer-profile.component.scss'
})
export class InterviewerProfileComponent implements OnInit {
  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  skills = ['html', 'css', 'java', 'angular'];
  user!: UserData;
  userDetails: any;
  userSkills!: any
  userEmployments!: UserEmployment[];
  currentCompanies!: Array<UserEmployment>;
  userJobPreferences!: UserJobPreferences;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  candidatePayload!: CandidatePayload;
  basicDetailsForm: any;
  showBasicDetailsModal = false;
  receivedUserId: any
  loginData: any;
  filterForm: FormGroup = new FormGroup({})
  checkboxValue: any
  interviewRounds: any[] = []

  interviewTypeList: any = []

  interviewStatusList = [
    { name: 'AppShortlisted', value: 'AppShortlisted' },
    { name: 'AppNotShortlisted', value: 'AppNotShortlisted' },
    { name: 'Canceled', value: 'Canceled' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackRemaining', value: 'FeedbackRemaining' },
  ]

  userImageUrl: any;
  validImage = false;
  isExpiring: {
    isExpiringSoon: boolean,
    daysUntilExpiration: string
  } = {
    isExpiringSoon: false,
    daysUntilExpiration: ''
  };

  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };

  masterData: IMasterData = getDefaultMasterData();
  constructor(private toastService: MessageService, private candidateService: CandidateService,
    private route: ActivatedRoute,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private spinnerService: LoadingSpinnerService,
    private userService:UserService) {
  }

  checkExpiringSoon(idExpirationDate: any) {
    const expirationDate: any = new Date(idExpirationDate);
    const today: any = new Date();

    // Calculate the difference in days
    const timeDifference = expirationDate - today;
    const daysUntilExpiration = Math.ceil(timeDifference / (1000 * 60 * 60 * 24));

    // Check if it's expiring within a week
    const isExpiringSoon = daysUntilExpiration <= 7;

    return {
        isExpiringSoon,
        daysUntilExpiration: daysUntilExpiration > 0 ? `Expires in ${daysUntilExpiration} days` : "Expired"
    };
  }

  ngOnInit(): void {
    this.spinnerService.showLoading();
    this.interviewTypeList = JSON.parse(JSON.stringify(this.masterData.interviewTypes))
    this.loginData = this.userService.getLoginData();
    this.route.paramMap.subscribe((e: any) => {
      if (e.params) {
        this.receivedUserId = e.params.id
      }
    })

    this.candidateService.getInterviewerDatabyId(this.receivedUserId).subscribe({
      next: (candidatePayload: any) => {
        this.candidatePayload = candidatePayload
        this.user = this.candidatePayload.data.user;
        this.userDetails = this.candidatePayload.data.userDetails;
        this.pdfUrl = candidatePayload.data?.user?.resume;
        this.isExpiring = this.checkExpiringSoon(candidatePayload?.data?.interviewerIDVerification?.idExpirationDate)
        //console.log(this.pdfUrl);
        console.log(this.userDetails);

        if(candidatePayload.data.user.profilePhoto){
          this.commonService.getFiles(candidatePayload.data.user.profilePhoto).subscribe({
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
            },
            error: (err) => {
              this.validImage = false;
              console.error('Error loading image', err);
            }
          });
        } else {
          this.validImage = false;
        } 

        // this.userSkills = this.candidatePayload.data.userSkills;
        this.userEmployments = this.candidatePayload.data.userEmployments;
        // this.currentCompanies = this.userEmployments.filter(employment => employment.isWorkingCurrently);
        // this.userJobPreferences = this.candidatePayload.data.userJobPreferences;
        // this.userEducations = this.candidatePayload.data.userEducations;
        // this.userWorkPermits = this.candidatePayload.data.userWorkPermits;
        // this.userLocationPreferences = this.candidatePayload.data.userLocationPreferences;
        this.userSkills = this.candidatePayload.data.userSkills;
        this.spinnerService.hideLoading();

      },
      error: (error: any) => {
        console.error('An error occurred:', error);
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Could not load profile',
          detail: this.candidatePayload?.message,
          life: 2500
        });
      }
    });

    this.setupBasicDetailsForm();
    this.buildForm()
    this.fetchAllInterviews()
    this.interviewRounds = this.generateArray()


    this.store.select(selectMasterData).subscribe(masterData => {
      this.interviewTypeList = JSON.parse(JSON.stringify(masterData.interviewTypes))
    })

  }


  generateArray() {
    let array = [];
    for (let i = 1; i <= 10; i++) {
      array.push({ interviewRound: 'Round' + i, value: i });
    }
    return array;
  }


  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [1],
      pageSize: [10],
      interviewStatus: [null],
      interviewType: [null],
      interviewRound: [null],
      sortBy: [true],
      searchParameter: [null],
      jobPostID: [null],
      companyID: [null]
    })
  }


  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.isScreenSizeGreaterThan500 = event.target.innerWidth > 500;
  }
  private setupBasicDetailsForm(): void {
    this.basicDetailsForm = new FormGroup({
      userID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      phone: new FormControl('', [Validators.required, Validators.minLength(4)]),
      userProfileID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      detailID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      gender: new FormControl('', [Validators.required, Validators.minLength(4)]),
      maritalStatus: new FormControl('', [Validators.required, Validators.minLength(4)]),
      dateOfBirth: new FormControl('', [Validators.required, Validators.minLength(4)]),
      language: new FormControl('', [Validators.required, Validators.minLength(4)]),
      address: new FormControl('', [Validators.required, Validators.minLength(4)]),
      stateID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      cityID: new FormControl('', [Validators.required, Validators.minLength(4)]),
      postalCode: new FormControl('', [Validators.required, Validators.minLength(4)]),
      professionalSummary: new FormControl('', [Validators.required, Validators.minLength(4)]),
      executiveSummary: new FormControl('', [Validators.required, Validators.minLength(4)]),
    }, { validators: this.customValidator('stateID', 'cityID') });
  }
  customValidator(x: string, y: string): ValidatorFn {
    return (controls: AbstractControl) => {
      if (controls) {
        const controlValue1 = controls.get('phone')!.value;
        const controlValue2 = controls.get('dateOfBirth')!.value;

        // if (controlValue1 !== controlValue2) {
        //   //this is an error set for a specific control which you can use in a mat-error
        //   controls.get('ConfirmPassword')?.setErrors({ not_the_same: true });
        //   //this is the returned error for the form normally used to disable a submit button
        //   return { mismatchedPassword: true }
        // }
      }
      return null;
    }
  }
  editBasicDetailsModal() {
    this.showBasicDetailsModal = true;
  }


  shouldBasicDetailsDisable(): boolean {
    return false
  }


  pdfUrl!: any
  pdf: any
  viewResume() {
    if (!this.pdfUrl) return;
    this.commonService.getFiles(this.pdfUrl).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        this.pdf = url;
        window.open(this.pdf, '_blank');
      }, error: (err: Error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to view resume.',
        });
      }
    })
  }

  paginationArray: any[] = []
  interviewsList: any = []
  totalRecords: number = 0;

  pageSize: any = 10
  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]


  sortBy: any = 10
  sortByList = [
    { name: 'Interview date asc', value: true },
    { name: 'Interview date desc', value: false }
  ]

  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }


  fetchAllInterviews() {
    this.spinnerService.showLoading()

    let formObject = { ...this.filterForm.value }
    formObject.interviewType = this.filterForm.value.interviewType == "" || this.filterForm.value.interviewType == null ? [] : [this.filterForm.value.interviewType]
    formObject.interviewRound = this.filterForm.value.interviewRound == "" || this.filterForm.value.interviewRound == null ? [] : [this.filterForm.value.interviewRound]
    formObject.interviewStatus = this.filterForm.value.interviewStatus == "" || this.filterForm.value.interviewStatus == null ? [] : [this.filterForm.value.interviewStatus]
    formObject.userID = this.receivedUserId

    this.service.getInterviews(formObject).subscribe({
      next: (data: any) => {

        this.paginationArray = []
        this.interviewsList = data.data.interviewSearchData;
        this.totalRecords = data.data.totalRecords;
        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        console.log(this.interviewsList);

        this.spinnerService.hideLoading()
      },
      error: (err: any) => {
        this.spinnerService.hideLoading()
      }
    })
  }


  resetBasicDetailsForm() {
    this.showBasicDetailsModal = false;
    this.basicDetailsForm.reset()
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
        return '#1BA80F';
      case 'Cancel':
        return '#E0656B';
      case 'Reject':
        return '#E0656B';
      case 'Not Shortlisted':
        return '#0465CB';
      case 'Re-Scheduled':
        return '#0465CB';
      default:
        return '#1BA80F';
    }
  }


  back() {
    window.history.back()
  }
}
