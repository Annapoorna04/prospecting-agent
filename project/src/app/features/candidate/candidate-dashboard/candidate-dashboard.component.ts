import { AfterViewChecked, AfterViewInit, ChangeDetectorRef, Component, ElementRef, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CandidateService, TJobSeekerInterviewSchedule, TUserDetail } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { RRule, RRuleSet } from 'rrule';
import moment from 'moment';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss'
})
export class CandidateDashboardComponent implements OnInit, AfterViewChecked, AfterViewInit {
  date: Date[] | undefined;
  availabilityDates = ['2024-06-24', '2024-06-20'];
  scheduleDates = ['2024-06-27', '2024-06-22'];
  // notAvailableDates = ['2024-06-28', '2024-06-19'];
  interviews: TJobSeekerInterviewSchedule = {
    todayInterview: [],
    upCommingInterview: []
  }
  
  interviewDetail:TUserDetail = {
    jobApplyed:undefined,
    profileViewers: undefined, 
    scheduledInterview: undefined
  };
  initialInterviewDetail = this.interviewDetail;
  selectedDateCalendar: Date = new Date();
  displayedMonth: number = this.selectedDateCalendar.getMonth();
  displayedYear: number = this.selectedDateCalendar.getFullYear();
  selectedDate: any = new Date()
  userID!: number
  candidateAvailability: any;
  filterCandidateAvailability: any;
  
  constructor(private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private cdr: ChangeDetectorRef,
    private element: ElementRef) {
  }

  ngAfterViewInit(): void {
    this.cdr.detectChanges();
    const currDate = new Date();
    this.displayedMonth = currDate.getMonth()+1;
    this.displayedYear = currDate.getFullYear();
    this.highlightDates();
  }
 ngAfterViewChecked() {
    this.cdr.detectChanges();
    // const currDate = new Date();
    // this.displayedMonth = currDate.getMonth();
    // this.displayedYear = currDate.getFullYear();
    this.highlightDates();
  }

  onMonthChange(event: any) {
    
    this.displayedMonth = event.month;
    this.displayedYear = event.year;
    this.filterCandidateAvailability = this.filteroutAvalibility(this.candidateAvailability,new Date(`${this.displayedYear}-${this.displayedMonth}-15`));
    this.filteroutEventToCalendarDate(this.filterCandidateAvailability)
    // console.log({update: this.filterCandidateAvailability})
    // console.log( this.displayedMonth,this.displayedYear)
    this.highlightDates();
  }

  filteroutEventToCalendarDate(data:any){
    let temp = JSON.parse(JSON.stringify(data))
    this.availabilityDates = []
    this.scheduleDates = []

    temp.forEach((e:any)=>{
      if(e?.availabilityTimeDTO.length > 0){
        let isInterviewScheduledcount  = 0
        e.availabilityTimeDTO.forEach((innerData:any)=>{
          if(innerData?.isInterviewScheduled){
            isInterviewScheduledcount++
          }
        })

        if(isInterviewScheduledcount > 0)
          {
            this.scheduleDates.push(e?.date.split('T')[0])
          }else{
this.availabilityDates.push(e?.date.split('T')[0])
          }
      }
    })

    // console.log( 'scheduled dat', this.scheduleDates);
    // console.log( 'availabilityDates dat', this.availabilityDates);
    
  }

  highlightDates() {
    // console.log({tes:this.displayedYear},this.displayedMonth)
    // Delay the execution to ensure the DOM is updated with the new month
      const allDates = document.querySelectorAll('.p-datepicker td span:not(.p-datepicker-other-month)');
      allDates.forEach(dateElement => {
        const dateString = dateElement?.textContent?.trim();
        if (dateString) {
          const day = parseInt(dateString, 10);

          // Construct a date object for the cell based on the displayed month and year
          const cellDate = new Date(this.displayedYear, this.displayedMonth - 1 , day);
          const formattedDate = this.formatDate(cellDate);

          dateElement.classList.remove('available-date', 'scheduled-date', 'not-available-date');

          // console.log(`Checking date: ${formattedDate}`); // Debugging line

          if (this.availabilityDates.includes(formattedDate)) {
            dateElement.classList.add('available-date');
            // console.log(`Available date: ${formattedDate}`); // Debugging line
          } else if (this.scheduleDates.includes(formattedDate)) {
            dateElement.classList.add('scheduled-date');
            // console.log(`Scheduled date: ${formattedDate}`); // Debugging line
          }
          //  else if (this.notAvailableDates.includes(formattedDate)) {
          //   dateElement.classList.add('not-available-date');
          //   // console.log(`Not available date: ${formattedDate}`); // Debugging line
          // }
        }
      });
    
  }
  ngOnInit(): void {
//   this.interviews.todayInterview = [
//           {
//               "interviewscheduleID": 471087,
//               "jobRole": "test",
//               "minExp": 3,
//               "maxExp": 5,
//               "status": "InterviewScheduled"
//           },
//           {
//             "interviewscheduleID": 471087,
//             "jobRole": "test",
//             "minExp": 3,
//             "maxExp": 5,
//             "status": "Completed"
//         },
//         {
//           "interviewscheduleID": 471087,
//           "jobRole": "test",
//           "minExp": 3,
//           "maxExp": 5,
//           "status": "Completed"
//       },
//       {
//         "interviewscheduleID": 471087,
//         "jobRole": "test",
//         "minExp": 3,
//         "maxExp": 5,
//         "status": "InterviewScheduled"
//     },{
//       "interviewscheduleID": 471087,
//       "jobRole": "test",
//       "minExp": 3,
//       "maxExp": 5,
//       "status": "Completed"
//   },
//   {
//     "interviewscheduleID": 471087,
//     "jobRole": "test",
//     "minExp": 3,
//     "maxExp": 5,
//     "status": "InterviewScheduled"
// },
// {
//   "interviewscheduleID": 471087,
//   "jobRole": "test",
//   "minExp": 3,
//   "maxExp": 5,
//   "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
//   "interviewscheduleID": 471087,
//   "jobRole": "test",
//   "minExp": 3,
//   "maxExp": 5,
//   "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
//   "interviewscheduleID": 471087,
//   "jobRole": "test",
//   "minExp": 3,
//   "maxExp": 5,
//   "status": "InterviewScheduled"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// }
//       ]
//       this.interviews.upCommingInterview = [
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },{
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },{
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         }
//       ]
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        var loginData = JSON.parse(data);
          this.userID = loginData.user.userID
          this.loaderService.showLoading();
          this.candidateService.getCandidateApplicationCount(this.userID).subscribe((res)=>{
            this.interviewDetail = res?.data || this.initialInterviewDetail
            this.loaderService.hideLoading();
          },
        (err)=>{
          this.loaderService.hideLoading();
          let error: any = sessionStorage.getItem('errorMassage')
          this.toastService.add({
            severity: 'error',
            summary: 'Error uploading photo',
            detail: error,
            life: 3000
          });
          return
        })
        this.loaderService.showLoading();
        this.candidateService.getJobSeekerInterviewSchedule(this.userID).subscribe((res)=>{
          this.interviews = res?.data;
          this.loaderService.hideLoading();
        },
      (err)=>{
        this.loaderService.hideLoading();
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error uploading photo',
          detail: error,
          life: 3000
        });
        return
      })
      this.loaderService.showLoading();
      this.candidateService.getCandidateAvailability(this.userID).subscribe((res)=>{
        this.candidateAvailability = res;
        // console.log(this.filteroutAvalibility(this.candidateAvailability));
  
        this.loaderService.hideLoading();
        this.filterCandidateAvailability = this.filteroutAvalibility(this.candidateAvailability);
    this.filteroutEventToCalendarDate(this.filterCandidateAvailability)

      },
    (err)=>{
      this.loaderService.hideLoading();
      let error: any = sessionStorage.getItem('errorMassage')
      this.toastService.add({
        severity: 'error',
        summary: 'Error uploading photo',
        detail: error,
        life: 3000
      });
      return
    })
      
      }
    }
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


  getDateClass(date: Date): string {
    const formattedDate = this.formatDate(date);
    if (this.availabilityDates.includes(formattedDate)) {
      return 'available-date';
    } else if (this.scheduleDates.includes(formattedDate)) {
      return 'scheduled-date';
    }
    //  else if (this.notAvailableDates.includes(formattedDate)) {
    //   return 'not-available-date';
    // }
    return '';
  }
  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = ('0' + (date.getMonth() + 1)).slice(-2);
    const day = ('0' + date.getDate()).slice(-2);
    return `${year}-${month}-${day}`;
  }

  filteroutAvalibility(data: any,month?:any) {
    let initialAvailibilityData: any = data.data;
    let currentMonth =  month ? month : Date.now()
    // console.log(data, 'inside interviewer update availability');

    const startOfMonth = moment(new Date(currentMonth)).startOf('month').format('YYYY-MM-DD hh:mm');
    const endOfMonth   = moment(new Date(currentMonth)).endOf('month').format('YYYY-MM-DD hh:mm');
    // console.log({startOfMonth,endOfMonth});

    const rangeStartUTC = new Date(new Date(startOfMonth).toISOString());
    const rangeEndUTC = new Date(new Date(endOfMonth).toISOString());
    let availibilityRange: any = [];

    initialAvailibilityData?.userAvailabilityDayTime.forEach((avail: any) => {
      let ruleDay = this.dayMap[avail.day];
      const rruleset = new RRuleSet();

      rruleset.rrule(new RRule({
        freq: RRule.WEEKLY,
        byweekday: [ruleDay],
        dtstart: new Date(Date.UTC(
          new Date(startOfMonth).getFullYear(),
          new Date(startOfMonth).getMonth(),
          new Date(startOfMonth).getDate()
        )),
        until: new Date(Date.UTC(
          new Date(endOfMonth).getFullYear(),
          new Date(endOfMonth).getMonth(),
          new Date(endOfMonth).getDate(),
          23, 59, 59
        ))
      }));

      initialAvailibilityData.userAvailabilityDateTime.forEach((dateAvailability: any) => {
        const exdate = new Date(dateAvailability.date);
        rruleset.exdate(new Date(Date.UTC(
          exdate.getFullYear(),
          exdate.getMonth(),
          exdate.getDate(),
          0, 0, 0
        )));
      });

      data.data12.forEach((data: any) => {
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
      // console.log( {weekDaysDateList});
      
      availibilityRange.push(...weekDaysDateList);
    });

    initialAvailibilityData.userAvailabilityDateTime.forEach((data: any) => {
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

  onChangeEndDate(e: any) {
    this.selectedDate = e
    let dateFullYear = new Date(this.selectedDate).getFullYear();
    let dateFullMonth = new Date(this.selectedDate).getMonth() + 1;
    this.router.navigateByUrl(`jobseeker/set-availability?type=calendar&month=${dateFullMonth}&year=${dateFullYear}`)
  }

  navigateToInterviewView(scheduledId: number | undefined) {
    this.router.navigate([`jobseeker/view-interview/${scheduledId}`])
  }


  
}
