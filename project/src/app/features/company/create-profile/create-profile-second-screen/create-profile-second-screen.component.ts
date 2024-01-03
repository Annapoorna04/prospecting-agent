import { Component,OnInit, ViewEncapsulation } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem } from 'primeng/api';
import { Observable, filter, of, switchMap, take } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { IAppState } from '../../../../core/store/core.state';
import { selectLoggedInUserName } from '../../../../core/store/core.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { FormControl, FormGroup } from '@angular/forms';

@Component({
  selector: 'hb-create-profile-second-screen',
  templateUrl: './create-profile-second-screen.component.html',
  styleUrls: ['./create-profile-second-screen.component.scss']
})
export class CreateProfileSecondScreenComponent implements OnInit{
  selectedStep = 0;
  steps: MenuItem[] = [
    {label: 'User Details' }
  ];
  loggedInUserName$?: Observable<string>;// = of('');
  masterData: any;
  createCompanyUserForm = new FormGroup({
    userLogo: new FormControl(''),
    phoneNumber: new FormControl(''),
    jobTitle: new FormControl(''),
    department: new FormControl(''),
    phoneISDCode: new FormControl(''),
  })

  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
    dummy: `${environment.imageSrc}/dummy-user.png`
  };

  constructor(private store: Store<IAppState>) {
  }

  ngOnInit() {
    this.loggedInUserName$ = this.store.pipe(select(selectLoggedInUserName));
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
    });
  
  }
  companyImageSrc = environment.companyLogoSrc;
  
 

  onSave(){
    console.log(this.createCompanyUserForm.value)
  }

  updateValue(e: any) {
    console.log(e);
    this.createCompanyUserForm?.get('phoneNumber')?.setValue(e.number)
    this.createCompanyUserForm?.get('phoneISDCode')?.setValue(e.countryCode)
    // this.createCompanyUserForm?.get('phoneISDCode')?.setValue(e.countryCode)
    // this.isPhoneValid = e.validNumber

    // console.log(this.companyProfileForm)
  }
}



