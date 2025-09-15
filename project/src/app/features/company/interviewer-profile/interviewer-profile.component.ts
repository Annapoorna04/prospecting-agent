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
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TimezoneService } from '../../../shared/services/timezone.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';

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

  // Add validation method for dropdown arrays
  private validateDropdownArrays(): void {
    console.log('Validating dropdown arrays...');
    
    if (!this.interviewStatusList || this.interviewStatusList.length === 0) {
      console.error('interviewStatusList is empty or undefined');
      this.interviewStatusList = [
        { label: 'All', value: 'all' },
        { label: 'Shortlisted', value: 'AppShortlisted' },
        { label: 'Not Shortlisted', value: 'AppNotShortlisted' },
        { label: 'Cancelled', value: 'Canceled' },
        { label: 'Interview Scheduled', value: 'InterviewScheduled' },
        { label: 'Interview Completed', value: 'InterviewCompleted' },
        { label: 'Feedback Remaining', value: 'FeedbackRemaining' },
      ];
    }
    
    if (!this.interviewRounds || this.interviewRounds.length === 0) {
      console.error('interviewRounds is empty or undefined');
      this.interviewRounds = this.generateArray();
    }
    
    if (!this.interviewTypeList || this.interviewTypeList.length === 0) {
      console.error('interviewTypeList is empty or undefined');
      this.interviewTypeList = [
        { label: 'All', value: 'all' },
        { label: 'Bot', value: 1 },
        { label: 'Virtual', value: 2 },
        { label: 'Phone', value: 3 },
        { label: 'Coding Test', value: 4 }
      ];
    }
    
    if (!this.sortByList || this.sortByList.length === 0) {
      console.error('sortByList is empty or undefined');
      this.sortByList = [
        { label: 'Ascending by date', value: true },
        { label: 'Descending by date', value: false }
      ];
    }
    
    // Additional validation: ensure all objects have valid label and value properties
    this.interviewStatusList = this.interviewStatusList.filter((item: any) => item && item.label && item.value !== undefined);
    this.interviewRounds = this.interviewRounds.filter((item: any) => item && item.label && item.value !== undefined);
    this.interviewTypeList = this.interviewTypeList.filter((item: any) => item && item.label && item.value !== undefined);
    this.sortByList = this.sortByList.filter((item: any) => item && item.label && item.value !== undefined);
    
    console.log('Validation complete. Arrays:', {
      interviewStatusList: this.interviewStatusList,
      interviewRounds: this.interviewRounds,
      interviewTypeList: this.interviewTypeList,
      sortByList: this.sortByList
    });
  }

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
    private userService:UserService,
    private timezoneService: TimezoneService,
    private availabilityService: AvailabilityService) {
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
    
    // Ensure interviewStatusList is properly initialized
    console.log('Initial interviewStatusList:', this.interviewStatusList);
    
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
        
        // Set regDate from createdDate
        this.user.regDate = this.user.createdDate;
        // Set timezone based on country in format "+5:30 GMT"
        this.user.timezone = this.timezoneService.getTimezoneOffsetByCountryId(this.user.countryID);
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
    this.buildForm();
    
    // Now that the form is built, we can safely access the controls
    // Ensure interviewSearch is initialized with searchParameter
    this.filterForm.patchValue({ 
      interviewSearch: this.filterForm.get('searchParameter')?.value || '' 
    });
    
    // Setup debounced search subscription
    this.searchParameterControl.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged()
    ).subscribe((term: string) => {
      this.filterForm.patchValue({
        searchParameter: term?.trim() || '',
        interviewSearch: term?.trim() || '',
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    });
    
    this.interviewRounds = this.generateArray()
    
    // Validate all dropdown arrays to ensure they're properly populated
    this.validateDropdownArrays();
    
    // Debug: Log the arrays to ensure they're properly populated
    console.log('interviewStatusList after initialization:', this.interviewStatusList);
    console.log('interviewRounds after initialization:', this.interviewRounds);
    console.log('interviewTypeList after initialization:', this.interviewTypeList);
    console.log('sortByList after initialization:', this.sortByList);

    this.store.select(selectMasterData).subscribe(masterData => {
      // Debug: Log the complete masterData structure
      console.log('Complete masterData:', masterData);
      console.log('masterData.interviewTypes:', masterData?.interviewTypes);
      
      // Use the same interview type options as candidate-profile component
      this.interviewTypeList = [
        { label: 'All', value: 'all' },
        { label: 'Bot', value: 1 },
        { label: 'Virtual', value: 2 },
        { label: 'Phone', value: 3 },
        { label: 'Coding Test', value: 4 }
      ];
      
      if (masterData && masterData.interviewTypes && masterData.interviewTypes.length > 0) {
        console.log('masterData.interviewTypes:', masterData.interviewTypes);
        console.log('First interview type object:', masterData.interviewTypes[0]);
        console.log('Available properties:', Object.keys(masterData.interviewTypes[0]));
        
        this.interviewTypeList = [
          { label: 'All', value: 'all' },
          ...masterData.interviewTypes.map((type: any) => ({
            label: type.interviewTypeName || type.name || 'Unknown',
            value: type.interviewTypeID || type.id || type.value || 'unknown'
          }))
        ];
        console.log('Updated interviewTypeList:', this.interviewTypeList);
      } else {
        console.log('No masterData.interviewTypes found, using default values');
        // Ensure we have valid data even if masterData is not available
        this.interviewTypeList = [
          { label: 'All', value: 'all' },
          { label: 'Bot', value: 1 },
          { label: 'Virtual', value: 2 },
          { label: 'Phone', value: 3 },
          { label: 'Coding Test', value: 4 }
        ];
      }
      
      // Debug: Log the updated interviewTypeList
      console.log('interviewTypeList after masterData update:', this.interviewTypeList);
      
      // Validate arrays after store update to ensure they're still valid
      this.validateDropdownArrays();
    });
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
      { label: 'Special Round', value: 99 }
    ];
    return array;
  }

  // Remove the fetchRegistrationDate method as it's no longer needed


  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [1],
      pageSize: [10],
      interviewStatus: [null],
      interviewType: [null],
      interviewRound: [null],
      IsSpecialRound: [false], // Add special round flag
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
  getRoundDisplayName(currentRound: number | null | undefined, isSpecialRound?: boolean): string {
    if (currentRound === null || currentRound === undefined) return 'N/A';
    
    // Log for debugging
    console.log(`Getting round display name for currentRound: ${currentRound}, isSpecialRound: ${isSpecialRound}`);
    
    // If it's a special round, show "Special Round"
    if (isSpecialRound) {
      console.log(`Special round detected, returning 'Special Round'`);
      return 'Special Round';
    }
    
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

    // Ensure form is in valid state before proceeding
    this.ensureFormValidity();

    let formObject = { ...this.filterForm.value }
    
    // Clean and validate the filter values
    formObject.interviewType = this.cleanFilterArray(formObject.interviewType);
    formObject.interviewRound = this.cleanFilterArray(formObject.interviewRound);
    formObject.interviewStatus = this.cleanFilterArray(formObject.interviewStatus);
    
    formObject.userID = this.receivedUserId
    
    // Ensure interviewSearch is always set
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    const searchParameter = this.filterForm.value.searchParameter || '';
    const interviewSearch = (currentInterviewSearch !== null && currentInterviewSearch !== undefined) ? currentInterviewSearch : (searchParameter || '');
    formObject.interviewSearch = interviewSearch;
    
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
    console.log('interviewSearch value:', formObject.interviewSearch);

    this.service.getInterviews(formObject).subscribe({
      next: (data: any) => {

        this.paginationArray = []
        let allInterviews = data.data.interviewSearchData;
        
        // Apply frontend filtering based on current filter values
        let filteredInterviews = allInterviews;
        
        // Apply status filtering
        const statusFilter = this.filterForm.get('interviewStatus')?.value;
        if (statusFilter && statusFilter.length > 0) {
          filteredInterviews = filteredInterviews.filter((interview: any) => 
            statusFilter.includes(interview.status)
          );
          console.log('After status filtering:', filteredInterviews);
        }
        
        // Apply round filtering
        const roundFilter = this.filterForm.get('interviewRound')?.value;
        const isSpecialRound = this.filterForm.get('IsSpecialRound')?.value;
        if (roundFilter && roundFilter.length > 0) {
          filteredInterviews = filteredInterviews.filter((interview: any) => 
            roundFilter.includes(interview.currentRound)
          );
        } else if (isSpecialRound === true) {
          filteredInterviews = filteredInterviews.filter((interview: any) => 
            interview.isSpecialRound === true
          );
        }
        
        // Apply interview type filtering
        const typeFilter = this.filterForm.get('interviewType')?.value;
        if (typeFilter && typeFilter.length > 0) {
          filteredInterviews = filteredInterviews.filter((interview: any) => 
            typeFilter.includes(interview.interviewType)
          );
        }
        
        this.interviewsList = filteredInterviews.map((interviewData: any) => {
          let formData = { ...interviewData }
          let utcTime = this.availabilityService.convertToUtc({ date: formData?.inteviewDate, time: formData?.startTime })
          formData.localDate = utcTime.date
          formData.localTime = utcTime.time
          return formData
        });
        
        console.log('Final filtered results:', this.interviewsList);
        
        this.totalRecords = this.interviewsList.length;
        this.paginationArray = [];
        for (let i = 1; i <= Math.ceil(this.totalRecords / this.pageSize); i++) {
          this.paginationArray.push(i);
        }
        
        // Log interview data for debugging
        console.log('Interviews loaded successfully');
        console.log('Interview data:', this.interviewsList);
        this.interviewsList.forEach((interview: any, index: number) => {
          console.log(`Interview ${index + 1}:`, {
            candidate: interview.candidate,
            currentRound: interview.currentRound,
            isSpecialRound: interview.isSpecialRound,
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
        return '#22BD52';
      case 'Cancel':
        return '#E0656B';
      case 'Reject':
        return '#E0656B';
      case 'Not Shortlisted':
        return '#0465CB';
      case 'Re-Scheduled':
        return '#0465CB';
      default:
        return '#22BD52';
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
    const colors = ['#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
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
    console.log('onStatusChange called with:', selected);
    console.log('selected type:', typeof selected);
    console.log('selected keys:', selected ? Object.keys(selected) : 'null/undefined');
    
    const v = this.extractValue(selected);
    const interviewStatus = v === 'all' ? [] : [v];
    console.log('Status change - selected value:', v, 'interviewStatus:', interviewStatus);
    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        interviewStatus: interviewStatus,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      console.error('Invalid status value:', v);
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid status value selected',
        life: 3000
      });
    }
  }

  onRoundChange(selected: any): void {
    console.log('onRoundChange called with:', selected);
    console.log('selected type:', typeof selected);
    console.log('selected keys:', selected ? Object.keys(selected) : 'null/undefined');
    
    const v = this.extractValue(selected);
    let interviewRound: any[] = [];
    let IsSpecialRound = false;
    
    if (v === 'all') {
      interviewRound = [];
      IsSpecialRound = false;
    } else if (v === 99) {
      // Special Round selected - don't filter by round number, use special round flag
      interviewRound = [];
      IsSpecialRound = true;
    } else {
      // Regular round selected
      interviewRound = [v];
      IsSpecialRound = false;
    }
    
    console.log('Round change - selected value:', v, 'interviewRound:', interviewRound, 'IsSpecialRound:', IsSpecialRound);
    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        interviewRound: interviewRound,
        IsSpecialRound: IsSpecialRound,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      console.error('Invalid round value:', v);
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid round value selected',
        life: 3000
      });
    }
  }

  onInterviewTypeChange(selected: any): void {
    console.log('onInterviewTypeChange called with:', selected);
    console.log('selected type:', typeof selected);
    console.log('selected keys:', selected ? Object.keys(selected) : 'null/undefined');
    
    const v = this.extractValue(selected);
    const interviewType = v === 'all' ? [] : [v];
    console.log('Interview type change - selected value:', v, 'interviewType:', interviewType);
    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        interviewType: interviewType,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      console.error('Invalid interview type value:', v);
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid interview type value selected',
        life: 3000
      });
    }
  }

  onSortByChange(selected: any): void {
    const v = this.extractValue(selected);
    
    // Validate the extracted value
    if (this.isValidFilterValue(v)) {
      this.filterForm.patchValue({
        sortBy: v,
        pageOffSet: 1
      });
      this.fetchAllInterviews();
    } else {
      console.error('Invalid sort value:', v);
      this.toastService.add({
        severity: 'error',
        summary: 'Filter Error',
        detail: 'Invalid sort value selected',
        life: 3000
      });
    }
  }

  // Helper methods for resilient filtering and sorting
  private extractValue(sel: any) {
    console.log('extractValue input:', sel);
    
    // Handle dropdown event format
    if (sel && typeof sel === 'object') {
      // Dropdown sends the selected option object directly
      if (sel.value !== undefined) {
        console.log('Extracted value from sel.value:', sel.value);
        // If sel.value is an object with a value property, extract the actual value
        if (sel.value && typeof sel.value === 'object' && sel.value.value !== undefined) {
          console.log('Extracting primitive value from object:', sel.value.value);
          return sel.value.value;
        }
        // Otherwise return the value as is
        return sel.value;
      }
      // If it's the event object with value property
      if (sel.target && sel.target.value !== undefined) {
        console.log('Extracted value from sel.target.value:', sel.target.value);
        return sel.target.value;
      }
      // If it's the selected option object itself
      if (sel.label && sel.value !== undefined) {
        console.log('Extracted value from sel.label object:', sel.value);
        return sel.value;
      }
    }
    // Fallback for other formats
    console.log('Fallback value:', sel);
    return sel;
  }

  private isValidFilterValue(value: any): boolean {
    // Check if the value is valid for filter operations
    if (value === null || value === undefined) {
      return false;
    }
    
    // For 'all' values, they should be strings
    if (value === 'all') {
      return true;
    }
    
    // For numeric values (like round numbers), they should be numbers
    if (typeof value === 'number') {
      return true;
    }
    
    // For string values (like status), they should be non-empty strings
    if (typeof value === 'string') {
      return value.trim() !== '';
    }
    
    // For boolean values (like sortBy for ascending/descending), they should be boolean
    if (typeof value === 'boolean') {
      return true;
    }
    
    // For special values like special round (99), they should be numbers
    if (value === 99) {
      return true;
    }
    
    return false;
  }

  private ensureFormValidity(): void {
    // Ensure interviewSearch is never undefined or null
    const currentInterviewSearch = this.filterForm.get('interviewSearch')?.value;
    if (currentInterviewSearch === null || currentInterviewSearch === undefined) {
      const fallbackValue = this.filterForm.get('searchParameter')?.value || '';
      console.log('Fixing undefined interviewSearch, setting to:', fallbackValue);
      this.filterForm.patchValue({ 
        interviewSearch: fallbackValue
      });
    }
  }

  private cleanFilterArray(value: any): any[] {
    if (!value || value === '' || value === null) {
      return [];
    }
    
    // If it's already an array, clean it
    if (Array.isArray(value)) {
      return value
        .filter((item: any) => item !== null && item !== undefined && item !== '')
        .map((item: any) => this.extractPrimitiveValue(item))
        .filter((item: any) => item !== null);
    }
    
    // If it's a single value, convert to array and clean
    const cleanedValue = this.extractPrimitiveValue(value);
    return cleanedValue !== null ? [cleanedValue] : [];
  }

  private extractPrimitiveValue(item: any): any {
    // If the item is an object with a value property, extract the value
    if (item && typeof item === 'object' && item.value !== undefined) {
      console.log('Extracting primitive value from object:', item, '->', item.value);
      return item.value;
    }
    
    // If the item is already a primitive value, return it as is
    if (item === null || item === undefined || typeof item !== 'object') {
      return item;
    }
    
    // If it's an object but doesn't have a value property, log it and return null
    console.warn('Unexpected object structure in filter array:', item);
    return null;
  }

  // Helper method to format timezone display using centralized TimezoneService
  getFormattedTimezone(timezoneOffset: string | undefined | null): string {
    return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
  }

  // Getter for search parameter form control
  get searchParameterControl(): FormControl {
    return this.filterForm.get('searchParameter') as FormControl;
  }
}
