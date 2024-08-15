import { Component, HostListener, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { PostJobService } from '../post-job.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { Subject, Subscription, debounceTime, lastValueFrom } from 'rxjs';
import { JobPostService } from '../job-post.service';
import { CandidateService } from '../../../candidate/candidate.service';
import { datetime, RRule, RRuleSet, rrulestr } from 'rrule'
import { AvailabilityService } from '../../../../shared/components/weekly-hours/weekly-hour.service';
import moment from 'moment';
import { ToastrService } from 'ngx-toastr';
import { MessageService } from 'primeng/api';
import { NewCalendarConversionService } from '../../../../shared/components/calendar-new/newCalendarConversion.service';
import { NewConversionService } from '../../../../shared/components/weekly-hours/new-timeConversion.service';

interface FilterParametersJobDashboard {
  searchParameter: string;
  minDate: Date | any;
  maxDate: Date | any;
  status: string[];
  jobTypeID: string[];
  jobPostedby: string[];
  pageOffSet: number;
  pageSize: number;
  sortByNew: boolean;
  companyID: number;
  score: number | null;
}


interface InterviewerModal {
  selectedInterviewerDetails: any;
  selectedInterviewerAvailability: any;
  filteredInterviewerAvailability: any;
  interviewerMenuItems: any,
  score: any,
  selectedInterviewerSlotCheckbox: any;
  selectedInterviewerSlotRadio: any;
  newlyGenerateInterviewerTimeSlots: any
  selectedInterviewerallowedDateObjects: any
  selectedInterviewerdisabledDates: any
  selectedInterviewerinititalSlotpopupSelectedDate: any
  selectedInterviewerselectedSlotDateInitialAvailableAvailabilitye: any
  selectedInterviewerAvailabilityToogleFull: boolean
}

@Component({
  selector: 'hb-schedule-interview',
  templateUrl: './schedule-interview.component.html',
  styleUrl: './schedule-interview.component.scss',
  providers: [NewCalendarConversionService, NewConversionService]
})
export class ScheduleInterviewComponent implements OnInit {

  selectedInterviewerAvailability: any
  selectedInteviewer: any
  seelctedInterviewerInterviewDate: any
  selectedCandidateAvailability: any
  seelctedCandidateInterviewDate: any

  isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.isScreenSizeGreaterThan500 = event.target.innerWidth > 500;
  }

  filterParams!: FilterParametersJobDashboard;
  selectDate: any
  currentDate: Date = new Date();

  user = {
    firstName: "roshan",
    lastname: "sharma",
    mobile: "9847118318",
    isVerified: true,
    email: "roshan@gmail.com",
  }
  userDetails = {
    address: "Ghattekulo"
  }

  userQualifications = []

  selectedJobId: any
  selectedCandidateId: any
  selectedJobDetails: any

  interviewerAndAvailability: any

  newInterviewAndAvailabilityModel: InterviewerModal[] = [];

  selectedCandidateDetails: any
  selectedCanddiateAvailibility: any
  initialCandidateAvailibility: any
  filteredCanddiateAvailibility: any
  slectedSlotCheckbox: any
  selectedSlotRadio: any = 0
  newlyGenerateTimeSlots: any = null
  allowedDateObjects: Date[] = [];
  disabledDates: Date[] = [];
  inititalSlotpopupSelectedDate: any
  selectedSlotDateInitialAvailableAvailability = <any>{ inititalData: [] }
  candidaeAvailabilityToogleFull = false

  userSkills = [
    { skillID: 1, yearsOfExperience: 10 }
  ]

  userEmployments = [
    { jobTitle: "Angular dev" }
  ]

  selectedDate: any = [
    // { label: 'Last 7 days' },
    // { label: 'Last 30 days' },
    // { label: 'Last 3 months' },
    // { label: 'Last 6 months' },
    // { label: 'Last 12 months' },
    { label: 'Next 7 days' },
    { label: 'Next 1 month' },
    { label: 'Next 3 months' },
    { label: 'Next 6 months' },
    { label: 'Next 12 months' },
  ];

  scoreList = [
    { value: 1 },
    { value: 2 },
    { value: 3 }
  ]

  items = [
    {
      label: 'Update slots',
      command: (data: any) => {
        this.showSlotPopup = true
      },
    },
    {
      label: 'Request for availability',
      command: (data: any) => {
        this.showMailsentPopup = true
      },
    },
    {
      label: 'Interviewer Details',
      command: () => {
        this.showInterviewPopup = true
      },
    }
  ];

  canddiateItems = [
    {
      label: 'Update slots',
      command: (data: any) => {
        this.showSlotPopup = true
        this.fetchSlotsAlowedDate('candidate')
      },
    },
    {
      label: 'Request for availability',
      command: (data: any) => {
        this.showMailsentPopup = true
      },
    },
  ];

  loginData: any = '';
  showInterviewPopup = false
  showMailsentPopup = false
  showSlotPopup = false
  showRoundPopup = false
  totalRecord = 10
  rowPerpage = 10
  addSlotType: any
  currentActiveRound = 0

  availableSlot = [
    { value: "08:00 PM" },
    { value: "09:00 PM" },
    { value: "10:00 PM" },
    { value: "11:00 PM" }
  ]

  images = {
    banner2: `${environment.imageSrc}/logo.png`,
    companyDown: `${environment.imageSrc}/dwn-comp-icon.png`,
    jobDown: `${environment.imageSrc}/dwn-job-icon.png`,
    interviewerDown: `${environment.imageSrc}/dwn-inter-icon.png`,
    sucess: `${environment.imageSrc}/sucess-icon.png`,
    error: `${environment.imageSrc}/error.gif`,
    fp: `${environment.imageSrc}/forgot-password.png`,
  };
  timeArray: any
  availabilityFormGroup: FormGroup = new FormGroup({})
  obs: Subscription = new Subscription

  constructor(
    private loader: LoadingSpinnerService,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private availabilityServuce: AvailabilityService,
    private jobPostService: JobPostService,
    private candidateService: CandidateService,
    private toastService: MessageService,
    private conversionSrvc: NewConversionService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {

  }
  pageNo = 1
  pageSize = 10
  totalData = 10

  ngOnInit(): void {

    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }

      this.route.queryParamMap.subscribe((params: any) => {
        // console.log(params);
        if (params?.params) {
          this.selectedCandidateId = params?.params?.userID
          this.selectedJobId = params?.params?.jobId
          this.fetchJobDetails()
        }
      })
    }

    this.searchSubscription = this.searchSubject
      .pipe(debounceTime(500))
      .subscribe((data: string) => {
        this.filterParams.pageOffSet = 1;
        this.fetchJobDetails();
      });

    this.availabilityFormGroup = this.fb.group({
      data: new FormArray([this.createWeeklyHours()])
    })

    this.timeArray = this.availabilityServuce.generateTimeArray()
    this.resetFilterParams();
  }

  public yrsStr: string = '';
  private searchSubject: Subject<string> = new Subject();
  private searchSubscription: any;

  ngOnDestroy() {
    this.searchSubscription.unsubscribe();
  }

  searchStrChanged(value: string) {
    this.searchSubject.next(value);
  }


  get getDateArray() {
    return this.availabilityFormGroup.get('data') as FormArray
  }


  createWeeklyHours(fetchedValue?: any) {
    return new FormGroup({
      startTime: new FormControl(fetchedValue?.startTime ? fetchedValue?.startTime : null, { nonNullable: true, validators: [Validators.required] }),
      endTime: new FormControl(fetchedValue?.endTime ? fetchedValue?.endTime : null, { nonNullable: true, validators: [Validators.required] }),
    })
  }


  addData(data?: any) {
    this.getDateArray.push(this.createWeeklyHours(data))
  }

  removeArrayData(index: any) {
    this.getDateArray.removeAt(index)
  }


  validateTime(index: number, timeType: any): void {
    let temp = this.getDateArray.value
    const startTime = temp[index][timeType];
    for (let i = 0; i < temp.length; i++) {
      if (i !== index) {
        const existingStart = temp[i].startTime;
        const existingEnd = temp[i].endTime;
        console.log(this.isTimeInRange(startTime, existingStart, existingEnd))

        if (this.isTimeInRange(startTime, existingStart, existingEnd)) {

          this.toastService.add({
            severity: 'error',
            summary: 'Invalid time error',
            detail: `Time slot overlap with another set of time intervals`,
            life: 2500
          });

          this.getDateArray.controls[index].get('startTime')?.setValue(null);
          this.getDateArray.controls[index].get('endTime')?.setValue(null);
          return;
        }
      }
    }
  }

  isTimeInRange(time: string, start: string, end: string | null): boolean {
    const startTime = this.convertToMinutes(start);
    const endTime = end ? this.convertToMinutes(end) : Infinity;
    const checkTime = this.convertToMinutes(time);
    return checkTime >= startTime && checkTime < endTime;
  }

  convertToMinutes(timeString: string): number {
    const [time, period] = timeString.split(' ');
    const [hoursStr, minutesStr] = time.split(':');
    let hours = parseInt(hoursStr);
    const minutes = parseInt(minutesStr);

    if (hours === 12 && period === 'AM') {
      hours = 0;
    } else if (hours === 12 && period === 'PM') {
      hours = 12;
    } else if (period === 'PM' && hours !== 12) {
      hours += 12;
    }
    return hours * 60 + minutes;
  }


  checkFromTime(index: any) {
    let temp = this.getDateArray.value;

    if (this.isTimeGreaterThan(temp[index].startTime, temp[index].endTime)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Invalid time error',
        detail: `Please enter a time greater than ${temp[index].startTime}`,
        life: 2500
      });
      this.getDateArray.controls[index].get('endTime')?.setValue(null);
    } else {
      let sameTimeSlotIndex = temp.findIndex((slot: any, i: any) =>
        i !== index && slot.startTime === temp[index].startTime && slot.endTime === temp[index].endTime
      );

      if (sameTimeSlotIndex !== -1) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid time error',
          detail: `Selected time slot already exists.`,
          life: 2500
        });
        this.getDateArray.controls[index].get('endTime')?.setValue(null);
      }
    }
  }

  isTimeGreaterThan(firstTime: any, secondTime: any) {
    // Check if secondTime is '12:00 AM'
    if (secondTime.trim() === firstTime.trim()) {
      return false;
    }
    if (secondTime.trim() === '12:00 AM') {
      return false;
    }

    // Create Date objects for comparison
    const firstDate = new Date('2000-01-01 ' + firstTime);
    const secondDate = new Date('2000-01-01 ' + secondTime);

    // Compare the times
    return firstDate.getTime() >= secondDate.getTime();
  }


  onChangeSelectDate(event: any) {
    this.filterParams.maxDate = new Date();
    this.filterParams.minDate = new Date();
    // if (event.value === 'Last 7 days') {
    //   this.filterParams.minDate.setDate(new Date().getDate() - 6);
    // } else if (event.value === 'Last 30 days') {
    //   this.filterParams.minDate.setMonth(new Date().getMonth() - 1);
    // } else if (event.value === 'Last 3 months') {
    //   this.filterParams.minDate.setMonth(new Date().getMonth() - 3);
    // } else if (event.value === 'Last 6 months') {
    //   this.filterParams.minDate.setMonth(new Date().getMonth() - 6);
    // } else if (event.value === 'Last 12 months') {
    //   this.filterParams.minDate.setFullYear(new Date().getFullYear() - 1);
    // }
    if (event.value === 'Next 1 month') {
      this.filterParams.maxDate.setMonth(new Date().getMonth() + 1);
    } else if (event.value === 'Next 7 days') {
      this.filterParams.maxDate.setDate(new Date().getDate() + 7);
    } else if (event.value === 'Next 3 months') {
      this.filterParams.maxDate.setMonth(new Date().getMonth() + 3);
    } else if (event.value === 'Next 6 months') {
      this.filterParams.maxDate.setMonth(new Date().getMonth() + 6);
    } else if (event.value === 'Next 12 months') {
      this.filterParams.maxDate.setFullYear(new Date().getFullYear() + 1);
    }
    this.fetchInterviewerandAvailability()
  }

  resetFilterParams() {
    this.filterParams = {
      searchParameter: '',
      score: null,
      minDate: new Date(),
      maxDate: new Date(),
      status: [],
      jobTypeID: [],
      jobPostedby: [],
      pageOffSet: 1,
      pageSize: 10,
      sortByNew: true,
      companyID: this.loginData.companyID,
    };

    this.filterParams.maxDate.setDate(
      this.filterParams.maxDate.getDate() + 7);

    this.selectDate = 'Next 7 days';
  }


  onChangeDate() {
    this.selectDate = '';
  }

  onPageChange(e: any) {
    this.filterParams.pageOffSet = e.page + 1
    this.filterParams.pageSize = e.rows
    this.fetchInterviewerandAvailability()
  }

  back() {
    window.history.back()
  }

  scheduleInterview() {

    if (
      this.selectedCandidateAvailability == null ||
      this.seelctedCandidateInterviewDate == null ||
      this.selectedInterviewerAvailability == null ||
      this.selectedInteviewer == null ||
      this.seelctedInterviewerInterviewDate == null
    ) {
      this.toastService.add({
        severity: 'error',
        summary: 'Availability error',
        detail: `Please select appropriate time slot.`,
        life: 2500
      });
      return
    }


    if (this.seelctedCandidateInterviewDate != this.seelctedInterviewerInterviewDate) {
      this.toastService.add({
        severity: 'error',
        summary: 'Availability error',
        detail: `Please select same date to schedule the interview for both interviewer and candidate.`,
        life: 2500
      });
      return
    }


    if (this.selectedInterviewerAvailability.startTime != this.selectedCandidateAvailability.startTime ||
      this.selectedInterviewerAvailability.endTime != this.selectedCandidateAvailability.endTime) {
      this.toastService.add({
        severity: 'error',
        summary: 'Availability error',
        detail: `Please select same time slot to schedule the interview for both interviewer and candidate.`,
        life: 2500
      });
      return
    }

    let temp: any
    if (isPlatformBrowser(this.platformId)) {
      temp = localStorage.getItem('loginData')
      if (temp)
        temp = JSON.parse(temp)
    }

    let formObject = <any>{}

    // formObject.selectedCandidateAvailability = this.selectedCandidateAvailability
    // formObject.seelctedCandidateInterviewDate = this.seelctedCandidateInterviewDate
    // formObject.selectedInterviewerAvailability = this.selectedInterviewerAvailability
    // formObject.selectedInteviewer = this.selectedInteviewer
    // formObject.seelctedInterviewerInterviewDate = this.seelctedInterviewerInterviewDate
    // formObject.jobDetail = this.selectedJobDetails

    formObject.interviewScheduleID = 0
    formObject.scheduleID = 0
    formObject.interviewType = this.selectedJobDetails?.jobPostInterviewDetails[this.currentActiveRound]?.interviewType
    formObject.title = `${this.selectedJobDetails?.title} interview for round ${this.currentActiveRound + 1}`
    formObject.cityID = this.selectedJobDetails?.jobPostLocations[0]?.cityID
    formObject.startTime = this.candidateService.convertToTargetTimeZoneSet(this.selectedCandidateAvailability.startTime)
    formObject.endTime = this.candidateService.convertToTargetTimeZoneSet(this.selectedCandidateAvailability.endTime)
    formObject.candidateUserID = this.selectedCandidateDetails.userID
    formObject.interviewerUserID = this.selectedInteviewer
    formObject.timeZoneID = 1
    formObject.status = "Scheduled"
    formObject.InteviewDate = new Date(this.seelctedCandidateInterviewDate)
    this.candidateService.getValue(this.selectedJobDetails?.jobPostInterviewDetails[this.currentActiveRound]?.interviewType, 'interviewTypeID').subscribe((e: any) => {
      formObject.interviewLocationType = e
    })

    formObject.jobPostID = Number(this.selectedJobId)
    formObject.currentRound = this.currentActiveRound + 1
    formObject.roomDetails = ""
    formObject.interviewParticipants = [
      {
        "interviewParticipantID": 0,
        "userID": this.selectedInteviewer,
        "userType": "Interviewer",
        "isExternal": true,
        "isHost": true,
        "interviewScheduleID": 0,
        "scheduleID": 0
      },
      {
        "interviewParticipantID": 0,
        "userID": this.selectedCandidateDetails.userID,
        "userType": "Candidate",
        "isExternal": false,
        "isHost": false,
        "interviewScheduleID": 0,
        "scheduleID": 0
      }
    ]
    formObject.createdBy = temp.email
    formObject.createdDate = new Date(Date.now())
    formObject.modifiedBy = temp.email
    formObject.modifiedDate = new Date(Date.now())

    formObject.isActive = true
    formObject.isDeleted = true

    // console.log(formObject);
    // return

    this.loader.showLoading()

    this.jobPostService.scheduleInterview(formObject).subscribe({
      next: (data: any) => {
        console.log(data);
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: data.message,
          life: 2500
        });
        window.history.back();
        this.loader.hideLoading()
      },
      error: (err: any) => {
        let errormessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: errormessage,
          life: 2500
        });
        this.loader.hideLoading()
      }
    })

  }

  fetchJobDetails() {


    this.loader.showLoading()
    this.jobPostService.getJobPostByJobPostId(this.selectedJobId).subscribe({
      next: (data: any) => {
        this.selectedJobDetails = data.data
        this.loader.hideLoading()
        this.fetchCanddiateDetails()
      },
      error: (err: any) => {
        let errormessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: errormessage,
          life: 2500
        });

        this.loader.hideLoading()
      }
    })
  }

  fetchCanddiateDetails() {
    this.loader.showLoading()

    this.jobPostService.getCandidateDataById(this.selectedCandidateId).subscribe({
      next: (data: any) => {
        this.selectedCandidateDetails = data.data
        this.loader.hideLoading()
        this.fetchInterviewerandAvailability()
      },
      error: (err: any) => {
        let errormessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: errormessage,
          life: 2500
        });
        this.loader.hideLoading()
      }
    })
  }

  fetchCandidateAvailability() {
    this.loader.showLoading()
    this.candidateService.getCandidateAvailability(this.selectedCandidateId).subscribe({
      next: (data: any) => {
        this.selectedCanddiateAvailibility = data.data;
        this.initialCandidateAvailibility = data.data;
        this.updateAvailibility()
        this.loader.hideLoading();
      },
      error: (err: any) => {
        let errormessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: errormessage,
          life: 2500
        });
        this.loader.hideLoading();
      }
    });
  }

  updateAvailibility() {
    // console.log("change triggered");
    this.filteredCanddiateAvailibility = []
    this.loader.showLoading();

    if (this.selectedCanddiateAvailibility?.userAvailabilityDateTime) {
      this.selectedCanddiateAvailibility?.userAvailabilityDateTime.forEach((e: any) => {
        if (e?.availabilityTimeDTO) {
          e.availabilityTimeDTO = e.availabilityTimeDTO.filter((dat: any) => !dat.isInterviewScheduled);
        }
      });
      this.selectedCanddiateAvailibility.userAvailabilityDateTime = this.selectedCanddiateAvailibility?.userAvailabilityDateTime.filter((e: any) => {
        return e?.availabilityTimeDTO?.length > 0
      })
    }

    if (this.selectedCanddiateAvailibility?.userAvailabilityDayTime) {
      this.selectedCanddiateAvailibility.userAvailabilityDayTime = this.selectedCanddiateAvailibility?.userAvailabilityDayTime.filter((e: any) => {
        return e?.availabilityTimeDTO?.length > 0
      })
    }

    this.filteredCanddiateAvailibility = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.selectedCanddiateAvailibility)))

    if (this.filteredCanddiateAvailibility.length == 0) {
      this.canddiateItems = [
        // {
        //   label: 'Update slots',
        //   command: (data: any) => {
        //     this.showSlotPopup = true
        //     this.fetchSlotsAlowedDate('candidate')
        //   },
        // },
        {
          label: 'Request for availability',
          command: (data: any) => {
            this.showMailsentPopup = true
          },
        },
      ];
    } else {
      this.filteredCanddiateAvailibility = this.mergeAvailabilityTimes(this.filteredCanddiateAvailibility)
      this.canddiateItems = [
        {
          label: 'Update slots',
          command: (data: any) => {
            this.showSlotPopup = true
            this.fetchSlotsAlowedDate('candidate')
          },
        },
        {
          label: 'Request for availability',
          command: (data: any) => {
            this.showMailsentPopup = true
          },
        },
      ];
    }
    console.log(this.filteredCanddiateAvailibility);
    this.loader.hideLoading();
  }

  mergeAvailabilityTimes(availability: any) {
    const merged: any = {};
    availability.forEach((item: any) => {
      const date = item.date.split('T')[0]; // Extract the date part only
      if (!merged[date]) {
        merged[date] = [];
      }
      item.availabilityTimeDTO.forEach((timeSlot: any) => {
        const duplicate = merged[date].find((existingSlot: any) =>
          existingSlot.startTime === timeSlot.startTime &&
          existingSlot.endTime === timeSlot.endTime
        );

        if (!duplicate) {
          merged[date].push(timeSlot);
        }
      });
    });
    const mergedArray = Object.keys(merged).map(date => {
      return {
        date: date,
        availabilityTimeDTO: merged[date]
      };
    });
    return mergedArray;
  }


  fetchInterviewerandAvailability() {

    this.selectedCandidateAvailability = null
    this.seelctedCandidateInterviewDate = null
    this.selectedInterviewerAvailability = null
    this.selectedInteviewer = null
    this.seelctedInterviewerInterviewDate = null

    this.loader.showLoading()

    let formObject = <any>{}
    formObject.start = this.filterParams.minDate
    formObject.end = this.filterParams.maxDate
    formObject.name = this.filterParams.searchParameter
    formObject.CompanyID = this.selectedJobDetails.companyID
    formObject.score = this.filterParams.score
    // formObject.experience = this.selectedJobDetails?.jobPostInterviewDetails[this.currentActiveRound]?.interviewerExperence
    // formObject.skills = []
    // this.selectedJobDetails?.jobPostInterviewDetails[this.currentActiveRound]?.jobPostInterviewRoundSkillDetails.forEach((e: any, index: any) => {
    //   formObject.skills.push(e.skillID)
    // })
    formObject.JobPostID = this.selectedJobId
    formObject.Round = this.currentActiveRound + 1
    formObject.PageOffSet = this.filterParams.pageOffSet
    formObject.PageSize = this.filterParams.pageSize
    console.log(formObject);


    this.candidateService.getInterviewerAndAvailability(formObject).subscribe({
      next: (data: any) => {
        console.log(data);

        this.totalRecord = data.totalPage
        this.interviewerAndAvailability = data.data;
        this.newInterviewAndAvailabilityModel = []
        // console.log(this.interviewerAndAvailability);
        let temp = JSON.parse(JSON.stringify(this.interviewerAndAvailability))
        temp.forEach((daataaa: any) => {
          this.newInterviewAndAvailabilityModel.push(
            {
              selectedInterviewerDetails: daataaa.userProfiles,
              selectedInterviewerAvailability: {
                userAvailabilityDateTime: daataaa.userAvailabilityDateTime,
                userAvailabilityDayTime: daataaa.userAvailabilityDayTime,
                data12: daataaa.data12
              },
              filteredInterviewerAvailability: [],
              score: daataaa.score,
              interviewerMenuItems: [
                {
                  label: 'Update slots',
                  command: (data: any) => {
                    this.showSlotPopup = true
                  },
                },
                {
                  label: 'Request for availability',
                  command: (data: any) => {
                    this.showMailsentPopup = true
                  },
                },
                {
                  label: 'Interviewer Details',
                  command: () => {
                    this.showInterviewPopup = true
                  },
                }
              ],
              selectedInterviewerSlotCheckbox: null,
              selectedInterviewerSlotRadio: null,
              newlyGenerateInterviewerTimeSlots: null,
              selectedInterviewerallowedDateObjects: null,
              selectedInterviewerdisabledDates: null,
              selectedInterviewerinititalSlotpopupSelectedDate: null,
              selectedInterviewerselectedSlotDateInitialAvailableAvailabilitye: null,
              selectedInterviewerAvailabilityToogleFull: false
            }
          )
        })

        this.newInterviewAndAvailabilityModel.forEach((dat: any, index: any) => {
          if (this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime) {
            this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime.forEach((e: any) => {
              if (e?.availabilityTimeDTO) {
                e.availabilityTimeDTO = e.availabilityTimeDTO.filter((dat: any) => !dat.isInterviewScheduled);
              }
            });
            this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability.userAvailabilityDateTime = this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime.filter((e: any) => {
              return e?.availabilityTimeDTO?.length > 0
            })
          }

          if (this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDayTime) {
            this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability.userAvailabilityDayTime = this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDayTime.filter((e: any) => {
              return e?.availabilityTimeDTO?.length > 0
            })
          }

          this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)))

          if (this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.length == 0) {
            this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
              // {
              //   label: 'Update slots',
              //   command: (data: any) => {
              //     this.showSlotPopup = true
              //     this.fetchSlotsAlowedDate('interviewer', index)
              //   },
              // },
              {
                label: 'Request for availability',
                command: (data: any) => {
                  this.showMailsentPopup = true
                },
              },
              {
                label: 'Interviewer Details',
                command: () => {
                  this.selectedInterviewerIndex = index
                  this.showInterviewPopup = true
                },
              }
            ];
          } else {
            this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.mergeAvailabilityTimes(this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability)
            this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
              {
                label: 'Update slots',
                command: (data: any) => {
                  this.showSlotPopup = true
                  this.fetchSlotsAlowedDate('interviewer', index)
                },
              },
              {
                label: 'Request for availability',
                command: (data: any) => {
                  this.showMailsentPopup = true
                },
              },
              {
                label: 'Interviewer Details',
                command: () => {
                  this.selectedInterviewerIndex = index
                  this.showInterviewPopup = true
                },
              }
            ];
          }
        })
        console.log(this.newInterviewAndAvailabilityModel);
        this.fetchCandidateAvailability()
      },
      error: (err: any) => {
        let errormessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: errormessage,
          life: 2500
        });
        this.loader.hideLoading();
      }
    });
  }

  dayMap: any = {
    'Sunday': RRule.SU,
    'Monday': RRule.MO,
    'Tuesday': RRule.TU,
    'Wednesday': RRule.WE,
    'Thursday': RRule.TH,
    'Friday': RRule.FR,
    'Saturday': RRule.SA
  };

  filteroutAvalibility(data: any) {
    let initialAvailibilityData: any = data;

    console.log(data, 'inside interviewer update availability');


    const rangeStartUTC = new Date(this.filterParams.minDate.toISOString());
    const rangeEndUTC = new Date(this.filterParams.maxDate.toISOString());
    let availibilityRange: any = [];

    initialAvailibilityData?.userAvailabilityDayTime?.forEach((avail: any) => {
      let ruleDay = this.dayMap[avail.day];
      const rruleset = new RRuleSet();

      rruleset.rrule(new RRule({
        freq: RRule.WEEKLY,
        byweekday: [ruleDay],
        dtstart: new Date(Date.UTC(
          this.filterParams.minDate.getFullYear(),
          this.filterParams.minDate.getMonth(),
          this.filterParams.minDate.getDate()
        )),
        until: new Date(Date.UTC(
          this.filterParams.maxDate.getFullYear(),
          this.filterParams.maxDate.getMonth(),
          this.filterParams.maxDate.getDate(),
          23, 59, 59
        ))
      }));

      initialAvailibilityData?.userAvailabilityDateTime?.forEach((dateAvailability: any) => {
        const exdate = new Date(dateAvailability.date);
        rruleset.exdate(new Date(Date.UTC(
          exdate.getFullYear(),
          exdate.getMonth(),
          exdate.getDate(),
          0, 0, 0
        )));
      });

      initialAvailibilityData?.data12?.forEach((data: any) => {
        if (data.availabilityTimeDTO.length == 1) {
          const exdate = new Date(data.date);
          rruleset.exdate(new Date(Date.UTC(
            exdate.getFullYear(),
            exdate.getMonth(),
            exdate.getDate(),
            0, 0, 0
          )));
        }
      });

      let weekDaysDateList: any = rruleset.all();
      weekDaysDateList = weekDaysDateList.map((weekDay: any) => {
        let fo = <any>{};
        const date = new Date(weekDay);
        const isoString = date.toISOString();
        fo.date = isoString;
        fo.availabilityTimeDTO = avail.availabilityTimeDTO;
        return fo;
      });

      availibilityRange.push(...weekDaysDateList);
    });

    initialAvailibilityData?.userAvailabilityDateTime.forEach((data: any) => {
      const itemDate = new Date(data.date);
      if (itemDate >= rangeStartUTC && itemDate <= rangeEndUTC) {
        availibilityRange.push(data);
      }
    });

    availibilityRange = availibilityRange.sort((a: any, b: any) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateA - dateB;
    });

    return availibilityRange;

  }

  selectedInterviewerIndex: any
  selectedPopupAvailableData: any

  fetchSlotsAlowedDate(type: any, index?: any) {
    this.selectedInterviewerIndex = index
    this.addSlotType = type
    this.allowedDateObjects = []
    if (type === 'candidate') {
      // this.filteredCanddiateAvailibility.forEach((e: any) => {
      //   this.allowedDateObjects.push(new Date(e.date))
      // })
      this.selectedPopupAvailableData = this.filteredCanddiateAvailibility
    }
    else if (type === 'interviewer') {
      // this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.forEach((e: any) => {
      //   this.allowedDateObjects.push(new Date(e.date))
      // })
      this.selectedPopupAvailableData = this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability
    }
    this.inititalSlotpopupSelectedDate = new Date(this.selectedPopupAvailableData[0].date)
    this.inititalSlotpopupSelectedDate = new Date(this.inititalSlotpopupSelectedDate.getFullYear(), this.inititalSlotpopupSelectedDate.getMonth(), this.inititalSlotpopupSelectedDate.getDate(), 0, 0, 0, 0);
    // this.inititalSlotpopupSelectedDate = new Date(this.allowedDateObjects[0]);
    // this.updateDisabledDates(this.inititalSlotpopupSelectedDate.getMonth() + 1, this.inititalSlotpopupSelectedDate.getFullYear())

    this.updateFormArray(this.inititalSlotpopupSelectedDate)
  }

  updateFormArray(date: any) {
    console.log(date);
    this.getDateArray.clear()
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    let temp = JSON.parse(JSON.stringify(this.selectedPopupAvailableData))

    temp = temp.filter((e: any) => {
      return e.date == formattedDate
    })
    if (temp?.length > 0) {
      let availTimeSlot = temp[0]?.availabilityTimeDTO
      availTimeSlot.forEach((dat: any) => {
        this.addData(dat)
      })
    }
  }


  onMonthChange(event: any): void {
    const month = event.month;
    const year = event.year;
    this.updateDisabledDates(month, year);
  }

  updateDisabledDates(month: number, year: number): void {
    // console.log(year, month);
    const startDate = new Date(year, month - 1, 1); // Correct month adjustment for start date
    const endDate = new Date(year, month, 0); // Correct month adjustment for end date
    const disabledDates: Date[] = [];
    // console.log(startDate);
    // console.log(endDate);
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      if (!this.allowedDateObjects.some(allowedDate =>
        allowedDate.toDateString() === d.toDateString())) {
        disabledDates.push(new Date(d));
      }
    }
    this.disabledDates = disabledDates;
    this.prepareRange(this.addSlotType)
    // console.log(this.disabledDates);
    // console.log(this.allowedDateObjects);
  }

  prepareRange(type: any) {
    let data: any = [];

    if (type === 'candidate') {
      let temp = this.filteredCanddiateAvailibility.filter((e: any) => {
        const selectedDate = new Date(this.inititalSlotpopupSelectedDate);
        const availabilityDate = new Date(e.date);
        return selectedDate.getFullYear() === availabilityDate.getFullYear() &&
          selectedDate.getMonth() === availabilityDate.getMonth() &&
          selectedDate.getDate() === availabilityDate.getDate();
      });

      if (temp.length > 0) {
        data = temp[0].availabilityTimeDTO;
      }
    }
    else if (type === 'interviewer') {
      let temp = this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].filteredInterviewerAvailability.filter((e: any) => {
        const selectedDate = new Date(this.inititalSlotpopupSelectedDate);
        const availabilityDate = new Date(e.date);
        return selectedDate.getFullYear() === availabilityDate.getFullYear() &&
          selectedDate.getMonth() === availabilityDate.getMonth() &&
          selectedDate.getDate() === availabilityDate.getDate();
      });

      if (temp.length > 0) {
        data = temp[0].availabilityTimeDTO;
      }
    }
    this.selectedSlotDateInitialAvailableAvailability = { inititalData: data };
    data.forEach((e: any, index: any) => {
      this.selectedSlotDateInitialAvailableAvailability[index] = this.availabilityServuce.generateTimeSlots(e.startTime, e.endTime);
    });
    this.slectedSlotCheckbox = null
    this.newlyGenerateTimeSlots = null
    this.selectedSlotRadio = 0
    // console.log(this.selectedSlotDateInitialAvailableAvailability);
  }

  closeSlotPopup() {
    this.showSlotPopup = false
    this.slectedSlotCheckbox = null
    this.selectedSlotRadio = 0
    this.newlyGenerateTimeSlots = null
  }


  finalPayload(newDateData: any, initialDateData: any) {
    let initialData: any = { userAvailabilityDateTime: initialDateData.userAvailabilityDateTime, userAvailabilityDayTime: [] }
    let finlaData: any = { userAvailabilityDateTime: newDateData.userAvailabilityDateTime, userAvailabilityDayTime: [] }

    initialData.userAvailabilityDateTime = initialData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(fo.date)
      return fo
    })

    // Object.keys(initialDateData.userAvailabilityDayTime).forEach((val: any) => {
    //   if (!val.startsWith('avail')) {
    //     let innerFormObject = <any>{}
    //     innerFormObject.availabilityTimeDTO = initialDateData.userAvailabilityDayTime[val]
    //     innerFormObject.day = val
    //     initialData.userAvailabilityDayTime.push(innerFormObject)
    //   }
    // })

    finlaData.userAvailabilityDateTime = finlaData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(fo.date)
      return fo
    })

    // Object.keys(newDayData).forEach((val: any) => {
    //   if (!val.startsWith('avail')) {
    //     let innerFormObject = <any>{}
    //     innerFormObject.availabilityTimeDTO = newDayData[val]
    //     innerFormObject.day = val
    //     finlaData.userAvailabilityDayTime.push(innerFormObject)
    //   }
    // })

    console.log({ initialData });
    console.log({ finlaData });

    let finalUtc = this.availabilityServuce.mergeSameDateDataSet(this.availabilityServuce.getCurrentTimezoneDateTimeset(finlaData))
    let initialUtc = this.availabilityServuce.mergeSameDateDataSet(this.availabilityServuce.getCurrentTimezoneDateTimeset(initialData))

    finalUtc.userAvailabilityDateTime = finalUtc.userAvailabilityDateTime.filter((e: any) => {
      return !e?.isInterviewScheduled
    })

    finalUtc.userAvailabilityDateTime = finalUtc.userAvailabilityDateTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })
    finalUtc.userAvailabilityDayTime = finalUtc.userAvailabilityDayTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })

    initialUtc.userAvailabilityDateTime = initialUtc.userAvailabilityDateTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })
    initialUtc.userAvailabilityDayTime = initialUtc.userAvailabilityDayTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })

    console.log({ initialUtc });
    console.log({ finalUtc });


    let filteredData = this.conversionSrvc.adjustAvailabilityData(initialUtc, finalUtc)

    filteredData.userAvailabilityDateTime = filteredData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(e?.date)
      return fo
    })
    console.log({ filteredData });

    return filteredData
  }

  convertToDateISOString(dateString: any): string {
    if (typeof dateString == 'object') {
      let dateObj = new Date(dateString);
      dateObj.setDate(dateObj.getDate() + 1);
      dateObj.setUTCHours(0, 0, 0, 0);
      let midnightUTCString = dateObj.toISOString();
      return midnightUTCString;
    } else {

      if (dateString.includes('T')) {
        return `${dateString.split('T')[0]}T00:00:00.000Z` // Return as-is
      } else {
        return `${dateString}T00:00:00.000Z`;
      }
    }
  }


  updateSlot() {

    if (this.addSlotType == 'candidate') {
      // console.log(this.newlyGenerateTimeSlots);
      // console.log(this.inititalSlotpopupSelectedDate);
      // console.log(this.getDateArray.value);
      // console.log(this.initialCandidateAvailibility);

      let initialData = JSON.parse(JSON.stringify(this.initialCandidateAvailibility))
      let finalData = JSON.parse(JSON.stringify(this.initialCandidateAvailibility))
      let selectedDate = this.convertToDateISOString(this.inititalSlotpopupSelectedDate)
      let count = 0
      finalData.userAvailabilityDateTime.forEach((innerE: any) => {
        if (this.convertToDateISOString(innerE.date) == selectedDate) {
          count++
          innerE.availabilityTimeDTO = [...this.getDateArray.value]
        }
      })

      if (count == 0) {
        finalData.userAvailabilityDateTime.push(
          {
            date: selectedDate,
            availabilityTimeDTO: [...this.getDateArray.value]
          }
        )
      }

      let finalResult = this.finalPayload(finalData, initialData)

      let logdata: any = localStorage.getItem('loginData');
      let loginData: any = logdata ? JSON.parse(logdata) : null;
      let formObject = <any>{}
      formObject.userAvailabilityDateTime = []
      formObject.userAvailabilityDateTime = finalResult?.userAvailabilityDateTime
      formObject.userAvailabilityDayTime = []
      formObject.createdDate = new Date()
      formObject.userId = this.selectedCandidateId;
      formObject.createdBy = loginData?.email
      formObject.dataChangedToUtc = true
      // console.log(formObject);
      // return
      this.availabilityServuce.setAvailability(formObject).subscribe({
        next: (data: any) => {
          this.ngOnInit()
          this.loader.hideLoading();
        },
        error: (err: any) => {
          let errormessage: any = sessionStorage.getItem('errorMassage')
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: errormessage,
            life: 2500
          });
          this.loader.hideLoading();
        }
      });

    }

    else if (this.addSlotType == 'interviewer') {
      // console.log(this.newlyGenerateTimeSlots);
      // console.log(this.inititalSlotpopupSelectedDate);

      let initialData = JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerAvailability))
      let finalData = JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerAvailability))
      let selectedDate = this.convertToDateISOString(this.inititalSlotpopupSelectedDate)
      let count = 0
      finalData.userAvailabilityDateTime.forEach((innerE: any) => {
        if (this.convertToDateISOString(innerE.date) == selectedDate) {
          count++
          innerE.availabilityTimeDTO = [...this.getDateArray.value]
        }
      })

      if (count == 0) {
        finalData.userAvailabilityDateTime.push(
          {
            date: selectedDate,
            availabilityTimeDTO: [...this.getDateArray.value]
          }
        )
      }

      let finalResult = this.finalPayload(finalData, initialData)

      let logdata: any = localStorage.getItem('loginData');
      let loginData: any = logdata ? JSON.parse(logdata) : null;
      let formObject = <any>{}
      formObject.userAvailabilityDateTime = []
      formObject.userAvailabilityDayTime = []
      formObject.createdDate = new Date()
      formObject.userId = this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerDetails.userID;
      formObject.createdBy = loginData?.email

      formObject.userAvailabilityDateTime = finalResult?.userAvailabilityDateTime
      formObject.userAvailabilityDayTime = []
      formObject.dataChangedToUtc = true

      console.log(formObject);
      this.availabilityServuce.setAvailability(formObject).subscribe({
        next: (data: any) => {
          this.ngOnInit()
          this.loader.hideLoading();
        },
        error: (err: any) => {
          let errormessage: any = sessionStorage.getItem('errorMassage')
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: errormessage,
            life: 2500
          });
          this.loader.hideLoading();
        }
      });

    }


    this.closeSlotPopup()
  }

  convertDate(dateString: any) {
    let date = new Date(dateString);
    date.setDate(date.getDate() + 1);
    let year = date.getUTCFullYear();
    let month = String(date.getUTCMonth() + 1).padStart(2, '0'); // getUTCMonth() is 0-indexed
    let day = String(date.getUTCDate()).padStart(2, '0');
    let hours = "00";
    let minutes = "00";
    let seconds = "00";
    let isoString = `${year}-${month}-${day}T${hours}:${minutes}:${seconds}Z`;
    console.log(isoString);
    return isoString;
  }

  selectedTimeSlot(index: any) {
    console.log("Selected initial data:", this.selectedSlotDateInitialAvailableAvailability?.inititalData[index]);
    console.log("Selected checkbox:", this.slectedSlotCheckbox);
    const startTime = this.selectedSlotDateInitialAvailableAvailability?.inititalData[index].startTime;
    const endTime = this.selectedSlotDateInitialAvailableAvailability?.inititalData[index].endTime;
    console.log("Calling createTimeSlots with start time:", startTime, "and end time:", endTime, "and interval times:", this.slectedSlotCheckbox);
    if (this.slectedSlotCheckbox && this.slectedSlotCheckbox.length > 0) {
      const timeSlots = this.availabilityServuce.createTimeSlots(startTime, endTime, this.slectedSlotCheckbox);
      this.newlyGenerateTimeSlots = timeSlots
    }
    else {
      this.newlyGenerateTimeSlots = null
    }
    console.log("Generated time slots:", this.newlyGenerateTimeSlots);
  }

  expandSelectedSlorRadioSection() {
    this.slectedSlotCheckbox = null
    this.newlyGenerateTimeSlots = null
  }


  selectInterviewerAvailability(mainData: any, dateData: any, timeSlot: any) {

    this.selectedInterviewerAvailability = timeSlot
    this.selectedInteviewer = mainData.selectedInterviewerDetails.userID
    this.seelctedInterviewerInterviewDate = dateData.date

    // console.log(this.selectedInterviewerAvailability);
    // console.log(this.selectedInteviewer);
    // console.log(this.seelctedInterviewerInterviewDate);
    // console.log(this.filteredCanddiateAvailibility);

    const selectedStartTime = this.selectedInterviewerAvailability.startTime;
    const selectedEndTime = this.selectedInterviewerAvailability.endTime;
    const selectedDate = this.seelctedInterviewerInterviewDate;

    for (const availability of this.filteredCanddiateAvailibility) {
      if (availability.date === selectedDate) {
        for (const timeSlot of availability.availabilityTimeDTO) {
          if (timeSlot.startTime === selectedStartTime && timeSlot.endTime === selectedEndTime) {
            this.selectCanddiateAvailability(availability, timeSlot);
            return;
          }
        }
      }
    }

  }

  selectCanddiateAvailability(dateData: any, timeSlot: any) {
    console.log(dateData);
    console.log(timeSlot);
    this.selectedCandidateAvailability = timeSlot
    this.seelctedCandidateInterviewDate = dateData.date

    // console.log(this.selectedCandidateAvailability);
    // console.log(this.seelctedCandidateInterviewDate);
  }

}
