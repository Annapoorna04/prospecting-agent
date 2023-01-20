import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { coreActions } from 'src/app/core/store/core.actions';

import { IAppState } from 'src/app/core/store/core.reducer';
import { CommonService } from 'src/app/shared/services/common.service';
import { UserService } from 'src/app/shared/services/user.service';

@Component({
  selector: 'hb-header-navbar',
  templateUrl: './header-navbar.component.html',
  styleUrls: ['./header-navbar.component.scss']
})
export class HeaderNavbarComponent {
  constructor(public commonService: CommonService, private userService: UserService, private router: Router, private store: Store<IAppState>) { }

  sidebarCollapse() {
    this.store.dispatch(coreActions.showSidebar());
  }


  logOut() {
    this.userService.clearLoginUser();
    this.router.navigate(['/home']);
  }
}
