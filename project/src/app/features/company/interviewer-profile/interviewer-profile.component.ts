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
  Math = Math; // Add Math property for template usage

  interviewTypeList: any = []

  interviewStatusList = [
    { label: 'All', value: 'all' },
    { label: 'Shortlisted', value: 'AppShortlisted' },
    { label: 'Not Shortlisted', value: 'AppNotShortlisted' },
    { label: 'Cancelled', value: 'Canceled' },
    { label: 'Interview Scheduled', value: 'InterviewScheduled' },
    { label: 'Interview Completed', value: 'InterviewCompleted' },
    { label: 'Feedback Remaining', value: 'FeedbackRemaining' },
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
    this.interviewTypeList = [
      { label: 'All', value: 'all' },
      { label: 'Bot', value: 1 },
      { label: 'Virtual', value: 2 },
      { label: 'Phone', value: 3 },
      { label: 'Coding Test', value: 4 }
    ]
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
            
            // Set default verification status if not provided
            if (this.user && this.user.isIDVerified === undefined) {
              this.user.isIDVerified = false;
            }
            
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
        this.userJobPreferences = this.candidatePayload.data.userJobPreferences;
        // this.userEducations = this.candidatePayload.data.userEducations;
        // this.userWorkPermits = this.candidatePayload.data.userWorkPermits;
        // this.userLocationPreferences = this.candidatePayload.data.userLocationPreferences;
        this.userSkills = this.candidatePayload.data.userSkills;
        this.spinnerService.hideLoading();
        
        // Load interviews after profile data is loaded
        this.fetchAllInterviews();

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
    this.interviewRounds = this.generateArray()


    this.store.select(selectMasterData).subscribe(masterData => {
      // Use the same interview type options as candidate-profile component
      this.interviewTypeList = [
        { label: 'All', value: 'all' },
        { label: 'Bot', value: 1 },
        { label: 'Virtual', value: 2 },
        { label: 'Phone', value: 3 },
        { label: 'Coding Test', value: 4 }
      ]
    })

  }


  generateArray() {
    let array = [
      { label: 'All', value: 'all' },
      { label: 'Round 0', value: 0 },
      { label: 'Round 1', value: 1 },
      { label: 'Round 2', value: 2 },
      { label: 'Round 3', value: 3 },
      { label: 'Round 4', value: 4 },
      { label: 'Round 5', value: 5 },
      { label: 'Special Round', value: 'special' }
    ];
    return array;
  }


  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [1],
      pageSize: [10],
      interviewStatus: [null],
      interviewType: [null],
      interviewRound: [null],
      sortBy: [false], // Default to descending (latest first)
      searchParameter: [null],
      interviewSearch: [''], // Add the required interviewSearch field
      jobPostID: [null],
      companyID: [this.loginData?.companyID || null]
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


  sortBy: boolean = false
  sortByList = [
    { label: 'Ascending by date', value: true },
    { label: 'Descending by date', value: false }
  ]

  // Getter for current sort option
  get currentSortOption(): any {
    return this.sortByList.find(o => o.value === this.sortBy) || this.sortByList[0];
  }

  // Helper method to get interview type display name
  getInterviewTypeDisplayName(interviewTypeId: number | null | undefined): string {
    if (!interviewTypeId) return 'N/A';
    
    // Log for debugging
    console.log(`Getting interview type display name for ID: ${interviewTypeId}`);
    
    switch (interviewTypeId) {
      case 1:
        return 'Bot';
      case 2:
        return 'Virtual';
      case 3:
        return 'Phone';
      case 4:
        return 'Coding Test';
      default:
        console.log(`Unknown interview type ID: ${interviewTypeId}, returning N/A`);
        return 'N/A';
    }
  }

  // Helper method to get round display name
  getRoundDisplayName(currentRound: number | null | undefined): string {
    if (currentRound === null || currentRound === undefined) return 'N/A';
    
    // Log for debugging
    console.log(`Getting round display name for currentRound: ${currentRound}`);
    
    // If currentRound is 0, it means it's the initial round (Applied/Shortlisted)
    if (currentRound === 0) {
      console.log(`Round 0 detected, returning 'Applied'`);
      return 'Applied';
    }
    
    console.log(`Returning round number: ${currentRound}`);
    return currentRound.toString();
  }

  // Helper method to format status display names with proper spacing
  formatStatusDisplayName(status: string | null | undefined): string {
    if (!status) return 'N/A';
    
    // Handle special cases first
    const statusMap: { [key: string]: string } = {
      'NoShow': 'No Show',
      'CancelledByCompany': 'Cancelled By Company',
      'CancelledByCandidate': 'Cancelled By Candidate',
      'CancelledByInterviewer': 'Cancelled By Interviewer',
      'FeedbackPending': 'Feedback Pending',
      'DecisionPending': 'Decision Pending',
      'InterviewCompleted': 'Interview Completed',
      'InterviewScheduled': 'Interview Scheduled',
      'AppShortlisted': 'Shortlisted',
      'AppNotShortlisted': 'Not Shortlisted',
      'OnHold': 'On Hold',
      'Rejected': 'Rejected',
      'Selected': 'Selected',
      'EmailSent': 'Email Sent',
      'Pending': 'Pending',
      'Rescheduled': 'Rescheduled'
    };
    
    // Check if we have a direct mapping
    if (statusMap[status]) {
      return statusMap[status];
    }
    
    // Generic camelCase to spaced format conversion
    return status.replace(/([A-Z])/g, ' $1').trim();
  }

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
    formObject.interviewSearch = this.filterForm.value.searchParameter || '' // Add the required interviewSearch field
    
    // Add company filtering to show only interviews for the current company
    if (this.loginData && this.loginData.companyID) {
      formObject.companyID = this.loginData.companyID
    }
    
    // Ensure sortBy is a primitive value
    if (typeof formObject.sortBy === 'object' && formObject.sortBy !== null) {
      formObject.sortBy = formObject.sortBy.value !== undefined ? formObject.sortBy.value : false;
    }

    // Debug: Log what's being sent to the API
    console.log('Interviewer API Payload:', formObject);

    this.service.getInterviews(formObject).subscribe({
      next: (data: any) => {

        this.paginationArray = []
        this.interviewsList = data.data.interviewSearchData;
        this.totalRecords = data.data.totalRecords;
        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        
        // Log interview data for debugging
        console.log('Interviews loaded successfully');
        console.log('Interview data:', this.interviewsList);
        this.interviewsList.forEach((interview: any, index: number) => {
          console.log(`Interview ${index + 1}:`, {
            candidate: interview.candidate,
            currentRound: interview.currentRound,
            interviewType: interview.interviewType,
            status: interview.status
          });
        });

        this.spinnerService.hideLoading()
      },
      error: (err: any) => {
        console.error('Error fetching interviews:', err);
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Interviews',
          detail: 'Error loading interviews. Please try again.',
          life: 3000
        });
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



  // Avatar and initials handling
  isDummyPhoto(photoUrl: string): boolean {
    return photoUrl === this.images.dummy || !photoUrl || photoUrl === 'null' || photoUrl === 'undefined';
  }

  getInitials(name: string): string {
    if (!name) return '';
    const names = name.split(' ');
    if (names.length >= 2) {
      return (names[0].charAt(0) + names[1].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }

  getAvatarColor(data: any): string {
    const colors = ['#1BA80F', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[index];
  }

  // Experience formatting
  applyMonthsToYearAndMonths(months: number): string {
    if (months === null || months === undefined) {
      return '';
    }
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }

  // Status display methods
  getStatusClass(status: string): string {
    switch (status?.toLowerCase()) {
      case 'shortlisted':
        return 'status-shortlisted';
      case 'interviewcompleted':
        return 'status-completed';
      case 'interviewscheduled':
        return 'status-scheduled';
      case 'rejected':
        return 'status-rejected';
      case 'rescheduled':
        return 'status-rescheduled';
      case 'decisionpending':
        return 'status-pending';
      case 'cancelled':
        return 'status-cancelled';
      case 'oh hold':
        return 'status-hold';
      default:
        return 'status-default';
    }
  }

  getStatusDisplayName(status: string): string {
    return status || 'N/A';
  }

  // Filter change handlers
  onStatusChange(selected: any): void {
    if (selected && selected.value !== undefined) {
      this.filterForm.patchValue({
        interviewStatus: selected.value === 'all' ? [] : [selected.value],
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else if (selected && typeof selected === 'object') {
      // Handle case where selected might be the option object itself
      const value = selected.value !== undefined ? selected.value : 'all';
      this.filterForm.patchValue({
        interviewStatus: value === 'all' ? [] : [value],
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    }
  }

  onRoundChange(selected: any): void {
    if (selected && selected.value !== undefined) {
      this.filterForm.patchValue({
        interviewRound: selected.value === 'all' ? [] : [selected.value],
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else if (selected && typeof selected === 'object') {
      // Handle case where selected might be the option object itself
      const value = selected.value !== undefined ? selected.value : 'all';
      this.filterForm.patchValue({
        interviewRound: value === 'all' ? [] : [value],
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    }
  }

  onInterviewTypeChange(selected: any): void {
    if (selected && selected.value !== undefined) {
      this.filterForm.patchValue({
        interviewType: selected.value === 'all' ? [] : [selected.value],
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else if (selected && typeof selected === 'object') {
      // Handle case where selected might be the option object itself
      const value = selected.value !== undefined ? selected.value : 'all';
      this.filterForm.patchValue({
        interviewType: value === 'all' ? [] : [value],
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    }
  }

  onSortByChange(selected: any): void {
    if (selected && selected.value !== undefined) {
      this.filterForm.patchValue({
        sortBy: selected.value,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else if (selected && typeof selected === 'object') {
      // Handle case where selected might be the option object itself
      const value = selected.value !== undefined ? selected.value : false;
      this.filterForm.patchValue({
        sortBy: value,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    }
  }
}
