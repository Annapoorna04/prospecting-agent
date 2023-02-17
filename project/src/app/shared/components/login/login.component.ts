import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { ILoginRequestPayload } from '../../models/signup-model';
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
    private toastService: MessageService,
  ) { }

  pageType!: string;
  showPassword: boolean = true;

  ngOnInit() {
    this.route.params.subscribe((params: Params) => this.pageType = params['type']);
  }

  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
    rememberMe: new FormControl(false)
  });

  login() {
    console.log("Login:", this.loginForm.value);
    // const pageType = this.route.snapshot.parent?.routeConfig?.path ?? '';
    
    if (this.loginForm.valid) {
      const email: string = this.loginForm.get('email')?.value ?? '';
      const pass = this.loginForm.get('password')?.value ?? '';
      const password = this.userService.encrypt(pass);
      const userType = this.userService.getUserType(this.pageType);

      const loginPayload: ILoginRequestPayload = { email, password, userType };

      this.userService.login(loginPayload, this.pageType).subscribe({
        next: (response) => {
          if (response?.success) {
            console.log(response);
            this.userService.saveToken(response?.token);
            this.userService.setLoginUser(email);

            this.userService.storeCompanyProfile(response);
            this.userService.storeCompanyUserProfile(response);

            if (response.mobileNumber) {
              this.router.navigate([`/${this.pageType}/dashboard`]);
            } else {
              this.router.navigate([`/${this.pageType}/profile`]);
            }
          } else {
            this.toastService.add({
              summary: 'Login Failed',
              severity: 'Error',
              detail: 'Login Failed for the given username and/or password. Please try again.'
            });
          }
        },
        error: (error) => {
          this.toastService.add({
            summary: 'Login Failed',
            severity: 'Error',
            detail: `Login Failed for the given username and/or password. Please try again. ${error?.message}`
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
