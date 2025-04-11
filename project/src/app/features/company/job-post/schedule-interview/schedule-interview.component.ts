import { booleanAttribute, BootstrapOptions, Component, HostListener, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser, JsonPipe } from '@angular/common';
import { AbstractControl, AsyncValidatorFn, FormArray, FormBuilder, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { PostJobService } from '../post-job.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { Observable, Subject, Subscription, debounceTime, lastValueFrom, of } from 'rxjs';
import { JobPostService } from '../job-post.service';
import { CandidateService } from '../../../candidate/candidate.service';
import { datetime, RRule, RRuleSet, rrulestr } from 'rrule'
import { AvailabilityService } from '../../../../shared/components/weekly-hours/weekly-hour.service';
import moment from 'moment';
import { ToastrService } from 'ngx-toastr';
import { MessageService } from 'primeng/api';
import { NewCalendarConversionService } from '../../../../shared/components/calendar-new/newCalendarConversion.service';
import { NewConversionService } from '../../../../shared/components/weekly-hours/new-timeConversion.service';
import { CompanyService } from '../../services/company.service';

interface AvailabilityTimeDTO {
  startTime: string;
  endTime: string;
  isInterviewScheduled?: boolean; // Optional for day availability
  isMatchingDate?: boolean;
}

interface UserAvailabilityDateTime {
  date: string; // ISO date string
  availabilityTimeDTO: AvailabilityTimeDTO[];
}

interface UserAvailabilityDayTime {
  day: string; // Day name
  availabilityTimeDTO: AvailabilityTimeDTO[];
}

interface UserAvailability {
  userAvailabilityDateTime: UserAvailabilityDateTime[];
  userAvailabilityDayTime: UserAvailabilityDayTime[];
}

interface CandidateScheduledDateTime {
  date: string; 
  availabilityTimeDTO: AvailabilityTimeDTO[];
}

interface InterviewerScheduledDateTime {
  userId: number;
  date: string; 
  startTime: string;
  endTime: string;
}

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
  availabilityForAddSlots: any;
  slectedSlotCheckbox: any
  selectedSlotRadio: any = 0
  newlyGenerateTimeSlots: any = null
  allowedDateObjects: Date[] = [];
  disabledDates: Date[] = [];
  inititalSlotpopupSelectedDate: any
  selectedSlotDateInitialAvailableAvailability = <any>{ inititalData: [] }
  candidaeAvailabilityToogleFull = false
  addSlotsToogleFull = false
  showSlotPopupAdd: boolean = false

  userSkills = [
    { skillID: 1, yearsOfExperience: 10 }
  ]

  userEmployments = [
    { jobTitle: "Angular dev" }
  ]

  selectedDate: any = [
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
  currentRoundToSchedule = 0
  totalRounds = 0
  availableSlot = [
    { value: "08:00 PM" },
    { value: "09:00 PM" },
    { value: "10:00 PM" },
    { value: "11:00 PM" }
  ]

  images = {
    banner2: `/assets/app-images/logo.png`,
    companyDown: `/assets/app-images/dwn-comp-icon.png`,
    jobDown: `/assets/app-images/dwn-job-icon.png`,
    interviewerDown: `/assets/app-images/dwn-inter-icon.png`,
    sucess: `/assets/app-images/sucess-icon.png`,
    error: `/assets/app-images/error.gif`,
    fp: `/assets/app-images/forgot-password.png`,
  };
  timeArray: any
  availabilityFormGroup: FormGroup = new FormGroup({})
  obs: Subscription = new Subscription
  reasonForSpecialRound: string = '';
  isSpecialRound: boolean = false;
  interviewForm!: FormGroup;
  filteredInterviewers: { label: string; value: string }[] = [];
  showAddInterviewer:boolean = false;
  interviewerTypes = [
    { label: 'Internal', value: 'internal' },
    { label: 'External', value: 'external' },
    { label: 'New Interviewer', value: 'newinterviewer' }
  ];
  selectedInterviewerType: string = '';
  public routerSubscription: Subscription | undefined;
  selectedInteviewerEmail: string = '';
  jobPostCode: string = '';
  isNewInterviewer:boolean = false;
  isManualScheduleRound:boolean = false;
  isScheduleInterviewButtonDisabled:boolean = false
  isComanyHasCreditBalance: boolean = true;
  isSlotSelectedForNewInterviewer: boolean = false;
  candidateScheduledDateTime: any[] = [];
  interviewerScheduledDateTime: any[] = [];
  interviewScheduleID: number = 0;
  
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
    private loadingService: LoadingSpinnerService,
    private companyService: CompanyService,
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

        if (params?.params) {
          this.selectedCandidateId = params?.params?.userID
          this.interviewScheduleID = params?.params?.interviewScheduleID;
          this.selectedJobId = params?.params?.jobId
          if (params?.params?.scheduleRound && params?.params?.scheduleRound === 'special') {
            this.isSpecialRound = true;
            let currentRound = +params?.params?.currentRound || 0
            if (currentRound !== 0) {
              this.currentActiveRound = currentRound;
            } else if(currentRound === 0){
              this.currentActiveRound = 1
            }
            this.currentRoundToSchedule = currentRound
            this.totalRounds = +params?.params?.totalRounds || 0
          } else if (params?.params?.scheduleRound && params?.params?.scheduleRound === 'manual') {
            this.isManualScheduleRound = true;
            this.isSpecialRound = true;
            let currentRound = +params?.params?.currentRound || 0
            if (currentRound !== 0) {
              this.currentActiveRound = currentRound;

            } else if(currentRound === 0){
              this.currentActiveRound = 1
            }
            this.currentRoundToSchedule = currentRound
            this.totalRounds = +params?.params?.totalRounds || 0
          }
          this.jobPostCode = params?.params?.jobPostCode
          if (this.isSpecialRound) {
            const reasonForSpecial = localStorage.getItem('reasonForSpecialRound');
            this.reasonForSpecialRound = reasonForSpecial ? JSON.parse(reasonForSpecial) : '';
          }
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

    this.checkCreditBalance();

    if (this.isSpecialRound) {
      this.routerSubscription = this.router.events.subscribe((event) => {
        if (event instanceof NavigationStart) {
          this.handleNavigation(event.url);
        }
      });
  
      this.interviewForm = this.fb.group({
        interviewerEmail: [{ value: null, disabled: true }, [Validators.required]],
        newInterviewerEmail: [{ value: null, disabled: true }, [Validators.required]],
        interviewerType: ['', Validators.required],
      }, { asyncValidators: this.customValidator() });
    }
  }

  customValidator(): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      const interviewerEmail = control.get('interviewerEmail')?.value;
      const email = control.get('newInterviewerEmail')?.value;
  
      const emailPattern = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
      const isValidEmail = email ? emailPattern.test(email) : true;
  
      const valid = !!interviewerEmail || isValidEmail;
      return valid ? of(null) : of({ atLeastOneEmailRequired: true });
    };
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
    if(!this.isComanyHasCreditBalance){
      this.toastService.add({
        severity: 'error',
        summary: 'Credit Balance',
        detail: `Please have sufficient credit points to schedule an interview!`,
        life:3000
      });  
      return
    }
    this.isScheduleInterviewButtonDisabled = true
    this.loader.showLoading()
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
      this.isScheduleInterviewButtonDisabled = false
      this.loader.hideLoading()
      return
    }

    if (this.seelctedCandidateInterviewDate != this.formatDate(this.seelctedInterviewerInterviewDate)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Availability error',
        detail: `Please select same date to schedule the interview for both interviewer and candidate.`,
        life: 2500
      });
      this.isScheduleInterviewButtonDisabled = false
      this.loader.hideLoading()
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
      this.isScheduleInterviewButtonDisabled = false
      this.loader.hideLoading()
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
    formObject.status = "InterviewScheduled"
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
    formObject.isDeleted = false

    let startTimeUTC = new Date(`${this.seelctedCandidateInterviewDate} ${formObject.startTime} UTC`).toISOString();

    if (this.isSpecialRound || this.isManualScheduleRound) {
      if(this.isManualScheduleRound){
        this.isSpecialRound = false;
      }
      let duration = this.calculateDuration(this.selectedCandidateAvailability.startTime, this.selectedCandidateAvailability.endTime);
      let payload: any = {
        "jobPostCode": this.jobPostCode,
        "startTime": startTimeUTC,
        "round": this.currentRoundToSchedule,
        "candidateEmail": this.selectedCandidateDetails?.user?.email,
        "interviewerEmail": this.selectedInteviewerEmail,
        "duration": duration,
        "isforceSchedule": true,
        "isSpecialRound": this.isSpecialRound,
        "specialRoundReason": this.reasonForSpecialRound,
        "createdBy": this.loginData?.email,
        "isReschedule": this.interviewScheduleID > 0 ? true : false,
        "rescheduleInterviewID": this.interviewScheduleID,
      }
      this.jobPostService.scheduleSpecialInterview(payload).subscribe({
        next: (data: any) => {
          this.isScheduleInterviewButtonDisabled = true
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: data.message,
            life: 2500
          });
          setTimeout(() => {
            window.history.back();
          }, 2500); 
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
    } else {
      this.jobPostService.scheduleInterview(formObject).subscribe({
        next: (data: any) => {
          this.isScheduleInterviewButtonDisabled = true
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: data.message,
            life: 2500
          });
          setTimeout(() => {
            window.history.back();
          }, 2500); 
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

  updateAvailibility() {
    
    this.filteredCanddiateAvailibility = []
    this.loader.showLoading();
    this.sliceCandidateSlotTime()

    if (this.selectedCanddiateAvailibility?.userAvailabilityDateTime) {
      this.selectedCanddiateAvailibility?.userAvailabilityDateTime.forEach((e: any) => {
        if (e?.availabilityTimeDTO) {
          const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
          if (filteredData.length > 0) {
            const formattedData = filteredData.map((item: any) => ({
              ...item,
              date: e.date,
            }));
            this.candidateScheduledDateTime.push(...formattedData);
          }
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
    this.filteredCanddiateAvailibility = this.excludeScheduledInterviewsForCandidate(this.filteredCanddiateAvailibility)
    
    if (this.filteredCanddiateAvailibility.length == 0) {
      this.canddiateItems = [
        {
          label: 'Add slots',
          command: (data: any) => {
            this.showSlotPopup = true
            this.fetchSlotsAlowedDate('candidate')
          },
        },
        {
          label: 'Request for availability',
          command: (data: any) => {
            this.requestForAvailability('candidate' , 0)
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
            this.requestForAvailability('candidate', 0)
          },
        },
      ];
    }
    if(this.isSpecialRound){
      this.markMatchingSlotWithInterviewer()
    }
    this.availabilityForAddSlots = JSON.parse(JSON.stringify(this.filteredCanddiateAvailibility))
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

  isMatchingWithCandidate(nestedInnerData: any, interviewerDate: string): boolean {
    const formattedDate = this.formatDate(interviewerDate);
    return this.seelctedCandidateInterviewDate === formattedDate &&
           this.selectedCandidateAvailability?.startTime === nestedInnerData.startTime &&
           this.selectedCandidateAvailability?.endTime === nestedInnerData.endTime;
  }  
  
  getCandidateTimeRanges(): { date: string; startTime: string; endTime: string }[] {
    const result: { date: string; startTime: string; endTime: string }[] = [];
    for (const item of this.filteredCanddiateAvailibility || []) {
      for (const slot of item.availabilityTimeDTO || []) {
        result.push({
          date: this.formatDate(item.date),
          startTime: slot.startTime,
          endTime: slot.endTime
        });
      }
    }
    return result;
  }

  applyCandidateAvailabilityFilter() {
    const candidateTimeSlots = this.getCandidateTimeRanges();
  
    this.newInterviewAndAvailabilityModel.forEach((model: any, index: number) => {
      let filteredAvailability = model.filteredInterviewerAvailability;
  
      filteredAvailability = filteredAvailability.map((day: any) => {
        const formattedDate = this.formatDate(day.date);
        day.date = formattedDate;
  
        day.availabilityTimeDTO = day.availabilityTimeDTO.filter((slot: any) => {
          return candidateTimeSlots.some(candidateSlot =>
            candidateSlot.date === formattedDate &&
            candidateSlot.startTime.trim() === slot.startTime.trim() &&
            candidateSlot.endTime.trim() === slot.endTime.trim()
          );
        });
  
        return day;
      }).filter((day: any) => day.availabilityTimeDTO.length > 0);
  
      this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.mergeAvailabilityTimes(filteredAvailability);
  
      this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = filteredAvailability.length === 0
        ? [
            {
              label: 'Update slots',
              command: (data: any) => {
                this.showSlotPopup = true;
                if (this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer) {
                  this.fetchSlotsAlowedDate('newInterviewer', index);
                  this.isNewInterviewer = true;
                } else {
                  this.fetchSlotsAlowedDate('interviewer', index);
                }
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index);
              },
            },
            {
              label: 'Interviewer Details',
              command: () => {
                this.selectedInterviewerIndex = index;
                this.showInterviewPopup = true;
              },
            }
          ]
        : [
            {
              label: 'Update slots',
              command: (data: any) => {
                this.showSlotPopup = true;
                this.fetchSlotsAlowedDate('interviewer', index);
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index);
              },
            },
            {
              label: 'Interviewer Details',
              command: () => {
                this.selectedInterviewerIndex = index;
                this.showInterviewPopup = true;
              },
            }
          ];
    });
  }  

  fetchCandidateAvailability() {
    debugger
    this.loader.showLoading()
    this.candidateService.getCandidateAvailability(this.selectedCandidateId).subscribe({
      next: (data: any) => {
        this.selectedCanddiateAvailibility = data.data;
        this.initialCandidateAvailibility = data.data;
  
        this.updateAvailibility();
        this.applyCandidateAvailabilityFilter();        
  
        this.loader.hideLoading();
      },
      error: (err: any) => {
        let errormessage: any = sessionStorage.getItem('errorMassage');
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
    formObject.JobPostID = this.selectedJobId
    formObject.Round = this.currentActiveRound
    formObject.PageOffSet = this.filterParams.pageOffSet
    formObject.PageSize = this.filterParams.pageSize
  
    this.candidateService.getInterviewerAndAvailability(formObject).subscribe({
      next: (data: any) => {
  
        this.totalRecord = data.totalPage
        this.interviewerAndAvailability = data.data;
        this.newInterviewAndAvailabilityModel = []
  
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
                    this.requestForAvailability('interviewer', 0)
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
                const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
                if (filteredData.length > 0) {
                  const formattedData = filteredData.map((item: any) => ({
                    ...item,
                    date: e.date,
                    userId: this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerDetails.userID,
                  }));
                  this.interviewerScheduledDateTime.push(...formattedData);
                }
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
  
          if (this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.userID === -1001) {
            this.isSlotSelectedForNewInterviewer = true;
          }
  
          let filteredAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)));    
          filteredAvailability = filteredAvailability.filter((day: any) => day.availabilityTimeDTO?.length > 0);
          this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = filteredAvailability;
  
          if (filteredAvailability.length == 0) {
            this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
              {
                label: 'Update slots',
                command: (data: any) => {
                  this.showSlotPopup = true
                  if (this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer) {
                    this.fetchSlotsAlowedDate('newInterviewer', index)
                    this.isNewInterviewer = true
                  } else {
                    this.fetchSlotsAlowedDate('interviewer', index)
                  }
                },
              },
              {
                label: 'Request for availability',
                command: (data: any) => {
                  this.requestForAvailability('interviewer', index)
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
            this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.mergeAvailabilityTimes(filteredAvailability)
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
                  this.requestForAvailability('interviewer', index)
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
        });
  
        this.fetchCandidateAvailability()
  
        if (this.isSpecialRound) {
          this.addNewInterviewerIfExists()
          this.sliceInterviewerSlotTime()
        }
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
      const currentDate = new Date();
      if (itemDate >= rangeStartUTC && itemDate <= rangeEndUTC) {
        availibilityRange.push(data);
      }else if(this.formatDate(currentDate.toISOString()) === this.formatDate(itemDate.toISOString())){
        availibilityRange.push(data);
        this.isSlotSelectedForNewInterviewer = false;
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
    else if (type === 'interviewer' || type === 'newInterviewer') {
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
    }else{
      this.addData(
        {startTime:'',endTime:''}
      )
    }
    console.log("this.getDateArray::"+JSON.stringify(this.getDateArray.value))
  }

  generateAvailabilityData() {
    const currentDate = new Date();
    const formattedDate = currentDate.toISOString().split('T')[0];
    const formattedStartTime = this.formatTime(currentDate);
  
    return [{
      date: formattedDate,
      availabilityTimeDTO: [{
        startTime: formattedStartTime,
        isInterviewScheduled: false,
        endTime: this.calculateEndTime(formattedStartTime),
        isMatchingDate: false
      }]
    }];
  }
  
  calculateEndTime(startTime: string) {
    const [time, modifier] = startTime.split(' ');
    const [hours, minutes] = time.split(':').map(Number);
    const start = new Date();
    start.setHours(modifier === 'PM' && hours !== 12 ? hours + 12 : hours);
    start.setMinutes(minutes);
    start.setHours(start.getHours() + 1); // Add 1 hour
    return this.formatTime(start);
  }
  
  formatTime(date: Date) {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const modifier = hours >= 12 ? 'PM' : 'AM';
  
    hours = hours % 12; // Convert to 12-hour format
    hours = hours ? hours : 12; // Adjust for 0 hours
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
  
    return `${hours}:${formattedMinutes} ${modifier}`;
  }


  onMonthChange(event: any): void {
    const month = event.month;
    const year = event.year;
    this.updateDisabledDates(month, year);
  }

  updateDisabledDates(month: number, year: number): void {
    
    const startDate = new Date(year, month - 1, 1); // Correct month adjustment for start date
    const endDate = new Date(year, month, 0); // Correct month adjustment for end date
    const disabledDates: Date[] = [];
    
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      if (!this.allowedDateObjects.some(allowedDate =>
        allowedDate.toDateString() === d.toDateString())) {
        disabledDates.push(new Date(d));
      }
    }
    this.disabledDates = disabledDates;
    this.prepareRange(this.addSlotType)
    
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
    
  }

  closeSlotPopup() {
    this.showSlotPopup = false
    this.isNewInterviewer = false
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

    let filteredData = this.conversionSrvc.adjustAvailabilityData(initialUtc, finalUtc)

    filteredData.userAvailabilityDateTime = filteredData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(e?.date)
      return fo
    })
    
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

    this.loader.showLoading();
    if (this.addSlotType == 'candidate') {  
    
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
      
      // return
      this.availabilityServuce.setAvailability(formObject).subscribe({
        next: (data: any) => {
          this.fetchCandidateAvailability()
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

      this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerAvailability = finalData;
      this.newInterviewAndAvailabilityModel.forEach((dat: any, index: any) => {
        if (this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime) {
          this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime.forEach((e: any) => {
            if (e?.availabilityTimeDTO) {
              const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
                if (filteredData.length > 0) {
                  const formattedData = filteredData.map((item: any) => ({
                    ...item,
                    date: e.date,
                    userId: this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerDetails.userID,
                  }));
                  this.interviewerScheduledDateTime.push(...formattedData);
                }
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
        if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.userID === -1001){
          this.isSlotSelectedForNewInterviewer = true;
        }
        this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)))

        if (this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.length == 0) {
          this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
            {
              label: 'Add slots',
              command: (data: any) => {
                this.showSlotPopup = true
                if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer){
                  this.fetchSlotsAlowedDate('newInterviewer', index)
                  this.isNewInterviewer = true
                }else{
                  this.fetchSlotsAlowedDate('interviewer', index)
                }
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index)
                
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
                if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer){
                  this.fetchSlotsAlowedDate('newInterviewer', index)
                  this.isNewInterviewer = true
                }else{
                  this.fetchSlotsAlowedDate('interviewer', index)
                }
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index)
                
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
      if(this.selectedInterviewerIndex === 0){
        let newInterviewAndAvailabilityModelTemp: InterviewerModal[] = [];
        newInterviewAndAvailabilityModelTemp.push(this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex]);
        localStorage.setItem('specialRound-newInterviewer', JSON.stringify(newInterviewAndAvailabilityModelTemp));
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
      this.availabilityServuce.setAvailability(formObject).subscribe({
        next: (data: any) => {
          //this.ngOnInit()
          this.fetchInterviewerandAvailability()
          //this.markMatchingSlotWithInterviewer()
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
    } else if (this.addSlotType == 'newInterviewer') {

      let selectedDate = this.convertToDateISOString(this.inititalSlotpopupSelectedDate)
      this.isSlotSelectedForNewInterviewer = true;
      let count = 0
      if (this.selectedInterviewerIndex === 0) {
        let specialRoundNewInterviewer = localStorage.getItem('specialRound-newInterviewer');
        if (specialRoundNewInterviewer) {
          let finalData = JSON.parse(specialRoundNewInterviewer)
          const userAvailabilityDateTime = finalData[this.selectedInterviewerIndex]?.selectedInterviewerAvailability?.userAvailabilityDateTime;
          if (userAvailabilityDateTime && userAvailabilityDateTime.length > 0) {
            finalData[this.selectedInterviewerIndex].selectedInterviewerAvailability.userAvailabilityDateTime.forEach((innerE: any) => {
              if (this.convertToDateISOString(innerE.date) == selectedDate) {
                count++
                innerE.availabilityTimeDTO = [...this.getDateArray.value]
              }
            })
            this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex] = finalData[this.selectedInterviewerIndex];
          }
        }
      } else {
        let finalData = JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerAvailability))
        finalData.userAvailabilityDateTime.forEach((innerE: any) => {
          if (this.convertToDateISOString(innerE.date) == selectedDate) {
            count++
            innerE.availabilityTimeDTO = [...this.getDateArray.value]
          }
        })
        this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex] = finalData[0];
      }

      if (count == 0) {
        this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerAvailability.userAvailabilityDateTime.push(
          {
            date: selectedDate,
            availabilityTimeDTO: [...this.getDateArray.value]
          }
        )
      }

      this.newInterviewAndAvailabilityModel.forEach((dat: any, index: any) => {
        if (this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime) {
          this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime.forEach((e: any) => {
            if (e?.availabilityTimeDTO) {
              const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
                if (filteredData.length > 0) {
                  const formattedData = filteredData.map((item: any) => ({
                    ...item,
                    date: e.date,
                    userId: this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerDetails.userID,
                  }));
                  this.interviewerScheduledDateTime.push(...formattedData);
                }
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
        if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.userID === -1001){
          this.isSlotSelectedForNewInterviewer = true;
        }
        this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)))

        if (this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.length == 0) {
          this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
            {
              label: 'Add slots',
              command: (data: any) => {
                this.showSlotPopup = true
                if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer){
                  this.fetchSlotsAlowedDate('newInterviewer', index)
                  this.isNewInterviewer = true
                }else{
                  this.fetchSlotsAlowedDate('interviewer', index)
                }
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index)
                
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
                if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer){
                  this.fetchSlotsAlowedDate('newInterviewer', index)
                  this.isNewInterviewer = true
                }else{
                  this.fetchSlotsAlowedDate('interviewer', index)
                }
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index)
                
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
      if(this.selectedInterviewerIndex === 0){
        let newInterviewAndAvailabilityModelTemp: InterviewerModal[] = [];
        newInterviewAndAvailabilityModelTemp.push(this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex]);
        localStorage.setItem('specialRound-newInterviewer', JSON.stringify(newInterviewAndAvailabilityModelTemp));
        // this.newInterviewAndAvailabilityModel = [];
        // this.newInterviewAndAvailabilityModel = newInterviewAndAvailabilityModelTemp;
      }
      let interviewerEmail = this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerDetails.user.email;
      let userAvailabilityDateTime = this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerAvailability.userAvailabilityDateTime;
      let startTime: string = '';
      let endTime: string = '';
      let isSlotTimeNotPresent: boolean = false;
      if (userAvailabilityDateTime && Array.isArray(userAvailabilityDateTime) && userAvailabilityDateTime.length > 0) {
        const firstEntry = userAvailabilityDateTime[0];
        if (firstEntry.availabilityTimeDTO && firstEntry.availabilityTimeDTO.length > 0) {
          const firstAvailability = firstEntry.availabilityTimeDTO[0];
          if (firstAvailability.startTime && firstAvailability.endTime) {
            startTime = firstAvailability.startTime;
            endTime = firstAvailability.endTime;
            isSlotTimeNotPresent = true;
          }
        }
      }
      if (!isSlotTimeNotPresent) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Slot time not present!',
          life: 2500
        });
        this.loader.hideLoading();
      } else {
        //userAvailabilityDateTime
        let payload: any = {
          "date": selectedDate,
          "startTime": startTime,
          "endTime": endTime,
          "createdBy": this.loginData?.email,
          "email": interviewerEmail,
        }
        //this.fetchCandidateAvailability()
        this.availabilityServuce.setAvailabilityForNewInterviewer(payload).subscribe({
          next: (data: any) => {
            this.fetchInterviewerandAvailability()
            //this.markMatchingSlotWithInterviewer()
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
    
    return isoString;
  }

  selectedTimeSlot(index: any) {
    
    
    const startTime = this.selectedSlotDateInitialAvailableAvailability?.inititalData[index].startTime;
    const endTime = this.selectedSlotDateInitialAvailableAvailability?.inititalData[index].endTime;
    
    if (this.slectedSlotCheckbox && this.slectedSlotCheckbox.length > 0) {
      const timeSlots = this.availabilityServuce.createTimeSlots(startTime, endTime, this.slectedSlotCheckbox);
      this.newlyGenerateTimeSlots = timeSlots
    }
    else {
      this.newlyGenerateTimeSlots = null
    }
    
  }

  expandSelectedSlorRadioSection() {
    this.slectedSlotCheckbox = null
    this.newlyGenerateTimeSlots = null
  }

  selectCanddiateAvailability(dateData: any, timeSlot: any) {
    this.selectedCandidateAvailability = timeSlot;
    this.seelctedCandidateInterviewDate = dateData.date;
  
    const selectedStartTime = timeSlot.startTime;
    const selectedEndTime = timeSlot.endTime;
    const selectedDate = this.formatDate(this.seelctedCandidateInterviewDate);
  
    for (const mainData of this.newInterviewAndAvailabilityModel) {
      for (const availability of mainData.filteredInterviewerAvailability) {
        if (availability.date === selectedDate) {
          for (const interviewerSlot of availability.availabilityTimeDTO) {
            if (
              interviewerSlot.startTime === selectedStartTime &&
              interviewerSlot.endTime === selectedEndTime
            ) {
              this.selectedInterviewerAvailability = interviewerSlot;
              this.selectedInteviewer = mainData.selectedInterviewerDetails.userID;
              this.selectedInteviewerEmail = mainData.selectedInterviewerDetails.user.email;
              this.seelctedInterviewerInterviewDate = availability.date;
              return;
            }
          }
        }
      }
    }
  }
  
  selectInterviewerAvailability(mainData: any, dateData: any, timeSlot: any) {
    this.selectedInterviewerAvailability = timeSlot;
    this.selectedInteviewer = mainData.selectedInterviewerDetails.userID;
    this.selectedInteviewerEmail = mainData.selectedInterviewerDetails.user.email;
    this.seelctedInterviewerInterviewDate = dateData.date;
  }

  activeSots:any[] =[]

  selectedAddSlotTime(dateData: any, timeSlot: any){

    const index = this.activeSots.findIndex((active: any) => active.dateData === dateData && active.timeSlot === timeSlot);
    if (index === -1) {
      this.activeSots.push({ dateData, timeSlot });
    } else {
      this.activeSots.splice(index, 1);
    }
  }

  isActive(dateData: any, timeSlot: any): boolean {
    return this.activeSots.some((active: any) => active.dateData === dateData && active.timeSlot === timeSlot);
  }

  onSaveAddSlots(){
 
    let groupedData = this.activeSots.reduce((acc, item) => {
      let date = item.dateData.date;
      let timeSlot = { 
          startTime: item.timeSlot.startTime, 
          endTime: item.timeSlot.endTime 
      };
  
      let existingDateEntry = acc.find((entry: any) => entry.date === date);
      if (existingDateEntry) {
          existingDateEntry.availabilityTimeDTO.push(timeSlot);
      } else {
          acc.push({ date: date, availabilityTimeDTO: [timeSlot] });
      }
  
      return acc;
    }, [] as any)
  
    console.log(groupedData);
    const initialData = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: []
    }

    const finalData = {
      userAvailabilityDateTime: groupedData,
      userAvailabilityDayTime: []
    }

    const finalPayload = this.finalPayload(finalData, initialData)

    let formObject = <any>{}
      formObject.userAvailabilityDateTime = []
      formObject.userAvailabilityDayTime = []
      formObject.createdDate = new Date()
      formObject.userId = this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerDetails.userID;
      formObject.createdBy = this.loginData?.email

      formObject.userAvailabilityDateTime = finalPayload?.userAvailabilityDateTime
      formObject.userAvailabilityDayTime = []
      formObject.dataChangedToUtc = true
    console.log(formObject)
    this.loader.showLoading()
    this.availabilityServuce.setAvailability(formObject).subscribe({
      next: (data: any) => {
        this.showSlotPopupAdd = false;
        this.ngOnInit()
        // this.fetchInterviewerandAvailability()
        //this.markMatchingSlotWithInterviewer()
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
      }})
  }

  closeSlotPopupForAdd(){
    this.showSlotPopupAdd = false
    this.activeSots = [];
  }

  addInterviewerFetchUserDetails(){
    this.interviewerAndAvailability = []//data.data;
    this.newInterviewAndAvailabilityModel = []
    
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
            const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
                if (filteredData.length > 0) {
                  const formattedData = filteredData.map((item: any) => ({
                    ...item,
                    date: e.date,
                    userId: this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerDetails.userID,
                  }));
                  this.interviewerScheduledDateTime.push(...formattedData);
                }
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
      if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.userID === -1001){
        this.isSlotSelectedForNewInterviewer = true;
      }
      this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)))

      if (this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.length == 0) {
        this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
          {
            label: 'Add slots',
            command: (data: any) => {
              this.showSlotPopup = true
              if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer){
                this.fetchSlotsAlowedDate('newInterviewer', index)
                this.isNewInterviewer = true
              }else{
                this.fetchSlotsAlowedDate('interviewer', index)
              }
            },
          },
          {
            label: 'Request for availability',
            command: (data: any) => {
              this.requestForAvailability('interviewer', index)
              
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
              this.requestForAvailability('interviewer', index)
              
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
    
    this.fetchCandidateAvailability()
  }

  hideInterviewPopup(){
    this.showInterviewPopup = false;
  }

  addInterviewer(){
    this.showAddInterviewer = true;
  }

  addInterviewerDetails(newInterviewerEmail: string) {
   
    let newInterviewAndAvailabilityModelTemp: InterviewerModal[] = [];
    this.removeNewInterviewer();
    newInterviewAndAvailabilityModelTemp.push(...this.newInterviewAndAvailabilityModel);
    this.newInterviewAndAvailabilityModel = [];
    let userName = this.extractUsername(newInterviewerEmail);
    let userData = JSON.parse(`{"userID": -1001, "user": { "userID": -1001, "email": "${newInterviewerEmail}", "firstName": "${userName}", "lastname": "", "isNewInterviewer": true }}`);

    this.newInterviewAndAvailabilityModel.push({
      selectedInterviewerDetails: userData,
      selectedInterviewerAvailability: {
        userAvailabilityDateTime: [],
        userAvailabilityDayTime: [],
        data12: []
      },
      filteredInterviewerAvailability: [],
      score: 0,
      interviewerMenuItems: [
        {
          label: 'Add slots',
          command: (data: any) => {
            this.showSlotPopup = true
            this.isNewInterviewer = true
            this.fetchSlotsAlowedDate('newInterviewer', 0)
          },
        },
        {
          label: 'Request for availability',
          command: (data: any) => {
            this.requestForAvailability('interviewer', 0)
            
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
    });
    localStorage.setItem('specialRound-newInterviewer', JSON.stringify(this.newInterviewAndAvailabilityModel));
    this.newInterviewAndAvailabilityModel.push(...newInterviewAndAvailabilityModelTemp);
    this.initializeInterviewerMenuItems()
  }

  removeNewInterviewer() {
    this.newInterviewAndAvailabilityModel = this.newInterviewAndAvailabilityModel.filter(
      (item) => !item.selectedInterviewerDetails?.user?.isNewInterviewer
    );
  }

  fetchAllInterviewers(event: any) {
    const isInternal = event.value === 'internal';
    this.selectedInterviewerType = event.value;
    if (this.selectedInterviewerType !== 'newinterviewer') {
      const email = this.interviewForm.get('interviewerEmail')?.value;
      this.loadingService.showLoading();
      this.companyService.getInterviewers(isInternal, email, this.loginData.companyID).subscribe({
        next: (res: any) => {
          this.loadingService.hideLoading();
  
          /*Remove interviewers from filteredInterviewers who are listed in newInterviewAndAvailabilityModel*/
          let filteredInterviewerstemp: { label: string; value: string }[] = [];
          filteredInterviewerstemp = res.data.map((email: string) => ({
            label: email,
            value: email,
          }));
          const emails = this.newInterviewAndAvailabilityModel.map(item => {
            const email = item?.selectedInterviewerDetails?.user?.email;
            return email;
          });
          const existingEmails = new Set(emails.filter(email => email));
          this.filteredInterviewers = filteredInterviewerstemp
            .filter(interviewer => !existingEmails.has(interviewer.value))
            .map(interviewer => ({
              label: interviewer.label,
              value: interviewer.value,
            }));
          this.interviewForm.get('interviewerEmail')?.enable();
          this.interviewForm.get('interviewerEmail')?.reset();
          this.interviewForm.get('newInterviewerEmail')?.disable();
          this.interviewForm.get('newInterviewerEmail')?.reset();
        },
        error: (err: any) => {
          this.loadingService.hideLoading();
          this.filteredInterviewers = [];
          this.interviewForm.get('interviewerEmail')?.disable();
          this.interviewForm.get('newInterviewerEmail')?.disable();
          this.interviewForm.get('newInterviewerEmail')?.reset();
        }
      });
    } else {
      this.interviewForm.get('interviewerEmail')?.disable();
      this.interviewForm.get('interviewerEmail')?.reset();
      this.interviewForm.get('newInterviewerEmail')?.enable();
      this.interviewForm.get('newInterviewerEmail')?.reset();
    }
  }

  cancelAddInterviewer(){
    this.showAddInterviewer = false;
  }

  onAddInterviewer() {
    this.showAddInterviewer = false;
    const formData = this.interviewForm.value;
    const { interviewerEmail, newInterviewerEmail } = this.interviewForm.value;
    if (this.selectedInterviewerType !== 'newinterviewer') {
      this.interviewForm.get('newInterviewerEmail')?.setValue('');
      this.getInterviewerSlots(interviewerEmail);
    } else if (this.selectedInterviewerType === 'newinterviewer') {
      this.addInterviewerDetails(newInterviewerEmail);
    }
  }  

  getInterviewerSlots(interviewerEmail: string) {
    this.candidateService.getInterviewerSlots(interviewerEmail,this.selectedJobId,this.currentActiveRound).subscribe({
      next: (data: any) => {
        this.addInterviewerToList(data)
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

  addInterviewerToList(daataaa: any){
    let newInterviewAndAvailabilityModelTemp: InterviewerModal[] = [];
    if(daataaa){
      this.removeNewInterviewer();
      newInterviewAndAvailabilityModelTemp.push(...this.newInterviewAndAvailabilityModel);
      this.newInterviewAndAvailabilityModel = [];
      //daataaa.userProfiles.user.isNewInterviewer = true;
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
                this.fetchSlotsAlowedDate('interviewer', 0)
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', 0)
                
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

      this.newInterviewAndAvailabilityModel.forEach((dat: any, index: any) => {
        if (this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime) {
          this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime.forEach((e: any) => {
            if (e?.availabilityTimeDTO) {
              const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
                if (filteredData.length > 0) {
                  const formattedData = filteredData.map((item: any) => ({
                    ...item,
                    date: e.date,
                    userId: this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerDetails.userID,
                  }));
                  this.interviewerScheduledDateTime.push(...formattedData);
                }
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
        if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.userID === -1001){
          this.isSlotSelectedForNewInterviewer = true;
        }
        this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)))
  
        if (this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.length == 0) {
          this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
            {
              label: 'Add slots',
              command: (data: any) => {
                this.showSlotPopup = true
                  this.fetchSlotsAlowedDate('interviewer', index)
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index)
                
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
                this.requestForAvailability('interviewer', index)
                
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
      this.fetchCandidateAvailability()
      this.sliceInterviewerSlotTime()
      localStorage.setItem('specialRound-newInterviewer', JSON.stringify(this.newInterviewAndAvailabilityModel));
      this.newInterviewAndAvailabilityModel.push(...newInterviewAndAvailabilityModelTemp);
    }
  }

  extractUsername(email: string) {
    let userName = '';
    const atIndex = email.indexOf('@');
    if (atIndex !== -1) {
      userName = email.substring(0, atIndex);
    }
    return userName;
  }

  addNewInterviewerIfExists(){
    let newInterviewAndAvailabilityModelTemp: InterviewerModal[] = [];
    const newInterviewAndAvailabilityModelFromLocalStorage = localStorage.getItem('specialRound-newInterviewer');
    if(newInterviewAndAvailabilityModelFromLocalStorage){
      newInterviewAndAvailabilityModelTemp.push(...this.newInterviewAndAvailabilityModel);
      this.newInterviewAndAvailabilityModel = JSON.parse(newInterviewAndAvailabilityModelFromLocalStorage);
      this.newInterviewAndAvailabilityModel.push(...newInterviewAndAvailabilityModelTemp);
      this.initializeInterviewerMenuItems();
    }
  }

  initializeInterviewerMenuItems() {
    this.newInterviewAndAvailabilityModel.forEach((dat: any, index: any) => {
      if (index === 0 && this.newInterviewAndAvailabilityModel[0].selectedInterviewerDetails?.user?.isNewInterviewer) {
        if (this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime) {
          this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime.forEach((e: any) => {
            if (e?.availabilityTimeDTO) {
              const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
                if (filteredData.length > 0) {
                  const formattedData = filteredData.map((item: any) => ({
                    ...item,
                    date: e.date,
                    userId: this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerDetails.userID,
                  }));
                  this.interviewerScheduledDateTime.push(...formattedData);
                }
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
        if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.userID === -1001){
          this.isSlotSelectedForNewInterviewer = true;
        }
        this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)))
        let slotLabel = 'Add slots';
        if (this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability.userAvailabilityDateTime.length > 0
          || this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability.userAvailabilityDayTime.length > 0) {
          slotLabel = 'Update slots'
        }
        this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
          {
            label: slotLabel,
            command: () => {
              this.showSlotPopup = true;
              this.fetchSlotsAlowedDate('newInterviewer', index);
              this.isNewInterviewer = true
            },
          },
          {
            label: 'Request for availability',
            command: (data: any) => {
              this.requestForAvailability('interviewer', index)
              ;
            },
          },
          {
            label: 'Interviewer Details',
            command: () => {
              this.selectedInterviewerIndex = index;
              this.showInterviewPopup = true;
            },
          },
        ];
      } else {
        if (this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime) {
          this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerAvailability.userAvailabilityDateTime.forEach((e: any) => {
            if (e?.availabilityTimeDTO) {
              const filteredData = e.availabilityTimeDTO.filter((dat: any) => dat.isInterviewScheduled);
                if (filteredData.length > 0) {
                  const formattedData = filteredData.map((item: any) => ({
                    ...item,
                    date: e.date,
                    userId: this.newInterviewAndAvailabilityModel[index]?.selectedInterviewerDetails.userID,
                  }));
                  this.interviewerScheduledDateTime.push(...formattedData);
                }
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
        if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.userID === -1001){
          this.isSlotSelectedForNewInterviewer = true;
        }
        this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.filteroutAvalibility(JSON.parse(JSON.stringify(this.newInterviewAndAvailabilityModel[index].selectedInterviewerAvailability)))
        this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability  = this.excludeScheduledInterviewsForInterviewer(this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability);
        this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability = this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.filter((item:any) => item.availabilityTimeDTO.length > 0);
        if (this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.length == 0) {
          this.newInterviewAndAvailabilityModel[index].interviewerMenuItems = [
            {
              label: 'Add slots',
              command: (data: any) => {
                this.showSlotPopupAdd = true
                if(this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails?.user?.isNewInterviewer){
                  this.fetchSlotsAlowedDate('newInterviewer', index)
                  this.isNewInterviewer = true
                }else{
                  this.fetchSlotsAlowedDate('interviewer', index)
                }
              },
            },
            {
              label: 'Request for availability',
              command: (data: any) => {
                this.requestForAvailability('interviewer', index)
                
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
                this.requestForAvailability('interviewer', index)
                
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
      }
    })
    this.markMatchingSlotWithInterviewer()
  }

  markMatchingSlotWithInterviewer() {
    if (!this.filteredCanddiateAvailibility || this.filteredCanddiateAvailibility?.length < 1) return;

    const candidateDateSet = new Set<string>();

    const candidateAvailabilityMap = this.filteredCanddiateAvailibility.reduce((acc: any, candidate: any) => {
      const formattedDate = this.formatDate(candidate.date);
      if (!acc[formattedDate]) {
        acc[formattedDate] = [];
      }
      acc[formattedDate].push(candidate.availabilityTimeDTO);
      candidateDateSet.add(formattedDate);
      return acc;
    }, {});

    this.newInterviewAndAvailabilityModel.forEach(entry => {
      entry.filteredInterviewerAvailability.forEach((entry1: any) => {
        const date = this.formatDate(entry1.date);
        if (candidateDateSet.has(date)) {
          entry1.availabilityTimeDTO.forEach((interviewerTimeSlot: any) => {
            const interviewerStart = this.parseTime(date, interviewerTimeSlot.startTime);
            const interviewerEnd = this.parseTime(date, interviewerTimeSlot.endTime);

            candidateAvailabilityMap[date]?.forEach((candidateTimeSlots: any) => {
              candidateTimeSlots.forEach((candidateTimeSlot: any) => {
                const candidateStart = this.parseTime(date, candidateTimeSlot.startTime);
                const candidateEnd = this.parseTime(date, candidateTimeSlot.endTime);

                if (candidateStart.getTime() === interviewerStart.getTime() &&
                  candidateEnd.getTime() === interviewerEnd.getTime()) {
                  interviewerTimeSlot.isMatchingDate = true;
                }
              });
            });
          });
        }
      });
    });

    this.newInterviewAndAvailabilityModel.forEach(entry => {
      entry.filteredInterviewerAvailability = entry.filteredInterviewerAvailability.filter((entry1: any) =>
        candidateDateSet.has(this.formatDate(entry1.date))
      );
    });
  }


  sliceInterviewerSlotTime() {
    let newInterviewAndAvailabilityModelTemp: InterviewerModal[] = [];
    this.newInterviewAndAvailabilityModel.forEach(entry => {
      entry.selectedInterviewerAvailability = this.generateHourlyAvailability(entry.selectedInterviewerDetails.userID ,entry.selectedInterviewerAvailability, 'Interviewer');
      newInterviewAndAvailabilityModelTemp.push(entry);
    })
    this.newInterviewAndAvailabilityModel = [];
    this.newInterviewAndAvailabilityModel = newInterviewAndAvailabilityModelTemp;
    this.initializeInterviewerMenuItems()
  }

  sliceCandidateSlotTime(){
    this.selectedCanddiateAvailibility = this.generateHourlyAvailability(0,this.selectedCanddiateAvailibility, 'Candidate')
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0'); 
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  }

  parseTime(date: string, time: string): Date {
    const [hours, minutes] = time.split(':');
    const period = minutes.includes('AM') ? 'AM' : 'PM';
    const adjustedHours = period === 'PM' && +hours < 12 ? +hours + 12 : +hours;
    const adjustedDate = new Date(date);
    adjustedDate.setHours(adjustedHours % 24, +minutes.slice(0, 2), 0);
    return adjustedDate;
  }

  calculateDuration(startTime: string, endTime: string): number {
    const start = new Date(`1970-01-01T${this.convertTo24Hour(startTime)}:00`);
    const end = new Date(`1970-01-01T${this.convertTo24Hour(endTime)}:00`);

    const durationInMs = end.getTime() - start.getTime();

    const totalMinutes = Math.floor(durationInMs / (1000 * 60));
    //const hours = Math.floor(totalMinutes / 60);
    //const minutes = totalMinutes % 60;

    return totalMinutes;
  }

  

  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/jobs/schedule-interview',
    ];

    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );

    if (!isAllowed) {
      localStorage.removeItem('reasonForSpecialRound');
      localStorage.removeItem('specialRound-newInterviewer');
    }
  }

  convertTo12HourFormat(time: string): string {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const adjustedHours = hours % 12 || 12;
    return `${adjustedHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} ${period}`;
  }

  convertTo24Hour(time: string): string {
    const [timePart, modifier] = time.split(' ');
    let [hours, minutes] = timePart.split(':').map(Number);

    if (modifier === 'PM' && hours < 12) {
      hours += 12;
    }
    if (modifier === 'AM' && hours === 12) {
      hours = 0;
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  generateHourlyAvailability(userId: any, input: UserAvailability, userType: string): UserAvailability {
    const updatedAvailability: UserAvailability = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: []
    };
    const roundToNextHour = (startTime: string): Date => {
      const date = new Date(`1970-01-01T${startTime}`);
      const minutes = date.getMinutes();
      if (minutes >= 15 && minutes < 60) {
        date.setHours(date.getHours() + 1);
        date.setMinutes(0);
      }
      return date;
    };

    const generateHourlyIntervals = (userType: any, userId: any, date: any, startTime: string, endTime: string, isInterviewScheduled: any): AvailabilityTimeDTO[] => {
      const intervals: AvailabilityTimeDTO[] = [];
      const start = roundToNextHour(startTime);
      //const start = new Date(`1970-01-01T${startTime}`);
      const end = new Date(endTime === '00:00' ? `1970-01-02T${endTime}` : `1970-01-01T${endTime}`);
      let duration = this.calculateDuration(startTime, endTime)
      if (duration < 60) {
        intervals.push({
          startTime: this.convertTo12HourFormat(startTime),
          endTime: this.convertTo12HourFormat(endTime),
          isInterviewScheduled: isInterviewScheduled
        });
      }
      while (start < end) {
        const nextHour = new Date(start);
        nextHour.setHours(start.getHours() + 1);
        if (end < nextHour) {
          break
        }
        intervals.push({
          startTime: this.convertTo12HourFormat(start.toString().substring(16, 21)),
          endTime: this.convertTo12HourFormat(nextHour.toString().substring(16, 21)),
          isInterviewScheduled: isInterviewScheduled
        });
        start.setHours(start.getHours() + 1);
      }
      return intervals;
    };

    input.userAvailabilityDateTime.forEach((dateEntry: any) => {
      const date = dateEntry.date;
      dateEntry.availabilityTimeDTO.forEach((timeSlot: any) => {
        const hourlySlots = generateHourlyIntervals(userType, userId, date, this.convertTo24Hour(timeSlot.startTime), this.convertTo24Hour(timeSlot.endTime), timeSlot.isInterviewScheduled);
        if (hourlySlots.length > 0) {
          updatedAvailability.userAvailabilityDateTime.push({
            date: date,
            availabilityTimeDTO: hourlySlots
          });
        }
      });
    });

    input.userAvailabilityDayTime.forEach((dayEntry: any) => {
      const day = dayEntry.day;
      const seenTimes = new Set();
      dayEntry.availabilityTimeDTO.forEach((timeSlot: any) => {
        const hourlySlots = generateHourlyIntervals(day, userId, userType, this.convertTo24Hour(timeSlot.startTime), this.convertTo24Hour(timeSlot.endTime), timeSlot.isInterviewScheduled);
        if (hourlySlots.length > 0) {
          hourlySlots.forEach(slot => {
            const timeKey = `${slot.startTime}-${slot.endTime}`;
            if (!seenTimes.has(timeKey)) {
              seenTimes.add(timeKey);
              updatedAvailability.userAvailabilityDayTime.push({
                day: day,
                availabilityTimeDTO: [slot]
              });
            }
          });
        }
      });
    });
    return updatedAvailability;
  }

  checkCreditBalance() {
    this.jobPostService?.checkCreditSufficient(this.loginData.companyCode, 'CREATEJOB').subscribe({
      next: (res: any) => {
        if (res.message) {
          if (res.message === 'Insufficient Credit points') {
            this.isComanyHasCreditBalance = false
          }
        }
      }, error: (err: Error) => {
        console.log("checkCreditBalance:: ERROR: " + err)
      }
    })
  }

  applyMonthsToYearAndMonths(year: any): string {
    if (year !== null) {
      const months = year;
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;

      let result = '';
      if (years > 0) {
        result += `${years} yr${years !== 1 ? 's' : ''}`;
      }
      if (remainingMonths > 0) {
        result += (result ? ' ' : '') + `${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
      }
      return result || '0 yrs 0 months';
    }
    return year;
  }

  requestForAvailability(userType: any, index: any) {
    let userId;
    if (userType === 'candidate') {
      userId = this.selectedCandidateDetails?.user?.userID;
    } else {
      userId = this.newInterviewAndAvailabilityModel[index].selectedInterviewerDetails.user.userID;
    }
    if (userId !== -1001) {
      this.loader.showLoading()
      this.candidateService.getRequestforavailability(userId, this.selectedJobId).subscribe({
        next: (data: any) => {
          this.showMailsentPopup = true
          this.loader.hideLoading();
        },
        error: (err: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: err,
            life: 2500
          });
          this.loader.hideLoading();
        }
      });
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'We do not have new interviewer details in our record.',
        life: 2500
      });
    }
  }

  trimName(name: string): string {
    return name.length > 15 ? name.substring(0, 15) + '...' : name;
  }

  showTooltip(name: string): string {
    return name.length > 15 ? name : '';
  }

  excludeScheduledInterviews(filteredInterviewerAvailability: any, scheduledInterviews: any) {
    const scheduledInterviewDates = new Set(
      scheduledInterviews.map((interview: any) =>
        new Date(interview.date).toISOString().split('T')[0]
      )
    );

    // Create a Map to quickly access scheduled interviews by date
    const scheduledInterviewsByDate = scheduledInterviews.reduce((acc: any, interview: any) => {
      const interviewDate = new Date(interview.date).toISOString().split('T')[0];
      if (!acc[interviewDate]) {
        acc[interviewDate] = [];
      }
      acc[interviewDate].push(interview);
      return acc;
    }, {});

    return filteredInterviewerAvailability.map((slot: any) => {
      const availabilityDate = new Date(slot.date).toISOString().split('T')[0];

      // If the date has scheduled interviews, filter the availability slots
      if (scheduledInterviewDates.has(availabilityDate)) {
        const scheduledForDate = scheduledInterviewsByDate[availabilityDate] || [];

        return {
          date: slot.date,
          availabilityTimeDTO: slot.availabilityTimeDTO.filter((availabilitySlot: any) =>
            !scheduledForDate.some((interview: any) =>
              this.isOverlapping(availabilitySlot.startTime, availabilitySlot.endTime, interview.startTime, interview.endTime)
            )
          )
        };
      }

      // Return the slot unchanged if there are no scheduled interviews
      return slot;
    });
  }

  excludeScheduledInterviewsForInterviewer(filteredInterviewerAvailability: any) {
    return this.excludeScheduledInterviews(filteredInterviewerAvailability, this.interviewerScheduledDateTime);
  }

  excludeScheduledInterviewsForCandidate(filteredCanddiateAvailibility: any) {
    return this.excludeScheduledInterviews(filteredCanddiateAvailibility, this.candidateScheduledDateTime);
  }

  convertToMinute(time: string): number {
    const [timePart, modifier] = time.split(' ');
    let [hours, minutes] = timePart.split(':').map(Number);
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }

  isOverlapping(startTime: string, endTime: string, inputStartTime: string, inputEndTime: string): boolean {
    return (
      this.convertToMinute(startTime) < this.convertToMinute(inputEndTime) &&
      this.convertToMinute(inputStartTime) < this.convertToMinute(endTime)
    );
  }
}
