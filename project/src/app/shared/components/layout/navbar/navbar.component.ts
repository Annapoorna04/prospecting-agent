import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'hb-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit{
  @Input() customStyle?:boolean = false;
  @Input() fromVerified?:boolean = false;
  @Input() skipButton?:boolean = false;
  @Input() currentPlan?:any;
  @Input() hideLogout?:boolean = false;
  
constructor(private userService: UserService, private router: Router) {}

showLogout$: Observable<boolean> = of(true);

ngOnInit() {  
  this.showLogout$ = of(this.userService.getLoginUser() !== '');
}

logOut() {
  this.userService.clearLoginUser();
  // this.router.navigateByUrl('/home')
  window.location.href = '/home';
}

skip(){
  this.router.navigate(["/company/dashboard"], { queryParams: { plan: this.currentPlan } });
}

images = {
  logo: `/assets/app-images/logo.png`,
  white_logo: `/assets/app-images/logo-white.png`
}
} 