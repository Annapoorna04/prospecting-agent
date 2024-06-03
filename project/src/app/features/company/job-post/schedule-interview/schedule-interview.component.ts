import { Component, HostListener, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder } from '@angular/forms';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { PostJobService } from '../post-job.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { lastValueFrom } from 'rxjs';
import { JobPostService } from '../job-post.service';
import { CandidateService } from '../../../candidate/candidate.service';
import { datetime, RRule, RRuleSet, rrulestr } from 'rrule'
import { AvailabilityService } from '../../../../shared/components/weekly-hours/weekly-hour.service';
import moment from 'moment';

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
  score: number;
}


interface InterviewerModal {
  selectedInterviewerDetails: any;
  selectedInterviewerAvailability: any;
  filteredInterviewerAvailability: any;
  interviewerMenuItems: any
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
  styleUrl: './schedule-interview.component.scss'
})
export class ScheduleInterviewComponent implements OnInit {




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
    { value: 3 },
    { value: 4 }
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

  constructor(
    private loader: LoadingSpinnerService,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private availabilityServuce: AvailabilityService,
    private jobPostService: JobPostService,
    private candidateService: CandidateService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {

  }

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

    this.resetFilterParams();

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
      score: 1,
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
  }

  back() {
    window.history.back()
  }

  scheduleInterview() {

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
        this.loader.hideLoading()
      }
    })
  }

  fetchCandidateAvailability() {
    this.loader.showLoading()
    this.candidateService.getCandidateAvailability(this.selectedCandidateId).subscribe({
      next: (data: any) => {
        this.selectedCanddiateAvailibility = data.data;
        this.updateAvailibility()
        this.loader.hideLoading();
      },
      error: (err: any) => {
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
    this.loader.showLoading()

    let formObject = <any>{}
    formObject.start = this.filterParams.minDate
    formObject.end = this.filterParams.maxDate
    formObject.name = this.filterParams.searchParameter
    formObject.experience = this.selectedJobDetails?.jobPostInterviewDetails[this.currentActiveRound]?.interviewerExperence
    formObject.skills = []
    this.selectedJobDetails?.jobPostInterviewDetails[this.currentActiveRound]?.jobPostInterviewRoundSkillDetails.forEach((e: any, index: any) => {
      formObject.skills.push(e.skillID)
    })

    this.candidateService.getInterviewerAndAvailability(formObject).subscribe({
      next: (data: any) => {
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
                userAvailabilityDayTime: daataaa.userAvailabilityDayTime
              },
              filteredInterviewerAvailability: [],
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
                  this.showInterviewPopup = true
                },
              }
            ];
          }
        })
        console.log(this.newInterviewAndAvailabilityModel);
        this.fetchCandidateAvailability()
        this.loader.hideLoading();
      },
      error: (err: any) => {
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
    let initialAvailibilityData: any = data
    const rangeStartUTC = new Date(this.filterParams.minDate.toISOString());
    const rangeEndUTC = new Date(this.filterParams.maxDate.toISOString());
    let availibilityRange: any = []
    initialAvailibilityData?.userAvailabilityDayTime.forEach((avail: any) => {
      let ruleDay = this.dayMap[avail.day]
      const rule = new RRule({
        freq: RRule.WEEKLY,
        byweekday: [ruleDay],
        dtstart: this.filterParams.minDate,
        until: this.filterParams.maxDate
      })
      let weekDaysDateList: any = rule.all()
      weekDaysDateList = weekDaysDateList.map((weekDay: any) => {
        let fo = <any>{}
        const date = new Date(weekDay);
        const isoString = date.toISOString();
        fo.date = isoString
        fo.availabilityTimeDTO = avail.availabilityTimeDTO
        return fo
      })
      availibilityRange.push(...weekDaysDateList)
    })

    initialAvailibilityData.userAvailabilityDateTime.forEach((data: any) => {
      const itemDate = new Date(data.date);
      if (itemDate >= rangeStartUTC && itemDate <= rangeEndUTC) {
        availibilityRange.push(data)
      }
    })

    availibilityRange = availibilityRange.sort((a: any, b: any) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateA - dateB;
    });
    return availibilityRange
  }

  selectedInterviewerIndex: any

  fetchSlotsAlowedDate(type: any, index?: any) {

    // console.log(type);
    // console.log(index);
    // return

    this.selectedInterviewerIndex = index
    this.addSlotType = type
    this.allowedDateObjects = []
    if (type === 'candidate') {
      this.filteredCanddiateAvailibility.forEach((e: any) => {
        this.allowedDateObjects.push(new Date(e.date))
      })
    }
    else if (type === 'interviewer') {
      this.newInterviewAndAvailabilityModel[index].filteredInterviewerAvailability.forEach((e: any) => {
        this.allowedDateObjects.push(new Date(e.date))
      })
    }
    this.inititalSlotpopupSelectedDate = new Date(this.allowedDateObjects[0]);
    this.updateDisabledDates(this.inititalSlotpopupSelectedDate.getMonth() + 1, this.inititalSlotpopupSelectedDate.getFullYear())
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

  updateSlot() {

    if (this.addSlotType == 'candidate') {
      console.log(this.newlyGenerateTimeSlots);
      console.log(this.inititalSlotpopupSelectedDate);

      let logdata: any = localStorage.getItem('loginData');
      let loginData: any = logdata ? JSON.parse(logdata) : null;
      let formObject = <any>{}
      formObject.userAvailabilityDateTime = []
      formObject.userAvailabilityDayTime = []
      formObject.createdDate = new Date()
      formObject.userId = this.selectedCandidateId;
      formObject.createdBy = loginData?.email
      let fo = <any>{}
      fo.date = this.convertDate(this.inititalSlotpopupSelectedDate)
      fo.availabilityTimeDTO = [...this.newlyGenerateTimeSlots]
      formObject.userAvailabilityDateTime.push(fo)
      console.log(formObject);
      this.availabilityServuce.setAvailability(formObject).subscribe({
        next: (data: any) => {
          this.ngOnInit()
          this.loader.hideLoading();
        },
        error: (err: any) => {
          this.loader.hideLoading();
        }
      });

    }

    else if (this.addSlotType == 'interviewer') {
      console.log(this.newlyGenerateTimeSlots);
      console.log(this.inititalSlotpopupSelectedDate);

      let logdata: any = localStorage.getItem('loginData');
      let loginData: any = logdata ? JSON.parse(logdata) : null;
      let formObject = <any>{}
      formObject.userAvailabilityDateTime = []
      formObject.userAvailabilityDayTime = []
      formObject.createdDate = new Date()
      formObject.userId = this.newInterviewAndAvailabilityModel[this.selectedInterviewerIndex].selectedInterviewerDetails.userID;
      formObject.createdBy = loginData?.email
      let fo = <any>{}
      fo.date = this.convertDate(this.inititalSlotpopupSelectedDate)
      fo.availabilityTimeDTO = [...this.newlyGenerateTimeSlots]
      formObject.userAvailabilityDateTime.push(fo)
      console.log(formObject);
      this.availabilityServuce.setAvailability(formObject).subscribe({
        next: (data: any) => {
          this.ngOnInit()
          this.loader.hideLoading();
        },
        error: (err: any) => {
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

}
