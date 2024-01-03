import { Component,OnInit, ViewEncapsulation } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem } from 'primeng/api';
import { Observable, of } from 'rxjs';
import { IAppState } from '../../../core/store/core.state';
import { selectLoggedInUserName } from '../../../core/store/core.selectors';
import {  Router } from '@angular/router';

@Component({
  selector: 'hb-create-profile',
  templateUrl: './create-profile.component.html',
  styleUrls: ['./create-profile.component.scss'],
})
export class CompanyProfileComponent implements OnInit {
  selectedStep = 0;
  prevStepIndex = 0;
  steps: MenuItem[] = [
    {label: 'Basic Details' },
    {label: 'Payment'}
  ];
  loggedInUserName$?: Observable<string>;// = of('');

  constructor(private store: Store<IAppState>,private router: Router) {}

  ngOnInit() {
    this.selectedStep = this.router.url.split('/')[2] == 'paymentPlan' ? 1 : 0
    this.prevStepIndex = Number(JSON.parse(JSON.stringify(this.selectedStep)))
    this.loggedInUserName$ = this.store.pipe(select(selectLoggedInUserName));
  }

  stepChange(e:any,val:any){
    this.selectedStep = val == 'plan' ? 0 : 1
    this.prevStepIndex = Number(JSON.parse(JSON.stringify(this.selectedStep)))
  }

  triggerClick(e:any,val:any){
    this.selectedStep = this.prevStepIndex
    e.stopPropagation()
    e.preventDefault()
  }

}
