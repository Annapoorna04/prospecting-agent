import { Component } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';
@Component({
  selector: 'hb-company-dashboard',
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss']
})
export class CompanyDashboardComponent {
  currentUser$: Observable<ICurrentUser | null>;

  constructor(private store: Store<IAppState>) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
  }
  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };
}
