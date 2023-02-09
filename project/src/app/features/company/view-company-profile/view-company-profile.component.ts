import { Component, OnInit } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { combineLatest, take, map } from 'rxjs';
import { ICompany } from 'src/app/core/interfaces/company';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { IDtoNameConverterPipe } from 'src/app/shared/pipes/id-to-name-converter.pipe';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { IAppState } from 'src/app/core/store/core.state';

@Component({
  selector: 'hb-view-company-profile',
  templateUrl: './view-company-profile.component.html',
  styleUrls: ['./view-company-profile.component.scss']
})
export class ViewCompanyProfileComponent implements OnInit {
  display: boolean = false;
  basicDetailsModalDisplay: boolean = false;
  accountDetailsModalDisplay: boolean = false;
  additionalDetailsModalDisplay: boolean = false;
  currentCompany!: ICompany | null;
  currentUser!: ICurrentUser | null;

  constructor(private store: Store<IAppState>, private idToNamePipe: IDtoNameConverterPipe) {}

  ngOnInit(): void {
    combineLatest([
      this.store.pipe(select(selectCurrentCompany), take(1)),
      this.store.pipe(select(selectLoggedInUser), take(1))
    ]).pipe(map(([company, user]) => {
      this.currentCompany = company;
      this.currentUser = user;
    })).subscribe();
  }

  showBasicDetailsModal() {
    this.basicDetailsModalDisplay = true;
  }

  showAccountDetailsModal() {
    this.accountDetailsModalDisplay = true;
  }
  showAdditionalDetailsModal(){
    this.additionalDetailsModalDisplay = true;
  }
}
