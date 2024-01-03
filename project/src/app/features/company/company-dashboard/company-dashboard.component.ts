import { Component, OnInit } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { environment } from '../../../../environments/environment';
@Component({
  selector: 'hb-company-dashboard',
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss']
})
export class CompanyDashboardComponent implements OnInit {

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
  
  currentUser$: Observable<ICurrentUser | null>;

  constructor(private store: Store<IAppState>) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
  }
  ngOnInit(): void {

  }
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };


}
