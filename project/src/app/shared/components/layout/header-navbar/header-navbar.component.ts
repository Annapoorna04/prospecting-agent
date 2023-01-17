import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonService } from 'src/app/shared/services/common.service';
import { UserService } from 'src/app/shared/services/user.service';

@Component({
  selector: 'hb-header-navbar',
  templateUrl: './header-navbar.component.html',
  styleUrls: ['./header-navbar.component.scss']
})
export class HeaderNavbarComponent {
  constructor(public commonService: CommonService, private userService: UserService, private router: Router) { }

  logOut() {
    this.userService.clearLoginUser();
    this.router.navigate(['/home']);
  }
}
