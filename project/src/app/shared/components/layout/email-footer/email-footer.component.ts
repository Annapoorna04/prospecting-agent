import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'hb-email-footer',
  templateUrl: './email-footer.component.html'
})
export class EmailFooterComponent implements OnInit {
  visible!: boolean;
  showDialog() {
    this.visible = true;
  }
  loginData:any
  images = {
    logo: `/assets/app-images/logo.png`
  }
  constructor(private userService: UserService) {
    this.loginData = this.userService.getLoginData()
  }
  currentYear:any
  ngOnInit(): void {
    this.currentYear = new Date().getFullYear();
  }


}
