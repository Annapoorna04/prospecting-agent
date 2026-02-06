import { isPlatformBrowser } from "@angular/common";
import { Component, OnInit, Input, ViewChild, Inject, PLATFORM_ID, OnChanges, SimpleChanges, ChangeDetectorRef } from "@angular/core";
import { FormGroup, FormBuilder } from "@angular/forms";
import { Store } from "@ngrx/store";
import { Panel } from "primeng/panel";
import { environment } from "../../../../environments/environment";
import { IAppState } from "../../../core/store/core.state";
import { selectMasterData } from "../../../core/store/master-data/master-data.selectors";
import { getDefaultMasterData } from "../../../core/store/master-data/master-data.state";
import { IMasterData } from "../../../shared/models/master-data.model";
import { LoadingSpinnerService } from "../../../shared/services/loading-spinner.service";
import { ActivatedRoute, NavigationStart, Router } from "@angular/router";
import { PostJobService } from "../../company/job-post/post-job.service";
import { InterviewSchedule } from "../../company/models/company.model";
import { ConfirmationService, MessageService } from "primeng/api";
import { CandidateService } from "../candidate.service";
import { UserService } from "../../../shared/services/user.service";
import { AvailabilityService } from "../../../shared/components/weekly-hours/weekly-hour.service";
import { CommonService } from "../../../shared/services/common.service";
import { Subscription } from "rxjs";
import { CompanyService } from "../../company/services/company.service";
@Component({
  selector: 'hb-interviews-jobseeker',
  templateUrl: './interviews.component.html',
  styleUrl: './interviews.component.scss',
})
export class JobSeekerInterviewsComponent implements OnInit, OnChanges {
  @Input() jobPostID!: any;
  @Input() companyID!: any;
  @Input() userID!: any;
  @Input() fromInnerTab = false
  @Input() isSpecial = false
  @Input() dateFilter = ''
  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  interviewList: any = []
  paginationArray: any[] = []
  cachedProfilePhotoUrl: string | null = null
  isProfilePhotoLoading: boolean = false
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
  sortBy: any = 10
  sortByList = [
    { name: 'Ascending by date', value: true },
    { name: 'Descending by date', value: false },
  ]
  bulkActionList = [
    { name: 'Cancel', value: 'Cancel' },
    { name: 'Schedule/Reschedule', value: 'Reschedule' },
  ]
  jobStatus = [
    { name: 'Applied', value: 'Applied' },
    { name: 'Onhold', value: 'ONHOLD' },
    { name: 'Reject', value: 'REJECTED' },
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'Not Shortlisted', value: 'NOTSHORTLISTED' },
  ]
  selectedStatus: any
  checkboxValue: any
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
    { name: 'FinalReview', value: 'FinalReview' },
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
      case 'FinalReview':
        return 'Final Review';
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
    { name: 'On Hold', value: 'OnHold' },
    { name: 'Final Review', value: 'FinalReview' },
    { name: 'No Show', value: 'NoShow' },
  ]
  interviewTypesListMaster: any = []
  interviewTypesList: any = []
  interviewTypesFilteresList: any = []
  interviewRoundList: any = []
  interviewRoundListMaster: any = []
  interviewStatusList: any = []
  interviewStatusListMaster: any = []
  skillsFilterList: any = []
  skillsFilterListMaster: any = []
  totalRecords: number = 0;
  filterForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
  ];
  selectDate: string = '';
  currentDate: Date = new Date();
  slotSelectionPopup: boolean = false;
  slotData: any;
  interviewData: any;
  typesTemp: any
  statusTemp: any
  roundTemp: any
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  loginData: any
  public routerSubscription: Subscription | undefined;
  showReasonForCancelPopup: boolean = false;
  userUtcOffset: string = '+00:00'; // Default to UTC
  reasonForCancel: string = '';
  isInvalidCancelReason: boolean = true;
  constructor(private loader: LoadingSpinnerService,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private store: Store<IAppState>,
    private confirmationService: ConfirmationService,
    private candidateService: CandidateService,
    private userService: UserService,
    private toastService: MessageService,
    private availabilityService: AvailabilityService,
    private commonService: CommonService,
    private activatedRoute: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private companyService: CompanyService,
  ) {
  }
  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
        this.fromInnerTab = true
        this.userID = this.loginData.user.userID
      }
    }
    // Fetch user's UTC offset from API
    this.fetchUserUtcOffset();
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
        temp.display = false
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
    this.buildForm()
    if (isPlatformBrowser(this.platformId)) {
      const filterForm = localStorage.getItem("interviews-filter");
      if (filterForm) {
        this.filterForm.setValue(JSON.parse(filterForm))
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
        this.isChecked = this.filterForm.value.IsSpecialRound || false;
      }
    }
    this.applyDateFilter();
    this.activatedRoute.queryParams.subscribe((params: any) => {
      if (params.from || params.to) {
        this.filterForm.patchValue({
          minDate: new Date(params.from),
          maxDate: new Date(params.to),
        })
      }
      if (params?.status == 'scheduled') {
        this.filterForm.patchValue({
          interviewStatus: [ 'pending', 'interviewscheduled' ]
        })
      }
    });
    this.fetchAllInterviews()
    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes[ 'dateFilter' ] && !changes[ 'dateFilter' ].firstChange) {
      this.applyDateFilter();
      this.fetchAllInterviews();
    }
  }
  onChangeDate() {
    this.selectDate = '';
  }
  onChangeSelectDate(event: any) {
    const today = this.getTodayInApiTimezone();
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const endOfToday = new Date(tomorrow.getTime() - 1);
    endOfToday.setUTCHours(23, 59, 59, 999);
    
    if (event.value === 'Last 7 days') {
      const minDate = new Date(today);
      minDate.setUTCDate(minDate.getUTCDate() - 7);
      this.filterForm.patchValue({ minDate: minDate, maxDate: endOfToday });
    } else if (event.value === 'Last 30 days') {
      const minDate = new Date(today);
      minDate.setUTCDate(minDate.getUTCDate() - 30);
      this.filterForm.patchValue({ minDate: minDate, maxDate: endOfToday });
    } else if (event.value === 'Last 3 months') {
      const minDate = new Date(today);
      minDate.setUTCMonth(minDate.getUTCMonth() - 3);
      this.filterForm.patchValue({ minDate: minDate, maxDate: endOfToday });
    } else if (event.value === 'Last 6 months') {
      const minDate = new Date(today);
      minDate.setUTCMonth(minDate.getUTCMonth() - 6);
      this.filterForm.patchValue({ minDate: minDate, maxDate: endOfToday });
    } else if (event.value === 'Last 12 months') {
      const minDate = new Date(today);
      minDate.setUTCFullYear(minDate.getUTCFullYear() - 1);
      this.filterForm.patchValue({ minDate: minDate, maxDate: endOfToday });
    }
  }
  generateArray() {
    let array = [];
    for (let i = 0; i <= 10; i++) {
      array.push({ interviewRound: i });
    }
    return array;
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
  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [ '' ],
      pageOffSet: [ 1 ],
      pageSize: [ 10 ],
      jobPostID: [ Number(this.jobPostID) ],
      sortBy: [ false ],
      bulkAction: [ 'Reschedule' ],
      interviewType: [ [] ],
      interviewStatus: [ [] ],
      interviewRound: [ [] ],
      minDate: [],
      maxDate: [],
      companyID: [ Number(this.companyID) ],
      userID: [ Number(this.userID) ],
      IsSpecialRound: [ false ]
    })
    this.sortByControl = this.fb.control(false);
    this.isChecked = this.filterForm.value.IsSpecialRound;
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
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.filterForm.get('searchParameter')?.setValue(this.filterForm.get('searchParameter')?.value.trim());
    this.filterForm.get('bulkAction')?.setValue('')
    this.fetchAllInterviews()
  }
  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviews()
  }
  convertToUtc(data: any) {
    try {
      let temp = this.availabilityService.convertToTargetTimeZoneInterviews(data)
      return { time: temp?.time, date: temp?.date }
    } catch (e) {
      return { time: data.time, date: data?.date }
    }
  }
  onClearFilterClick() {
    this.selectDate = 'Last 12 months';
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.typesTemp = ''
    this.statusTemp = ''
    this.roundTemp = ''
    this.searchType('')
    this.searchRound('')
    this.searchStatus('')
    this.fetchAllInterviews()
  }
  applyDateFilter() {
    if (!this.dateFilter) return;
    
    const today = this.getTodayInApiTimezone();
    const tomorrow = new Date(Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() + 1,
      0, 0, 0, 0
    ));
    const endOfToday = new Date(tomorrow.getTime() - 1);
    endOfToday.setUTCHours(23, 59, 59, 999);
    
    switch (this.dateFilter) {
      case 'today':
        this.filterForm.patchValue({
          minDate: today,
          maxDate: endOfToday
        });
        break;
      case 'scheduled':
        this.filterForm.patchValue({
          minDate: tomorrow,
          maxDate: null
        });
        break;
      case 'history':
        const yesterdayEnd = new Date(today.getTime() - 1);
        this.filterForm.patchValue({
          minDate: null,
          maxDate: yesterdayEnd
        });
        break;
    }
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("interviews-filter");
    }
  }
  onBulkAction() {
    this.filterForm.get('interviewStatus')?.setValue([ this.filterForm.get('bulkAction')?.value?.toLowerCase() ]);
    this.fetchAllInterviews();
  }
  fetchAllInterviews() {
    this.loader.showLoading()
    this.filterForm.value.IsSpecialRound = this.filterForm.value.IsSpecialRound || false
    
    // Convert dates to ISO strings for API - always use UTC format
    let apiPayload: any = { ...this.filterForm.value };
    if (apiPayload.minDate) {
      // Ensure minDate is always midnight UTC (00:00:00.000Z)
      const minDate = new Date(apiPayload.minDate);
      const minDateUTC = new Date(Date.UTC(
        minDate.getUTCFullYear(),
        minDate.getUTCMonth(),
        minDate.getUTCDate(),
        0, 0, 0, 0
      ));
      apiPayload.minDate = minDateUTC.toISOString();
    }
    if (apiPayload.maxDate) {
      // Ensure maxDate is end of day in UTC
      const endDate = new Date(apiPayload.maxDate);
      const maxDateUTC = new Date(Date.UTC(
        endDate.getUTCFullYear(),
        endDate.getUTCMonth(),
        endDate.getUTCDate(),
        23, 59, 59, 999
      ));
      apiPayload.maxDate = maxDateUTC.toISOString();
    }
    
    if (isPlatformBrowser(this.platformId) && !this.dateFilter) {
      localStorage.setItem("interviews-filter", JSON.stringify(this.filterForm.value));
    }
    this.service.getInterviews(apiPayload).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[ key ])) {
            this.setValueCount(data.data[ key ])
          }
        })
        this.paginationArray = []
        this.interviewList = data.data.interviewSearchData
        this.totalRecords = data.data.totalRecords
        this.totalPages = data.data.totalPages
        this.interviewList = this.interviewList.map((interviewData: any) => {
          let formData = { ...interviewData }
          formData.candidate = interviewData.candidate || interviewData.candidateName || 'N/A'
          if (formData?.inteviewDate) {
            const hasTime =
              (formData.startTime && formData.startTime.toString().trim() !== '') ||
              (formData.endTime && formData.endTime.toString().trim() !== '');

            if (hasTime) {
              const convertedDateTime = this.convertUtcDateTimeToUserTimezone(
                formData.inteviewDate,
                formData.startTime || '00:00 AM',
                this.userUtcOffset
              );
              formData.localDateFormatted = convertedDateTime.date;
              formData.localTime = convertedDateTime.time;
              formData.localDate = this.convertUtcDateToUserTimezone(formData.inteviewDate, this.userUtcOffset);
            } else {
              const utcDate = new Date(formData.inteviewDate);
              const year = utcDate.getUTCFullYear();
              const month = utcDate.getUTCMonth();
              const day = utcDate.getUTCDate();
              const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

              formData.localDateFormatted = `${monthNames[month]} ${day}, ${year}`;
              formData.localDate = utcDate;
              formData.localTime = '';
            }
          } else {
            formData.localDate = formData?.inteviewDate;
            formData.localDateFormatted = null;
            formData.localTime = formData?.startTime || '';
          }
          formData.profilePhotoUrl = null
          formData.showProfilePhoto = false
          return formData
        })
        this.loadProfilePhotoOnce()
        this.cdr.detectChanges()
        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        this.loader.hideLoading()
      },
      error: (err: any) => {
        this.loader.hideLoading()
      }
    })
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
    let ind = 0
    ind = temp.findIndex((element: any) => element === id.toLowerCase())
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
  RoundChecked(e: any, data: any) {
    const currentRounds = this.filterForm.value.interviewRound || [];
    const roundIndex = currentRounds.findIndex((round: any) => round === data.interviewRound);
    if (roundIndex > -1) {
      currentRounds.splice(roundIndex, 1);
    } else {
      currentRounds.push(data.interviewRound);
    }
    this.filterForm.patchValue({ interviewRound: currentRounds });
    this.fetchAllInterviews();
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
  TypeClicked(e: any, data: any) {
    const currentTypes = this.filterForm.value.interviewType || [];
    const typeIndex = currentTypes.findIndex((type: any) => type === data.interviewTypeID);
    if (typeIndex > -1) {
      currentTypes.splice(typeIndex, 1);
    } else {
      currentTypes.push(data.interviewTypeID);
    }
    this.filterForm.patchValue({ interviewType: currentTypes });
    this.fetchAllInterviews();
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
  redirectToInterviewer(data: any) {
    this.router.navigateByUrl(`company/job-seeker-profile/${data.interviewerID}`)
  }
  onViewInterview(interviewData: InterviewSchedule) {
    this.router.navigateByUrl(`jobseeker/view-interview/${interviewData.interviewScheduleID}`, { state: { login: 'candidate' } })
  }
  onCancelInterview(interviewData: InterviewSchedule) {
    if (this.isCodingTestInterview(interviewData) || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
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
    this.interviewData = interviewData;
    this.showReasonForCancelPopup = true;
  }
  validateReasonForCancelInput() {
    this.isInvalidCancelReason = !this.reasonForCancel.trim();
  }
  closesReasonForCancelPopup() {
    this.showReasonForCancelPopup = false;
    this.reasonForCancel = '';
    this.isInvalidCancelReason = true;
  }
  addReasonForCancelAndSubmit() {
    this.loader.showLoading();
    let payload = {
      interviewScheduleID: this.interviewData.interviewScheduleID,
      userID: this.loginData.user.userID,
      candidateUserID: this.interviewData.candidateID,
      interviewerUserID: this.interviewData.interviewerID,
      jobPostID: this.interviewData.jobPostID,
      CancellationReason: this.reasonForCancel
    }
    this.candidateService.cancelinterviewbycandidate(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loader.hideLoading();
          this.showReasonForCancelPopup = false;
          this.reasonForCancel = '';
          this.isInvalidCancelReason = true;
          let cancelledStatus = res.data?.status || 'CancelledByCandidate';
          const interviewIndex = this.interviewList.findIndex(
            (interview: any) => interview.interviewScheduleID === this.interviewData.interviewScheduleID
          );
          if (interviewIndex !== -1) {
            this.interviewList[interviewIndex].status = cancelledStatus;
            this.interviewList = [...this.interviewList];
            this.cdr.detectChanges();
          }
          
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Cancel Interview',
            detail: 'Interview cancelled successfully!'
          });
         
          this.filterForm.patchValue({ pageOffSet: 1 }, { emitEvent: false });
          setTimeout(() => {
            this.fetchAllInterviews();
          }, 100);
        }
      }, error: (err: any) => {
        this.loader.hideLoading();
        this.showReasonForCancelPopup = false;
        this.reasonForCancel = '';
        this.isInvalidCancelReason = true;
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Cancel Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }
  addCandidateFeedback(interViewData: any) {
    localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(interViewData))
    this.router.navigateByUrl(`jobseeker/view-edit-feedback/${interViewData.interviewScheduleID}?mode=edit&userType=candidate`)
  }
  viewCandidateFeedback(interViewData: any) {
    localStorage.setItem('interviewData', JSON.stringify(interViewData))
    this.router.navigateByUrl(`jobseeker/view-feedback/${interViewData.interviewScheduleID}`, { state: interViewData });
  }
  rescheduleInterview(interviewData: InterviewSchedule) {
    if (this.isCodingTestInterview(interviewData) || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.resheduleCount >= 2 || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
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
        this.commonService.CheckSlotAvailabilityForReschedule(interviewData.interviewerID).subscribe({
          next: (res: any) => {
            if (res.data) {
              this.commonService.GetPreferredSlotsForReschedulePopup(interviewData.jobPostID, interviewData.candidateID, interviewData.interviewerID, true).subscribe({
                next: (res: any) => {
                  if (res.data) {
                    if (res.success) {
                      this.slotSelectionPopup = true;
                      this.slotData = res.data;
                      this.interviewData = interviewData;
                    }
                  }
                }, error: (err: Error) => {
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error - Reschedule Interview',
                    detail: this.userService.getErrorMassage()
                  })
                }
              })
            } else {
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
                    this.fetchAllInterviews()
                    this.toastService.add({
                      severity: 'success',
                      summary: 'Success - Reschedule Interview',
                      detail: res?.message
                    })
                  }
                }, error: (err: any) => {
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Error - Reschedule Interview',
                    detail: this.userService.getErrorMassage()
                  })
                }
              })
            }
          }, error: (err: Error) => {
            this.loader.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error - Reschedule Interview',
              detail: this.userService.getErrorMassage()
            });
          }
        })
      },
      reject: () => {
      }
    })
  }
  showToastMessage(message: any) {
    this.toastService.add({
      severity: message.severity,
      summary: message.summary,
      detail: message.detail
    })
  }
  closePopup() {
    this.slotSelectionPopup = false;
  }
  showLoading(event: any) {
    if (event) {
      this.loader.showLoading();
    } else {
      this.fetchAllInterviews();
      this.loader.hideLoading();
    }
  }
  showExtraStatus = false
  showExtraRounds = false
  showExtraType = false
  first: number = 1;
  rows: number = 10;
  sortByControl: any;
  isChecked: boolean = false;
  dateOption: string = 'range';
  currentPage: number = 1;
  totalPages: number = 0;
  onPageChange(event: any) {
    if (event.page + 1 !== this.filterForm.value.pageOffSet || event.rows != this.filterForm.value.pageSize) {
      this.filterForm.value.pageOffSet = event.page + 1;
      this.filterForm.value.pageSize = event.rows;
      this.fetchAllInterviews()
    }
  }
  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/jobseeker/interviews',
      '/jobseeker/view-interview',
      '/jobseeker/view-feedback',
      '/jobseeker/add-feedback',
    ];
    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );
    if (!isAllowed) {
      localStorage.removeItem('interviews-filter');
    }
  }
  rescheduleInterviewSlotSelection(interviewData: InterviewSchedule) {
    if (this.isCodingTestInterview(interviewData) || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.status == 'Rescheduled' || interviewData?.resheduleCount >= 2 || interviewData?.status == 'DecisionPending' || interviewData?.status == 'Shortlisted' || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
      return;
    }
    this.commonService.GetPreferredSlotsForReschedulePopup(interviewData.jobPostID, interviewData.candidateID, interviewData.interviewerID, true).subscribe({
      next: (res: any) => {
        if (res.data) {
          if (res.success) {
            this.slotData = res.data;
            this.interviewData = interviewData;
            if (this.slotData.length === 0) {
              this.getInterviewDetails(interviewData)
            } else {
              this.slotSelectionPopup = true;
            }
          }
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Reschedule Interview',
          detail: this.userService.getErrorMassage()
        })
      }
    })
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
  onSortByChange(event: any) {
    this.filterForm.patchValue({ sortBy: event.value });
    this.fetchAllInterviews();
  }
  onToggleSpecialRound() {
    this.isChecked = !this.isChecked;
    this.filterForm.patchValue({ IsSpecialRound: this.isChecked });
    this.fetchAllInterviews();
  }
  goToPage(page: number) {
    this.currentPage = page;
    this.filterForm.patchValue({ pageOffSet: page });
    this.fetchAllInterviews();
  }
  isCodingTestInterview(interviewData: any): boolean {
    if (!interviewData) return false;
    // Check if interviewType is 1 (bot/Coding Test) or check interview type name
    if (interviewData.interviewType == 1) {
      return true;
    }
    // Check if interview type name contains "Coding Test"
    if (this.masterData?.interviewTypes) {
      const interviewType = this.masterData.interviewTypes.find(
        (type: any) => type.interviewTypeID === interviewData.interviewType
      );
      if (interviewType && interviewType.interviewTypeName?.toLowerCase().includes('coding test')) {
        return true;
      }
    }
    return false;
  }
  getInitials(name: string): string {
    if (!name || name === 'undefined' || name === 'null') return 'N/A';
    const trimmedName = name.trim();
    if (!trimmedName) return 'N/A';
    const names = trimmedName.split(' ').filter(n => n.length > 0);
    if (names.length === 0) return 'N/A';
    if (names.length >= 2) {
      const firstInitial = names[0][0] || '';
      const secondInitial = names[1][0] || '';
      if (firstInitial && secondInitial) {
        return (firstInitial + secondInitial).toUpperCase();
      }
      return firstInitial ? firstInitial.toUpperCase() : 'N/A';
    }
    return names[0][0] ? names[0][0].toUpperCase() : 'N/A';
  }
  getInitialsColor(interviewData: any): string {
    const colors = [ '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F' ];
    const name = interviewData?.candidate || '';
    const hash = name.split('').reduce((a: number, b: string) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    return colors[ Math.abs(hash) % colors.length ];
  }
  getStatusColors(status: string): { background: string; text: string } {
    switch (status?.toLowerCase()) {
      case 'interviewscheduled':
        return { background: '#E8F5E8', text: '#22BD52' };
      case 'interviewcompleted':
        return { background: '#E3F2FD', text: '#1976D2' };
      case 'feedbackpending':
        return { background: '#FFF3E0', text: '#F57C00' };
      case 'rejected':
        return { background: '#FFEBEE', text: '#D32F2F' };
      case 'selected':
        return { background: '#E8F5E8', text: '#22BD52' };
      case 'noshow':
        return { background: '#F3E5F5', text: '#7B1FA2' };
      case 'rescheduled':
        return { background: '#E1F5FE', text: '#0277BD' };
      default:
        return { background: '#F5F5F5', text: '#666666' };
    }
  }
  toggleStatus(data: any) {
    const currentStatus = this.filterForm.value.interviewStatus || [];
    const statusIndex = currentStatus.findIndex((status: string) => status === data.name.toLowerCase());
    if (statusIndex > -1) {
      currentStatus.splice(statusIndex, 1);
    } else {
      currentStatus.push(data.name.toLowerCase());
    }
    this.filterForm.patchValue({ interviewStatus: currentStatus });
    this.fetchAllInterviews();
  }
  shouldShowJoinNowButton(interviewData: any): boolean {
    // Check for both joinLink and meetingLink fields
    const meetingUrl = interviewData?.joinLink || interviewData?.meetingLink;
    
    if (!meetingUrl) {
      return false;
    }
    
    if (interviewData?.status !== 'InterviewScheduled' && interviewData?.status !== 'FeedbackPending') {
      return false;
    }

    try {
      // Use UTC time for comparisons, not browser timezone
      const nowUTC = new Date();
      let interviewStartTime: Date;
      let interviewEndTime: Date | null = null;
      
      if (interviewData.interviewType === 1 && interviewData.botScheduledTime) {
        interviewStartTime = new Date(interviewData.botScheduledTime);
      } else {
        const dateToUse = interviewData.localDate || interviewData.inteviewDate;
        const timeToUse = interviewData.localTime || interviewData.startTime;

        if (!dateToUse || !timeToUse) {
          return false;
        }

        // Parse date as UTC
        const baseDate = new Date(dateToUse);
        if (isNaN(baseDate.getTime())) {
          return false;
        }

        const startTime = this.parseTimeString12Hour(timeToUse);
        if (startTime === null) {
          return false;
        }
        
        // Use UTC methods to avoid browser timezone issues
        interviewStartTime = new Date(Date.UTC(
          baseDate.getUTCFullYear(),
          baseDate.getUTCMonth(),
          baseDate.getUTCDate(),
          startTime.hours,
          startTime.minutes,
          0,
          0
        ));
        
        // Calculate end time based on start time + duration
        if (interviewData.endTime && interviewData.startTime) {
          // Parse original start and end times to calculate duration
          const originalStart = this.parseTimeString12Hour(interviewData.startTime);
          const originalEnd = this.parseTimeString12Hour(interviewData.endTime);
          
          if (originalStart && originalEnd) {
            // Calculate duration in minutes
            const startMinutes = originalStart.hours * 60 + originalStart.minutes;
            const endMinutes = originalEnd.hours * 60 + originalEnd.minutes;
            const durationMinutes = endMinutes - startMinutes;
            
            // Add duration to the converted start time
            if (durationMinutes > 0) {
              interviewEndTime = new Date(interviewStartTime.getTime() + (durationMinutes * 60 * 1000));
            }
          }
        }
      }

      // For FeedbackPending status, be more lenient with time window
      if (interviewData?.status === 'FeedbackPending') {
        // Show button if end time hasn't passed yet (with 30 min buffer)
        if (interviewEndTime) {
          const hideTime = new Date(interviewEndTime.getTime() + (30 * 60 * 1000));
          return nowUTC <= hideTime;
        } else {
          // If no end time, show for 90 minutes after start
          const hideTime = new Date(interviewStartTime.getTime() + (90 * 60 * 1000));
          return nowUTC <= hideTime;
        }
      }

      // For InterviewScheduled status, use the standard time window
      const bufferTimeMinutes = 15;
      const showButtonTime = new Date(interviewStartTime.getTime() - (bufferTimeMinutes * 60 * 1000));

      let hideButtonTime: Date;
      if (interviewData.interviewType === 1) {
        hideButtonTime = new Date(interviewStartTime.getTime() + (24 * 60 * 60 * 1000));
      } else if (interviewEndTime) {
        hideButtonTime = new Date(interviewEndTime.getTime() + (30 * 60 * 1000));
      } else {
        hideButtonTime = new Date(interviewStartTime.getTime() + (90 * 60 * 1000));
      }

      const shouldShow = nowUTC >= showButtonTime && nowUTC <= hideButtonTime;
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
      let hours = parseInt(ampmMatch[1]);
      const minutes = parseInt(ampmMatch[2]);
      const ampm = ampmMatch[3];
      
      if (ampm === 'PM' && hours !== 12) {
        hours += 12;
      } else if (ampm === 'AM' && hours === 12) {
        hours = 0;
      }
      
      return { hours, minutes };
    }
    
    const time24Match = time.match(/^(\d{1,2}):(\d{2})$/);
    
    if (time24Match) {
      const hours = parseInt(time24Match[1]);
      const minutes = parseInt(time24Match[2]);
      
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        return { hours, minutes };
      }
    }
    
    return null;
  }
  openJoinLink(url: string) {
    window.open(url, '_blank');
  }
  loadProfilePhotoOnce() {
    if (this.isProfilePhotoLoading || this.cachedProfilePhotoUrl) {
      this.applyCachedProfilePhoto();
      return;
    }

    this.isProfilePhotoLoading = true;
    
    const profilePhotoPath = this.loginData?.user?.profilePhoto;
    
    if (profilePhotoPath && typeof profilePhotoPath === 'string' && profilePhotoPath.trim() !== '') {
      this.commonService.getFiles(profilePhotoPath).subscribe({
        next: (res: Blob) => {
          if (res && res.size > 0) {
            const url = URL.createObjectURL(res);
            const img = new Image();
            img.src = url;
            img.onload = () => {
              this.cachedProfilePhotoUrl = url;
              this.isProfilePhotoLoading = false;
              this.applyCachedProfilePhoto();
              this.cdr.markForCheck();
            };
            img.onerror = () => {
              this.isProfilePhotoLoading = false;
              URL.revokeObjectURL(url);
              this.cdr.markForCheck();
            };
          } else {
            this.isProfilePhotoLoading = false;
            this.cdr.markForCheck();
          }
        },
        error: (err) => {
          this.isProfilePhotoLoading = false;
          this.cdr.markForCheck();
        }
      });
    } else {
      this.isProfilePhotoLoading = false;
    }
  }

  applyCachedProfilePhoto() {
    if (this.cachedProfilePhotoUrl) {
      this.interviewList.forEach((interviewData: any) => {
        interviewData.profilePhotoUrl = this.cachedProfilePhotoUrl;
        interviewData.showProfilePhoto = true;
      });
    }
  }

  loadProfilePhoto(interviewData: any) {
    const profilePhotoPath = interviewData?.profilePhoto || 
                             interviewData?.candidateProfilePhoto || 
                             interviewData?.candidate?.profilePhoto ||
                             interviewData?.user?.profilePhoto ||
                             interviewData?.candidateProfilePhotoPath ||
                             interviewData?.profilePhotoPath;
    
    if (profilePhotoPath && typeof profilePhotoPath === 'string' && profilePhotoPath.trim() !== '') {
      this.commonService.getFiles(profilePhotoPath).subscribe({
        next: (res: Blob) => {
          if (res && res.size > 0) {
            const url = URL.createObjectURL(res);
            const img = new Image();
            img.src = url;
            img.onload = () => {
              interviewData.profilePhotoUrl = url;
              interviewData.showProfilePhoto = true;
              this.cdr.markForCheck();
            };
            img.onerror = () => {
              interviewData.showProfilePhoto = false;
              interviewData.profilePhotoUrl = null;
              URL.revokeObjectURL(url);
              this.cdr.markForCheck();
            };
          } else {
            interviewData.showProfilePhoto = false;
            interviewData.profilePhotoUrl = null;
            this.cdr.markForCheck();
          }
        },
        error: (err) => {
          interviewData.showProfilePhoto = false;
          interviewData.profilePhotoUrl = null;
          this.cdr.markForCheck();
        }
      });
    } else {
      if (this.loginData?.user?.profilePhoto) {
        const userProfilePhoto = this.loginData.user.profilePhoto;
        this.commonService.getFiles(userProfilePhoto).subscribe({
          next: (res: Blob) => {
            if (res && res.size > 0) {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                interviewData.profilePhotoUrl = url;
                interviewData.showProfilePhoto = true;
                this.cdr.markForCheck();
              };
              img.onerror = () => {
                interviewData.showProfilePhoto = false;
                interviewData.profilePhotoUrl = null;
                URL.revokeObjectURL(url);
                this.cdr.markForCheck();
              };
            } else {
              interviewData.showProfilePhoto = false;
              interviewData.profilePhotoUrl = null;
              this.cdr.markForCheck();
            }
          },
          error: (err) => {
            interviewData.showProfilePhoto = false;
            interviewData.profilePhotoUrl = null;
            this.cdr.markForCheck();
          }
        });
      } else if (interviewData?.candidateID) {
        this.fetchCandidateProfilePhoto(interviewData);
      } else {
        interviewData.showProfilePhoto = false;
        interviewData.profilePhotoUrl = null;
      }
    }
  }

  fetchCandidateProfilePhoto(interviewData: any) {
    if (interviewData?.candidateID) {
      this.candidateService.getCandidateDataById(interviewData.candidateID).subscribe({
        next: (res: any) => {
          const profilePhotoPath = res?.data?.user?.profilePhoto;
          if (profilePhotoPath && typeof profilePhotoPath === 'string' && profilePhotoPath.trim() !== '') {
            this.commonService.getFiles(profilePhotoPath).subscribe({
              next: (blobRes: Blob) => {
                if (blobRes && blobRes.size > 0) {
                  const url = URL.createObjectURL(blobRes);
                  const img = new Image();
                  img.src = url;
                  img.onload = () => {
                    interviewData.profilePhotoUrl = url;
                    interviewData.showProfilePhoto = true;
                    this.cdr.markForCheck();
                  };
                  img.onerror = () => {
                    interviewData.showProfilePhoto = false;
                    interviewData.profilePhotoUrl = null;
                    URL.revokeObjectURL(url);
                    this.cdr.markForCheck();
                  };
                } else {
                  interviewData.showProfilePhoto = false;
                  interviewData.profilePhotoUrl = null;
                  this.cdr.markForCheck();
                }
              },
              error: (err) => {
                interviewData.showProfilePhoto = false;
                interviewData.profilePhotoUrl = null;
                this.cdr.markForCheck();
              }
            });
          } else {
            interviewData.showProfilePhoto = false;
            interviewData.profilePhotoUrl = null;
          }
        },
        error: (err) => {
          interviewData.showProfilePhoto = false;
          interviewData.profilePhotoUrl = null;
        }
      });
    }
  }
  fetchUserUtcOffset(): void {
    const userId = this.userID || this.loginData?.user?.userID;
    if (!userId) {
      this.userUtcOffset = '+00:00';
      return;
    }

    this.companyService.getCompanyUser(userId).subscribe({
      next: (response: any) => {
        const newUtcOffset = response?.data?.utcOffset || '+00:00';
        const timezoneChanged = this.userUtcOffset !== newUtcOffset;
        this.userUtcOffset = newUtcOffset;
        
        // If timezone changed and we have interview data, refresh it to update times
        if (timezoneChanged && this.interviewList && this.interviewList.length > 0) {
          // Re-format existing interview data with new UTC offset
          this.interviewList = this.interviewList.map((interviewData: any) => {
            let formData = { ...interviewData };
            // Re-convert date and time with new UTC offset
            if (formData?.inteviewDate) {
              formData.localDate = this.convertUtcDateToUserTimezone(formData.inteviewDate, this.userUtcOffset);
              formData.localDateFormatted = this.formatDateInUserTimezone(formData.inteviewDate, this.userUtcOffset);
            }
            // Re-convert time with new UTC offset
            if (formData?.startTime) {
              formData.localTime = this.convertUtcTimeToApiTimezone(formData?.inteviewDate, formData?.startTime);
            }
            return formData;
          });
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        console.error('Error fetching user UTC offset:', err);
        this.userUtcOffset = '+00:00';
      }
    });
  }

  parseUtcOffsetToMinutes(utcOffset: string): number {
    if (!utcOffset) return 0;
    
    try {
      if (typeof utcOffset === 'string') {
        const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          const offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          return sign === '-' ? -offsetMinutes : offsetMinutes;
        }
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  getTodayInApiTimezone(): Date {
    // Get current UTC time
    const nowUTC = new Date();
    
    // Get UTC offset in minutes
    const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset || '+00:00');
    
    // Convert to API timezone
    const nowInApiTimezone = new Date(nowUTC.getTime() + (offsetMinutes * 60 * 1000));
    
    // Get date components in API timezone using UTC methods (since we already adjusted the time)
    const year = nowInApiTimezone.getUTCFullYear();
    const month = nowInApiTimezone.getUTCMonth();
    const day = nowInApiTimezone.getUTCDate();
    
    // Return date at midnight UTC on the current date in API timezone
    // This ensures consistent date comparisons regardless of browser timezone
    return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
  }

  formatDateInApiTimezone(utcDateString: string | Date | null | undefined, format: string = 'd MMM yyyy : HH:mm'): string {
    if (!utcDateString) {
      return '';
    }

    try {
      // Parse UTC date
      const utcDate = new Date(utcDateString);
      if (isNaN(utcDate.getTime())) {
        return '';
      }

      // Get UTC offset in minutes
      const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset || '+00:00');
      
      // Convert to API timezone
      const dateInApiTz = new Date(utcDate.getTime() + offsetMinutes * 60 * 1000);
      
      // Extract date components using UTC methods (since we already adjusted for timezone)
      const year = dateInApiTz.getUTCFullYear();
      const month = dateInApiTz.getUTCMonth();
      const day = dateInApiTz.getUTCDate();
      const hours = dateInApiTz.getUTCHours();
      const minutes = dateInApiTz.getUTCMinutes();
      
      // Format based on requested format
      if (format === 'd MMM yyyy : HH:mm') {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthName = monthNames[month];
        const dayStr = day.toString();
        const hoursStr = hours.toString().padStart(2, '0');
        const minutesStr = minutes.toString().padStart(2, '0');
        
        return `${dayStr} ${monthName} ${year} : ${hoursStr}:${minutesStr}`;
      }
      
      // Fallback to default formatting
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${day} ${monthNames[month]} ${year} : ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    } catch (error) {
      console.error('Error formatting date in API timezone:', error);
      return '';
    }
  }

  convertUtcTimeToApiTimezone(utcDateString: string, utcTimeString: string): string {
    if (!utcDateString || !utcTimeString) {
      return utcTimeString || 'N/A';
    }

    try {
      // Parse UTC date
      const utcDate = new Date(utcDateString);
      if (isNaN(utcDate.getTime())) {
        return utcTimeString;
      }

      // Parse time string using existing method (handles both 12-hour and 24-hour formats)
      const timeParts = this.parseTimeString12Hour(utcTimeString);
      if (!timeParts) {
        return utcTimeString;
      }

      // Create UTC datetime with the time
      const utcDateTime = new Date(Date.UTC(
        utcDate.getUTCFullYear(),
        utcDate.getUTCMonth(),
        utcDate.getUTCDate(),
        timeParts.hours,
        timeParts.minutes,
        0,
        0
      ));

      // Get UTC offset in minutes
      const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset || '+00:00');
      
      // Convert to API timezone (not browser timezone)
      const timeInApiTz = new Date(utcDateTime.getTime() + offsetMinutes * 60 * 1000);
      
      // Extract time components using UTC methods (since we already adjusted for timezone)
      const hours = timeInApiTz.getUTCHours();
      const minutes = timeInApiTz.getUTCMinutes();
      
      // Format as HH:mm (24-hour format) - matching company component format
      const hoursStr = String(hours).padStart(2, '0');
      const minutesStr = String(minutes).padStart(2, '0');
      
      return `${hoursStr}:${minutesStr}`;
    } catch (error) {
      console.error('Error converting UTC time to API timezone:', error);
      return utcTimeString;
    }
  }

  convertUtcDateTimeToUserTimezone(utcDateString: string, utcTimeString: string, utcOffset: string): { date: string; time: string } {
    try {
      if (!utcDateString) {
        return { date: 'N/A', time: utcTimeString || 'N/A' };
      }

      let dateStr = utcDateString.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        dateStr = dateStr + 'T00:00:00Z';
      } else if (!dateStr.endsWith('Z') && !dateStr.match(/[+-]\d{2}:\d{2}$/)) {
        dateStr = dateStr + 'Z';
      }
      
      const utcDate = new Date(dateStr);
      if (isNaN(utcDate.getTime())) {
        return { date: 'N/A', time: utcTimeString || 'N/A' };
      }

      const timeParts = this.parseTimeString12Hour(utcTimeString || '00:00 AM');
      if (!timeParts) {
        return { date: 'N/A', time: utcTimeString || 'N/A' };
      }

      const utcDateTime = new Date(Date.UTC(
        utcDate.getUTCFullYear(),
        utcDate.getUTCMonth(),
        utcDate.getUTCDate(),
        timeParts.hours,
        timeParts.minutes,
        0,
        0
      ));

      const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset || '+00:00');
      
      const localDateTime = new Date(utcDateTime.getTime() + (offsetMinutes * 60 * 1000));
      
      const localYear = localDateTime.getUTCFullYear();
      const localMonth = localDateTime.getUTCMonth();
      const localDay = localDateTime.getUTCDate();
      
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const formattedDate = `${monthNames[localMonth]} ${localDay}, ${localYear}`;
      
      const localHours = localDateTime.getUTCHours();
      const localMinutes = localDateTime.getUTCMinutes();
      
      const hoursStr = String(localHours).padStart(2, '0');
      const minutesStr = String(localMinutes).padStart(2, '0');
      const formattedTime = `${hoursStr}:${minutesStr}`;
      
      return { date: formattedDate, time: formattedTime };
    } catch (error) {
      console.error('Error converting UTC datetime to user timezone:', error);
      return { date: 'N/A', time: utcTimeString || 'N/A' };
    }
  }

  convertUtcDateToUserTimezone(utcDate: string | Date, utcOffset: string): Date {
    try {
      let utcDateObj: Date;
      if (typeof utcDate === 'string') {
        let dateStr = utcDate.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          dateStr = dateStr + 'T00:00:00Z';
        } else if (!dateStr.endsWith('Z') && !dateStr.match(/[+-]\d{2}:\d{2}$/)) {
          dateStr = dateStr + 'Z';
        }
        utcDateObj = new Date(dateStr);
        if (isNaN(utcDateObj.getTime())) {
          return new Date(utcDate);
        }
      } else {
        utcDateObj = utcDate;
      }

      const utcYear = utcDateObj.getUTCFullYear();
      const utcMonth = utcDateObj.getUTCMonth();
      const utcDay = utcDateObj.getUTCDate();
      
      const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset || '+00:00');
      
      const utcTimestamp = Date.UTC(utcYear, utcMonth, utcDay, 0, 0, 0, 0);
      
      const localTimestamp = utcTimestamp + (offsetMinutes * 60 * 1000);

      const localDate = new Date(localTimestamp);
      const localYear = localDate.getUTCFullYear();
      const localMonth = localDate.getUTCMonth();
      const localDay = localDate.getUTCDate();

      const adjustedDate = new Date(Date.UTC(localYear, localMonth, localDay, 0, 0, 0, 0));
      
      return adjustedDate;
    } catch (error) {
      console.error('Error converting UTC date to user timezone:', error);
      const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
      return date;
    }
  }

  
  formatDateInUserTimezone(utcDate: string | Date, utcOffset: string): string {
    try {
      let utcDateObj: Date;
      if (typeof utcDate === 'string') {
        let dateStr = utcDate.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          dateStr = dateStr + 'T00:00:00Z';
        } else if (!dateStr.endsWith('Z') && !dateStr.match(/[+-]\d{2}:\d{2}$/)) {
          dateStr = dateStr + 'Z';
        }
        utcDateObj = new Date(dateStr);
        if (isNaN(utcDateObj.getTime())) {
          return 'N/A';
        }
      } else {
        utcDateObj = utcDate;
      }

      const utcYear = utcDateObj.getUTCFullYear();
      const utcMonth = utcDateObj.getUTCMonth();
      const utcDay = utcDateObj.getUTCDate();
      
      const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset || '+00:00');
      
      const utcTimestamp = Date.UTC(utcYear, utcMonth, utcDay, 0, 0, 0, 0);
      
      const localTimestamp = utcTimestamp + (offsetMinutes * 60 * 1000);
      
      const localDate = new Date(localTimestamp);
      const localYear = localDate.getUTCFullYear();
      const localMonth = localDate.getUTCMonth();
      const localDay = localDate.getUTCDate();
      
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const formattedDate = `${monthNames[localMonth]} ${localDay}, ${localYear}`;
      
      return formattedDate;
    } catch (error) {
      console.error('Error formatting date in user timezone:', error);
      return 'N/A';
    }
  }
}
