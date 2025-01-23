import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { InterviewerService } from '../interviewer.service';
import dayGridPlugin from '@fullcalendar/daygrid';
import { CalendarOptions } from '@fullcalendar/core';
import { Store, select } from '@ngrx/store';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { UserService } from '../../../shared/services/user.service';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { OverlayPanel } from 'primeng/overlaypanel';
import { RRule, RRuleSet } from 'rrule';
import moment from 'moment';
import { MessageService } from 'primeng/api';
import { CandidateService } from '../../candidate/candidate.service';
import { CommonService } from '../../../shared/services/common.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';

@Component({
  selector: 'hb-interviewer-dashboard',
  templateUrl: './interviewer-dashboard.component.html',
  styleUrl: './interviewer-dashboard.component.scss'
})
export class InterviewerDashboardComponent implements OnInit {
  @ViewChild("op") poverlayPanel !: OverlayPanel;
  availabilityDates = ['2024-06-24', '2024-06-20'];
  scheduleDates = ['2024-06-27', '2024-06-22'];
  images = {
    oi: `/assets/app-images/oi-2.png`,
    pi: `/assets/app-images/pi.png`,
    invitecollegue: `/assets/app-images/invite-colleague.png`,
    iapplication: `/assets/app-images/interview-application.png`,
    ischedule: `/assets/app-images/interview-schedule.png`,
    icompleted: `/assets/app-images/interview-completed.png`,
    icancel: `/assets/app-images/interview-cancel.png`,
    iyettobe: `/assets/app-images/yts.png`,
  }
  loginData: any
  currentUser$: Observable<ICurrentUser | null>;
  selectedDateCalendar: Date = new Date();
  selectedDate: any = new Date()
  userID!: number
  filterDate: string = 'Last 30 days'
  startDate: Date | '' = '';
  endDate: Date | '' = '';

  dayMap: any = {
    'Sunday': RRule.SU,
    'Monday': RRule.MO,
    'Tuesday': RRule.TU,
    'Wednesday': RRule.WE,
    'Thursday': RRule.TH,
    'Friday': RRule.FR,
    'Saturday': RRule.SA
  };

  upcomingInterview: any[] = [];
  interviewList: any[] = [];

  interviewDataSummary: any

  displayedMonth: number = this.selectedDateCalendar.getMonth();
  displayedYear: number = this.selectedDateCalendar.getFullYear();
  candidateAvailability: any;
  filterCandidateAvailability: any;

  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userServuce: UserService,
    private toastService: MessageService,
    private candidateService: CandidateService,
    private loadingService: LoadingSpinnerService,
    private interviewerService: InterviewerService,
    private cdr: ChangeDetectorRef,
    private commonService: CommonService,
    private availabilityService: AvailabilityService
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.loginData = this.userServuce.getLoginData()
  }

  ngAfterViewInit(): void {
    this.cdr.detectChanges();
    const currDate = new Date();
    this.displayedMonth = currDate.getMonth() + 1;
    this.displayedYear = currDate.getFullYear();
    this.highlightDates();
  }

  ngAfterViewChecked() {
    this.cdr.detectChanges();
    this.highlightDates();
  }

  ngOnInit(): void {
    this.getDashboardData();
    this.candidateService.getCandidateAvailability(this.userID).subscribe((res) => {
      this.candidateAvailability = res;
      this.loadingService.hideLoading();
      this.filterCandidateAvailability = this.filteroutAvalibility(this.candidateAvailability);
      this.filteroutEventToCalendarDate(this.filterCandidateAvailability)

    },
      (err) => {
        this.loadingService.hideLoading();
        if(typeof sessionStorage != 'undefined') {
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error uploading photo',
          detail: error,
          life: 3000
        });
      }
        return
      })
  }
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };

  onChangeEndDate(e: any) {
    this.selectedDate = e
    let dateFullYear = new Date(this.selectedDate).getFullYear();
    let dateFullMonth = new Date(this.selectedDate).getMonth() + 1;
    this.router.navigateByUrl(`interviewer/set-availability?type=calendar&month=${dateFullMonth}&year=${dateFullYear}`)
  }

  getDashboardSummary(startDate?: Date | '', endDate?: Date | '') {
    this.loadingService.showLoading();
    this.interviewerService.getinterviewerdashboardinterviewsdatasummary(this.loginData.userID, startDate || '', endDate || '').subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.interviewDataSummary = res.data
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    })
  }

  getInterviewerDashboard(startDate?: Date | '', endDate?: Date | '') {
    this.loadingService.showLoading();
    this.interviewerService.getinterviewdashboardinterviewsection(this.loginData.userID, startDate || '', endDate || '').subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.interviewList = res.data.externalInterviewerTodayList;
          this.upcomingInterview = res.data.upcommingInterviewList;
          this.upcomingInterview.forEach(x => {
            let utcTime = this.availabilityService.convertToUtc({ date: x?.inteviewDate, time: x?.startTime })
            x.localDate = utcTime.date
            x.localTime = utcTime.time

            if (x?.profilePhoto) {
              this.commonService.getFiles(x.profilePhoto).subscribe({
                next: (res: Blob) => {
                  const url = URL.createObjectURL(res);
                  const img = new Image();
                  img.src = url;
                  img.onload = () => {
                    x['profileLink'] = url
                  }
    
                  img.onerror = () => {
                    URL.revokeObjectURL(url); 
                    const nameParts = x?.jobSeekerName.trim().split(' ');
                    const firstInitial = nameParts[0][0];
                    const lastInitial = nameParts[nameParts.length - 1][0];
                    x['profileInitials'] = (firstInitial + lastInitial).toUpperCase();
                  }
                },
                error: (err) => {
                  const nameParts = x?.jobSeekerName.trim().split(' ');
                    const firstInitial = nameParts[0][0];
                    const lastInitial = nameParts[nameParts.length - 1][0];
                    x['profileInitials'] = (firstInitial + lastInitial).toUpperCase();
                }
              })
            } else {
              const nameParts = x?.jobSeekerName.trim().split(' ');
                    const firstInitial = nameParts[0][0];
                    const lastInitial = nameParts[nameParts.length - 1][0];
                    x['profileInitials'] = (firstInitial + lastInitial).toUpperCase();
            }
          })
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    })
  }

  getInterviewData(type: string) {
    return this.interviewDataSummary?.interviewsDataSummaryDTOs.find((data: any) => data.status.toLowerCase() === type.toLowerCase())?.count || 0
  }

  getInterviewStatus(type: string): string {
    if (type.toLowerCase() === 'interviewscheduled') {
      return 'Scheduled'
    } else if (type.toLowerCase() === 'interviewcompleted') {
      return 'Completed'
    } else if (type.toLowerCase() === 'cancelled') {
      return 'Cancelled'
    } else return ''
  }

  onChangeSelectDate(event: any) {
    const minDate: Date = new Date();
    if (event.value === 'Last 7 days') {
      minDate.setDate(minDate.getDate() - 7); // Set minDate to 7 days ago
    } else if (event.value === 'Last 30 days') {
      minDate.setDate(minDate.getDate() - 30); // Set minDate to 30 days ago
    } else if (event.value === 'Last 3 months') {
      minDate.setMonth(minDate.getMonth() - 3); // Set minDate to 3 months ago
    } else if (event.value === 'Last 6 months') {
      minDate.setMonth(minDate.getMonth() - 6); // Set minDate to 6 months ago
    } else if (event.value === 'Last 12 months') {
      minDate.setFullYear(minDate.getFullYear() - 1); // Set minDate to 1 year ago
    }
    this.getDashboardSummary(minDate);
    this.getInterviewerDashboard(minDate);
  }

  onCardClick(type: string) {
    if (type === 'schedule') {
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'InterviewScheduled',
        },
      })
    } else if (type === 'completed') {
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'InterviewCompleted',
        },
      })
    } else if (type === 'pending') {
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'FeedbackRemaining',
        },
      })
    } else if (type === 'cancelled') {
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'Cancelled',
        },
      })
    }
  }

  onTodayInterviewClick(interviewData: any) {
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: { login: 'interviewer' } })
  }

  onUpcomingInterviewClick(interviewData: any) {
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: { login: 'interviewer' } })
  }

  applyFilter() {
    this.getDashboardSummary(this.startDate, this.endDate);
    this.getInterviewerDashboard(this.startDate, this.endDate);
    this.poverlayPanel.hide();
  }

  clearFilter() {
    this.startDate = '';
    this.endDate = '';
    this.getDashboardData();
    this.poverlayPanel.hide();
  }

  getDashboardData() {
    this.getDashboardSummary();
    this.getInterviewerDashboard();
  }

  highlightDates() {
    if (typeof document !== 'undefined') {
    const allDates = document.querySelectorAll('.p-datepicker td span:not(.p-datepicker-other-month)');
    allDates.forEach(dateElement => {
      const dateString = dateElement?.textContent?.trim();
      if (dateString) {
        const day = parseInt(dateString, 10);

        const cellDate = new Date(this.displayedYear, this.displayedMonth - 1, day);
        const formattedDate = this.formatDate(cellDate);
        dateElement.classList.remove('available-date', 'scheduled-date', 'not-available-date');
        if (this.availabilityDates.includes(formattedDate)) {
          dateElement.classList.add('available-date');
        } else if (this.scheduleDates.includes(formattedDate)) {
          dateElement.classList.add('scheduled-date');
        }
      }
    });
  }
  }

  onMonthChange(event: any) {
    this.displayedMonth = event.month;
    this.displayedYear = event.year;
    this.filterCandidateAvailability = this.filteroutAvalibility(this.candidateAvailability, new Date(`${this.displayedYear}-${this.displayedMonth}-15`));
    this.filteroutEventToCalendarDate(this.filterCandidateAvailability)
    this.highlightDates();
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = ('0' + (date.getMonth() + 1)).slice(-2);
    const day = ('0' + date.getDate()).slice(-2);
    return `${year}-${month}-${day}`;
  }

  filteroutAvalibility(data: any, month?: any) {
    let initialAvailibilityData: any = data.data;
    let currentMonth = month ? month : Date.now()

    const startOfMonth = moment(new Date(currentMonth)).startOf('month').format('YYYY-MM-DD hh:mm');
    const endOfMonth = moment(new Date(currentMonth)).endOf('month').format('YYYY-MM-DD hh:mm');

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

  filteroutEventToCalendarDate(data: any) {
    let temp = JSON.parse(JSON.stringify(data))
    this.availabilityDates = []
    this.scheduleDates = []

    temp.forEach((e: any) => {
      if (e?.availabilityTimeDTO.length > 0) {
        let isInterviewScheduledcount = 0
        e.availabilityTimeDTO.forEach((innerData: any) => {
          if (innerData?.isInterviewScheduled) {
            isInterviewScheduledcount++
          }
        })

        if (isInterviewScheduledcount > 0) {
          this.scheduleDates.push(e?.date.split('T')[0])
        } else {
          this.availabilityDates.push(e?.date.split('T')[0])
        }
      }
    })

  }

  onFilter(e: any){
      this.poverlayPanel.toggle(e);
  }

}
