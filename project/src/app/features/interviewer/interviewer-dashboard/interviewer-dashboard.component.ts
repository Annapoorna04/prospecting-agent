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

  constructor(
    private store: Store<IAppState>,
    private userServuce: UserService
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.loginData = this.userServuce.getLoginData()
  }
  ngOnInit(): void {

  }
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };


}
