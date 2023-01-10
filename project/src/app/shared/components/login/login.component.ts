import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'hb-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  constructor(private router: Router, private userService: UserService) {}

  loginForm = new FormGroup({
    email: new FormControl('', [ Validators.required, Validators.email ]),
    password: new FormControl('', [ Validators.required ]),
    rememberMe: new FormControl(false)
  });

  login() {
    console.log("Login:", this.loginForm.value);
    if (this.loginForm.valid) {
    const userEmail: string = this.loginForm.get('email')?.value ?? '';
       this.userService.setLoginUser(userEmail);
      this.router.navigate(['/company/create-profile']);
    }
  }

  logout() {
    this.userService.clearLoginUser();
  }
}
