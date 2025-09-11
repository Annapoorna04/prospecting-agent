import { isPlatformBrowser } from "@angular/common";
import { Component, OnInit, Input, ViewChild, Inject, PLATFORM_ID, OnDestroy } from "@angular/core";
import { FormGroup, FormBuilder, FormControl } from "@angular/forms";
import { Store } from "@ngrx/store";
import { Panel } from "primeng/panel";
import { IAppState } from "../../../core/store/core.state";
import { selectMasterData } from "../../../core/store/master-data/master-data.selectors";
import { getDefaultMasterData } from "../../../core/store/master-data/master-data.state";
import { IMasterData } from "../../../shared/models/master-data.model";
import { LoadingSpinnerService } from "../../../shared/services/loading-spinner.service";
import { PostJobService } from "../job-post/post-job.service";
import { ActivatedRoute, NavigationStart, Route, Router } from "@angular/router";
import { InterviewSchedule } from "../models/company.model";
import { ConfirmationService, MessageService } from "primeng/api";
import { CompanyService } from "../services/company.service";
import { UserService } from "../../../shared/services/user.service";
import { InterviewerService } from "../../interviewer/interviewer.service";
import { AvailabilityService } from "../../../shared/components/weekly-hours/weekly-hour.service";
import { CommonService } from "../../../shared/services/common.service";
import moment from "moment";
import { CandidateService } from "../../candidate/candidate.service";
import { Subscription, debounceTime, distinctUntilChanged } from "rxjs";

@Component({
  selector: 'hb-interviews',
  templateUrl: './interviews.component.html',
  styleUrl: './interviews.component.scss',
})
export class InterviewsComponent implements OnInit, OnDestroy {

  @Input() jobPostID!: any;
  @Input() companyID!: any;
  @Input() userID!: any;
  @Input() fromInnerTab = false
  @Input() isSpecial = false
  @Input() isJobSeekerProfileTab = false
  @Input() candidateID!: any;
  userType: string = '';

  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;

  roundTemp: any = null
  statusTemp: any = null
  typesTemp: any = null

  interviewList: InterviewSchedule[] = []
  paginationArray: any[] = []
  isChecked = false;
  dateOption: string = 'range';
  pageSize: any = 10
  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]

  dummyDropdown = [
    { name: "some Filter name", value: 1, count: 1 },
    { name: "Some filter name 2", value: 1, count: 2 },
  ]

  sortBy: any = 'PostedDate_Asc'
  sortByList = [
    { name: 'Descending by date', value: false },
    { name: 'Ascending by date', value: true },
  ]

  bulkActionList = [
    { name: 'Cancel', value: 'Cancel' },
    { name: 'Schedule/Reschedule', value: 'Reschedule' },
  ]

  jobStatus = [
    { name: 'Applied', value: 'Applied' },
    { name: 'Onhold', value: 'ONHOLD' },
    { name: 'Reject', value: 'REJECTED' },
    { name: 'Shortlisted', value: 'Shortlisted' },
    { name: 'Not Shortlisted', value: 'NOTSHORTLISTED' },
  ]

  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
    { label: 'Next 6 months' },
    { label: 'Next 12 months' },
  ];

  selectDate: string = '';
  currentDate: Date = new Date();
  selectedStatus: any
  checkboxValue: any
  rescheduleSuccess: boolean = false;
  rescheduleData: any = {
    "interviewScheduleID": 1245222,
    "candidate": "ram test",
    "interviewer": "mohan test",
    "interviewDate": "2024-09-22T00:00:00Z",
    "startTime": "7:45 AM",
    "endTime": "8:45 AM",
    "title": "CSS-developer-mid Round:1"
  }

  items = [
    {
      label: 'Send a job',
      command: (data: any) => { },
    },
    {
      label: 'Send email',
      command: (data: any) => { },
    },

  ];

  interviewStatus = [
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'NotShortlisted', value: 'NotShortlisted' },
    { name: 'CancelledByCandidate', value: 'CancelledByCandidate' },
    { name: 'CancelledByInterviewer', value: 'CancelledByInterviewer' },
    { name: 'CancelledByCompany', value: 'CancelledByCompany' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackPending', value: 'FeedbackPending' },
    { name: 'Rescheduled', value: 'Rescheduled' },
    { name: 'Pending', value: 'Pending' },
    { name: 'EmailSent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'OnHold', value: 'OnHold' },
    { name: 'DecisionPending', value: 'DecisionPending' },
    { name: 'NoShow', value: 'NoShow' },
  ]

  getStatusDisplayName(statusName: any): string {
    switch (statusName) {
      case 'Shortlisted':
        return 'Shortlisted';
      case 'NotShortlisted':
        return 'Not Shortlisted';
      case 'CancelledByCandidate':
        return 'Cancelled By Candidate';
      case 'CancelledByInterviewer':
        return 'Cancelled By Interviewer';
      case 'CancelledByCompany':
        return 'Cancelled By Company';
      case 'InterviewScheduled':
        return 'Interview Scheduled';
      case 'SpecialInterviewScheduled':
        return 'Special Interview Scheduled';
      case 'InterviewCompleted':
        return 'Interview Completed';
      case 'FeedbackPending':
        return 'Feedback Pending';
      case 'Pending':
        return 'Pending';
      case 'EmailSent':
        return 'Email Sent';
      case 'Selected':
        return 'Selected';
      case 'Rejected':
        return 'Rejected';
      case 'OnHold':
        return 'On Hold';
      case 'DecisionPending':
        return 'Decision Pending';
      case 'NoShow':
        return 'No Show';
      default:
        return statusName;
    }
  }

  interviewStatusForBulkActions = [
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'Not Shortlisted', value: 'NotShortlisted' },
    { name: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
    { name: 'Cancelled By Interviewer', value: 'CancelledByInterviewer' },
    { name: 'Cancelled By Company', value: 'CancelledByCompany' },
    { name: 'Interview Scheduled', value: 'InterviewScheduled' },
    { name: 'Special Interview Scheduled', value: 'SpecialInterviewScheduled' },
    { name: 'Interview Completed', value: 'InterviewCompleted' },
    { name: 'Feedback Pending', value: 'FeedbackPending' },
    { name: 'Rescheduled', value: 'Rescheduled' },
    { name: 'Pending', value: 'Pending' },
    { name: 'Email Sent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'OnHold', value: 'OnHold' },
    { name: 'DecisionPending', value: 'DecisionPending' },
    { name: 'NoShow', value: 'NoShow' },
  ]

  reschedulePopup: boolean = false;
  interviewTypesListMaster: any = []
  interviewTypesList: any = []
  interviewTypesFilteresList: any = []
  interviewRoundList: any = []
  interviewRoundListMaster: any = []
  interviewStatusList: any = []
  interviewStatusListMaster: any = []
  skillsFilterList: any = []
  skillsFilterListMaster: any = []

  filterForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  totalRecords: number = 0;
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  loginData: any
  fethedInterviewStatus: any
  startDate: any;
  endDate: any;
  public routerSubscription: Subscription | undefined;
  public searchSubscription: Subscription | undefined;
  showReasonForCancelPopup: boolean = false;
  reasonForCancel: string = '';
  isInvalidCancelReason: boolean = true;
  interviewDataToCancel: any;
  showExtraStatus = false
  showExtraRounds = false
  showExtraType = false
  first: number = 1;
  rows: number = 10;
  currentPage: number = 1;
  slotSelectionPopup = false;
  slotData: any;
  interviewData: any;

  constructor(private loader: LoadingSpinnerService,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    public companySerice: CompanyService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private store: Store<IAppState>,
    private confirmationService: ConfirmationService,
    private userService: UserService,
    private toastService: MessageService,
    private availabilityService: AvailabilityService,
    private interviewService: InterviewerService,
    private commonService: CommonService,
    private candidateService: CandidateService) {
    this.route.queryParams.subscribe((params: any) => {
      if (params?.interviewStatus) {
        this.fethedInterviewStatus = params?.interviewStatus
        if (this.fethedInterviewStatus == 'Cancelled') {
          this.fethedInterviewStatus = ['CancelledByCandidate', 'CancelledByInterviewer', 'CancelledByCompany']
        }
        else {
          this.fethedInterviewStatus = [this.fethedInterviewStatus]
        }
      }
      this.startDate = params?.startDate
      this.endDate = params?.endDate
    })


  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
        if (!this.fromInnerTab) {
          this.companyID = this.loginData.companyID
        }
      }
      const storedData = JSON.parse(localStorage.getItem('loginData') || '{}')
      this.userType = storedData.userType[0] || [];
    }

    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
      this.interviewTypesList = JSON.parse(JSON.stringify(this.masterData.interviewTypes))
      this.interviewTypesFilteresList = this.interviewTypesList.map((interviewTypes: any) => {
        let temp = { ...interviewTypes }
        temp.count = 0
        temp.display = false
        return temp
      })

      this.interviewStatusList = JSON.parse(JSON.stringify(this.interviewStatus))
      this.interviewStatusList = this.interviewStatusList.map((interviewstatus: any) => {
        let temp = { ...interviewstatus }
        temp.count = 0
        temp.display = this.fethedInterviewStatus == interviewstatus?.name ? true : false
        return temp
      })

      this.interviewRoundList = JSON.parse(JSON.stringify(this.generateArray()))
      this.interviewRoundList = this.interviewRoundList.map((round: any) => {
        let temp = { ...round }
        temp.count = 0
        temp.display = false
        return temp
      })
    })
    if (this.isJobSeekerProfileTab) {
      this.candidateID = Number(this.candidateID);
    }
    this.buildForm()
    
    if (this.startDate && this.startDate != "" && this.endDate && this.endDate != "") {
      this.filterForm.patchValue({
        minDate: new Date(this.startDate),
        maxDate: new Date(this.endDate)
      })
    }
    if (isPlatformBrowser(this.platformId)) {
      let filterData = localStorage.getItem("job-interviews-filter");
      if (filterData) {
        this.filterForm.setValue(JSON.parse(filterData));
        if (this.filterForm.value.minDate) {
          this.filterForm.patchValue({ minDate: new Date(this.filterForm.value.minDate) });
        }
        if (this.filterForm.value.maxDate) {
          this.filterForm.patchValue({ maxDate: new Date(this.filterForm.value.maxDate) });
        }
        if (new Date(this.filterForm.value.minDate).getTime() === new Date('1970-01-01T00:00:00Z').getTime()) {
          this.filterForm.patchValue({ minDate: null });
        }
        if (new Date(this.filterForm.value.maxDate).getTime() === new Date('1970-01-01T00:00:00Z').getTime()) {
          this.filterForm.patchValue({ maxDate: null });
        }
        if (!this.jobPostID) {
          this.filterForm.patchValue({ jobPostID: null });
        }
        this.filterForm.patchValue({ sortBy: false });
      }
    }
    
    // Check for feedback pending filter from view-jobs component AFTER form is built and localStorage restored
    this.checkFeedbackPendingFilter();
    
    // Check for decision pending filter from view-jobs component
    this.checkDecisionPendingFilter();
    
    // Debug: Log final form state before fetching
    console.log('Final form state before fetchAllInterviews:', this.filterForm.value);
    console.log('Final interviewStatus filter:', this.filterForm.get('interviewStatus')?.value);
    
    // Fetch interviews after all filters are applied
    this.fetchAllInterviews();

    // Search subscription with proper debouncing
    this.searchSubscription = this.filterForm.get('searchParameter')?.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((searchValue: string) => {
        this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
        this.onApplyFilterClick();
      });

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
  }
  onSortByChange(selected: any): void {
    if (selected?.value !== undefined) {
      this.filterForm.patchValue({ sortBy: selected.value });
      this.fetchAllInterviews();
    }
  }

  get sortByControl(): FormControl {
    return this.filterForm.get('sortBy') as FormControl;
  }

  get selectedSortByOption(): any {
    const currentValue = this.filterForm.get('sortBy')?.value;
    return this.sortByList.find(opt => opt.value === currentValue);
  }
  generateArray() {
    let array = [];
    for (let i = 0; i <= 10; i++) {
      array.push({ interviewRound: i });
    }
    return array;
  }

  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [''],
      pageOffSet: [1],
      pageSize: [10],
      jobPostID: [this.jobPostID ? Number(this.jobPostID) : null],
      sortBy: [false],
      bulkAction: ['Reschedule'],
      interviewType: [[]],
      interviewStatus: [this.fethedInterviewStatus ? [...this.fethedInterviewStatus] : []],
      interviewRound: [[]],
      minDate: [null],
      maxDate: [null],
      companyID: [Number(this.companyID)],
      userID: [Number(this.loginData?.userID)],
      isNoAccess: [false],
      IsSpecialRound: [this.isSpecial],
      isJobSeekerProfileTab: [this.isJobSeekerProfileTab],
      candidateId: [this.candidateID]
    })
  }

  /**
   * Check for feedback pending filter and apply it if present
   */
  private checkFeedbackPendingFilter() {
    if (isPlatformBrowser(this.platformId)) {
      // Check localStorage for feedback pending filter
      const feedbackPendingFilter = localStorage.getItem('feedbackPendingFilter');
      if (feedbackPendingFilter) {
        try {
          const filter = JSON.parse(feedbackPendingFilter);
          if (filter.filterType === 'feedback_pending' && filter.jobPostID === this.jobPostID) {
            console.log('Applying feedback pending filter from localStorage:', filter);
            
            // Apply the filter to show only interviews with FeedbackPending status
            this.filterForm.patchValue({
              interviewStatus: ['FeedbackPending']
            });
            
            // Clear the filter from localStorage after applying
            localStorage.removeItem('feedbackPendingFilter');
            
            // Debug: Log the current form values
            console.log('Filter applied - Current form values:', this.filterForm.value);
            console.log('Interview Status filter:', this.filterForm.get('interviewStatus')?.value);
            
            // Show toast message to user about the applied filter
            this.toastService.add({
              severity: 'info',
              summary: 'Filter Applied',
              detail: 'Showing only interviews with Feedback Pending status',
              life: 5000
            });
            
            // Fetch filtered interviews immediately
            this.fetchAllInterviews();
          }
        } catch (error) {
          console.error('Error parsing feedback pending filter:', error);
          localStorage.removeItem('feedbackPendingFilter');
        }
      }
      
      // Also check query parameters for feedback pending filter
      this.route.queryParams.subscribe((params: any) => {
        if (params['filter'] === 'feedback_pending' && params['status'] === 'feedback_pending') {
          console.log('Applying feedback pending filter from query params');
          
          // Apply the filter to show only interviews with FeedbackPending status
          this.filterForm.patchValue({
            interviewStatus: ['FeedbackPending']
          });
          
          // Debug: Log the current form values
          console.log('Filter applied from query params - Current form values:', this.filterForm.value);
          console.log('Interview Status filter:', this.filterForm.get('interviewStatus')?.value);
          
          // Show toast message to user about the applied filter
          this.toastService.add({
            severity: 'info',
            summary: 'Filter Applied',
            detail: 'Showing only interviews with Feedback Pending status',
            life: 5000
          });
          
          // Fetch filtered interviews immediately
          this.fetchAllInterviews();
        }
      });
    }
  }

  /**
   * Check for decision pending filter from view-jobs component
   * This method is called when the component initializes to check if there's a filter
   * that should be applied from the view-jobs component
   */
  private checkDecisionPendingFilter() {
    if (isPlatformBrowser(this.platformId)) {
      // Check localStorage for decision pending filter
      const decisionPendingFilter = localStorage.getItem('decisionPendingFilter');
      if (decisionPendingFilter) {
        try {
          const filter = JSON.parse(decisionPendingFilter);
          if (filter.filterType === 'decision_pending' && filter.jobPostID === this.jobPostID) {
            console.log('Applying decision pending filter from localStorage:', filter);
            
            // Apply the filter to show only interviews with DecisionPending status
            this.filterForm.patchValue({
              interviewStatus: ['DecisionPending']
            });
            
            // Clear the filter from localStorage after applying
            localStorage.removeItem('decisionPendingFilter');
            
            // Debug: Log the current form values
            console.log('Filter applied - Current form values:', this.filterForm.value);
            console.log('Interview Status filter:', this.filterForm.get('interviewStatus')?.value);
            
            // Show toast message to user about the applied filter
            this.toastService.add({
              severity: 'info',
              summary: 'Filter Applied',
              detail: 'Showing only interviews with Decision Pending status',
              life: 5000
            });
            
            // Fetch filtered interviews immediately
            this.fetchAllInterviews();
          }
        } catch (error) {
          console.error('Error parsing decision pending filter:', error);
          localStorage.removeItem('decisionPendingFilter');
        }
      }
      
      // Also check query parameters for the filter
      this.route.queryParams.subscribe((params: any) => {
        if (params['filter'] === 'decision_pending' && params['status'] === 'decision_pending') {
          console.log('Applying decision pending filter from query params');
          
          // Apply the filter to show only interviews with DecisionPending status
          this.filterForm.patchValue({
            interviewStatus: ['DecisionPending']
          });
          
          // Debug: Log the current form values
          console.log('Filter applied from query params - Current form values:', this.filterForm.value);
          console.log('Interview Status filter:', this.filterForm.get('interviewStatus')?.value);
          
          // Show toast message to user about the applied filter
          this.toastService.add({
            severity: 'info',
            summary: 'Filter Applied',
            detail: 'Showing only interviews with Decision Pending status',
            life: 5000
          });
          
          // Fetch filtered interviews immediately
          this.fetchAllInterviews();
        }
      });
    }
  }

  ngAfterViewInit(): void {
    if (this.toggleablePanel4) {
      this.toggleablePanel4.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel4.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel5) {
      this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel6) {
      this.toggleablePanel6.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel6.expandIcon = 'pi pi-chevron-up';
    }
    if (this.toggleablePanel7) {
      this.toggleablePanel7.collapseIcon = 'pi pi-chevron-down';
      this.toggleablePanel7.expandIcon = 'pi pi-chevron-up';
    }
  }

  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.filterForm.get('searchParameter')?.setValue(this.filterForm.get('searchParameter')?.value.trim());
    this.filterForm.get('bulkAction')?.setValue('')
    this.fetchAllInterviews()
  }

  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }

  onClearFilterClick() {
    this.buildForm()
    this.selectDate = '';
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.filterForm.get('sortBy')?.setValue(false)
    this.typesTemp = ''
    this.statusTemp = ''
    this.roundTemp = ''
    this.filterForm.get('interviewStatus')?.setValue([])
    this.searchType('')
    this.searchRound('')
    this.searchStatus('')
    this.showExtraStatus = false
    this.showExtraRounds = false
    this.showExtraType = false
    this.fetchAllInterviews()
  }

  onBulkAction() {
    this.filterForm.get('interviewStatus')?.setValue([this.filterForm.get('bulkAction')?.value?.toLowerCase()]);
    this.fetchAllInterviews();
  }

  fetchAllInterviews() {
    this.loader.showLoading()
    
    // Debug: Log what's being sent to the API
    console.log('fetchAllInterviews - Form values being sent to API:', this.filterForm.value);
    console.log('fetchAllInterviews - Interview Status filter:', this.filterForm.get('interviewStatus')?.value);
    
    if (this.isSpecial) {
      this.filterForm.value.IsSpecialRound = true
    } else {
      this.filterForm.value.IsSpecialRound = false
    }
    if (this.isJobSeekerProfileTab) {
      this.filterForm.value.isJobSeekerProfileTab = true
      this.filterForm.value.candidateId = this.candidateID
    }
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-interviews-filter", JSON.stringify(this.filterForm.value));
    }

    this.service.getinterviewsforcompany(this.filterForm.value).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[key])) {
            this.setValueCount(data.data[key])
          }
        })
        this.paginationArray = []
        this.interviewList = data.data.interviewSearchData;
        this.interviewList = this.interviewList.map((interviewData: any) => {
          let formData = { ...interviewData }
          let utcTime = this.availabilityService.convertToUtc({ date: formData?.inteviewDate, time: formData?.startTime })
          formData.localDate = utcTime.date
          formData.localTime = utcTime.time
          return formData
        })
        this.totalRecords = data.data.totalRecords;
        this.currentPage = this.filterForm.value.pageOffSet || 1;
        this.rows = this.filterForm.value.pageSize || 10;

        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i);
        }
        this.loader.hideLoading()
      },
      error: (err: any) => {
        let errorMessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          detail: errorMessage,
          summary: 'User list',
          life: 3000
        });
        this.loader.hideLoading()
      }
    })
  }
  isNumber(value: any): boolean {
    return typeof value === 'number';
  }
  get totalPages(): number {
    return Math.ceil(this.totalRecords / this.rows);
  }
  get visiblePages(): number[] {
    const maxVisible = 3;
    const pages: number[] = [];

    const start = Math.max(1, this.currentPage - 1);
    const end = Math.min(this.totalPages, start + maxVisible - 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  }
  get showEllipsis(): boolean {
    return this.visiblePages[this.visiblePages.length - 1] < this.totalPages;
  }
  goToPage(page: number): void {
    const pageSize = this.filterForm.value.pageSize || 10;
    const currentPage = this.filterForm.value.pageOffSet;

    if (page !== currentPage) {
      this.filterForm.patchValue({
        pageOffSet: page,
        pageSize: pageSize
      });

      this.fetchAllInterviews();
    }
  }
  getStatusColors(status: any): { background: string; text: string } {
    switch ((status || '').toLowerCase()) {
      case 'rejected':
      case 'reject':
      case 'cancel':
      case 'cancelledbycandidate':
      case 'cancelledbyinterviewer':
      case 'cancelledbycompany':
        return { background: '#FFE9EA', text: '#9C080A' }; // light red bg, dark red text
      case 'inprogress':
      case 'pending':
        return { background: '#FFF8E1', text: '#FFB300' }; // light yellow bg, dark yellow text
      case 'selected':
      case 'success':
      case 'interviewcompleted':
        return { background: '#EBF9FF', text: '#1273A2' }; // light green bg, dark green text
      case 'noshow':
        return { background: '#FFF8CF', text: '#AC9203' }; // light blue bg, dark blue text
      case 'shortlisted':
        return { background: '#E3F2FD', text: '#0465CB' }; // light blue bg, blue text
      case 'notshortlisted':
        return { background: '#F3F6FB', text: '#7B7EB4' }; // light gray bg, muted blue text
      case 'onhold':
        return { background: '#FFF8E1', text: '#FFB300' }; // yellow
      case 'rescheduled':
        return { background: '#E3F2FD', text: '#0465CB' }; // blue
      case 'decisonpending':
      case 'decisionpending':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'interviewscheduled':
        return { background: '#E3F2FD', text: '#0465CB' };
      default:
        return { background: '#F3F6FB', text: '#004D73' }; // fallback: light blue bg, dark blue text
    }
  }

  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[0])[0]
    if (temp.startsWith('interviewRound')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewRoundList.findIndex((industry: any) => element.interviewRound === industry.interviewRound)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewRoundList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.interviewRoundList = formObject
          this.interviewRoundListMaster = JSON.parse(JSON.stringify(this.interviewRoundList))
        }
      });
    }

    if (temp.startsWith('interviewStatus')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewStatusList.findIndex((statusData: any) => element.interviewStatus.toLowerCase() === statusData.name.toLowerCase())
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewStatusList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.interviewStatusList = formObject
          this.interviewStatusListMaster = JSON.parse(JSON.stringify(this.interviewStatusList))
        }
      });
    }

    if (temp.startsWith('interviewType')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewTypesList.findIndex((interviewTypeData: any) => element.interviewType === interviewTypeData.interviewTypeID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewTypesList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.interviewTypesList = formObject
          this.interviewTypesListMaster = JSON.parse(JSON.stringify(this.interviewTypesList))
        }
      });
    }

    this.interviewTypesList.sort((a: any, b: any) => b?.count - a?.count);
    this.interviewStatusList.sort((a: any, b: any) => b?.count - a?.count);
    this.interviewRoundList.sort((a: any, b: any) => b?.count - a?.count);

  }

  getStatusCount() {
    let count = 0
    if (this.interviewStatusList.length > 0) {
      this.interviewStatusList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }

  getCheckedStatus(id: any) {
    let temp = this.filterForm.value.interviewStatus
    let ind = 0
    ind = temp.findIndex((element: any) => element.toLowerCase() === id.toLowerCase())
    if (ind != -1) {
      return true
    }
    return false
  }

  statusChecked(e: any, data: any) {
    let temp: any = this.filterForm.value.interviewStatus
    if (e.target.checked) {
      temp.push(data.name.toLowerCase())
      this.filterForm.get('interviewStatus')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.name.toLowerCase())
      temp.splice(ind, 1)
      this.filterForm.get('interviewStatus')?.setValue(temp)
    }
  }

  searchStatus(e: any) {
    let temp = JSON.parse(JSON.stringify(this.interviewStatusListMaster))
    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.name.toLowerCase().includes(e?.target?.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.interviewStatusList = temp
    }
    else {
      this.interviewStatusList = this.interviewStatusListMaster
    }
  }

  getRoundCount() {
    let count = 0
    if (this.interviewRoundList.length > 0) {
      this.interviewRoundList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }

  getCheckedRound(id: any) {
    let temp = this.filterForm.value.interviewRound
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  RoundChecked(_: any, data: any): void {
    let temp: any = this.filterForm.value.interviewRound || [];
    const index = temp.findIndex((element: any) => element === data.interviewRound);

    if (index === -1) {
      temp.push(data.interviewRound); // add if not present
    } else {
      temp.splice(index, 1); // remove if already present
    }

    this.filterForm.get('interviewRound')?.setValue([...temp]);
    this.onApplyFilterClick();
  }
  openJoinLink(url: string) {
    window.open(url, '_blank');
  }

  searchRound(e: any) {
    let temp = JSON.parse(JSON.stringify(this.interviewRoundListMaster))

    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.interviewRound.toString().includes(e?.target?.value.toString()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.interviewRoundList = temp
    }
    else {
      this.interviewRoundList = this.interviewRoundListMaster
    }
  }

  getTypeCount() {
    let count = 0
    if (this.interviewTypesList.length > 0) {
      this.interviewTypesList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }

  getCheckedType(id: any) {
    let temp = this.filterForm.value.interviewType
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  TypeClicked(_: any, data: any): void {
    let temp: any = this.filterForm.value.interviewType || [];
    const index = temp.findIndex((element: any) => element === data.interviewTypeID);

    if (index === -1) {
      temp.push(data.interviewTypeID);
    } else {
      temp.splice(index, 1);
    }

    this.filterForm.get('interviewType')?.setValue([...temp]);
    this.onApplyFilterClick();
  }


  searchType(e: any) {
    let temp = JSON.parse(JSON.stringify(this.interviewTypesListMaster))
    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.interviewTypeName.toLowerCase().includes(e?.target?.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.interviewTypesList = temp
    }
    else {
      this.interviewTypesList = this.interviewTypesListMaster
    }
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

  candiateAppliedStatusChanged(event: any, data: any) {
    let formObject = <any>{}
    formObject.jobPostID = this.jobPostID
    formObject.userID = data.userID
    formObject.currentRound = data.currentRound
    formObject.status = event.value
    formObject.modifiedBy = this.loginData.email
    formObject.modifiedDate = new Date()

  }

  redirectToCandidate(data: any) {
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${data.candidateID}?activeTab=0`)
  }

  redirectToJob(data: any) {
    this.router.navigateByUrl(`company/jobs/view-jobs/${data.jobPostID}?activeTab=0`)
  }

  redirectToInterviewer(interviewer: any) {
    if (interviewer?.userID && interviewer.userID !== 0) {
      this.router.navigateByUrl(`company/interviewer-profile/${interviewer.userID}`);
    } else {
      console.warn('Invalid or missing userID');
    }
  }

  onAddFeedback(data: any) {
    localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(data))
    this.router.navigateByUrl(`company/view-edit-feedback/${data.interviewScheduleID}?mode=edit&userType=interviewer`)
  }

  onViewFeedBack(data: any) {
    localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(data))
    this.router.navigateByUrl(`company/view-edit-feedback/${data.interviewScheduleID}?mode=view&userType=interviewer`)
  }

  onChangeDate() {
    this.selectDate = '';
  }

  onDateSelectionChange(selectedValue: any) {
    const labelValue = typeof selectedValue === 'object' ? selectedValue.label : selectedValue;

    this.selectDate = labelValue;

    if (!labelValue || labelValue === '' || labelValue === 'Select Date' || labelValue === undefined) {
      this.filterForm.patchValue({ minDate: null, maxDate: null });
    } else {
      this.onChangeSelectDate({ value: selectedValue });
    }

    setTimeout(() => {
      this.onApplyFilterClick();
    }, 100);
  }

  onChangeSelectDate(event: any) {
    const selectedValue = typeof event.value === 'object' ? event.value.label : event.value;

    if (selectedValue === 'Last 7 days') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 7);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 30 days') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 3 months') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 6 months') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 12 months') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Next 6 months') {
      const minDate = new Date();
      const maxDate = new Date();
      maxDate.setMonth(maxDate.getMonth() + 6);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Next 12 months') {
      const minDate = new Date();
      const maxDate = new Date();
      maxDate.setFullYear(maxDate.getFullYear() + 1);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    }
  }


  onViewInterview(interviewData: InterviewSchedule) {
    this.router.navigate([`company/view-interview/${interviewData.interviewScheduleID}`])
  }

  onCancelInterview(interviewData: InterviewSchedule) {

    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
      return;
    }
    if (this.commonService.IsInterviewCompleted(interviewData.interviewScheduleID)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Cancel Interview',
        detail: 'The interview has already been completed and cannot be canceled.'
      });
      return;
    }
    this.interviewDataToCancel = interviewData;
    this.showReasonForCancelPopup = true;
  }

  validateReasonForCancelInput() {
    this.isInvalidCancelReason = !this.reasonForCancel.trim();
  }

  closesReasonForCancelPopup() {
    this.showReasonForCancelPopup = false;
  }

  addReasonForCancelAndSubmit() {
    this.loader.showLoading();
    let payload = {
      interviewScheduleID: this.interviewDataToCancel.interviewScheduleID,
      userID: this.loginData.userID,
      candidateUserID: this.interviewDataToCancel.candidateID,
      interviewerUserID: this.interviewDataToCancel.interviewerID,
      jobPostID: this.interviewDataToCancel.jobPostID,
      CancellationReason: this.reasonForCancel
    }
    this.candidateService.cancelinterviewbycandidate(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loader.hideLoading();
          this.showReasonForCancelPopup = false;
          this.reasonForCancel = '';
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Cancel Interview',
            detail: 'Interview cancelled successfully!'
          });
          this.fetchAllInterviews();
        }
      }, error: (err: any) => {
        this.loader.hideLoading();
        this.showReasonForCancelPopup = false;
        this.reasonForCancel = '';
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Cancel Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  rescheduleInterview(interviewData: InterviewSchedule) {
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.resheduleCount >= 2 || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
      return;
    }
    if (this.commonService.IsInterviewCompleted(interviewData.interviewScheduleID)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error - Reschedule Interview',
        detail: 'The interview has already been completed and cannot be rescheduled.'
      });
      return;
    }

    this.confirmationService.confirm({
      message: 'Are you sure you want to reschedule this interview?',
      header: 'Confirmation',
      icon: 'pi pi-info-circle',
      accept: () => {
        this.loader.showLoading();
        let payload = {
          interviewScheduleID: interviewData.interviewScheduleID,
          candidateUserID: interviewData.candidateID,
          interviewerUserID: interviewData.interviewerID,
          jobPostID: interviewData.jobPostID,
          userID: this.loginData.userID,
        }
        this.commonService.rescheduleInterview(payload).subscribe({
          next: (res: any) => {
            if (res.success) {
              this.loader.hideLoading();
              this.rescheduleSuccess = true;
              this.rescheduleData = res.data;
              let utcTime = this.availabilityService.convertToUtc({ date: this.rescheduleData?.interviewDate, time: this.rescheduleData?.startTime })
              this.rescheduleData.localDate = utcTime.date;
              this.rescheduleData.localStartTime = utcTime.time
              let utcTime2 = this.availabilityService.convertToUtc({ date: this.rescheduleData?.interviewDate, time: this.rescheduleData?.endTime })
              this.rescheduleData.localEndTime = utcTime2.time
            } else {
              this.loader.hideLoading();
              this.confirmationService.confirm({
                message: 'The interview failed to reschedule, would you like to sent email to interviewer or candidate to set in their availabilty?',
                header: 'Confirmation',
                icon: 'pi pi-info-circle',
                accept: () => {
                  this.inviteInterviewers(interviewData);
                },
                reject: () => { }
              })
            }
          }, error: (err: any) => {
            this.loader.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error - Reschedule Interview',
              detail: this.userService.getErrorMassage()
            })
          }
        })
      },
      reject: () => {
      }
    })
  }

  inviteInterviewers(interviewData: InterviewSchedule) {
    this.loader.showLoading();
    let data = {
      interviewScheduleID: interviewData.interviewScheduleID,
      candidateUserID: interviewData.candidateID,
      interviewerUserID: interviewData.interviewerID,
      jobPostID: interviewData.jobPostID,
      userID: this.loginData.userID,
    }
    this.commonService.InviteInterviewersToMatchCandidateSlot(data).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loader.hideLoading();
          this.ngOnInit();
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Reschedule Interview',
            detail: res?.message || 'A request email as been sent to all the suitable interviewers to give their available time to reschedule this interview.'
          })
        } else {
          this.loader.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error - Reschedule Interview',
            detail: res.message
          })
        }
      }, error: (err: any) => {
        this.loader.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Reschedule Interview',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }


  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/interviews',
      '/company/job-seeker-profile',
      '/company/view-interview',
      '/company/jobs/',
      '/company/interviewer-profile/',
    ];

    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );

    if (!isAllowed) {
      localStorage.removeItem('job-interviews-filter');
      localStorage.removeItem('job-summary-filter');
      localStorage.removeItem('job-seekers-applied-filter');
    }
  }

  rescheduleInterviewSlotSelection(interviewData: InterviewSchedule) {
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData.resheduleCount >= 2 || interviewData?.status == 'Rescheduled' || interviewData?.status == 'DecisionPending' || interviewData?.status == 'Shortlisted' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
      return
    }

    let manual = interviewData.isSpecialRound ? 'special' : 'manual';

    this.router.navigate([`/company/jobs/schedule-interview-tzv02`], {
      queryParams: {
        userID: interviewData.candidateID,
        jobId: interviewData.jobPostID,
        jobPostCode: interviewData.jobPostCode,
        interviewScheduleID: interviewData.interviewScheduleID,
        scheduleRound: manual,
        currentRound: interviewData.currentRound,
        totalRounds: interviewData.currentRound
      },
    })
  }

  closePopup() {
    this.slotSelectionPopup = false;
  }

  showToastMessage(message: any) {
    this.toastService.add({
      severity: message.severity,
      summary: message.summary,
      detail: message.detail
    })
  }

  showLoading(event: any) {
    if (event) {
      this.loader.showLoading();
    } else {
      this.fetchAllInterviews();
      this.loader.hideLoading();
    }
  }

  getInterviewDetails(interviewData: InterviewSchedule) {
    this.commonService.getInterviewDetails(interviewData.interviewScheduleID).subscribe({
      next: (res: any) => {
        if (res.data) {
          if (res.success) {
            this.triggerRescheduleEmailToPoc(res.data.candidateDetails.email, interviewData);
          }
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Get Interview Details',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }
  getRemainingSeconds(time: string | number): number {
    if (typeof time === 'number') {
      return time; // already in seconds
    }
    // If time is like "00:30:00", convert to seconds
    const parts = time.split(':').map(p => +p);
    if (parts.length === 3) {
      const [h, m, s] = parts;
      return h * 3600 + m * 60 + s;
    }
    return 0;
  }
getHoursAndMinutes(timeSpan: string | undefined): { hours: number, minutes: number, totalMinutes: number } {
  if (!timeSpan) return { hours: 0, minutes: 0, totalMinutes: 0 };

  // Format: "d.hh:mm:ss.ffffff" or "hh:mm:ss"
  let days = 0, hours = 0, minutes = 0;

  if (timeSpan.includes('.')) {
    const [daysPart, timePart] = timeSpan.split('.');
    days = parseInt(daysPart, 10) || 0;
    const [hh, mm] = timePart.split(':').map(v => parseInt(v, 10) || 0);
    hours = hh;
    minutes = mm;
  } else {
    const [hh, mm] = timeSpan.split(':').map(v => parseInt(v, 10) || 0);
    hours = hh;
    minutes = mm;
  }

  const totalHours = days * 24 + hours;
  const totalMinutes = totalHours * 60 + minutes;

  return { hours: totalHours, minutes, totalMinutes };
}

  triggerRescheduleEmailToPoc(candidateEmail: string, interviewData: InterviewSchedule) {
    this.commonService.triggerRescheduleEmailToPoc(candidateEmail, interviewData.jobPostID, interviewData.candidateID, interviewData.currentRound, interviewData.interviewScheduleID).subscribe({
      next: (res: any) => {
        if (res.data) {
          if (res.success) {
            this.toastService.add({
              severity: 'success',
              summary: 'Success - Trigger Reschedule Email',
              detail: 'A request email as been sent to all the suitable interviewers to give their available time to reschedule this interview.'
            })
          }
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Trigger Reschedule Email',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

  // Add a method to handle the toggle for special round only
  onToggleSpecialRound(): void {
    this.isChecked = !this.isChecked;
    this.isSpecial = this.isChecked;
    this.filterForm.patchValue({ IsSpecialRound: this.isSpecial });
    this.fetchAllInterviews();
  }
  toggleStatus(data: any): void {
    let temp: any = this.filterForm.value.interviewStatus || [];
    const index = temp.findIndex((element: any) => element.toLowerCase() === data.name.toLowerCase());

    if (index === -1) {
      temp.push(data.name.toLowerCase());
    } else {
      temp.splice(index, 1);
    }
    this.filterForm.get('interviewStatus')?.setValue([...temp]);
    this.onApplyFilterClick();
  }

  getInitials(name: string): string {
    if (!name) return '';

    const nameParts = name.trim().split(' ');
    if (nameParts.length === 1) {
      return nameParts[0].charAt(0).toUpperCase();
    } else {
      return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
    }
  }

  getInitialsColor(data: any): string {
    const colors = ['#F2D4D4', '#F6EFC6', '#C5EFE9', '#D4D9F2'];

    // Use name to generate consistent color for each person
    if (data?.candidate) {
      let hash = 0;
      for (let i = 0; i < data.candidate.length; i++) {
        hash = data.candidate.charCodeAt(i) + ((hash << 5) - hash);
      }
      const index = Math.abs(hash) % colors.length;
      return colors[index];
    }

    // Fallback to userID if candidate name is not available
    const index = data?.candidateID ? data.candidateID % colors.length : 0;
    return colors[index];
  }
  isInterviewDatePassed(interviewData: any): boolean {
    if (!interviewData?.localDate) {
      return false;
    }

    const interviewDate = new Date(interviewData.localDate);
    const currentDate = new Date();

    // Set current time to start of day for accurate date comparison
    currentDate.setHours(0, 0, 0, 0);
    interviewDate.setHours(0, 0, 0, 0);

    return interviewDate < currentDate;
  }

  ngOnDestroy(): void {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

}