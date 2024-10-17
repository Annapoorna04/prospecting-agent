import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'hb-email-header',
  templateUrl: './email-header.component.html'
})
export class EmailHeaderComponent implements OnInit{
  @Input() customStyle?:boolean = false;
  @Input() fromVerified?:boolean = false;
  @Input() skipButton?:boolean = false;
  @Input() currentPlan?:any;
  
constructor(private userService: UserService, private router: Router) {}

showLogout$: Observable<boolean> = of(true);

ngOnInit() {  
  this.showLogout$ = of(this.userService.getLoginUser() !== '');
}

logOut() {
  this.userService.clearLoginUser();
}

skip(){
  this.router.navigate(["/company/dashboard"], { queryParams: { plan: this.currentPlan } });
}

images = {
  logo: `${environment.imageSrc}/logo.png`,
  white_logo: `${environment.imageSrc}/logo-white.png`
}
}
