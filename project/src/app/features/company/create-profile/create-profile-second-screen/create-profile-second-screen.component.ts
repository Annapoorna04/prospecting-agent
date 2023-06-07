import { Component,OnInit, ViewEncapsulation } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem } from 'primeng/api';
import { Observable, of } from 'rxjs';
import { IAppState } from 'src/app/core/store/core.state';
import { selectLoggedInUserName } from 'src/app/core/store/core.selectors';
import { environment } from 'src/environments/environment';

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



