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
import { Store } from '@ngrx/store';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { validateEmailWithTwoDotsMax } from '../../validators/email-validators';
import { setCurrentSessionAction } from '../../../core/store/core.actions';
import { setCurrentCandidateAction } from '../../../core/store/candidate/candidate.actions';
import { CommonService } from '../../services/common.service';
import { CandidateService } from "../../../features/candidate/candidate.service";
import { InterviewerService } from '../../../features/interviewer/interviewer.service';
import { CompanyService } from '../../../features/company/services/company.service';
import { lastValueFrom } from 'rxjs';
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
    private roleService: CompanyService,
    private loadingService: LoadingSpinnerService,
    private elementRef: ElementRef,
    private candidateService: CandidateService,
    private interviewerService: InterviewerService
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
      (params: Params) => {
        (this.pageType = params['type']);
        //console.log('pageType ', this.pageType)
      }
    );
    if (this.pageType) {
      this.store.dispatch(
        setCurrentSessionAction({ session: this.pageType })
      );
    }
    // this.loginForm.reset()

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

  ngAfterViewInit() {
    this.loadingService.showLoading()
    setTimeout(() => {
      this.loginForm.get('email')?.setValue(null)
      this.loginForm.get('password')?.setValue(null)
      this.loginForm?.get('email')?.markAsUntouched();
      this.loginForm?.get('password')?.markAsUntouched();
      this.loginForm?.get('email')?.markAsPristine();
      this.loginForm?.get('password')?.markAsPristine();
      //console.log("sign up value", this.loginForm.value);
      this.loadingService.hideLoading()
    }, 1000)
  }



  companyFeature: any
  login() {
    //console.log('Login:', this.loginForm.value);
    if (this.loginForm.valid) {
      const email: string = this.loginForm.get('email')?.value ?? '';
      const password = this.loginForm.get('password')?.value ?? '';
      // const password = this.userService.encrypt(pass);
      const userType = this.userService.getUserType(this.pageType);
      const fCMToken = sessionStorage.getItem('FCM_TOKEN')  
      const loginPayload: ILoginRequestPayload = { email, password, userType, fCMToken };
      // Show the loading spinner
      this.loadingService.showLoading();
      this.userService.login(loginPayload, this.pageType).subscribe({
        next: async (response) => {
          this.loadingService.hideLoading();

          //console.log(response);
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

              // return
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
              // if (response?.data?.usersData?.companyID > 0) {
              //   let userWisePrivilage = await lastValueFrom(this.roleService.getcompanyuserdetails(response?.data?.usersData?.userID))
              //   let roleWisePrivilage = await lastValueFrom(this.roleService.getallrolesandprivilege(response?.data?.usersData?.companyID))
              //   this.companyFeature = await lastValueFrom(this.roleService.getallcompanyfeatures())
              //   let applicableRoleData = roleWisePrivilage.data.filter((e: any) => {
              //     return userWisePrivilage.data.companyUserRoleIDs.some((id: any) => id === e.companyRoleID)
              //   })
              //   this.getHighestPrivilege(userWisePrivilage.data.companyUserActivities, applicableRoleData)
              // }
              if (
                response?.data?.usersData?.companyID > 0 &&
                response?.data?.usersData?.userType[0] == 'COMPANY_USER'
              ) {
                // test pahse uncomment
                // if (response?.data?.usersData?.userProfileID > 0) {
                this.router.navigate(['/company/dashboard']);
                // } else {
                //   this.router.navigate(['/company/create-user']);
                // }
                // test pahse uncomment
                return;
              }
              if (response?.data?.usersData?.companyID > 0) {
                if (
                  !response?.data?.usersData?.walletPoints || response?.data?.usersData?.walletPoints == 0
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
              //console.log('Current Candidate object:', currentCandidate);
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
                this.router.navigate(['/changetemppassword'])
                return;
              }
              localStorage.setItem(
                'loginData',
                JSON.stringify({ ...response?.data, userID: response?.data?.user?.userID })
              );
              this.store.dispatch(
                setCurrentSessionAction({ session: pageTypeConstants.interviewer })
              );
              this.interviewerService.initializeVariables();
              if (
                response?.data?.user?.userID > 0
              ) {
                this.router.navigate(['/interviewer/dashboard']);
              }
            }
            else if (this.pageType.toUpperCase().includes('SUPERADMIN')) {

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
                this.router.navigate(['/changetemppassword'])
                return;
              }
              localStorage.setItem(
                'loginData',
                JSON.stringify({ ...response?.data, userID: response?.data?.user?.userID })
              );
              this.store.dispatch(
                setCurrentSessionAction({ session: pageTypeConstants.interviewer })
              );
              this.interviewerService.initializeVariables();
              if (
                response?.data?.user?.userID > 0
              ) {
                this.router.navigate(['/superAdmin/dashboard']);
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

  getHighestPrivilege(userWiseData: any, roleWiseData: any) {

    let roleList: any[] = []

    if (roleWiseData.length > 0) {
      roleWiseData.forEach((e: any) => {
        console.log(e);
        e.featurePrivilegeList.forEach((dat: any) => {
          let index = roleList.findIndex((daataa: any) => daataa.featureID == dat.featureID)
          if (index == -1) {
            let fo = <any>{ ...dat }
            fo.name = this.getFeatureName(fo.featureID).featureName
            roleList.push(fo)
          } else {
            roleList[index].activity = this.checkOrder(roleList[index].activity, dat.activity)
          }
        })
      })
    }

    if (userWiseData.length > 0) {
      userWiseData.forEach((e: any) => {
        let index = roleList.findIndex((daataa: any) => e.featureID == daataa.featureID)
        if (index == -1) {
          let fo = <any>{ ...e }
          fo.name = this.getFeatureName(fo.featureID).featureName
          roleList.push(fo)
        } else {
          roleList[index].activity = this.checkOrder(roleList[index].activity, e.activity)
        }
      })
    }
    sessionStorage.setItem('rolePrivilage', JSON.stringify(roleList))
  }

  private accessOrder: any = {
    'VIEW': 3,
    'UPDATE': 2,
    'NO ACCESS': 4,
    'UPDATE/DELETE': 1
  };

  checkOrder(val1: any, val2: any): any {
    const order1 = this.accessOrder[val1];
    const order2 = this.accessOrder[val2];
    if (order1 === undefined || order2 === undefined) {
      throw new Error("Invalid values provided");
    }
    return order1 < order2 ? val1 : val2;
  }

  getFeatureName(id: any) {
    let temp = JSON.parse(JSON.stringify(this.companyFeature.data))
    temp = temp.filter((e: any) => {
      return e.featureID == id
    })
    return temp[0]
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  logout() {
    this.userService.clearLoginUser();
  }
}
