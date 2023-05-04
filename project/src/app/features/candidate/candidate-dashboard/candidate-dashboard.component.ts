import { Component } from '@angular/core';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { environment } from 'src/environments/environment';
import { Observable } from 'rxjs';
import { IAppState } from 'src/app/core/store/core.state';
import { Store, select } from '@ngrx/store';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrls: ['./candidate-dashboard.component.scss']
})
export class CandidateDashboardComponent {
  currentUser$: Observable<ICurrentUser | null>;
  feedback: any[] = [
    { date: '12-09-2022', company: 'Scdea Solutions Inc.', role: 'Ui Designer', itype: 'Online interview', status: 'Selected', location: 'Bangalore',action:'Send Feedback' },
    { date: '12-09-2022', company: 'TCS.', role: 'Ui Designer', itype: 'Bot interview', status: 'Rejected', location: 'Hyderabad',action:'View Feedback' },
    { date: '12-09-2022', company: 'Infosys.', role: 'Ui Designer', itype: 'Bot interview', status: 'OnHold', location: 'Hyderabad',action:'Update Feedback' }

  ];
  images = {
    cs: `${environment.imageSrc}/current-schedule.png`,
    ts: `${environment.imageSrc}/test-skill.png`,   
    ps: `${environment.imageSrc}/past-schedule.png`, 
    dt: `${environment.imageSrc}/date-time.png`, 
  }

  constructor(private store: Store<IAppState>) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
  }
}
