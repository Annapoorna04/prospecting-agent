import { Component, OnDestroy } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { pageTypeConstants, userRoleConstants } from '../../../shared/constants/shared.constants';
import { environment } from '../../../../environments/environment';
import { ActivatedRoute, Params, Router, UrlSegment } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { Subject, takeUntil } from 'rxjs';
import { MessageService } from 'primeng/api';
import { Store } from '@ngrx/store';
import { setCurrentCandidateAction } from '../../store/candidate/candidate.actions';
import { setCurrentSessionAction } from '../../store/core.actions';
import { CandidateService } from '../../../features/candidate/candidate.service';
import { InterviewerService } from '../../../features/interviewer/interviewer.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
@Component({
  selector: 'hb-mf-authenticator',
  templateUrl: './mf-authenticator.component.html',
  styleUrl: './mf-authenticator.component.scss'
})
export class MfAuthenticatorComponent implements OnDestroy{
  mfaForm = new FormGroup({
    code: new FormControl('', [Validators.required])
  });
  page?: string;
  pageType?: string;
  pageTypes = pageTypeConstants;
  loginPayload: any = '';
  isMfaCodeError: string = '';
  private _destroy = new Subject();
  images = {
    compbg: `${environment.imageSrc}/compnay-log-bg.png`,
    jobseeker: `${environment.imageSrc}/jobseeker.png`,
    interviewer: `${environment.imageSrc}/interviewer-icon.svg`,
    interviewerimg: `${environment.imageSrc}/interviewer-image.png`,
  }
  constructor(private router: Router,private route: ActivatedRoute,private userService: UserService,private toastService: MessageService, private store: Store, 
    private candidateService: CandidateService,
    private interviewerService: InterviewerService, private loadingService: LoadingSpinnerService, ) {
    this.route.params.subscribe((params: Params) => {
      this.page = (this.route.snapshot.url as UrlSegment[])[0].path;
      this.pageType = params['type'];
    })
    this.userService.loginPayload$.pipe(takeUntil(this._destroy)).subscribe((res:any)=>{
      if(res?.email) {
        this.loginPayload = res;
      }
      else {
        this.router.navigate(['/login']);
      }
    })
  }
  login2FA() {
    const payload2FA = {
      ...this.loginPayload,
      mfaCode: this.mfaForm.get('code')?.value || ''
    }
    this.loadingService.showLoading();
    this.userService.login2FA(payload2FA).subscribe((response:any)=>{
      this.loadingService.hideLoading();
      if (response?.success && response.statusCode === 200) {
        if (this.pageType?.toUpperCase().includes('COMPANY')) {





          if (!response.data?.usersData?.isEmailConfirmed) {
            this.router.navigate(['/verify-email'], {
              queryParams: { ...this.loginPayload.email },
            });
            return;
          }
          this.userService.saveToken(response?.data?.usersData?.token);
          this.userService.setLoginUser(this.loginPayload.email);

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
            if (this.loginPayload.userType === userRoleConstants.companyAdmin)
              this.router.navigate([`/${this.pageType}/profile`]);
            else this.router.navigate([`/page-not-found`]);
          }
        }
        else if (this.pageType?.toUpperCase().includes('CANDIDATE')) {
          if (!response.data?.isEmailConfirmed) {
            this.router.navigate(['/verify-email'], {
              queryParams: { ...this.loginPayload.email },
            });
            return;
          }
          localStorage.setItem('loginData', JSON.stringify(response.data))
          this.userService.saveToken(response?.data?.token);
          this.userService.setLoginUser(this.loginPayload.email);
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
        else if (this.pageType?.toUpperCase().includes('INTERVIEWER')) {

          if (!response.data?.isEmailConfirmed) {
            this.router.navigate(['/verify-email'], {
              queryParams: { ...this.loginPayload.email },
            });
            return;
          }
          this.userService.saveToken(response?.data?.token);
          this.userService.setLoginUser(this.loginPayload.email);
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
      }
      else {
        this.router.navigate(['verify-email'], {
          queryParams: { email: this.loginPayload.email },
        });
      }

    },(err:any)=>{

      this.loadingService.hideLoading();
      const errormsg = this.userService.getErrorMassage();
      if(errormsg === 'Invalid code')
        {
          this.isMfaCodeError = errormsg;
        }
      // this.toastService.add({
      //   severity: 'error',
      //   summary: 'Error - Register MFA Client',
      //   detail: this.userService.getErrorMassage()
      // });
    })
  }
  ngOnDestroy(): void {
    this._destroy.next(true);
  }
}
