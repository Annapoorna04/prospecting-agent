import { Component,OnInit, ViewEncapsulation } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem } from 'primeng/api';
import { Observable, of } from 'rxjs';
import { IAppState } from 'src/app/core/store/core.reducer';
import { selectLoggedInUserName } from 'src/app/core/store/core.selectors';

@Component({
  selector: 'hb-create-profile',
  templateUrl: './create-profile.component.html',
  styleUrls: ['./create-profile.component.scss']
})
export class CompanyProfileComponent implements OnInit {
  selectedStep = 1;
  steps: MenuItem[] = [
    {label: 'Basic Details' },
    {label: 'Payment'}
  ];
  loggedInUserName$?: Observable<string>;// = of('');

  constructor(private store: Store<IAppState>) {}

  ngOnInit() {
    this.loggedInUserName$ = this.store.pipe(select(selectLoggedInUserName));
  }
}
