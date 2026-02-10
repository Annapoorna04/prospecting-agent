import { Component, OnDestroy } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import {
  pageTypeConstants,
  userRoleConstants,
} from '../../../shared/constants/shared.constants';
import { ActivatedRoute, Params, Router, UrlSegment } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { Subject, takeUntil } from 'rxjs';
import { Store } from '@ngrx/store';
import { setCurrentCandidateAction } from '../../store/candidate/candidate.actions';
import { setCurrentSessionAction } from '../../store/core.actions';
import { CandidateService } from '../../../features/candidate/candidate.service';
import { InterviewerService } from '../../../features/interviewer/interviewer.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../../../features/company/services/company.service';
@Component({
  selector: 'hb-mf-authenticator',
  templateUrl: './mf-authenticator.component.html',
  styleUrl: './mf-authenticator.component.scss',
})
export class MfAuthenticatorComponent implements OnDestroy {
  mfaForm = new FormGroup({
    code: new FormControl('', [Validators.required]),
  });
  page?: string;
  pageType?: string;
  pageTypes = pageTypeConstants;
  loginPayload: any = '';
  isMfaCodeError: string = '';
  private _destroy = new Subject();
  images = {
    compbg: `$/assets/app-images/compnay-log-bg.png`,
    jobseeker: `$/assets/app-images/jobseeker.png`,
    interviewer: `$/assets/app-images/interviewer-icon.svg`,
    interviewerimg: `$/assets/app-images/interviewer-image.png`,
  };
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private store: Store,
    private candidateService: CandidateService,
    private interviewerService: InterviewerService,
    private loadingService: LoadingSpinnerService,
    private companyService: CompanyService
  ) {
    this.route.params.subscribe((params: Params) => {
      this.page = (this.route.snapshot.url as UrlSegment[])[0].path;
      this.pageType = params['type'];
    });
    this.userService.loginPayload$
      .pipe(takeUntil(this._destroy))
      .subscribe((res: any) => {
        if (res?.email) {
          this.loginPayload = res;
        } else {
          this.router.navigate(['/login']);
        }
      });
  }
  login2FA() {
    const payload2FA = {
      ...this.loginPayload,
      mfaCode: this.mfaForm.get('code')?.value || '',
    };
    this.loadingService.showLoading();
    this.userService.login2FA(payload2FA).subscribe(
      (response: any) => {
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

            if (response['data']?.usersData?.isTemporaryPassword) {
              localStorage.setItem('TempPassword', JSON.stringify(true));
              this.router.navigate(['/changetemppassword']);
              return;
            }
            localStorage.setItem('loginData', JSON.stringify(response?.data?.usersData));
            const userId = response?.data?.usersData?.userID;
            if (userId) {
              this.companyService.getCompanyUser(userId).subscribe({
                next: (roleResponse: any) => {
                  const userRoles = roleResponse?.data?.userRoles || [];
                  const usersData = {
                    ...response?.data?.usersData,
                    userRoles: userRoles
                  };
                  localStorage.setItem('loginData', JSON.stringify(usersData));
                }
              });
            }
            this.userService.storeCompanyProfile(response?.data?.usersData);
            this.userService.storeCompanyUserProfile(response?.data?.usersData);
            this.store.dispatch(
              setCurrentSessionAction({ session: pageTypeConstants.company })
            );

            if (
              response?.data?.usersData?.companyID > 0 &&
              response?.data?.usersData?.userType[0] == 'COMPANY_USER'
            ) {
              // Check for stored redirect URL
              const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
              if (redirectUrl) {
                sessionStorage.removeItem('redirectAfterLogin');
                this.router.navigateByUrl(redirectUrl);
              } else {
                this.router.navigate(['/company/dashboard']);
              }
              return;
            }
            if (response?.data?.usersData?.companyID > 0) {
              if (
                !response?.data?.usersData?.walletPoints ||
                response?.data?.usersData?.walletPoints == 0
              ) {
                this.router.navigate(['/company/paymentPlan']);
                return;
              }
              // Check for stored redirect URL
              const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
              if (redirectUrl) {
                sessionStorage.removeItem('redirectAfterLogin');
                this.router.navigateByUrl(redirectUrl);
              } else {
                this.router.navigate([`/${this.pageType}/dashboard`]);
              }
            } else {
              if (this.loginPayload.userType === userRoleConstants.companyAdmin)
                this.router.navigate([`/${this.pageType}/profile`]);
              else this.router.navigate([`/page-not-found`]);
            }
          } else if (this.pageType?.toUpperCase().includes('CANDIDATE')) {
            if (!response.data?.isEmailConfirmed) {
              this.router.navigate(['/verify-email'], {
                queryParams: { ...this.loginPayload.email },
              });
              return;
            }
            localStorage.setItem('loginData', JSON.stringify(response.data));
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

            this.userService.storeCandidateUserProfile(response.data);
            this.store.dispatch(
              setCurrentCandidateAction({ candidate: currentCandidate })
            );
            this.store.dispatch(
              setCurrentSessionAction({ session: pageTypeConstants.candidate })
            );

            this.candidateService.initializeVariables();

            // Check for save job from career page flow
            const saveJobFromCareer = sessionStorage.getItem('saveJobFromCareer');
            if (saveJobFromCareer) {
              try {
                const saveJobData = JSON.parse(saveJobFromCareer);
                sessionStorage.removeItem('saveJobFromCareer');
                
                // Show loading spinner to prevent 404 flash
                this.loadingService.showLoading();
                
                // Save the job after login
                const userEmail = response.data?.user?.email || '';
                const payload = {
                  userID: response.data?.user?.userID,
                  jobPostID: saveJobData.jobPostID,
                  createdBy: userEmail,
                  createdDate: new Date().toISOString(),
                  isActive: true
                };
                
                this.candidateService.saveJob(payload).subscribe({
                  next: () => {
                    // Wait for router to be ready to avoid 404 flash
                    setTimeout(() => {
                      this.router.navigate(['/jobseeker/ai-job-matches'], {
                        queryParams: { tab: 'saved' }
                      }).then(() => {
                        this.loadingService.hideLoading();
                      }).catch(() => {
                        this.loadingService.hideLoading();
                      });
                    }, 800);
                  },
                  error: (err) => {
                    // Even if save fails, redirect to saved jobs tab
                    setTimeout(() => {
                      this.router.navigate(['/jobseeker/ai-job-matches'], {
                        queryParams: { tab: 'saved' }
                      }).then(() => {
                        this.loadingService.hideLoading();
                      }).catch(() => {
                        this.loadingService.hideLoading();
                      });
                    }, 800);
                  }
                });
                return;
              } catch (e) {
                // If parsing fails, continue with normal flow
                this.loadingService.hideLoading();
              }
            }

            // Check for stored redirect URL
            const redirectUrl = sessionStorage.getItem('redirectLink');
            if (redirectUrl) {
              // Keep redirectLink for guard to use
              // Set flag to bypass 404 check during post-login navigation
              sessionStorage.setItem('postLoginNavigation', 'true');
              // Show loading spinner to prevent 404 flash
              this.loadingService.showLoading();
              
              // Wait longer to ensure all modules and guards are fully loaded
              // The Prevent404Guard will prevent 404 page from showing
              setTimeout(() => {
                this.navigateToRedirectUrl(redirectUrl);
              }, 2000);
            } else {
              // Set flag to bypass 404 check during post-login navigation
              sessionStorage.setItem('postLoginNavigation', 'true');
              // Show loading spinner for dashboard navigation
              this.loadingService.showLoading();
              // Wait longer to ensure all modules and guards are fully loaded
              // The Prevent404Guard will prevent 404 page from showing
              setTimeout(() => {
                this.router.navigate([`/jobseeker/candidate-dashboard`]).then(() => {
                  // Clear flag after successful navigation
                  setTimeout(() => {
                    sessionStorage.removeItem('postLoginNavigation');
                    this.loadingService.hideLoading();
                  }, 300);
                }).catch(() => {
                  sessionStorage.removeItem('postLoginNavigation');
                  this.loadingService.hideLoading();
                });
              }, 2000);
            }
          } else if (this.pageType?.toUpperCase().includes('INTERVIEWER')) {
            if (!response.data?.isEmailConfirmed) {
              this.router.navigate(['/verify-email'], {
                queryParams: { ...this.loginPayload.email },
              });
              return;
            }
            this.userService.saveToken(response?.data?.token);
            this.userService.setLoginUser(this.loginPayload.email);
            if (response['data']?.usersData?.isTemporaryPassword) {
              localStorage.setItem('TempPassword', JSON.stringify(true));
              this.router.navigate(['/changetemppassword']);
              return;
            }
            localStorage.setItem(
              'loginData',
              JSON.stringify({
                ...response?.data,
                userID: response?.data?.user?.userID,
              })
            );
            this.store.dispatch(
              setCurrentSessionAction({
                session: pageTypeConstants.interviewer,
              })
            );
            this.interviewerService.initializeVariables();
            if (response?.data?.user?.userID > 0) {
              this.router.navigate(['/interviewer/dashboard']);
            }
          }
        } else {
          this.router.navigate(['verify-email'], {
            queryParams: { email: this.loginPayload.email },
          });
        }
      },
      (err: any) => {
        this.loadingService.hideLoading();
        const errormsg = this.userService.getErrorMassage();
        if (errormsg === 'Invalid code') {
          this.isMfaCodeError = errormsg;
        }
      }
    );
  }
  ngOnDestroy(): void {
    this._destroy.next(true);
  }

  private navigateToRedirectUrl(redirectUrl: string) {
    // Check if already navigated
    if (!sessionStorage.getItem('postLoginNavigation')) {
      return;
    }

    const urlParts = redirectUrl.split('/').filter(part => part);
    if (urlParts.length >= 3 && urlParts[0] === 'jobseeker' && urlParts[1] === 'view-job-details') {
      const jobId = urlParts[2];
      this.router.navigate(['/jobseeker', 'view-job-details', jobId]).then(() => {
        // Clear flag after successful navigation
        setTimeout(() => {
          sessionStorage.removeItem('postLoginNavigation');
          sessionStorage.removeItem('redirectLink');
          this.loadingService.hideLoading();
        }, 300);
      }).catch(() => {
        sessionStorage.removeItem('postLoginNavigation');
        sessionStorage.removeItem('redirectLink');
        this.router.navigate([`/jobseeker/candidate-dashboard`]).then(() => {
          this.loadingService.hideLoading();
        }).catch(() => {
          this.loadingService.hideLoading();
        });
      });
    } else {
      this.router.navigateByUrl(redirectUrl).then(() => {
        // Clear flag after successful navigation
        setTimeout(() => {
          sessionStorage.removeItem('postLoginNavigation');
          sessionStorage.removeItem('redirectLink');
          this.loadingService.hideLoading();
        }, 300);
      }).catch(() => {
        sessionStorage.removeItem('postLoginNavigation');
        sessionStorage.removeItem('redirectLink');
        this.router.navigate([`/jobseeker/candidate-dashboard`]).then(() => {
          this.loadingService.hideLoading();
        }).catch(() => {
          this.loadingService.hideLoading();
        });
      });
    }
  }
}
