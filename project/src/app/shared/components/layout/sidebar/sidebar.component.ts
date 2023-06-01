import { Component, Input } from '@angular/core';
import { Store, select } from '@ngrx/store';

import { IAppState } from 'src/app/core/store/core.state';
import { CommonService } from 'src/app/shared/services/common.service';
import { selectShowCurrentSession, selectShowSidebar, selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { Router } from '@angular/router';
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
  
  constructor(private store: Store<IAppState>,private rotuer: Router) { 
    
  }

  ngOnInit() {
    this.Temppage = this.rotuer.url;
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);
    
    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.dashboardLink = `/${session}/dashboard`;
      console.log('Current Session:', this.dashboardLink);
    });
    this.temporaryPass = localStorage.getItem("TempPassword");
  }

  images = {
    logo: `${environment.imageSrc}/logo-icon.png`,
    logotext: `${environment.imageSrc}/logo-text.png`,
  }
}
