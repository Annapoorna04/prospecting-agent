import { Component } from '@angular/core';
import { Store, select } from '@ngrx/store';

import { IAppState } from 'src/app/core/store/core.state';
import { CommonService } from 'src/app/shared/services/common.service';
import { selectShowCurrentSession, selectShowSidebar } from 'src/app/core/store/core.selectors';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  toggleSidebar$: Observable<boolean> = this.store.select(selectShowSidebar);
  dashboardLink: string | null = null;
  temporaryPass: string | null = null;
  
  constructor(private store: Store<IAppState>) { }

  ngOnInit() {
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
