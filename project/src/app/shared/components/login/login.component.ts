import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { setLoginUserAction } from 'src/app/core/store/core.actions';
import { IAppState } from 'src/app/core/store/core.reducer';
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
    private store: Store<IAppState>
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
    const pageType = this.route.snapshot.parent?.routeConfig?.path ?? '';
    
    if (this.loginForm.valid) {
      const email: string = this.loginForm.get('email')?.value ?? '';
      const pass = this.loginForm.get('password')?.value ?? '';
      const password = this.userService.encrypt(pass);
      const userType = this.userService.getUserType(pageType);

      const loginPayload: ILoginRequestPayload = { email, password, userType };

      this.userService.login(loginPayload, pageType).subscribe({
        next: (response) => {
          if (response?.success) {
            console.log(response);
            this.userService.saveToken(response?.token);
            this.userService.setLoginUser(email);

            const loggedInUser: ICurrentUser = {
              firstName: response.firstName,
              lastName: response.lastName,
              email: response.email,
              userId: response?.userId,
              roles: [response.role?.[0]?.roleName],
              companyId: response.companyId
            }
            this.store.dispatch(setLoginUserAction(loggedInUser));

            this.router.navigate([`/${pageType}/profile`]);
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
