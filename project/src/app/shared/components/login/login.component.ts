import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'hb-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  constructor(private router: Router,
    private userService: UserService,
    private route: ActivatedRoute,
    private toastService: MessageService
  ) { }

  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
    rememberMe: new FormControl(false)
  });
  pageType?: string;
  showPassword: boolean = true;

  login() {
    console.log("Login:", this.loginForm.value);
    const pageType = this.route.snapshot.parent?.routeConfig?.path;
    if (this.loginForm.valid) {
      const username: string = this.loginForm.get('email')?.value ?? '';
      const pass = this.loginForm.get('password')?.value ?? '';
      const password = this.userService.encrypt(pass);

      const loginPayload = { username, password };

      this.userService.login(loginPayload).subscribe({
        next: (response) => {
          if (response) {
            console.log(response);
            this.userService.saveToken(response?.token);
            this.userService.setLoginUser(username);
            this.router.navigate([`/${pageType}/profile`]);
          }
        },
        error: (error) => {
          this.toastService.add({
            summary: 'Login Failed',
            severity: 'Error',
            detail: 'Login Failed for the given username and/or password. Please try again.'
          });
        }
      });
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  logout() {
    this.userService.clearLoginUser();
  }
}
