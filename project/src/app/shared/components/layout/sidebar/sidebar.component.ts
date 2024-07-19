import { Component, Inject, Input, PLATFORM_ID } from '@angular/core';
import { Store, select } from '@ngrx/store';

import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { selectLoggedInUser, selectShowCurrentSession, selectShowSidebar } from '../../../../core/store/core.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { environment } from '../../../../../environments/environment';
import { isPlatformBrowser } from '@angular/common';
import { coreActions } from '../../../../core/store/core.actions';
import { CompanyService } from '../../../../features/company/services/company.service';

@Component({
  selector: 'hb-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  loggedInUser: ICurrentUser | null = null;
  currentUserName$!: Observable<string>;
  currentUser$!: Observable<ICurrentUser | null>;
  toggleSidebar$: Observable<boolean> = this.store.select(selectShowSidebar);
  dashboardLink: string | null = null;
  temporaryPass: string | null = null;
  Temppage?: string;
  loggedUser:any
  constructor(private store: Store<IAppState>, private rotuer: Router, public companySerice: CompanyService, @Inject(PLATFORM_ID) private platformId: Object) {

  }
  ngOnInit() {
    this.Temppage = this.rotuer.url;
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);

    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.dashboardLink = `/${session}/dashboard`;
      //console.log('Current Session:', this.dashboardLink);
    });
    if (isPlatformBrowser(this.platformId)) {
      this.temporaryPass = localStorage.getItem("TempPassword");
      this.loggedUser = localStorage.getItem('loginData')
      this.loggedUser = JSON.parse(this.loggedUser)
      this.loggedUser = this.loggedUser.userType[0]
    }
  }



  images = {
    logo: `${environment.imageSrc}/logo-icon.png`,
    logotext: `${environment.imageSrc}/logo-text.png`,
  }

  // onResize(event: Event): void {
  //   const screenWidth = window.innerWidth;
  //   let temp: any = localStorage.getItem(('hiperbrains-state'))
  //   temp = JSON.parse(temp)
  //   temp = temp.core.showSidebar
  //   if (temp == true && screenWidth < 768) {
  //     if (localStorage.getItem('toggeledAutomatically') != 'true') {
  //       localStorage.setItem('toggeledAutomatically', 'true')
  //       this.sidebarCollapse()
  //     }
  //   }
  // }

  sidebarCollapse() {
    this.store.dispatch(coreActions.showSidebar());
  }

}
