import { Component, OnInit } from '@angular/core';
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

@Component({
  selector: 'hb-interviewer-dashboard',
  templateUrl: './interviewer-dashboard.component.html',
  styleUrl: './interviewer-dashboard.component.scss'
})
export class InterviewerDashboardComponent implements OnInit {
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


  upcomingInterview: any = [
    {
      name: 'Ui developer',
      date: '12-09-2022',
      time: '12:20 PM'
    },
    {
      name: 'UX designer',
      date: '12-09-2022',
      time: '12:20 PM'
    },
    {
      name: 'Graphic Designer',
      date: '12-09-2022',
      time: '12:20 PM'
    },
    {
      name: 'Ui developer',
      date: '12-09-2022',
      time: '12:20 PM'
    }
  ]
  interviewList: any[] =[
    {
      role: 'UI Developer',
      experience: '4-6 years',
      status: 'Scheduled'
    },
    {
      role: 'UX Designer',
      experience: '5-7 years',
      status: 'Completed'
    },
    {
      role: 'Graphic Designer',
      experience: '4-6 years',
      status: 'Completed'
    },
    {
      role: 'UI Developer',
      experience: '4-6 years',
      status: 'Scheduled'
    },
    {
      role: 'UI Developer',
      experience: '4-6 years',
      status: 'Scheduled'
    }
  ]

  interviewDataSummary: any

  constructor(
    private store: Store<IAppState>,
    private userServuce: UserService,
    private interviewerService: InterviewerService
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.loginData = this.userServuce.getLoginData()
  }
  ngOnInit(): void {
    this.getDashboardSummary();
    this.getInterviewerDashboard();
  }
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };

  onChangeEndDate(e: any) {
    this.selectedDate = e
  }

  getDashboardSummary(){
    this.interviewerService.getinterviewerdashboardinterviewsdatasummary(this.loginData.userID).subscribe({
      next: (res: any) => {
        console.log(res)
        if(res.success) {
          this.interviewDataSummary = res.data
        }
      },
      error: (err: any) => {

      }
    })
  }

  getInterviewerDashboard(){
    this.interviewerService.getinterviewdashboardinterviewsection(this.loginData.userID).subscribe({
      next: (res: any) => {
        console.log(res)
        if(res.success) {
          this.interviewList = res.data.externalInterviewerTodayList;
        }
      },
      error: (err: any) => {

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


}
