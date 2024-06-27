import { Component, OnInit, ViewChild } from '@angular/core';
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

@Component({
  selector: 'hb-interviewer-dashboard',
  templateUrl: './interviewer-dashboard.component.html',
  styleUrl: './interviewer-dashboard.component.scss'
})
export class InterviewerDashboardComponent implements OnInit {
  @ViewChild("op") poverlayPanel !: OverlayPanel;
  images = {
    oi: `${environment.imageSrc}/oi-2.png`,
    pi: `${environment.imageSrc}/pi.png`,
    invitecollegue: `${environment.imageSrc}/invite-colleague.png`,
    iapplication: `${environment.imageSrc}/interview-application.png`,
    ischedule: `${environment.imageSrc}/interview-schedule.png`,
    icompleted: `${environment.imageSrc}/interview-completed.png`,
    icancel: `${environment.imageSrc}/interview-cancel.png`,
    iyettobe: `${environment.imageSrc}/yts.png`,
  }
  loginData: any
  currentUser$: Observable<ICurrentUser | null>;
  selectedDateCalendar: Date = new Date();
  selectedDate: any = new Date()
  userID!: number
  filterDate: string = 'Last 30 days'
  startDate: Date | null = null;
  endDate: Date | null = null;

  selectDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
  ];


  upcomingInterview: any[] = [];
  interviewList: any[] = [];

  interviewDataSummary: any

  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userServuce: UserService,
    private loadingService: LoadingSpinnerService,
    private interviewerService: InterviewerService
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.loginData = this.userServuce.getLoginData()
  }
  ngOnInit(): void {
    this.getDashboardData();
  }
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };

  onChangeEndDate(e: any) {
    this.selectedDate = e
  }

  getDashboardSummary(startDate?: Date | null, endDate?: Date | null){
    this.loadingService.showLoading();
    this.interviewerService.getinterviewerdashboardinterviewsdatasummary(this.loginData.userID, startDate || null, endDate || null ).subscribe({
      next: (res: any) => {
        if(res.success) {
          this.loadingService.hideLoading();
          this.interviewDataSummary = res.data
        }
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    })
  }

  getInterviewerDashboard(startDate?: Date | null, endDate?: Date | null){
    this.loadingService.showLoading();
    this.interviewerService.getinterviewdashboardinterviewsection(this.loginData.userID,startDate || null, endDate || null).subscribe({
      next: (res: any) => {
        if(res.success) {
          this.loadingService.hideLoading();
          this.interviewList = res.data.externalInterviewerTodayList;
          this.upcomingInterview = res.data.upcommingInterviewList;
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
    if(type.toLowerCase() === 'interviewscheduled'){
      return 'Scheduled'
    } else if (type.toLowerCase() === 'interviewcompleted'){
      return 'Completed'
    } else if (type.toLowerCase() === 'canceled'){
      return 'Canceled'
    } else return ''
  }

  onChangeSelectDate(event: any) {
    const minDate: Date = new Date();
    if (event.value === 'Last 7 days') {
      minDate.setDate(minDate.getDate() - 7); // Set minDate to 7 days ago
      console.log(minDate)
    } else if (event.value === 'Last 30 days') {
      minDate.setDate(minDate.getDate() - 30); // Set minDate to 30 days ago
      console.log(minDate)
    } else if (event.value === 'Last 3 months') {
      minDate.setMonth(minDate.getMonth() - 3); // Set minDate to 3 months ago
      console.log(minDate)
    } else if (event.value === 'Last 6 months') {
      minDate.setMonth(minDate.getMonth() - 6); // Set minDate to 6 months ago
      console.log(minDate)
    } else if (event.value === 'Last 12 months') {
      minDate.setFullYear(minDate.getFullYear() - 1); // Set minDate to 1 year ago
      console.log(minDate)
    }
    this.getDashboardSummary(minDate);
    this.getInterviewerDashboard(minDate);
  }

  onCardClick(type: string) {
    if(type === 'schedule'){
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'InterviewScheduled',
        },
      })
    } else if(type === 'completed'){
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'InterviewCompleted',
        },
      })
    } else if(type === 'pending'){
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'FeedbackRemaining',
        },
      })
    } else if(type === 'cancelled'){
      this.router.navigate([`/interviewer/interviews`], {
        queryParams: {
          interviewStatus: 'Canceled',
        },
      })
    }
  }

  onTodayInterviewClick(interviewData: any){
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: {login: 'interviewer'} })
  }

  onUpcomingInterviewClick(interviewData: any){
    this.router.navigateByUrl(`interviewer/view-interview/${interviewData.interviewScheduleID}`, { state: {login: 'interviewer'} })
  }

  applyFilter(){
    this.getDashboardSummary(this.startDate, this.endDate);
    this.getInterviewerDashboard(this.startDate, this.endDate);
    this.poverlayPanel.hide();
  }

  clearFilter(){
    this.startDate = null;
    this.endDate = null;
    this.getDashboardData();
    this.poverlayPanel.hide();
  }

  getDashboardData(){
    this.getDashboardSummary();
    this.getInterviewerDashboard();
  }

}
