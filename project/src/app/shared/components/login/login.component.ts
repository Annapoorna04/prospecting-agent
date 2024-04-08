import { Component, ElementRef, afterRender } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import {
  pageTypeConstants,
  userRoleConstants,
} from '../../constants/shared.constants';
import { ILoginRequestPayload } from '../../models/signup-model';
import { UserService } from '../../services/user.service';
import { select, Store } from '@ngrx/store';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { validateEmailWithTwoDotsMax } from '../../validators/email-validators';
import { setCurrentSessionAction } from '../../../core/store/core.actions';
import { setCurrentCandidateAction } from '../../../core/store/candidate/candidate.actions';
import { setCurrentInterviewerAction } from '../../../core/store/interviewer/interviewer.actions';
import { RegisterValidators } from '../../validators/register-validators';
import { CommonService } from '../../services/common.service';
import { CandidateService } from "../../../features/candidate/candidate.service";
@Component({
  selector: 'hb-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  errorMassage: string = '';
  // currentUser$: Observable<IErrorState>;
  constructor(
    private router: Router,
    private userService: UserService,
    private route: ActivatedRoute,
    private toastService: MessageService,
    private store: Store,
    private loadingService: LoadingSpinnerService,
    private commonService: CommonService,
    private elementRef: ElementRef,
    private candidateService: CandidateService
  ) {
    // this.currentUser$ = this.store.pipe(select(errorReducer));
    afterRender(() => {
      // Focus the first input element in this component.
      this.elementRef.nativeElement.querySelector('hb-rich-text-editor')?.focus();
    });
  }

  pageType!: string;
  showPassword: boolean = true;

  ngOnInit() {
    this.route.params.subscribe(
      (params: Params) => { (this.pageType = params['type']); console.log('pageType ', this.pageType) }
    );
    if(this.pageType){
      this.store.dispatch(
        setCurrentSessionAction({ session: this.pageType })
      );
    }
    
  }

  loginForm = new FormGroup({
    email: new FormControl('', [
      Validators.required,
      Validators.email,
      Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'),
      validateEmailWithTwoDotsMax,
    ]),
    password: new FormControl('', [
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(20),
    ]),
    rememberMe: new FormControl(false),
  });

  login() {
    console.log('Login:', this.loginForm.value);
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
          this.loadingService.hideLoading();

          console.log(response);
          if (response?.success && response.statusCode === 200) {
            if (this.pageType.toUpperCase().includes('COMPANY')) {
              if (!response.data?.usersData?.isEmailConfirmed) {
                this.router.navigate(['/verify-email'], {
                  queryParams: { email },
                });
                return;
              }
              this.userService.saveToken(response?.data?.usersData?.token);
              this.userService.setLoginUser(email);
              if (response['data']?.usersData?.isTemporaryPassword == true) {
                localStorage.setItem('TempPassword', JSON.stringify(true));
                // this.changePasswordForm.get('email')?.setValue(email);
                // this.showChangePasswordModal = true;
                this.router.navigate(['/changetemppassword'])
                return;
              }
              localStorage.setItem(
                'loginData',
                JSON.stringify(response?.data?.usersData)
              );
              this.userService.storeCompanyProfile(response?.data?.usersData);
              this.userService.storeCompanyUserProfile(
                response?.data?.usersData
              );
              this.store.dispatch(
                setCurrentSessionAction({ session: pageTypeConstants.company })
              );
              if (
                response?.data?.usersData?.companyID > 0 &&
                response?.data?.usersData?.userType[0] == 'COMPANY_USER'
              ) {
                if (response?.data?.usersData?.userProfileID > 0) {
                  this.router.navigate(['/company/dashboard']);
                } else {
                  this.router.navigate(['/company/create-user']);
                }
                return;
              }
              if (response?.data?.usersData?.companyID > 0) {
                if (
                  response?.data?.usersData?.subscriptionID == 0 ||
                  !response?.data?.usersData?.subscriptionID
                ) {
                  this.router.navigate(['/company/paymentPlan']);
                  return;
                }
                this.router.navigate([`/${this.pageType}/dashboard`]);
              } else {
                if (userType === userRoleConstants.companyAdmin)
                  this.router.navigate([`/${this.pageType}/profile`]);
                else this.router.navigate([`/page-not-found`]);
              }
            }
            else if (this.pageType.toUpperCase().includes('CANDIDATE')) {
              if (!response.data?.isEmailConfirmed) {
                this.router.navigate(['/verify-email'], {
                  queryParams: { email },
                });
                return;
              }
              localStorage.setItem('loginData', JSON.stringify(response.data))
              this.userService.saveToken(response?.data?.token);
              this.userService.setLoginUser(email);
              const currentCandidate = {
                ...response.data.userDetail,
                firstName: response.data.user.firstName,
                lastName: response.data.user.lastname,
                email: response.data.user.email,
                phone: response.data.user.phone,
                mobile: response.data.user.mobile,
                countryID: response.data.user.countryID,
              };
              console.log('Current Candidate object:', currentCandidate);
              this.userService.storeCandidateUserProfile(response.data);
              this.store.dispatch(setCurrentCandidateAction({ candidate: currentCandidate }));
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.candidate }));

              this.candidateService.initializeVariables();
              // (response.data.userDetail?.userProfileID > 0) ?
              this.router.navigate([`/jobseeker/candidate-dashboard`])
              //   this.router.navigate([`/${this.pageType}/profile`]);
            }
            else if (this.pageType.toUpperCase().includes('INTERVIEWER')) {

              if (!response.data?.isEmailConfirmed) {
                this.router.navigate(['/verify-email'], {
                  queryParams: { email },
                });
                return;
              }
              this.userService.saveToken(response?.data?.token);
              this.userService.setLoginUser(email);
              if (response['data']?.usersData?.isTemporaryPassword == true) {
                localStorage.setItem('TempPassword', JSON.stringify(true));
                // this.changePasswordForm.get('email')?.setValue(email);
                // this.showChangePasswordModal = true;
                this.router.navigate(['/changetemppassword'])
                return;
              }
              localStorage.setItem(
                'loginData',
                JSON.stringify({ ...response?.data, userID: response?.data?.user?.userID })
              );
              // this.userService.storeCompanyProfile(response?.data?.usersData);
              // this.userService.storeCompanyUserProfile(
              //   response?.data?.user
              // );
              this.store.dispatch(
                setCurrentSessionAction({ session: pageTypeConstants.interviewer })
              );
              if (
                response?.data?.user?.userID > 0
              ) {
                this.router.navigate(['/interviewer/dashboard']);
                console.log('final place..............')
              }
            }
          } else {
            this.router.navigate(['verify-email'], {
              queryParams: { email: this.loginForm.get('email')?.value },
            });
            // this.toastService.add({
            //   summary: 'Login Failed',
            //   severity: 'Error',
            //   detail: 'Login Failed for the given username and/or password. Please try again.'
            // });
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.errorMassage = this.userService.getErrorMassage();
          this.toastService.add({
            summary: 'Login Failed',
            severity: 'error',
            detail: this.errorMassage,
          });
        },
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
