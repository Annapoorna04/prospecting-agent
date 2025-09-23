import { Component, Inject, Input, PLATFORM_ID, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { UserService } from '../../../shared/services/user.service';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { Panel } from 'primeng/panel';
import { JobPostService } from '../job-post/job-post.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-round-wise-summary',
  templateUrl: './round-wise-summary.component.html',
  styleUrl: './round-wise-summary.component.scss'
})
export class RoundWiseSummaryComponent {
  @Input() jobPostID!: any;

  filterForm: FormGroup = new FormGroup({})

  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;

  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
    { label: 'Next 6 months' },
    { label: 'Next 12 months' },
  ];

  bulkActionList = [
    { name: 'Cancel', value: 'Cancel' },
    { name: 'Schedule/Reschedule', value: 'Reschedule' },
  ]

  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]

  sortBy: any = 'PostedDate_Asc'
  sortByList = [
    { name: 'Interview date asc', value: true },
    { name: 'Interview date desc', value: false },
  ]

  selectDate: string = '';
  currentDate: Date = new Date();
  masterData: IMasterData = getDefaultMasterData();

  showExtraStatus = false
  showExtraRounds = false
  showExtraType = false

  roundTemp: any = null
  statusTemp: any = null
  typesTemp: any = null

  loginData: any
  fethedInterviewStatus: any

  interviewTypesListMaster: any = []
  interviewTypesList: any = []
  interviewTypesFilteresList: any = []
  interviewRoundList: any = []
  interviewRoundListMaster: any = []
  interviewStatusList: any = []
  interviewStatusListMaster: any = []

  interviewStatus = [
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'NotShortlisted', value: 'NotShortlisted' },
    { name: 'CancelledByCandidate', value: 'CancelledByCandidate' },
    { name: 'CancelledByInterviewer', value: 'CancelledByInterviewer' },
    { name: 'CancelledByCompany', value: 'CancelledByCompany' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackRemaining', value: 'FeedbackRemaining' },
    { name: 'Rescheduled', value: 'Rescheduled' },
    { name: 'Pending', value: 'Pending' },
    { name: 'EmailSent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'OnHold', value: 'OnHold' },
  ]

  rounds: any

  paginationArray: any[] = []

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private store: Store<IAppState>,
    private jobPostService: JobPostService,
    private availabilityService: AvailabilityService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ){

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

  ngOnInit() {
    this.loginData = this.userService.getLoginData()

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

    this.buildForm();
    if (isPlatformBrowser(this.platformId)) {
      const filterForm = localStorage.getItem("job-summary-filter");
      if(filterForm){
        this.filterForm.setValue(JSON.parse(filterForm))
      }
    }
    this.fetchAllRounds();
  }

  fetchAllRounds(){
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-summary-filter",JSON.stringify(this.filterForm.value));
    }
    this.jobPostService.getjobsummary(this.filterForm.value).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[key])) {
            this.setValueCount(data.data[key])
          }
        })
          this.paginationArray = []
        this.rounds = data.data.jobSummaryResponseWithRounds;
        this.rounds.forEach((r: any) => {
          r.jobSummaryRespones.forEach((x: any) => {
            let utcStartTime  = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.interviewStartTime })
            x.interviewStartTime = utcStartTime.time
            let utcEndTime  = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.interviewEndTime })
            x.interviewEndTime = utcEndTime.time
            // x.interviewDate = utcEndTime.date
          })
        })
        
      }, error: (err: Error) => {

      }
    })
  }


  buildForm() {
    this.filterForm = this.fb.group({
      jobPostID: [Number(this.jobPostID)],
      startDate: [],
      endDate: [],
      round: [[]],
      interviewType: [[]],
      interviewStatus: [[]],
      searchParameter: [''],
      pageOffSet: [1],
      pageSize: [10],
      sortByAsc: [true],
    })
  }

  generateArray() {
    let array = [];
    for (let i = 0; i <= 10; i++) {
      array.push({ round: i });
    }
    return array;
  }

  onChangeDate() {
    this.selectDate = '';
  }

  onChangeSelectDate(event: any) {
    if (event.value === 'Last 7 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 7); // Set minDate to 7 days ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 30 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30); // Set minDate to 30 days ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 3 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3); // Set minDate to 3 months ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 6 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6); // Set minDate to 6 months ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 12 months') {
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1); // Set minDate to 1 year ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    }
    else if (event.value === 'Next 6 months') {
      const maxDate = new Date();
      maxDate.setMonth(new Date().getMonth() + 6);
      this.filterForm.patchValue({ startDate: new Date(), endDate: maxDate });
    }
    else if (event.value === 'Next 12 months') {
      const maxDate = new Date();
      maxDate.setFullYear(new Date().getFullYear() + 1);
      this.filterForm.patchValue({ startDate: new Date(), endDate: maxDate });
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
    let temp = this.filterForm.value.round
    let ind = 0
    ind = temp?.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  RoundChecked(e: any, data: any) {
    let temp: any = this.filterForm.value.round
    if (e.target.checked) {
      temp.push(data.round)
      this.filterForm.get('round')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp?.findIndex((element: any) => element === data.round)
      temp?.splice(ind, 1)
      this.filterForm.get('round')?.setValue(temp)
    }
  }

  searchRound(e: any) {
    let temp = JSON.parse(JSON.stringify(this.interviewRoundListMaster))

    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.round.toString().includes(e?.target?.value.toString()))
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
    let temp: any = this.filterForm.value.interviewType
    if (e.target.checked) {
      temp.push(data.interviewTypeID)
      this.filterForm.get('interviewType')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.interviewTypeID)
      temp.splice(ind, 1)
      this.filterForm.get('interviewType')?.setValue(temp)
    }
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
      case 'FeedbackRemaining':
        return 'Feedback Remaining';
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
      case 'ActionNeeded':
        return 'Action Needed';
      default:
        return statusName;
    }
  }

  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.filterForm.get('searchParameter')?.setValue(this.filterForm.get('searchParameter')?.value.trim());
    this.fetchAllRounds()
  }

  onClearFilterClick() {
    this.buildForm()
    this.selectDate = '';
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.typesTemp = ''
    this.statusTemp = ''
    this.roundTemp = ''
    this.filterForm.get('interviewStatus')?.setValue([])
    this.searchType('')
    this.searchRound('')
    this.searchStatus('')
    this.fetchAllRounds()
  }

  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[0])[0]



    if (temp.startsWith('round')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewRoundList.findIndex((industry: any) => element.round === industry.round)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewRoundList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.interviewRoundList = formObject
          this.interviewRoundListMaster = JSON.parse(JSON.stringify(this.interviewRoundList))
        }
      });
    }

    if (temp.startsWith('status')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewStatusList.findIndex((statusData: any) => element.status.toLowerCase() === statusData.name.toLowerCase())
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
        let indexTemp = this.interviewTypesList.findIndex((interviewTypeData: any) => element.interviewType === interviewTypeData.interviewTypeName)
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

  getStatusColor(status: string): string{
    if(status.toLowerCase() == 'applied'){
      return 'cyan'
    } else if(status.toLowerCase() == 'shortlisted'){
      return '#FF9500'
    } else if(status.toLowerCase() == 'scheduled'){
      return '#34C759'
    } else {
      return 'black'
    }
  }

}
