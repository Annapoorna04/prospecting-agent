import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { pageTypeConstants, userRoleConstants } from '../../constants/shared.constants';
import { ILoginRequestPayload } from '../../models/signup-model';
import { UserService } from '../../services/user.service';
import { select, Store } from '@ngrx/store';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { validateEmailWithTwoDotsMax } from '../../validators/email-validators';
import { setCurrentSessionAction } from '../../../core/store/core.actions';
import { setCurrentCandidateAction } from '../../../core/store/candidate/candidate.actions';
import { setCurrentInterviewerAction } from '../../../core/store/interviewer/interviewer.actions';

@Component({
  selector: 'hb-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  errorMassage: string = '';
  // currentUser$: Observable<IErrorState>;
  constructor(private router: Router,
    private userService: UserService,
    private route: ActivatedRoute,
    private toastService: MessageService,
    private store: Store,
    private loadingService: LoadingSpinnerService
  ) { 
    // this.currentUser$ = this.store.pipe(select(errorReducer));
  }

  pageType!: string;
  showPassword: boolean = true;

  ngOnInit() {
    this.route.params.subscribe((params: Params) => this.pageType = params['type']);
  }

  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'), validateEmailWithTwoDotsMax]),
    password: new FormControl('', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]),
    rememberMe: new FormControl(false)
  });

  login() {
    console.log("Login:", this.loginForm.value);
    if (this.loginForm.valid) {
      const email: string = this.loginForm.get('email')?.value ?? '';
      const password = this.loginForm.get('password')?.value ?? '';
      // const password = this.userService.encrypt(pass);
      const userType = this.userService.getUserType(this.pageType);
      const loginPayload: ILoginRequestPayload = { email, password, userType };
    // Show the loading spinner
    this.loadingService.showLoading();
      this.userService.login(loginPayload, this.pageType).subscribe({
        next: (response) => {
          console.log('pkpkpkp',response);
          return;
          if (response.body?.success && response.body.statusCode === 200) {
            this.loadingService.hideLoading();
            if (!response.body.data.isEmailConfirmed) {
              this.router.navigate(['/verify-email'],{queryParams:{email}});
              return;
            }
            this.userService.saveToken(response.body?.data?.token);
            this.userService.setLoginUser(email);
              if(response.body['data']?.isTemporaryPassword == true){
                  localStorage.setItem("TempPassword",JSON.stringify(true));
                  this.router.navigate(['/change-password/temp-password']);
              }
            if (this.pageType.toUpperCase().includes('COMPANY') && response.body['data']?.isTemporaryPassword !== true) {
              const rawCookies = response.headers.get('Set-Cookie');

                if (rawCookies) {
                  // Split the raw cookies string into individual cookies
                  const cookiesArray = rawCookies.split(';');

                  // Iterate through the cookies and do something with each one
                  cookiesArray.forEach((cookie: any) => {
                    // You can process each cookie as needed
                    console.log(cookie.trim());
                  });
                }
              this.userService.storeCompanyProfile(response.body.data);
              this.userService.storeCompanyUserProfile(response.body.data);
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.company }));
              if (response.body.data.companyProfile?.companyID > 0) {
                this.router.navigate([`/${this.pageType}/dashboard`]);
              } else {
                if (userType === userRoleConstants.companyAdmin)
                  this.router.navigate([`/${this.pageType}/profile`]);
                else
                  this.router.navigate([`/page-not-found`]);
              }

            }  else if (this.pageType.toUpperCase().includes('CANDIDATE')) {
              const currentCandidate = {
                ...response.body.data.userDetail,
                firstName: response.body.data.user.firstName,
                lastName: response.body.data.user.lastname,
                email: response.body.data.user.email,
                phone: response.body.data.user.phone,
                mobile: response.body.data.user.mobile,
                countryID: response.body.data.user.countryID
              }
              console.log('Current Candidate object:', currentCandidate);
              this.userService.storeCandidateUserProfile(response.body.data);
              this.store.dispatch(setCurrentCandidateAction({candidate: currentCandidate}));
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.candidate }));
              (response.body.data.userDetail?.userProfileID > 0) ?
                this.router.navigate([`/${this.pageType}/dashboard`]) :
                this.router.navigate([`/${this.pageType}/profile`]);
            } else if ( this.pageType.toUpperCase().includes('INTERVIEWER') ) {
              const currentInterviewer = {
                ...response.body.data.userDetail,
                firstName: response.body.data.user.firstName,
                lastname: response.body.data.user.lastname,
                email: response.body.data.user.email,
                phone: response.body.data.user.phone,
                mobile: response.body.data.user.mobile,
                countryID: response.body.data.user.countryID
              }
              
              console.log('Current Interviewer object:', currentInterviewer);
              this.userService.storeInterviewerUserProfile(response.body.data);
              this.store.dispatch(setCurrentInterviewerAction({interviewer: currentInterviewer}));
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.interviewer }));
              (response.body.data.userDetail?.userProfileID > 0) ?
                this.router.navigate([`/${this.pageType}/dashboard`]) :
                this.router.navigate([`/${this.pageType}/profile`]);
            }
          } else {
            this.loadingService.hideLoading();
            this.router.navigate(['verify-email'], { queryParams: { email: this.loginForm.get('email')?.value } });
            // this.toastService.add({
            //   summary: 'Login Failed',
            //   severity: 'Error',
            //   detail: 'Login Failed for the given username and/or password. Please try again.'
            // });
          }        
        },
        error: (error) => {
          this.errorMassage = this.userService.getErrorMassage()
          this.toastService.add({
            summary: 'Login Failed',
            severity: 'error',
            detail: this.errorMassage
          });
          this.loadingService.hideLoading();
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
