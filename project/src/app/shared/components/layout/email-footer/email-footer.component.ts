import { Component } from '@angular/core';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'hb-email-footer',
  templateUrl: './email-footer.component.html'
})
export class EmailFooterComponent {
  visible!: boolean;
  showDialog() {
    this.visible = true;
  }
  loginData:any
  constructor(private userService: UserService) {
    this.loginData = this.userService.getLoginData()
  }
}
