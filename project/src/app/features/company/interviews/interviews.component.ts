import { isPlatformBrowser } from "@angular/common";
import { Component, OnInit, OnChanges, SimpleChanges, Input, ViewChild, Inject, PLATFORM_ID, OnDestroy, ChangeDetectorRef } from "@angular/core";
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
import { Subscription, debounceTime, distinctUntilChanged, Subject } from "rxjs";
import { SuperAdminServiceService } from "../../superadmin/super-admin-service.service";
@Component({
  selector: 'hb-interviews',
  templateUrl: './interviews.component.html',
  styleUrl: './interviews.component.scss',
})
export class InterviewsComponent implements OnInit, OnChanges, OnDestroy {
  @Input() jobPostID!: any;
  @Input() companyID!: any;
  @Input() userID!: any;
  @Input() fromInnerTab = false
  @Input() showSubTabs = true
  @Input() isSpecial = false
  @Input() isJobSeekerProfileTab = false
  @Input() candidateID!: any;
  @Input() dateFilter: string = '';
  userType: string = '';
  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  roundTemp: any = null
  statusTemp: any = null
  typesTemp: any = null
  interviewList: InterviewSchedule[] = []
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
    { name: 'Shortlisted', value: 'Shortlisted' },
    { name: 'Not Shortlisted', value: 'NotShortlisted' },
    { name: 'Cancelled By Candidate', value: 'CancelledByCandidate' },
    { name: 'Cancelled By Interviewer', value: 'CancelledByInterviewer' },
    { name: 'Cancelled By Company', value: 'CancelledByCompany' },
    { name: 'Interview Scheduled', value: 'InterviewScheduled' },
    { name: 'Interview Completed', value: 'InterviewCompleted' },
    { name: 'Feedback Pending', value: 'FeedbackPending' },
    { name: 'Rescheduled', value: 'Rescheduled' },
    { name: 'Pending', value: 'Pending' },
    { name: 'Email Sent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'On Hold', value: 'OnHold' },
    { name: 'Final Review', value: 'FinalReview' },
    { name: 'No Show', value: 'NoShow' },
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
      case 'Failed':
        return 'Failed';
      case 'OnHold':
        return 'On Hold';
      case 'DecisionPending':
        return 'Final Review';
      case 'FinalReview':
        return 'Final Review';
      case 'Inprogress':
        return 'In Progress';
      case 'NoShow':
        return 'No Show';
      case 'ActionNeeded':
        return 'Action Needed';
      case 'LinkResent':
        return 'Link Resent';
      case 'RescheduleTriggered':
        return 'Reschedule Triggered';
      case 'PositionCancelled':
        return 'Position Cancelled';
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
    { name: 'On Hold', value: 'OnHold' },
    { name: 'Final Review', value: 'FinalReview' },
    { name: 'No Show', value: 'NoShow' },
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
  botInterviewData: { [ key: number ]: { percentage: number; overallStatus: string } } = {};
  userTimezone: {
    timeZoneName: string;
    utcOffset: string;
  } = {
      timeZoneName: '',
      utcOffset: ''
    };
  activeTab: string = 'today';
  previousTab: string = '';
  interviewTabs = [
    { label: "Today's Interview", value: "today" },
    { label: "Scheduled Interviews", value: "scheduled" },
    { label: "Interview History", value: "history" }
  ];
  allInterviewTabCounts: { [ key: string ]: number } = {};
  searchResultCounts: { [ key: string ]: number } = {
    today: 0,
    scheduled: 0,
    history: 0,
    total: 0
  };
  currentSearchTerm: string = '';
  private countFetchSubject = new Subject<void>();
  private countFetchSubscription?: Subscription;
  private cachedCounts: { [ key: string ]: { counts: { [ key: string ]: number }, timestamp: number } } = {};
  private readonly COUNT_CACHE_TTL = 30000;
  private isFetchingCounts = false;
  // SuperAdmin specific properties
  isSuperAdmin: boolean = false;
  companyList: any[] = [];
  selectedCompanyID: number | null = null;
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
    private candidateService: CandidateService,
    private cdr: ChangeDetectorRef,
    private superAdminService: SuperAdminServiceService) {
    this.route.queryParams.subscribe((params: any) => {
      if (params?.interviewStatus) {
        this.fethedInterviewStatus = params?.interviewStatus
        if (this.fethedInterviewStatus == 'Cancelled') {
          this.fethedInterviewStatus = [ 'CancelledByCandidate', 'CancelledByInterviewer', 'CancelledByCompany' ]
        }
        else {
          this.fethedInterviewStatus = [ this.fethedInterviewStatus ]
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
          // Check if we're in superAdmin route or user is superAdmin
          setTimeout(() => {
            const isSuperAdminRoute = this.router.url.includes('/superAdmin/interviews');
            const storedData = JSON.parse(localStorage.getItem('loginData') || '{}')
            this.userType = storedData.userType?.[0] || [];
            const isSuperAdminUser = this.userType?.toUpperCase() === 'SUPERADMIN' || 
                                     this.userType?.toUpperCase() === 'ADMIN' ||
                                     storedData.userType?.[0]?.toUpperCase() === 'SUPERADMIN' ||
                                     storedData.userType?.[0]?.toUpperCase() === 'ADMIN';
            
            if (isSuperAdminRoute || isSuperAdminUser) {
              // Don't filter by companyID for superAdmin - fetch all companies
              this.isSuperAdmin = true;
              this.companyID = null;
              this.selectedCompanyID = null;
              this.fetchCompanyList();
              this.cdr.detectChanges(); // Force change detection to update UI
            } else {
              this.isSuperAdmin = false;
              this.companyID = this.loginData.companyID;
              this.selectedCompanyID = this.loginData.companyID;
            }
          }, 0);
        }
      } else {
        const storedData = JSON.parse(localStorage.getItem('loginData') || '{}')
        this.userType = storedData.userType?.[0] || [];
      }
    }
    this.clearCorruptedFilterData();
    this.resetPaginationState();
    this.previousTab = this.activeTab;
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
    if (!this.filterForm) {
      console.error('Form not properly initialized, rebuilding...');
      this.buildForm();
    }
    if (this.startDate && this.startDate != "" && this.endDate && this.endDate != "") {
      this.filterForm.patchValue({
        minDate: new Date(this.startDate),
        maxDate: new Date(this.endDate)
      })
    }
    if (isPlatformBrowser(this.platformId)) {
      let filterData = localStorage.getItem("job-interviews-filter");
      if (filterData) {
        try {
          const storedData = JSON.parse(filterData);
          const validFormData: any = {};
          const formControls = this.filterForm.controls;
          Object.keys(storedData).forEach(key => {
            let mappedKey = key;
            if (key === 'interviewSearch') {
              mappedKey = 'searchParameter';
            }
            if (formControls[ mappedKey ]) {
              validFormData[ mappedKey ] = storedData[ key ];
            }
          });
          this.filterForm.patchValue(validFormData);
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
        } catch (error) {
          console.error('Error parsing stored filter data:', error);
          localStorage.removeItem("job-interviews-filter");
        }
      }
    }
    this.checkFeedbackPendingFilter();
    this.checkFinalReviewFilter();
    this.fetchUserTimezone();
    this.applyDateFilter();
    this.fetchAllInterviews();
    this.initializeCountFetching();
    if (this.showSubTabs) {
      this.fetchTabCountsOnLoad();
    }
    this.searchSubscription = this.filterForm.get('searchParameter')?.valueChanges
      .pipe(
        debounceTime(1000),
        distinctUntilChanged()
      )
      .subscribe((searchValue: string) => {
        if (searchValue !== null && searchValue !== undefined) {
          this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
          this.onApplyFilterClick();
        }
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
  private resetPaginationState() {
    this.currentPage = 1;
    this.first = 0;
    if (this.filterForm) {
      this.filterForm.patchValue({
        pageOffSet: 1
      });
    }
  }
  private clearCorruptedFilterData() {
    if (isPlatformBrowser(this.platformId)) {
      try {
        const filterData = localStorage.getItem("job-interviews-filter");
        if (filterData) {
          const parsedData = JSON.parse(filterData);
          const validControls = Object.keys(this.filterForm.controls);
          const hasInvalidControls = Object.keys(parsedData).some(key =>
            key !== 'interviewSearch' && !validControls.includes(key)
          );
          if (hasInvalidControls) {
            console.warn('Clearing corrupted filter data from localStorage');
            localStorage.removeItem("job-interviews-filter");
          }
        }
      } catch (error) {
        console.error('Error checking filter data:', error);
        localStorage.removeItem("job-interviews-filter");
      }
    }
  }
  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [ '' ],
      pageOffSet: [ 1 ],
      pageSize: [ 10 ],
      jobPostID: [ this.jobPostID ? Number(this.jobPostID) : null ],
      sortBy: [ false ],
      bulkAction: [ 'Reschedule' ],
      interviewType: [ [] ],
      interviewStatus: [ this.fethedInterviewStatus ? [ ...this.fethedInterviewStatus ] : [] ],
      interviewRound: [ [] ],
      minDate: [ null ],
      maxDate: [ null ],
      companyID: [ this.isSuperAdmin ? null : (this.companyID ? Number(this.companyID) : null) ],
      userID: [ Number(this.loginData?.userID) ],
      isNoAccess: [ false ],
      IsSpecialRound: [ this.isSpecial ],
      isJobSeekerProfileTab: [ this.isJobSeekerProfileTab ],
      candidateId: [ this.candidateID ]
    })
    if (this.dateFilter) {
      this.applyDateFilter();
    }
  }
  private checkFeedbackPendingFilter() {
    if (isPlatformBrowser(this.platformId)) {
      const feedbackPendingFilter = localStorage.getItem('feedbackPendingFilter');
      if (feedbackPendingFilter) {
        try {
          const filter = JSON.parse(feedbackPendingFilter);
          if (filter.filterType === 'feedback_pending' && filter.jobPostID === this.jobPostID) {
            this.filterForm.patchValue({
              interviewStatus: [ 'FeedbackPending' ]
            });
            localStorage.removeItem('feedbackPendingFilter');
            this.fetchAllInterviews();
          }
        } catch (error) {
          console.error('Error parsing feedback pending filter:', error);
          localStorage.removeItem('feedbackPendingFilter');
        }
      }
      this.route.queryParams.subscribe((params: any) => {
        if (params[ 'filter' ] === 'feedback_pending' && params[ 'status' ] === 'feedback_pending') {
          this.filterForm.patchValue({
            interviewStatus: [ 'FeedbackPending' ]
          });
          this.fetchAllInterviews();
        }
      });
    }
  }
  private checkFinalReviewFilter() {
    if (isPlatformBrowser(this.platformId)) {
      const finalReviewFilter = localStorage.getItem('finalReviewFilter');
      if (finalReviewFilter) {
        try {
          const filter = JSON.parse(finalReviewFilter);
          if (filter.filterType === 'final_review' && filter.jobPostID === this.jobPostID) {
            this.filterForm.patchValue({
              interviewStatus: [ 'FinalReview' ]
            });
            localStorage.removeItem('finalReviewFilter');
            this.fetchAllInterviews();
          }
        } catch (error) {
          console.error('Error parsing final review filter:', error);
          localStorage.removeItem('finalReviewFilter');
        }
      }
      this.route.queryParams.subscribe((params: any) => {
        if (params[ 'filter' ] === 'final_review' && params[ 'status' ] === 'final_review') {
          this.filterForm.patchValue({
            interviewStatus: [ 'DecisionPending' ]
          });
          this.fetchAllInterviews();
        }
      });
    }
  }
  fetchUserTimezone(): void {
    if (this.userTimezone.timeZoneName) {
      return;
    }
    if (isPlatformBrowser(this.platformId)) {
      const loginData: any = localStorage.getItem('loginData');
      if (loginData) {
        try {
          const parsedData = JSON.parse(loginData);
          if (parsedData.userTimezone) {
            this.userTimezone.timeZoneName = parsedData.userTimezone.timeZoneName || '';
            this.userTimezone.utcOffset = parsedData.userTimezone.utcOffset || '';
            return;
          }
        } catch (e) {
        }
      }
    }
    if (this.loginData?.userID) {
      this.companySerice.getCompanyUser(this.loginData.userID).subscribe({
        next: (response: any) => {
          if (response?.data) {
            this.userTimezone.timeZoneName = response.data.timeZoneName || '';
            this.userTimezone.utcOffset = response.data.utcOffset || '';
            if (isPlatformBrowser(this.platformId)) {
              const loginData: any = localStorage.getItem('loginData');
              if (loginData) {
                try {
                  const parsedData = JSON.parse(loginData);
                  parsedData.userTimezone = {
                    timeZoneName: this.userTimezone.timeZoneName,
                    utcOffset: this.userTimezone.utcOffset
                  };
                  localStorage.setItem('loginData', JSON.stringify(parsedData));
                } catch (e) {
                }
              }
            }
          }
        },
        error: (err: any) => {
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
    this.cachedCounts = {};
    this.fetchAllInterviews()
    if (this.showSubTabs) {
      setTimeout(() => this.triggerCountFetch(), 100);
    }
  }
  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes[ 'dateFilter' ] && !changes[ 'dateFilter' ].firstChange) {
      this.applyDateFilter();
      this.fetchAllInterviews();
    }
  }
  applyDateFilter() {
    if (!this.dateFilter) return;
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
    switch (this.dateFilter) {
      case 'today':
        this.filterForm.patchValue({
          minDate: startOfToday,
          maxDate: endOfToday
        });
        break;
      case 'scheduled':
        this.filterForm.patchValue({
          minDate: startOfTomorrow,
          maxDate: null
        });
        break;
      case 'history':
        this.filterForm.patchValue({
          minDate: null,
          maxDate: new Date(startOfToday.getTime() - 1)
        });
        break;
    }
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("job-interviews-filter");
    }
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
    // Reset company filter for superAdmin
    if (this.isSuperAdmin) {
      this.selectedCompanyID = null;
      this.filterForm.patchValue({ companyID: null });
    }
    this.applyDateFilter();
    this.fetchAllInterviews()
  }
  onBulkAction() {
    this.filterForm.get('interviewStatus')?.setValue([ this.filterForm.get('bulkAction')?.value?.toLowerCase() ]);
    this.fetchAllInterviews();
  }
  fetchAllInterviews() {
    this.loader.showLoading()
    if (this.isSpecial) {
      this.filterForm.value.IsSpecialRound = true
    } else {
      this.filterForm.value.IsSpecialRound = false
    }
    if (this.isJobSeekerProfileTab) {
      this.filterForm.value.isJobSeekerProfileTab = true
      this.filterForm.value.candidateId = this.candidateID
    }
    if (this.dateFilter) {
      this.applyDateFilter();
    } else {
      if (this.showSubTabs) {
        this.applyTabBasedFiltering();
      }
    }
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-interviews-filter", JSON.stringify(this.filterForm.value));
    }
    const searchTerm = this.filterForm.value.searchParameter?.trim();
    const needsClientSideFiltering = searchTerm && searchTerm.length > 0;
    const sortByValue = this.filterForm.get('sortBy')?.value;
    // Apply sorting for both ascending (true) and descending (false) when sortBy is explicitly set
    const needsGlobalSorting = sortByValue !== undefined && sortByValue !== null;
    
    // For superAdmin, always use server-side pagination to avoid large payload issues
    // Only use client-side filtering for search/sort when NOT superAdmin or when superAdmin has selected a specific company
    const isSuperAdminWithAllCompanies = this.isSuperAdmin && !this.selectedCompanyID;
    const needsAllData = (needsClientSideFiltering || needsGlobalSorting) && !isSuperAdminWithAllCompanies;
    const shouldApplySorting = needsGlobalSorting;
    
    let apiPayload: any;
    if (needsAllData) {
      apiPayload = { ...this.filterForm.value, pageSize: 10000, pageOffSet: 1 };
      if (needsClientSideFiltering) {
        delete apiPayload.searchParameter;
      }
    } else {
      apiPayload = { ...this.filterForm.value };
      // For superAdmin fetching all companies, ensure reasonable page size for server-side pagination
      if (isSuperAdminWithAllCompanies && (!apiPayload.pageSize || apiPayload.pageSize > 100)) {
        apiPayload.pageSize = 50; // Use smaller page size for large datasets
      }
    }
    if (apiPayload.minDate) {
      const startDate = new Date(apiPayload.minDate);
      const year = startDate.getFullYear();
      const month = startDate.getMonth();
      const day = startDate.getDate();
      const utcStartDate = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
      apiPayload.minDate = utcStartDate;
    }
    if (apiPayload.maxDate) {
      const endDate = new Date(apiPayload.maxDate);
      const year = endDate.getFullYear();
      const month = endDate.getMonth();
      const day = endDate.getDate();
      const utcEndDate = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));
      apiPayload.maxDate = utcEndDate;
    }
    if (apiPayload.sortBy !== true) {
      apiPayload.sortBy = false;
    }
    
    // For superAdmin, handle companyID: remove from payload if null to fetch all companies
    // Or use selectedCompanyID if a company is selected in the filter
    if (this.isSuperAdmin) {
      if (this.selectedCompanyID) {
        apiPayload.companyID = Number(this.selectedCompanyID);
      } else {
        // Remove companyID to fetch all companies (API will return all when companyID is not provided)
        delete apiPayload.companyID;
      }
    } else if (apiPayload.companyID === null || apiPayload.companyID === undefined) {
      // For non-superAdmin, ensure companyID is set
      if (this.companyID) {
        apiPayload.companyID = Number(this.companyID);
      } else {
        delete apiPayload.companyID;
      }
    }
    
    this.service.getinterviewsforcompany(apiPayload).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[ key ])) {
            this.setValueCount(data.data[ key ])
          }
        })
        let allInterviews = data.data.interviewSearchData || [];
        if (allInterviews.length === 0 && data.data.totalRecords > 0) {
          if (this.filterForm.value.pageOffSet > 1) {
            this.filterForm.patchValue({ pageOffSet: 1 });
            this.fetchAllInterviews();
            return;
          }
        }
        if (allInterviews && allInterviews.length > 0) {
          allInterviews = allInterviews.map((interviewData: any) => {
            let formData = { ...interviewData }
            if (!formData.localTime) {
              let utcTime = this.availabilityService.convertToUtc({ date: formData?.inteviewDate, time: formData?.startTime })
              formData.localDate = utcTime.date
              formData.localTime = utcTime.time
            }
            return formData
          })
        }
        // For superAdmin with all companies, always use server-side pagination
        if (needsAllData && !isSuperAdminWithAllCompanies) {
          if (this.showSubTabs) {
            allInterviews = this.filterInterviewsByTab(allInterviews);
          }
          if (needsClientSideFiltering) {
            const searchTermLower = searchTerm.toLowerCase();
            allInterviews = allInterviews.filter((interview: any) => {
              const candidateMatch = interview.candidate?.toLowerCase().includes(searchTermLower);
              const interviewerMatch = interview.interviewerDetails?.some((interviewer: any) =>
                interviewer.name?.toLowerCase().includes(searchTermLower)
              );
              return candidateMatch || interviewerMatch;
            });
          }
          this.applyGlobalSorting(allInterviews);
          this.totalRecords = allInterviews.length;
          const pageSize = this.filterForm.value.pageSize || 10;
          const currentPage = this.filterForm.value.pageOffSet || 1;
          const startIndex = (currentPage - 1) * pageSize;
          const endIndex = startIndex + pageSize;
          allInterviews = allInterviews.slice(startIndex, endIndex);
        } else {
          // Use server-side pagination (for superAdmin with all companies or normal pagination)
          if (shouldApplySorting && !isSuperAdminWithAllCompanies) {
            this.applyGlobalSorting(allInterviews);
          }
          this.totalRecords = data.data.totalRecords || 0;
        }
        if (allInterviews && allInterviews.length > 0) {
          this.interviewList = allInterviews;
        } else {
          this.interviewList = [];
        }
        this.interviewList.forEach((interviewData: any) => {
          this.fetchBotInterviewPercentage(interviewData);
        });
        this.currentPage = this.filterForm.value.pageOffSet || 1;
        this.rows = this.filterForm.value.pageSize || 10;
        this.loader.hideLoading()
      },
      error: (err: any) => {
        let errorMessage: any = sessionStorage.getItem('errorMassage');
        // Add specific error message for timeout/large payload issues (especially for superAdmin)
        if (err.status === 0 || err.status === 504 || err.status === 408) {
          errorMessage = this.isSuperAdmin 
            ? 'Request timeout. The dataset is large. Try applying date filters or selecting a specific company to reduce the dataset.'
            : 'Request timeout. Please try again or apply filters to reduce the dataset.';
        }
        this.toastService.add({
          severity: 'error',
          detail: errorMessage || 'Error loading interviews',
          summary: 'Interviews',
          life: 5000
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
      case 'failed':
      case 'cancel':
      case 'cancelledbycandidate':
      case 'cancelledbyinterviewer':
      case 'cancelledbycompany':
        return { background: '#FFE9EA', text: '#9C080A' };
      case 'inprogress':
      case 'pending':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'selected':
      case 'success':
      case 'interviewcompleted':
        return { background: '#EBF9FF', text: '#1273A2' };
      case 'noshow':
        return { background: '#FFF8CF', text: '#AC9203' };
      case 'shortlisted':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'notshortlisted':
        return { background: '#F3F6FB', text: '#7B7EB4' };
      case 'onhold':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'rescheduled':
        return { background: '#E3F2FD', text: '#0465CB' };
      case 'decisonpending':
      case 'decisionpending':
        return { background: '#FFF8E1', text: '#FFB300' };
      case 'interviewscheduled':
        return { background: '#E3F2FD', text: '#0465CB' };
      default:
        return { background: '#F3F6FB', text: '#004D73' };
    }
  }
  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[ 0 ])[ 0 ]
    if (temp.startsWith('interviewRound')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewRoundList.findIndex((industry: any) => element.interviewRound === industry.interviewRound)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewRoundList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.interviewRoundList = formObject
          this.interviewRoundListMaster = JSON.parse(JSON.stringify(this.interviewRoundList))
        }
      });
    }
    if (temp.startsWith('interviewStatus')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewStatusList.findIndex((statusData: any) => element.interviewStatus.toLowerCase() === statusData.name.toLowerCase())
        if (indexTemp === -1) {
          indexTemp = this.interviewStatusList.findIndex((statusData: any) => element.interviewStatus.toLowerCase() === statusData.value.toLowerCase())
        }
        if (indexTemp === -1) {
          const statusVariations: { [ key: string ]: string } = {
            'onhold': 'On Hold',
            'rescheduletriggered': 'Reschedule Triggered',
            'linkresent': 'Link Resent',
            'positioncancelled': 'Position Cancelled'
          };
          const normalizedApiStatus = element.interviewStatus.toLowerCase();
          const mappedStatus = statusVariations[ normalizedApiStatus ];
          if (mappedStatus) {
            indexTemp = this.interviewStatusList.findIndex((statusData: any) => statusData.name.toLowerCase() === mappedStatus.toLowerCase())
          }
        }
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewStatusList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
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
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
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
    if (!temp || !Array.isArray(temp)) {
      return false;
    }
    const statusObj = this.interviewStatusList.find((status: any) => status.name.toLowerCase() === id.toLowerCase());
    if (!statusObj) {
      return false;
    }
    let ind = temp.findIndex((element: any) =>
      element.toLowerCase() === id.toLowerCase() ||
      element.toLowerCase() === statusObj.value.toLowerCase()
    );
    if (ind != -1) {
      return true
    }
    return false
  }
  statusChecked(e: any, data: any) {
    let temp: any = this.filterForm.value.interviewStatus
    if (e.target.checked) {
      temp.push(data.value || data.name)
      this.filterForm.get('interviewStatus')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) =>
        element === data.name.toLowerCase() ||
        element === data.value ||
        element === data.name
      )
      if (ind !== -1) {
        temp.splice(ind, 1)
        this.filterForm.get('interviewStatus')?.setValue(temp)
      }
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
      temp.push(data.interviewRound);
    } else {
      temp.splice(index, 1);
    }
    this.filterForm.get('interviewRound')?.setValue([ ...temp ]);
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
    this.filterForm.get('interviewType')?.setValue([ ...temp ]);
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
    if (this.isSuperAdmin) {
      this.router.navigateByUrl(`superAdmin/job-seeker-profile-tab/${data.candidateID}?activeTab=0`)
    } else {
      this.router.navigateByUrl(`company/job-seeker-profile-tab/${data.candidateID}?activeTab=0`)
    }
  }
  redirectToJob(data: any) {
    if (this.isSuperAdmin) {
      this.router.navigateByUrl(`superAdmin/jobs/view-jobs/${data.jobPostID}?activeTab=0`)
    } else {
      this.router.navigateByUrl(`company/jobs/view-jobs/${data.jobPostID}?activeTab=0`)
    }
  }
  redirectToInterviewer(interviewer: any) {
    if (interviewer?.userID && interviewer.userID !== 0) {
      if (this.isSuperAdmin) {
        this.router.navigateByUrl(`superAdmin/freelancer-profile/${interviewer.userID}`);
      } else {
        this.router.navigateByUrl(`company/interviewer-profile/${interviewer.userID}`);
      }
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
    // Navigate to appropriate route based on context (superAdmin or company)
    if (this.isSuperAdmin) {
      this.router.navigate([ `superAdmin/view-interview/${interviewData.interviewScheduleID}` ])
    } else {
      this.router.navigate([ `company/view-interview/${interviewData.interviewScheduleID}` ])
    }
  }
  onCancelInterview(interviewData: InterviewSchedule) {
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'Failed' || interviewData?.status == 'InterviewCompleted' || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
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
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'Failed' || interviewData?.status == 'InterviewCompleted' || interviewData?.resheduleCount >= 2 || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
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
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'Failed' || interviewData?.status == 'InterviewCompleted' || interviewData.resheduleCount >= 2 || interviewData?.status == 'Rescheduled' || interviewData?.status == 'DecisionPending' || interviewData?.status == 'Shortlisted' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
      return
    }
    let manual = interviewData.isSpecialRound ? 'special' : 'manual';
    this.router.navigate([ `/company/jobs/schedule-interview-tzv02` ], {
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
      return time;
    }
    const parts = time.split(':').map(p => +p);
    if (parts.length === 3) {
      const [ h, m, s ] = parts;
      return h * 3600 + m * 60 + s;
    }
    return 0;
  }
  getHoursAndMinutes(timeSpan: string | undefined): { hours: number, minutes: number, totalMinutes: number } {
    if (!timeSpan) return { hours: 0, minutes: 0, totalMinutes: 0 };
    let days = 0, hours = 0, minutes = 0;
    if (timeSpan.includes('.')) {
      const [ daysPart, timePart ] = timeSpan.split('.');
      days = parseInt(daysPart, 10) || 0;
      const [ hh, mm ] = timePart.split(':').map(v => parseInt(v, 10) || 0);
      hours = hh;
      minutes = mm;
    } else {
      const [ hh, mm ] = timeSpan.split(':').map(v => parseInt(v, 10) || 0);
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
  onToggleSpecialRound(): void {
    this.isChecked = !this.isChecked;
    this.isSpecial = this.isChecked;
    this.filterForm.patchValue({ IsSpecialRound: this.isSpecial });
    this.fetchAllInterviews();
  }
  toggleStatus(data: any): void {
    let temp: any = this.filterForm.value.interviewStatus || [];
    const indexByName = temp.findIndex((element: any) =>
      element.toLowerCase() === data.name.toLowerCase()
    );
    const indexByValue = temp.findIndex((element: any) =>
      element.toLowerCase() === (data.value || data.name).toLowerCase()
    );
    const existingIndex = indexByName !== -1 ? indexByName : indexByValue;
    if (existingIndex === -1) {
      temp.push(data.value || data.name);
    } else {
      temp.splice(existingIndex, 1);
    }
    this.filterForm.get('interviewStatus')?.setValue([ ...temp ]);
    this.onApplyFilterClick();
  }
  getInitials(name: string): string {
    if (!name) return '';
    const nameParts = name.trim().split(' ');
    if (nameParts.length === 1) {
      return nameParts[ 0 ].charAt(0).toUpperCase();
    } else {
      return (nameParts[ 0 ].charAt(0) + nameParts[ nameParts.length - 1 ].charAt(0)).toUpperCase();
    }
  }
  getInitialsColor(data: any): string {
    const colors = [ '#F2D4D4', '#F6EFC6', '#C5EFE9', '#D4D9F2' ];
    if (data?.candidate) {
      let hash = 0;
      for (let i = 0; i < data.candidate.length; i++) {
        hash = data.candidate.charCodeAt(i) + ((hash << 5) - hash);
      }
      const index = Math.abs(hash) % colors.length;
      return colors[ index ];
    }
    const index = data?.candidateID ? data.candidateID % colors.length : 0;
    return colors[ index ];
  }
  isInterviewDatePassed(interviewData: any): boolean {
    if (!interviewData?.localDate) {
      return false;
    }
    const interviewDate = new Date(interviewData.localDate);
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    interviewDate.setHours(0, 0, 0, 0);
    return interviewDate < currentDate;
  }
  getUserUTCOffset(): number {
    if (this.userTimezone.utcOffset) {
      return this.parseUtcOffsetToMinutes(this.userTimezone.utcOffset);
    }
    return new Date().getTimezoneOffset();
  }
  private parseUtcOffsetToMinutes(utcOffset: string): number {
    if (!utcOffset) return 0;
    const match = utcOffset.match(/^([+-])(\d{2}):(\d{2})$/);
    if (!match) return 0;
    const sign = match[ 1 ] === '+' ? -1 : 1;
    const hours = parseInt(match[ 2 ], 10);
    const minutes = parseInt(match[ 3 ], 10);
    return sign * (hours * 60 + minutes);
  }
  convertUtcToUserTimezone24Hr(interviewData: any): string {
    if (!interviewData?.inteviewDate || !interviewData?.startTime) {
      return '';
    }
    try {
      const utcDate = new Date(interviewData.inteviewDate);
      const timeParts = this.parseTimeString12Hour(interviewData.startTime);
      if (!timeParts) return '';
      const utcDateTime = new Date(Date.UTC(
        utcDate.getUTCFullYear(),
        utcDate.getUTCMonth(),
        utcDate.getUTCDate(),
        timeParts.hours,
        timeParts.minutes,
        0
      ));
      if (this.userTimezone.utcOffset) {
        const match = this.userTimezone.utcOffset.match(/^([+-])(\d{2}):(\d{2})$/);
        if (match) {
          const sign = match[ 1 ] === '+' ? 1 : -1;
          const hours = parseInt(match[ 2 ], 10);
          const minutes = parseInt(match[ 3 ], 10);
          const offsetMinutes = sign * (hours * 60 + minutes);
          const localDateTime = new Date(utcDateTime.getTime() + offsetMinutes * 60 * 1000);
          const localHours = localDateTime.getUTCHours();
          const localMinutes = localDateTime.getUTCMinutes();
          return `${localHours.toString().padStart(2, '0')}:${localMinutes.toString().padStart(2, '0')}`;
        }
      }
      const localHours = utcDateTime.getHours();
      const localMinutes = utcDateTime.getMinutes();
      return `${localHours.toString().padStart(2, '0')}:${localMinutes.toString().padStart(2, '0')}`;
    } catch (error) {
      return '';
    }
  }
  shouldShowJoinNowButton(interviewData: any): boolean {
    if (!interviewData?.joinLink) {
      return false;
    }
    if (interviewData?.status !== 'InterviewScheduled' && interviewData?.status !== 'FeedbackPending') {
      return false;
    }
    try {
      const nowUTC = new Date();
      let interviewStartTimeUTC: Date;
      let interviewEndTimeUTC: Date | null = null;
      if (interviewData.interviewType === 1 && interviewData.botScheduledTime) {
        interviewStartTimeUTC = new Date(interviewData.botScheduledTime);
      } else {
        if (!interviewData.inteviewDate || !interviewData.startTime) {
          return false;
        }
        const baseDate = new Date(interviewData.inteviewDate);
        const startTime = this.parseTimeString12Hour(interviewData.startTime);
        if (startTime === null) {
          return false;
        }
        interviewStartTimeUTC = new Date(Date.UTC(
          baseDate.getUTCFullYear(),
          baseDate.getUTCMonth(),
          baseDate.getUTCDate(),
          startTime.hours,
          startTime.minutes,
          0
        ));
        if (interviewData.endTime) {
          const endTime = this.parseTimeString12Hour(interviewData.endTime);
          if (endTime !== null) {
            interviewEndTimeUTC = new Date(Date.UTC(
              baseDate.getUTCFullYear(),
              baseDate.getUTCMonth(),
              baseDate.getUTCDate(),
              endTime.hours,
              endTime.minutes,
              0
            ));
          }
        }
      }
      const bufferTimeMinutes = 15;
      const showButtonTimeUTC = new Date(interviewStartTimeUTC.getTime() - (bufferTimeMinutes * 60 * 1000));
      let hideButtonTimeUTC: Date;
      if (interviewData.interviewType === 1) {
        hideButtonTimeUTC = new Date(interviewStartTimeUTC.getTime() + (24 * 60 * 60 * 1000));
      } else if (interviewEndTimeUTC) {
        hideButtonTimeUTC = new Date(interviewEndTimeUTC.getTime() + (30 * 60 * 1000));
      } else {
        hideButtonTimeUTC = new Date(interviewStartTimeUTC.getTime() + (90 * 60 * 1000));
      }
      const shouldShow = nowUTC >= showButtonTimeUTC && nowUTC <= hideButtonTimeUTC;
      return shouldShow;
    } catch (error) {
      return false;
    }
  }
  private parseTimeString12Hour(timeStr: string): { hours: number; minutes: number } | null {
    if (!timeStr) return null;
    const time = timeStr.trim().toUpperCase();
    const ampmMatch = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (ampmMatch) {
      let hours = parseInt(ampmMatch[ 1 ]);
      const minutes = parseInt(ampmMatch[ 2 ]);
      const ampm = ampmMatch[ 3 ];
      if (ampm === 'PM' && hours !== 12) {
        hours += 12;
      } else if (ampm === 'AM' && hours === 12) {
        hours = 0;
      }
      return { hours, minutes };
    }
    return null;
  }
  getFormattedUTCOffset(): string {
    const offset = this.getUserUTCOffset();
    const hours = Math.floor(Math.abs(offset) / 60);
    const minutes = Math.abs(offset) % 60;
    const sign = offset <= 0 ? '+' : '-';
    return `UTC${sign}${hours}:${minutes.toString().padStart(2, '0')}`;
  }
  private applyGlobalSorting(allInterviews: any[]): void {
    const sortByValue = this.filterForm.get('sortBy')?.value;
    // sortByValue: false = descending, true = ascending
    const isAscending = sortByValue === true;
    
    allInterviews.sort((a: any, b: any) => {
      const dateA = this.getPrimaryDate(a);
      const dateB = this.getPrimaryDate(b);
      const dateComparison = this.compareDates(dateA, dateB);
      if (dateComparison !== 0) {
        // Negate for descending, keep as-is for ascending
        const result = isAscending ? dateComparison : -dateComparison;
        return result;
      }   
      const timeA = this.getTimeForSorting(a);
      const timeB = this.getTimeForSorting(b);
      const timeComparison = this.compareTimes(timeA, timeB);     
      if (timeComparison !== 0) {
        // Negate for descending, keep as-is for ascending
        const result = isAscending ? timeComparison : -timeComparison;
        return result;
      }    
      const typeComparison = this.compareInterviewTypes(a, b);
      return typeComparison;
    });
  }
  private getPrimaryDate(interview: any): Date | null {
    let primaryDate: Date | null = null;
    if (interview.interviewType === 1 && interview.botScheduledTime) {
      primaryDate = new Date(interview.botScheduledTime);
      primaryDate.setHours(0, 0, 0, 0);
    } else if (interview.inteviewDate) {
      primaryDate = new Date(interview.inteviewDate);
    } else if (interview.localDate) {
      primaryDate = new Date(interview.localDate);
    }
    return primaryDate;
  }
  private getTimeForSorting(interview: any): string | null {
    let timeValue: string | null = null;
    if (interview.interviewType === 1) {
      if (interview.botScheduledTime) {
        const botDateTime = new Date(interview.botScheduledTime);
        const hours = botDateTime.getHours();
        const minutes = botDateTime.getMinutes();
        const displayHours = hours.toString().padStart(2, '0');
        const displayMinutes = minutes.toString().padStart(2, '0');
        timeValue = `${displayHours}:${displayMinutes}`;
      }
    } else {
      timeValue = interview.localTime || interview.startTime || null;
    }
    return timeValue;
  }
  private compareDates(dateA: Date | null, dateB: Date | null): number {
    if (!dateA && !dateB) return 0;
    if (!dateA) return -1;
    if (!dateB) return 1;
    return dateA.getTime() - dateB.getTime();
  }
  private compareTimes(timeA: string | null, timeB: string | null): number {
    if (!timeA && !timeB) return 0;
    if (!timeA) return -1;
    if (!timeB) return 1;
    const timeValueA = this.parseTimeString(timeA);
    const timeValueB = this.parseTimeString(timeB);
    const result = timeValueA - timeValueB;
    return result;
  }
  private parseTimeString(timeStr: string): number {
    if (!timeStr) return 0;
    const time = timeStr.trim().toUpperCase();
    const ampmMatch = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (ampmMatch) {
      let hours = parseInt(ampmMatch[ 1 ]);
      const minutes = parseInt(ampmMatch[ 2 ]);
      const ampm = ampmMatch[ 3 ];
      if (ampm === 'PM' && hours !== 12) {
        hours += 12;
      } else if (ampm === 'AM' && hours === 12) {
        hours = 0;
      }
      const result = hours * 60 + minutes;
      return result;
    }
    const timeMatch = time.match(/^(\d{1,2}):(\d{2})$/);
    if (timeMatch) {
      const hours = parseInt(timeMatch[ 1 ]);
      const minutes = parseInt(timeMatch[ 2 ]);
      const result = hours * 60 + minutes;
      return result;
    }
    return 0;
  }
  private compareInterviewTypes(a: any, b: any): number {
    const aIsBot = a.interviewType === 1;
    const bIsBot = b.interviewType === 1;
    if (aIsBot && !bIsBot) {
      return 1;
    }
    if (!aIsBot && bIsBot) {
      return -1;
    }
    return 0;
  }
  isCurrentUserInInterviewerDetails(interviewerDetails: any[] | undefined): boolean {
    if (!interviewerDetails || !Array.isArray(interviewerDetails) || !this.loginData?.userID) {
      return false;
    }
    return interviewerDetails.some(interviewer => interviewer.userID === this.loginData.userID);
  }
  ngOnDestroy(): void {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    if (this.countFetchSubscription) {
      this.countFetchSubscription.unsubscribe();
    }
    this.countFetchSubject.complete();
  }
  completedStatuses = [
    'InterviewCompleted',
    'Selected',
    'Rejected',
    'Failed',
    'Shortlisted',
  ];
  isInterviewCompleted(status: string | null | undefined): boolean {
    return status ? this.completedStatuses.includes(status) : false;
  }
  fetchBotInterviewPercentage(interviewData: any): void {
    if (interviewData.interviewType === 1 &&
      this.isInterviewCompleted(interviewData.status) &&
      !this.botInterviewData[ interviewData.interviewScheduleID ]) {
      this.companySerice.getbotinterviewdetails(interviewData.interviewScheduleID).subscribe({
        next: (res: any) => {
          if (res.success && res.data && res.data.percentage !== undefined) {
            this.botInterviewData[ interviewData.interviewScheduleID ] = {
              percentage: res.data.percentage,
              overallStatus: res.data.overallStatus || 'N/A'
            };
            this.cdr.detectChanges();
          }
        },
        error: (err: any) => {
        }
      });
    }
  }
  getBotInterviewPercentage(interviewData: any): number | null {
    const percentage = this.botInterviewData[ interviewData.interviewScheduleID ]?.percentage;
    return percentage !== undefined && percentage !== null ? percentage : null;
  }
  getBotInterviewOverallStatus(interviewData: any): string | null {
    return this.botInterviewData[ interviewData.interviewScheduleID ]?.overallStatus || null;
  }
  getPercentageColor(percentage: number | null): string {
    if (percentage === null || percentage === undefined) {
      return '#22BD52';
    }
    if (percentage >= 0 && percentage < 40) {
      return '#FF0000';
    } else if (percentage >= 40 && percentage < 70) {
      return '#EDCA05';
    } else if (percentage >= 70 && percentage <= 100) {
      return '#52ABD7';
    }
    return '#22BD52';
  }
  public refreshInterviews(): void {
    this.resetPaginationState();
    this.fetchAllInterviews();
  }
  public clearAllFilters(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("job-interviews-filter");
    }
    this.buildForm();
    this.resetPaginationState();
    this.fetchAllInterviews();
  }
  onInterviewTabClick(tab: string): void {
    // Clear date filters when switching to Interview History tab initially
    if (tab === 'history' && this.previousTab !== 'history') {
      this.filterForm.patchValue({
        minDate: null,
        maxDate: null
      });
      this.selectDate = '';
    }
    this.previousTab = this.activeTab;
    this.activeTab = tab;
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.fetchAllInterviews();
  }
  getTabCount(tab: string): number {
    if (this.showSubTabs && this.currentSearchTerm) {
      return this.searchResultCounts[ tab ] || 0;
    }
    return this.allInterviewTabCounts[ tab ] || 0;
  }
  getSearchResultSummary(): string {
    if (!this.showSubTabs || !this.currentSearchTerm || this.searchResultCounts[ 'total' ] === 0) {
      return '';
    }
    const total = this.searchResultCounts[ 'total' ];
    const resultText = total === 1 ? 'result' : 'results';
    return `(${total} Search ${resultText} for ${this.currentSearchTerm})`;
  }
  private initializeCountFetching(): void {
    if (!this.showSubTabs) {
      return;
    }
    this.countFetchSubscription = this.countFetchSubject.pipe(
      debounceTime(500)
    ).subscribe(() => {
      this.fetchTabCountsOptimized();
    });
  }
  private fetchTabCountsOnLoad(): void {
    if (!this.showSubTabs || this.isFetchingCounts) {
      return;
    }
    // For superAdmin, allow null companyID; for others, require companyID
    if (!this.filterForm || (!this.isSuperAdmin && !this.filterForm.value.companyID)) {
      setTimeout(() => this.fetchTabCountsOnLoad(), 100);
      return;
    }
    this.isFetchingCounts = true;
    const basePayload: any = {
      searchParameter: this.filterForm.value.searchParameter || '',
      pageOffSet: 1,
      pageSize: 10,
      jobPostID: this.filterForm.value.jobPostID || null,
      sortBy: false,
      bulkAction: 'Reschedule',
      candidateId: this.filterForm.value.candidateId || null,
      companyID: this.isSuperAdmin ? (this.selectedCompanyID || null) : this.filterForm.value.companyID,
      interviewRound: this.filterForm.value.interviewRound || [],
      interviewStatus: this.filterForm.value.interviewStatus || [],
      interviewType: this.filterForm.value.interviewType || [],
      isJobSeekerProfileTab: this.filterForm.value.isJobSeekerProfileTab || false,
      isNoAccess: this.filterForm.value.isNoAccess || false,
      IsSpecialRound: this.filterForm.value.IsSpecialRound || false,
      userID: this.filterForm.value.userID
    };
    Object.keys(basePayload).forEach((key: string) => {
      const value = basePayload[key];
      if (value === null || value === undefined || 
          (Array.isArray(value) && value.length === 0)) {
        // For superAdmin, keep companyID as null to fetch all companies
        if (key === 'companyID' && this.isSuperAdmin && value === null) {
          // Keep it null, don't delete
        } else {
          delete basePayload[key];
        }
      }
    });
    
    // For superAdmin, remove companyID from payload if null to fetch all companies
    if (this.isSuperAdmin && basePayload.companyID === null) {
      delete basePayload.companyID;
    }
    const todayPayload = {
      ...basePayload,
      minDate: this.getTodayStartDate(),
      maxDate: this.getTodayEndDate()
    };
    const scheduledPayload = {
      ...basePayload,
      minDate: this.getTomorrowStartDate(),
      maxDate: null
    };
    const historyPayload = {
      ...basePayload,
      minDate: null,
      maxDate: this.getYesterdayEndDate()
    };
    const countPromises = [
      this.fetchCountForTabSimple('today', todayPayload),
      this.fetchCountForTabSimple('scheduled', scheduledPayload),
      this.fetchCountForTabSimple('history', historyPayload)
    ];
    Promise.all(countPromises).then(([ todayCount, scheduledCount, historyCount ]) => {
      this.allInterviewTabCounts = {
        today: todayCount,
        scheduled: scheduledCount,
        history: historyCount
      };
      this.updateSearchResultCounts();
      this.isFetchingCounts = false;
      this.cdr.detectChanges();
    }).catch((err) => {
      console.error('Error fetching tab counts on load:', err);
      this.isFetchingCounts = false;
    });
  }
  private fetchCountForTabSimple(tab: string, payload: any): Promise<number> {
    return new Promise((resolve, reject) => {
      const cleanPayload: any = { ...payload };
      Object.keys(cleanPayload).forEach((key: string) => {
        if (cleanPayload[key] === undefined) {
          delete cleanPayload[key];
        }
      });
      this.service.getinterviewsforcompany(cleanPayload).subscribe({
        next: (data: any) => {
          const count = data.data?.totalRecords || 0;
          resolve(count);
        },
        error: reject
      });
    });
  }
  triggerCountFetch(): void {
    if (this.showSubTabs && !this.isFetchingCounts) {
      this.countFetchSubject.next();
    }
  }
  private fetchTabCountsOptimized(): void {
    if (!this.showSubTabs || this.isFetchingCounts) {
      return;
    }
    const cacheKey = this.getCountCacheKey();
    const cached = this.cachedCounts[ cacheKey ];
    const now = Date.now();
    if (cached && (now - cached.timestamp) < this.COUNT_CACHE_TTL) {
      this.allInterviewTabCounts = { ...cached.counts };
      this.updateSearchResultCounts();
      return;
    }
    this.isFetchingCounts = true;
    const searchTerm = this.filterForm.value.searchParameter?.trim() || '';
    const basePayload = {
      companyID: this.isSuperAdmin ? (this.selectedCompanyID || null) : this.filterForm.value.companyID,
      userID: this.filterForm.value.userID,
      jobPostID: this.filterForm.value.jobPostID || null,
      isJobSeekerProfileTab: this.filterForm.value.isJobSeekerProfileTab || false,
      candidateId: this.filterForm.value.candidateId || null,
      IsSpecialRound: this.filterForm.value.IsSpecialRound || false,
      isNoAccess: this.filterForm.value.isNoAccess || false,
      interviewStatus: [],
      interviewRound: this.filterForm.value.interviewRound || [],
      interviewType: this.filterForm.value.interviewType || [],
      minDate: null,
      maxDate: null,
      pageSize: 1,
      pageOffSet: 1,
      sortBy: false,
      searchParameter: searchTerm || undefined
    };
    Object.keys(basePayload).forEach((key: string) => {
      const value = (basePayload as any)[ key ];
      if (value === undefined || value === null ||
        (Array.isArray(value) && value.length === 0)) {
        // For superAdmin, keep companyID as null to fetch all companies
        if (key === 'companyID' && this.isSuperAdmin && value === null) {
          // Keep it null, don't delete
        } else {
          delete (basePayload as any)[ key ];
        }
      }
    });
    
    // For superAdmin, remove companyID from payload if null to fetch all companies
    if (this.isSuperAdmin && basePayload.companyID === null) {
      delete basePayload.companyID;
    }
    const scheduledStatuses = [ 'InterviewScheduled', 'Pending', 'Rescheduled', 'SpecialInterviewScheduled', 'LinkResent', 'RescheduleTriggered' ];
    const countPromises = [
      this.fetchCountForTab('today', { ...basePayload, minDate: this.getTodayStartDate(), maxDate: this.getTodayEndDate() }),
      this.fetchCountForTab('scheduled', { ...basePayload, interviewStatus: scheduledStatuses }),
      this.fetchCountForTab('history', {
        ...basePayload,
        minDate: null,
        maxDate: this.getYesterdayEndDate(),
        excludeStatuses: scheduledStatuses,
        excludeToday: true
      })
    ];
    Promise.all(countPromises).then(([ todayCount, scheduledCount, historyCount ]) => {
      this.allInterviewTabCounts = {
        today: todayCount,
        scheduled: scheduledCount,
        history: historyCount
      };
      this.cachedCounts[ cacheKey ] = {
        counts: { ...this.allInterviewTabCounts },
        timestamp: Date.now()
      };
      this.updateSearchResultCounts();
      this.isFetchingCounts = false;
    }).catch((err) => {
      console.error('Error fetching tab counts:', err);
      this.isFetchingCounts = false;
    });
  }
  private fetchCountForTab(tab: string, payload: any): Promise<number> {
    return new Promise((resolve, reject) => {
      const countPayload = { ...payload };
      const excludeStatuses = countPayload.excludeStatuses;
      const excludeToday = countPayload.excludeToday;
      delete countPayload.excludeStatuses;
      delete countPayload.excludeToday;
      const needsStatusExclusion = excludeStatuses && excludeStatuses.length > 0;
      const needsTodayExclusion = excludeToday === true;
      const searchTerm = this.filterForm.value.searchParameter?.trim() || '';
      const needsSearchFiltering = searchTerm && searchTerm.length > 0;
      const needsClientSideFiltering = needsStatusExclusion || needsTodayExclusion || needsSearchFiltering;
      if (needsClientSideFiltering) {
        const filterPayload = { ...countPayload, pageSize: 1000, pageOffSet: 1 };
        this.service.getinterviewsforcompany(filterPayload).subscribe({
          next: (data: any) => {
            let interviews = data.data?.interviewSearchData || [];
            if (needsStatusExclusion) {
              interviews = interviews.filter((interview: any) =>
                !excludeStatuses.includes(interview.status)
              );
            }
            if (needsTodayExclusion) {
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const tomorrow = new Date(today);
              tomorrow.setDate(tomorrow.getDate() + 1);
              interviews = interviews.filter((interview: any) => {
                let interviewDate: Date | null = null;
                if (interview.interviewType === 1 && interview.botScheduledTime) {
                  interviewDate = new Date(interview.botScheduledTime);
                } else if (interview.inteviewDate) {
                  interviewDate = new Date(interview.inteviewDate);
                } else if (interview.localDate) {
                  interviewDate = new Date(interview.localDate);
                }
                if (!interviewDate) return true;
                interviewDate.setHours(0, 0, 0, 0);
                return !(interviewDate >= today && interviewDate < tomorrow);
              });
            }
            if (needsSearchFiltering) {
              const searchTermLower = searchTerm.toLowerCase();
              interviews = interviews.filter((interview: any) => {
                const candidateMatch = interview.candidate?.toLowerCase().includes(searchTermLower);
                const interviewerMatch = interview.interviewerDetails?.some((interviewer: any) =>
                  interviewer.name?.toLowerCase().includes(searchTermLower)
                );
                return candidateMatch || interviewerMatch;
              });
            }
            resolve(interviews.length);
          },
          error: reject
        });
      } else {
        this.service.getinterviewsforcompany(countPayload).subscribe({
          next: (data: any) => {
            const count = data.data?.totalRecords || 0;
            resolve(count);
          },
          error: reject
        });
      }
    });
  }
  private getCountCacheKey(): string {
    const relevantFilters = {
      companyID: this.filterForm.value.companyID,
      jobPostID: this.filterForm.value.jobPostID,
      candidateId: this.filterForm.value.candidateId,
      IsSpecialRound: this.filterForm.value.IsSpecialRound,
      interviewRound: JSON.stringify((this.filterForm.value.interviewRound || []).sort()),
      interviewType: JSON.stringify((this.filterForm.value.interviewType || []).sort()),
      searchParameter: this.filterForm.value.searchParameter?.trim() || ''
    };
    return JSON.stringify(relevantFilters);
  }
  private getTodayStartDate(): Date {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }
  private getTodayEndDate(): Date {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return today;
  }
  private getTomorrowStartDate(): Date {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }
  private getYesterdayEndDate(): Date {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(23, 59, 59, 999);
    return yesterday;
  }
  private updateSearchResultCounts(): void {
    const searchTerm = this.filterForm.value.searchParameter?.trim() || '';
    if (searchTerm) {
      this.currentSearchTerm = searchTerm;
      const total = (this.allInterviewTabCounts[ 'today' ] || 0) +
        (this.allInterviewTabCounts[ 'scheduled' ] || 0) +
        (this.allInterviewTabCounts[ 'history' ] || 0);
      this.searchResultCounts = {
        today: this.allInterviewTabCounts[ 'today' ] || 0,
        scheduled: this.allInterviewTabCounts[ 'scheduled' ] || 0,
        history: this.allInterviewTabCounts[ 'history' ] || 0,
        total: total
      };
    } else {
      this.currentSearchTerm = '';
      this.searchResultCounts = {
        today: 0,
        scheduled: 0,
        history: 0,
        total: 0
      };
    }
  }
  getAllTabCounts(): void {
    this.triggerCountFetch();
  }
  private getTodayInterviewsCount(interviews: any[]): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return interviews.filter(interview => {
      let interviewDate: Date | null = null;
      if (interview.interviewType === 1 && interview.botScheduledTime) {
        interviewDate = new Date(interview.botScheduledTime);
      } else if (interview.inteviewDate) {
        interviewDate = new Date(interview.inteviewDate);
      } else if (interview.localDate) {
        interviewDate = new Date(interview.localDate);
      }
      if (!interviewDate) return false;
      interviewDate.setHours(0, 0, 0, 0);
      return interviewDate >= today && interviewDate < tomorrow;
    }).length;
  }
  private getScheduledInterviewsCount(interviews: any[]): number {
    const scheduledStatuses = [
      'InterviewScheduled',
      'Pending',
      'Rescheduled',
      'SpecialInterviewScheduled',
      'LinkResent',
      'RescheduleTriggered'
    ];
    return interviews.filter(interview => {
      return scheduledStatuses.includes(interview.status);
    }).length;
  }
  private getHistoryInterviewsCount(interviews: any[]): number {
    const scheduledStatuses = [
      'InterviewScheduled',
      'Pending',
      'Rescheduled',
      'SpecialInterviewScheduled',
      'LinkResent',
      'RescheduleTriggered'
    ];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return interviews.filter(interview => {
      if (scheduledStatuses.includes(interview.status)) {
        return false;
      }
      let interviewDate: Date | null = null;
      if (interview.interviewType === 1 && interview.botScheduledTime) {
        interviewDate = new Date(interview.botScheduledTime);
      } else if (interview.inteviewDate) {
        interviewDate = new Date(interview.inteviewDate);
      } else if (interview.localDate) {
        interviewDate = new Date(interview.localDate);
      }
      if (interviewDate) {
        interviewDate.setHours(0, 0, 0, 0);
        if (interviewDate >= today && interviewDate < tomorrow) {
          return false;
        }
      }
      return true;
    }).length;
  }
  private applyTabBasedFiltering(): void {
    if (this.activeTab !== 'history') {
      this.filterForm.patchValue({ interviewStatus: [] });
    }
    // Get current date filter values before applying tab-based filtering
    const currentMinDate = this.filterForm.get('minDate')?.value;
    const currentMaxDate = this.filterForm.get('maxDate')?.value;
    const hasUserDateFilter = currentMinDate || currentMaxDate;
    if (this.activeTab === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      this.filterForm.patchValue({
        minDate: today,
        maxDate: new Date(tomorrow.getTime() - 1)
      }, { emitEvent: false });
    } else if (this.activeTab === 'scheduled') {
      // Only apply default scheduled filter if user hasn't manually set a date range
      if (!hasUserDateFilter) {
        const today = new Date();
        const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const startOfTomorrow = new Date(startOfToday);
        startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
        this.filterForm.patchValue({
          minDate: startOfTomorrow,
          maxDate: null
        }, { emitEvent: false });
      }
    } else if (this.activeTab === 'history') {
      if (!hasUserDateFilter) {
        const today = new Date();
        const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        this.filterForm.patchValue({
          minDate: null,
          maxDate: new Date(startOfToday.getTime() - 1)
        }, { emitEvent: false });
      }
    }
  }
  private filterInterviewsByTab(interviews: any[]): any[] {
    switch (this.activeTab) {
      case 'today':
        return this.filterTodayInterviews(interviews);
      case 'scheduled':
        return this.filterScheduledInterviews(interviews);
      case 'history':
      default:
        return this.filterHistoryInterviews(interviews);
    }
  }
  private filterTodayInterviews(interviews: any[]): any[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const filtered = interviews.filter(interview => {
      let interviewDate: Date | null = null;
      if (interview.interviewType === 1 && interview.botScheduledTime) {
        interviewDate = new Date(interview.botScheduledTime);
      } else if (interview.inteviewDate) {
        interviewDate = new Date(interview.inteviewDate);
      } else if (interview.localDate) {
        interviewDate = new Date(interview.localDate);
      }
      if (!interviewDate) return false;
      interviewDate.setHours(0, 0, 0, 0);
      return interviewDate >= today && interviewDate < tomorrow;
    });
    return filtered;
  }
  private filterScheduledInterviews(interviews: any[]): any[] {
    const scheduledStatuses = [
      'InterviewScheduled',
      'Pending',
      'Rescheduled',
      'SpecialInterviewScheduled',
      'LinkResent',
      'RescheduleTriggered'
    ];
    return interviews.filter(interview => {
      return scheduledStatuses.includes(interview.status);
    });
  }
  formatActualStartTime(actualStartTime: string | undefined): string {
    if (!actualStartTime) {
      return 'N/A';
    }
    try {
      const date = new Date(actualStartTime);
      if (isNaN(date.getTime())) {
        return 'N/A';
      }
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      return `${hours}:${minutes}`;
    } catch (error) {
      return 'N/A';
    }
  }
  formatActualEndTime(actualEndTime: string | undefined): string {
    if (!actualEndTime) {
      return 'N/A';
    }
    try {
      const date = new Date(actualEndTime);
      if (isNaN(date.getTime())) {
        return 'N/A';
      }
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      return `${hours}:${minutes}`;
    } catch (error) {
      return 'N/A';
    }
  }
  private filterHistoryInterviews(interviews: any[]): any[] {
    const scheduledStatuses = [
      'InterviewScheduled',
      'Pending',
      'Rescheduled',
      'SpecialInterviewScheduled',
      'LinkResent',
      'RescheduleTriggered'
    ];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return interviews.filter(interview => {
      if (scheduledStatuses.includes(interview.status)) {
        return false;
      }
      let interviewDate: Date | null = null;
      if (interview.interviewType === 1 && interview.botScheduledTime) {
        interviewDate = new Date(interview.botScheduledTime);
      } else if (interview.inteviewDate) {
        interviewDate = new Date(interview.inteviewDate);
      } else if (interview.localDate) {
        interviewDate = new Date(interview.localDate);
      }
      if (interviewDate) {
        interviewDate.setHours(0, 0, 0, 0);
        if (interviewDate >= today && interviewDate < tomorrow) {
          return false;
        }
      }
      return true;
    });
  }
  
  // SuperAdmin specific methods
  fetchCompanyList(): void {
    if (!this.isSuperAdmin) {
      return;
    }
    this.loader.showLoading();
    const payload = {
      searchParameter: '',
      startDate: '',
      endDate: '',
      status: [],
      planType: [],
      sortByNew: true,
      pageOffSet: 1,
      pageSize: 10000 // Get all companies
    };
    
    this.superAdminService.getSuperAdminProfile(payload).subscribe({
      next: (response: any) => {
        this.loader.hideLoading();
        if (response.success && response.data && response.data.companyProfiles) {
          this.companyList = response.data.companyProfiles.map((company: any) => ({
            companyID: company.companyID,
            companyName: company.companyName || 'Unknown Company'
          }));
          // Add "All Companies" option at the beginning
          this.companyList.unshift({ companyID: null, companyName: 'All Companies' });
          this.cdr.detectChanges(); // Force change detection to update UI
        } else {
          this.companyList = [{ companyID: null, companyName: 'All Companies' }];
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        this.loader.hideLoading();
        this.companyList = [{ companyID: null, companyName: 'All Companies' }];
        console.error('Error fetching company list:', err);
        this.cdr.detectChanges();
      }
    });
  }
  
  onCompanyFilterChange(selectedCompany: any): void {
    if (!this.isSuperAdmin) {
      return;
    }
    if (selectedCompany && selectedCompany.companyID !== undefined) {
      this.selectedCompanyID = selectedCompany.companyID;
      this.filterForm.patchValue({ companyID: selectedCompany.companyID });
      this.filterForm.patchValue({ pageOffSet: 1 });
      this.fetchAllInterviews();
      if (this.showSubTabs) {
        setTimeout(() => this.triggerCountFetch(), 100);
      }
    }
  }
  
  getCompanyFilterValue(): any {
    if (!this.isSuperAdmin) {
      return null;
    }
    if (this.selectedCompanyID === null) {
      return { companyID: null, companyName: 'All Companies' };
    }
    return this.companyList.find(c => c.companyID === this.selectedCompanyID) || 
           { companyID: this.selectedCompanyID, companyName: 'Selected Company' };
  }
}