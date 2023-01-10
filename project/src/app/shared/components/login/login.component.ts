import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'hb-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  constructor(private router: Router, private userService: UserService, private route: ActivatedRoute) {}

  loginForm = new FormGroup({
    email: new FormControl('', [ Validators.required, Validators.email ]),
    password: new FormControl('', [ Validators.required ]),
    rememberMe: new FormControl(false)
  });
  pageType?: string;

  login() {
    console.log("Login:", this.loginForm.value);
    const pageType = this.route.snapshot.parent?.routeConfig?.path;
    if (this.loginForm.valid) {
    const userEmail: string = this.loginForm.get('email')?.value ?? '';
       this.userService.setLoginUser(userEmail);
      this.router.navigate([`/${pageType}/profile`]);
    }
  }

  logout() {
    this.userService.clearLoginUser();
  }
}
