import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { UserService } from 'src/app/shared/services/user.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-email-header',
  templateUrl: './email-header.component.html'
})
export class EmailHeaderComponent implements OnInit{
constructor(private userService: UserService, private router: Router) {}

showLogout$: Observable<boolean> = of(true);

ngOnInit() {  
  this.showLogout$ = of(this.userService.getLoginUser() !== '');
}

logOut() {
  this.userService.clearLoginUser();
  this.router.navigate(['/home']);
}
images = {
  logo: `${environment.imageSrc}/logo.png`,
}
}
