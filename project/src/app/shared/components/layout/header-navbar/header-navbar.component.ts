import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { coreActions } from 'src/app/core/store/core.actions';
import { selectLoggedInUser, selectLoggedInUserName } from 'src/app/core/store/core.selectors';

import { IAppState } from 'src/app/core/store/core.state';
import { CommonService } from 'src/app/shared/services/common.service';
import { UserService } from 'src/app/shared/services/user.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-header-navbar',
  templateUrl: './header-navbar.component.html',
  styleUrls: ['./header-navbar.component.scss']
})
export class HeaderNavbarComponent implements OnInit {
  constructor(public commonService: CommonService,
      private userService: UserService,
      private router: Router,
      private store: Store<IAppState>
  ) { }

  currentUserName$!: Observable<string>;
  currentUser$!: Observable<ICurrentUser | null>;

  ngOnInit(): void {
    this.currentUserName$ = this.store.pipe(select(selectLoggedInUserName));
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
  }
  sidebarCollapse() {
    this.store.dispatch(coreActions.showSidebar());
  }


  logOut() {
    this.userService.clearLoginUser();
    this.router.navigate(['/home']);
  }
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
}
