import { Component,OnInit, ViewEncapsulation } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem } from 'primeng/api';
import { Observable, of } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { IAppState } from '../../../../core/store/core.state';
import { selectLoggedInUserName } from '../../../../core/store/core.selectors';

@Component({
  selector: 'hb-create-profile-second-screen',
  templateUrl: './create-profile-second-screen.component.html',
  styleUrls: ['./create-profile-second-screen.component.scss']
})
export class CreateProfileSecondScreenComponent implements OnInit{
  selectedStep = 0;
  steps: MenuItem[] = [
    {label: 'Basic Details' },
    {label: 'Payment'}
  ];
  loggedInUserName$?: Observable<string>;// = of('');

  constructor(private store: Store<IAppState>) {}

  ngOnInit() {
    this.loggedInUserName$ = this.store.pipe(select(selectLoggedInUserName));
  }
  companyImageSrc = environment.companyLogoSrc;
  
  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
    dummy: `${environment.imageSrc}/dummy-user.png`
  };
}



