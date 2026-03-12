import { Component, Inject, Input, OnInit, OnChanges, SimpleChanges, PLATFORM_ID, ViewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormGroup, FormBuilder } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Panel } from 'primeng/panel';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { IMasterData } from '../../../shared/models/master-data.model';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { PostJobService } from '../../company/job-post/post-job.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { InterviewSchedule } from '../../company/models/company.model';
import { InterviewerService } from '../interviewer.service';
import { UserService } from '../../../shared/services/user.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { CommonService } from '../../../shared/services/common.service';
import { Subscription } from 'rxjs';
@Component({
  selector: 'hb-interviewer-interviews',
  templateUrl: './interviews.component.html',
  styleUrl: './interviews.component.scss'
})
export class InterviewsInterviewerComponent implements OnInit, OnChanges {
  @Input() jobPostID!: any;
  @Input() companyID!: any;
  @Input() userID!: any;
  @Input() fromInnerTab = false
  @Input() isSpecial = false
  @Input() dateFilter: string = '';
  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  interviewList: any = []
  paginationArray: any[] = []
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
    { name: 'Interview date asc', value: true },
    { name: 'Interview date desc', value: false },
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
  totalRecords: number = 0;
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
  interviewStatusForBulkActions = [
    { name: 'Shortlisted', value: 'AppShortlisted' },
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
  interviewTypesListMaster: any = []
  interviewTypesList: any = []
  interviewTypesFilteresList: any = []
  interviewRoundList: any = []
  interviewRoundListMaster: any = []
  interviewStatusList: any = []
  interviewStatusListMaster: any = []
  skillsFilterList: any = []
  skillsFilterListMaster: any = []
  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
  ];
  selectDate: string = '';
  currentDate: Date = new Date();
  typesTemp: any
  roundTemp: any
  statusTemp: any
  slotSelectionPopup: boolean = false;
  slotData: any;
  interviewData: any;
  filterForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  loginData: any
  fethedInterviewStatus: any
  public routerSubscription: Subscription | undefined;
  showReasonForCancelPopup: boolean = false;
  reasonForCancel: string = '';
  isInvalidCancelReason: boolean = true;
  confirmationMessage: string = '';
  userUtcOffset: string = '+00:00'; // Default to UTC
  constructor(private loader: LoadingSpinnerService,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object,
    private store: Store<IAppState>,
    private confirmationService: ConfirmationService,
    private interviewService: InterviewerService,
    private userService: UserService,
    private availabilityService: AvailabilityService,
    private toastService: MessageService,
    private commonService: CommonService) {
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
    })
    this.buildForm()
  }
  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
        this.userID = this.loginData.userID;
        if (!this.fromInnerTab) {
          this.companyID = this.loginData.companyID
        }
      }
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
      }
    }
    this.sortByControl = this.filterForm.get('sortBy');
    this.applyDateFilter();
    this.fetchUserUtcOffset();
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
  generateArray() {
    let array = [];
    for (let i = 0; i <= 10; i++) {
      array.push({ interviewRound: i });
    }
    return array;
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
      interviewStatus: [ this.fethedInterviewStatus ? [ ...this.fethedInterviewStatus ] : [] ],
      interviewRound: [ [] ],
      minDate: [],
      maxDate: [],
      companyID: [ Number(this.companyID) ],
      userID: [ Number(this.userID) ],
      IsSpecialRound: [ false ]
    })
  }
  ngAfterViewInit(): void {
    this.toggleablePanel4.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel4.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel6.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel6.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel7.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel7.expandIcon = 'pi pi-chevron-up';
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
  onClearFilterClick() {
    this.selectDate = '';
    const currentSpecialRound = this.filterForm.value.IsSpecialRound;
    this.buildForm()
    this.filterForm.patchValue({ IsSpecialRound: currentSpecialRound });
    this.isChecked = currentSpecialRound;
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
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    switch (this.dateFilter) {
      case 'today':
        this.filterForm.patchValue({
          minDate: startOfToday,
          maxDate: endOfToday
        });
        break;
      case 'scheduled':
        this.filterForm.patchValue({
          minDate: startOfToday,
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
      localStorage.removeItem("interviews-filter");
    }
    this.fetchAllInterviews();
  }
  onChangeDate() {
    this.selectDate = '';
  }
  onChangeSelectDate(event: any) {
    if (event.value === 'Last 7 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 7);
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 30 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30);
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 3 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3);
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 6 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6);
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    } else if (event.value === 'Last 12 months') {
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1);
      this.filterForm.patchValue({ minDate: minDate, maxDate: new Date() });
    }
  }
  onBulkAction() {
    this.filterForm.get('interviewStatus')?.setValue([ this.filterForm.get('bulkAction')?.value?.toLowerCase() ]);
    this.fetchAllInterviews();
  }
  fetchAllInterviews() {
    this.loader.showLoading()
    this.filterForm.value.IsSpecialRound = this.filterForm.value.IsSpecialRound || false
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("interviews-filter", JSON.stringify(this.filterForm.value));
    }
    this.service.getInterviews(this.filterForm.value).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[ key ])) {
            this.setValueCount(data.data[ key ])
          }
        })
        this.paginationArray = []
        this.interviewList = data.data.interviewSearchData;
        this.totalRecords = data.data.totalRecords
        this.totalPages = data.data.totalPages || Math.ceil(this.totalRecords / this.filterForm.value.pageSize)
        this.interviewList = this.interviewList.map((interviewData: any) => {
          let formData = { ...interviewData }
         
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
          return formData
        })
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
      temp.push(data.interviewRound);
    } else {
      temp.splice(index, 1);
    }
    this.filterForm.get('interviewRound')?.setValue([ ...temp ]);
    this.onApplyFilterClick();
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
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${data.candidateID}?activeTab=0`)
  }
  redirectToJob(data: any) {
    this.router.navigateByUrl(`company/jobs/view-jobs/${data.jobPostID}?activeTab=0`)
  }
  redirectToInterviewer(data: any) {
    this.router.navigateByUrl(`company/interviewer-profile/${data.interviewerID}`)
  }
  onAddFeedback(data: any) {
    localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(data))
      this.router.navigateByUrl(`interviewer/view-edit-feedback/${data.interviewScheduleID}?mode=edit&userType=interviewer`)
  }
  onViewFeedBack(data: any) {
    localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(data))
    this.router.navigateByUrl(`interviewer/view-interviewer-feedback/${data.interviewScheduleID}`)
  }
  onViewInterview(interviewData: InterviewSchedule) {
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: { login: 'interviewer' } })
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
    this.interviewData = interviewData;
    this.showReasonForCancelPopup = true;
  }
  closesReasonForCancelPopup() {
    this.showReasonForCancelPopup = false;
  }
  validateReasonForCancelInput() {
    this.isInvalidCancelReason = !this.reasonForCancel.trim();
  }
  addReasonForCancelAndSubmit() {
    this.loader.showLoading();
    let payload = {
      interviewScheduleID: this.interviewData.interviewScheduleID,
      userID: this.loginData.user.userID,
      candidateUserID: this.interviewData.candidateID,
      interviewerUserID: this.interviewData.interviewerID,
      jobPostID: this.interviewData.jobPostID,
      CancellationReason: this.reasonForCancel,
    }
    this.interviewService.cancelbyinterviewer(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loader.hideLoading();
          this.showReasonForCancelPopup = false;
          this.fetchAllInterviews()
          this.toastService.add({
            severity: 'success',
            summary: 'Success - Cancel Interview',
            detail: 'Interview cancelled successfully!'
          });
        }
      }, error: (err: any) => {
        this.loader.hideLoading();
        this.showReasonForCancelPopup = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Cancel Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }
  rescheduleInterview(interviewData: InterviewSchedule) {
    if (interviewData.interviewType == 1 || interviewData?.status == 'Rejected' || interviewData?.status == 'InterviewCompleted' || interviewData?.status?.toLowerCase() == 'rescheduled' || interviewData?.resheduleCount >= 2 || interviewData?.status?.toLowerCase()?.startsWith('cancel')) {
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
    this.confirmationMessage = 'Are you sure you want to reschedule this interview?';
    this.confirmationService.confirm({
      accept: () => {
        this.commonService.CheckSlotAvailabilityForReschedule(interviewData.candidateID).subscribe({
          next: (res: any) => {
            if (res.data) {
              this.commonService.GetPreferredSlotsForReschedulePopup(interviewData.jobPostID, interviewData.candidateID, interviewData.interviewerID, false).subscribe({
                next: (res: any) => {
                  if (res.success) {
                    this.slotSelectionPopup = true;
                    this.slotData = res.data;
                    this.interviewData = interviewData;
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
              summary: 'Error - Reschdeule Interview',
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
  isChecked: boolean = false;
  dateOption: string = 'single';
  currentPage: number = 1;
  totalPages: number = 1;
  sortByControl: any;
  onPageChange(event: any) {
    if (event.page + 1 !== this.filterForm.value.pageOffSet || event.rows != this.filterForm.value.pageSize) {
      this.filterForm.value.pageOffSet = event.page + 1;
      this.filterForm.value.pageSize = event.rows;
      this.fetchAllInterviews()
    }
  }
  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/interviewer/interviews',
      '/interviewer/view-interview',
      '/interviewer/view-interviewer-feedback',
      '/interviewer/interviewer-feedback',
    ];
    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );
    if (!isAllowed) {
      localStorage.removeItem('interviews-filter');
    }
  }
  getInitials(name: string): string {
    if (!name) return 'N/A';
    const words = name.trim().split(' ');
    if (words.length >= 2) {
      return (words[ 0 ][ 0 ] + words[ 1 ][ 0 ]).toUpperCase();
    }
    return words[ 0 ][ 0 ].toUpperCase();
  }
  getInitialsColor(interviewData: any): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    const name = interviewData?.candidate || '';
    const index = name.length % colors.length;
    return colors[ index ];
  }
  getStatusColors(status: string): { background: string; text: string } {
    const statusColors: { [ key: string ]: { background: string; text: string } } = {
      'InterviewScheduled': { background: '#E3F2FD', text: '#1976D2' },
      'InterviewCompleted': { background: '#E8F5E8', text: '#2E7D32' },
      'FeedbackPending': { background: '#FFF3E0', text: '#F57C00' },
      'Rescheduled': { background: '#F3E5F5', text: '#7B1FA2' },
      'CancelledByCandidate': { background: '#FFEBEE', text: '#C62828' },
      'CancelledByInterviewer': { background: '#FFEBEE', text: '#C62828' },
      'CancelledByCompany': { background: '#FFEBEE', text: '#C62828' },
      'Rejected': { background: '#FFEBEE', text: '#C62828' },
      'Shortlisted': { background: '#E8F5E8', text: '#2E7D32' },
      'Selected': { background: '#E8F5E8', text: '#2E7D32' },
      'Pending': { background: '#FFF8E1', text: '#F9A825' },
      'OnHold': { background: '#F5F5F5', text: '#616161' }
    };
    return statusColors[ status ] || { background: '#F5F5F5', text: '#616161' };
  }
  onToggleSpecialRound(): void {
    this.isChecked = !this.isChecked;
    this.filterForm.patchValue({ IsSpecialRound: this.isChecked });
    this.onApplyFilterClick();
  }
  onSortByChange(event: any): void {
    this.filterForm.patchValue({ sortBy: event.value });
    this.onApplyFilterClick();
  }
  toggleStatus(data: any): void {
    const currentStatus = this.filterForm.value.interviewStatus || [];
    const statusIndex = currentStatus.findIndex((status: string) =>
      status.toLowerCase() === data.name.toLowerCase()
    );
    if (statusIndex > -1) {
      currentStatus.splice(statusIndex, 1);
    } else {
      currentStatus.push(data.name.toLowerCase());
    }
    this.filterForm.patchValue({ interviewStatus: currentStatus });
    this.onApplyFilterClick();
  }
  goToPage(page: number): void {
    this.currentPage = page;
    this.filterForm.patchValue({ pageOffSet: page });
    this.fetchAllInterviews();
  }

  joinInterview(interviewData: any): void {
    if (interviewData.joinLink && isPlatformBrowser(this.platformId)) {
      window.open(interviewData.joinLink, '_blank', 'noopener,noreferrer');
    }
  }

  fetchUserUtcOffset(): void {
    if (this.loginData?.utcOffset) {
      this.userUtcOffset = this.loginData.utcOffset;
      this.fetchAllInterviews();
      return;
    }
    this.availabilityService.getAvailabilityByUser().subscribe({
      next: () => {
        this.userUtcOffset = this.availabilityService.currentUtcOffset || '+00:00';
        this.fetchAllInterviews();
      },
      error: () => {
        this.userUtcOffset = '+00:00';
        this.fetchAllInterviews();
      }
    });
  }

  parseTimeString12Hour(timeStr: string): { hours: number; minutes: number } | null {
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
}