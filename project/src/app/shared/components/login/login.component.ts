import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { pageTypeConstants, userRoleConstants } from '../../constants/shared.constants';
import { ILoginRequestPayload } from '../../models/signup-model';
import { UserService } from '../../services/user.service';
import { select, Store } from '@ngrx/store';
import { setCurrentCandidateAction } from 'src/app/core/store/candidate/candidate.actions';
import { setCurrentSessionAction } from 'src/app/core/store/core.actions';
import { setCurrentInterviewerAction } from 'src/app/core/store/interviewer/interviewer.actions';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { errorReducer,IError, IErrorState, initialState } from 'src/app/core/store/errors/error.reducer';
import { Observable } from 'rxjs';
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
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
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
          if (response?.success && response.statusCode === 200) {
            this.loadingService.hideLoading();
            if (!response.result.isEmailConfirmed) {
              this.router.navigate(['/verify-email'],{queryParams:{email}});
              return;
            }
            this.userService.saveToken(response?.result?.token);
            this.userService.setLoginUser(email);
              if(response['result']?.isTemporaryPassword == true){
                  localStorage.setItem("TempPassword",JSON.stringify(true));
                  this.router.navigate(['/change-password/temp-password']);
              }
            if (this.pageType.toUpperCase().includes('COMPANY') && response['result']?.isTemporaryPassword !== true) {
              this.userService.storeCompanyProfile(response.result);
              this.userService.storeCompanyUserProfile(response.result);
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.company }));
              if (response.result.companyProfile?.companyID > 0) {
                this.router.navigate([`/${this.pageType}/dashboard`]);
              } else {
                if (userType === userRoleConstants.companyAdmin)
                  this.router.navigate([`/${this.pageType}/profile`]);
                else
                  this.router.navigate([`/page-not-found`]);
              }

            }  else if (this.pageType.toUpperCase().includes('CANDIDATE')) {
              const currentCandidate = {
                ...response.result.userDetail,
                firstName: response.result.user.firstName,
                lastName: response.result.user.lastname,
                email: response.result.user.email,
                phone: response.result.user.phone,
                mobile: response.result.user.mobile,
                countryID: response.result.user.countryID
              }
              console.log('Current Candidate object:', currentCandidate);
              this.userService.storeCandidateUserProfile(response.result);
              this.store.dispatch(setCurrentCandidateAction({candidate: currentCandidate}));
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.candidate }));
              (response.result.userDetail?.userProfileID > 0) ?
                this.router.navigate([`/${this.pageType}/dashboard`]) :
                this.router.navigate([`/${this.pageType}/profile`]);
            } else if ( this.pageType.toUpperCase().includes('INTERVIEWER') ) {
              const currentInterviewer = {
                ...response.result.userDetail,
                firstName: response.result.user.firstName,
                lastname: response.result.user.lastname,
                email: response.result.user.email,
                phone: response.result.user.phone,
                mobile: response.result.user.mobile,
                countryID: response.result.user.countryID
              }
              
              console.log('Current Interviewer object:', currentInterviewer);
              this.userService.storeInterviewerUserProfile(response.result);
              this.store.dispatch(setCurrentInterviewerAction({interviewer: currentInterviewer}));
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.interviewer }));
              (response.result.userDetail?.userProfileID > 0) ?
                this.router.navigate([`/${this.pageType}/dashboard`]) :
                this.router.navigate([`/${this.pageType}/profile`]);
            }
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Login Failed',
              severity: 'Error',
              detail: 'Login Failed for the given username and/or password. Please try again.'
            });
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
