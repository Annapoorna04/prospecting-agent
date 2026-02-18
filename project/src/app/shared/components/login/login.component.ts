import { Component, ElementRef, afterRender } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { pageTypeConstants, userRoleConstants } from '../../constants/shared.constants';
import { ILoginRequestPayload } from '../../models/signup-model';
import { UserService } from '../../services/user.service';
import { Store } from '@ngrx/store';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { validateEmailWithTwoDotsMax } from '../../validators/email-validators';
import { setCurrentSessionAction } from '../../../core/store/core.actions';
import { setCurrentCandidateAction } from '../../../core/store/candidate/candidate.actions';
import { CandidateService } from "../../../features/candidate/candidate.service";
import { InterviewerService } from '../../../features/interviewer/interviewer.service';
import * as forge from 'node-forge';
import { environment } from '../../../../environments/environment';
import { CompanyService } from '../../../features/company/services/company.service';
@Component({
  selector: 'hb-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  errorMassage: string = '';
  publicKey: string = '';
  guid: string = '';
  isLoading = false;
  isButtonLoading = false;
  isPublicKeyReady: boolean = false; 
  constructor(
    private router: Router,
    private userService: UserService,
    private route: ActivatedRoute,
    private toastService: MessageService,
    private store: Store,
    private loadingService: LoadingSpinnerService,
    private elementRef: ElementRef,
    private candidateService: CandidateService,
    private interviewerService: InterviewerService,
    private companyService: CompanyService
  ) {
    afterRender(() => {
      this.elementRef.nativeElement.querySelector('hb-rich-text-editor')?.focus();
    });
  }

  pageType!: string;
  showPassword: boolean = false;

  ngOnInit() {
    localStorage.removeItem('loginData');
    localStorage.removeItem('linkedinLoginUserType');
    this.route.params.subscribe(
      (params: Params) => {
        (this.pageType = params['type']);
      }
    );
    if (this.pageType) {
      this.store.dispatch(
        setCurrentSessionAction({ session: this.pageType })
      );
    }
    this.fetchPublicKey();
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
      this.loadingService.hideLoading()
    }, 1000)
  }

  companyFeature: any
  fetchPublicKey() {
    this.isPublicKeyReady = false;
    this.userService.getPublicKey().subscribe({
      next: (response) => {
        if (response?.data?.publicKey && response?.data?.keyGuid) {
          this.publicKey = response.data.publicKey;
          this.guid = response.data.keyGuid;
          this.isPublicKeyReady = true;
        } else {
          console.error('Invalid public key response:', response);
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to initialize encryption. Please refresh the page.',
            life: 5000
          });
        }
      },
      error: (error) => {

        this.isPublicKeyReady = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to initialize encryption. Please refresh the page.',
          life: 5000
        });
      }
    })
  }
  encryptPassword(password: string): string {
    if (!this.publicKey) {
      console.error('Public key not available');
    }

    try {
      let encryptedData = '';
      const cleanedPublicKey = this.publicKey
        ?.replace('-----BEGIN PUBLIC KEY-----', '')
        ?.replace('-----END PUBLIC KEY-----', '')
        ?.replace(/\n/g, '')
        ?.replace(/\r/g, '');
      const publicKeyAsn1 = forge.util.decode64(cleanedPublicKey);
      const publicKeyForge = forge.pki.publicKeyFromAsn1(forge.asn1.fromDer(publicKeyAsn1));
      const encryptedBytes = publicKeyForge.encrypt(password, 'RSA-OAEP', {
        md: forge.md.sha256.create(), // Use SHA-256 for hashing
      });
      encryptedData = forge.util.encode64(encryptedBytes);
      return encryptedData;
    } catch (error) {
      console.error('Encryption error:', error);
      return password;
    }
  }

  login() {
    if (this.loginForm.valid) {
      if (!this.isPublicKeyReady || !this.guid || !this.publicKey) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Please Wait',
          detail: 'Encryption is still initializing. Please wait a moment and try again.',
          life: 3000
        });
        if (!this.isPublicKeyReady) {
          this.fetchPublicKey();
        }
        return;
      }

      // Set button loading state immediately
      this.isButtonLoading = true;
      
      const email: string = this.loginForm.get('email')?.value ?? '';
      const password = this.loginForm.get('password')?.value ?? '';
      if (!email || !password) {
        this.isButtonLoading = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Login Failed',
          detail: 'Email and password are required.',
          life: 3000
        });
        return;
      }

      const encryptedPassword = this.encryptPassword(password);
      const userType = this.userService.getUserType(this.pageType);
      
      if (!userType) {
        this.isButtonLoading = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Login Failed',
          detail: 'Invalid user type. Please refresh the page.',
          life: 3000
        });
        return;
      }

      const fCMToken = sessionStorage.getItem('FCM_TOKEN') || null;
      
      if (!this.guid || this.guid.trim() === '') {
        this.isButtonLoading = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Login Failed',
          detail: 'Encryption key is not ready. Please refresh the page.',
          life: 3000
        });
        return;
      }

      const loginPayload: ILoginRequestPayload = { 
        email, 
        password: encryptedPassword, 
        userType, 
        fCMToken, 
        keyGuid: this.guid 
      };
      this.userService.loginPayload.next({ email, userType });
      this.loadingService.showLoading();
      this.userService.login(loginPayload, this.pageType).subscribe({
        next: async (response) => {
          this.loadingService.hideLoading();
          this.isButtonLoading = false;
          localStorage.setItem('rememberMe', JSON.stringify(this.loginForm.controls.rememberMe.value))
          if (response?.success && response.statusCode === 200) {
            if (this.pageType.toUpperCase().includes('COMPANY')) {

              if (!response.data?.usersData?.isEmailConfirmed) {
                this.router.navigate(['/verify-email'], {
                  queryParams: { email },
                });
                return;
              }
              this.userService.saveToken(response?.data?.usersData?.token);
              if (this.loginForm.controls.rememberMe.value) {
                this.userService.saveRefreshToken(response?.data?.usersData?.refreshToken);
              } else {
                this.userService.saveRefreshTokenOnSession(response?.data?.usersData?.refreshToken)
              }
              this.userService.setLoginUser(email);
              if (response['data']?.usersData?.isTemporaryPassword == true) {
                localStorage.setItem('TempPassword', JSON.stringify(true));
                this.router.navigate(['/changetemppassword'])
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
                  !response?.data?.usersData?.walletPoints || response?.data?.usersData?.walletPoints == 0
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
              localStorage.setItem('loginData', JSON.stringify(response.data));
              this.userService.saveToken(response?.data?.token);
              if (this.loginForm.controls.rememberMe.value) {
                this.userService.saveRefreshToken(response?.data?.usersData?.refreshToken);
              } else {
                this.userService.saveRefreshTokenOnSession(response?.data?.usersData?.refreshToken)
              }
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
              this.userService.storeCandidateUserProfile(response.data);
              this.store.dispatch(setCurrentCandidateAction({ candidate: currentCandidate }));
              this.store.dispatch(setCurrentSessionAction({ session: pageTypeConstants.candidate }));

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
                  this.loadingService.hideLoading();
                }
              }
              
              // Check for stored redirect URL
              const redirectUrl = sessionStorage.getItem('redirectLink');
              if (redirectUrl) {
                // For deep links, enable post-login navigation flow handling
                sessionStorage.setItem('postLoginNavigation', 'true');
                this.loadingService.showLoading();
                
                setTimeout(() => {
                  this.navigateToRedirectUrl(redirectUrl);
                }, 2000);
              } else {
                this.loadingService.showLoading();
                setTimeout(() => {
                  this.router.navigate([`/jobseeker/candidate-dashboard`]).then(() => {
                    setTimeout(() => {
                      this.loadingService.hideLoading();
                    }, 300);
                  }).catch(() => {
                    this.loadingService.hideLoading();
                  });
                }, 2000);
              }
            }
            else if (this.pageType.toUpperCase().includes('INTERVIEWER')) {

              if (!response.data?.isEmailConfirmed) {
                this.router.navigate(['/verify-email'], {
                  queryParams: { email },
                });
                return;
              }
              this.userService.saveToken(response?.data?.token);
              if (this.loginForm.controls.rememberMe.value) {
                this.userService.saveRefreshToken(response?.data?.usersData?.refreshToken);
              } else {
                this.userService.saveRefreshTokenOnSession(response?.data?.usersData?.refreshToken)
              }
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
                const interviewerData = response?.data || {};
                const hasInterviewerProfileId = !!(interviewerData?.userDetail?.userProfileID || interviewerData?.userProfileID);
                const hasInterviewerExperience = Array.isArray(interviewerData?.userEmployments) && interviewerData.userEmployments.length > 0;
                const hasInterviewerSkills = Array.isArray(interviewerData?.userSkills) && interviewerData.userSkills.some((skill: any) => {
                  const hasSkillId = !!skill?.skillID && skill.skillID !== 0;
                  const hasSkillName = typeof skill?.skillName === 'string' && skill.skillName.trim().length > 0;
                  return hasSkillId || hasSkillName;
                });
                const nextRoute = !hasInterviewerProfileId
                  ? '/interviewer/registration/1'
                  : !hasInterviewerExperience
                    ? '/interviewer/registration/2'
                    : (!hasInterviewerSkills || !interviewerData?.isKYC)
                      ? '/interviewer/registration/3'
                      : '/interviewer/dashboard';
                this.router.navigate([nextRoute]);
              }
            } else {
              console.log('superadmin')
              if (response?.data) {
                this.userService.saveToken(response.data.token);
                if (response.data?.userID > 0) {
                  this.router?.navigate(['/superAdmin/dashboard']);
                }
                if (this.loginForm.controls.rememberMe.value) {
                  this.userService.saveRefreshToken(response?.data?.refreshToken);
                } else {
                  this.userService.saveRefreshTokenOnSession(response?.data?.refreshToken)
                }
                this.userService.setLoginUser(email);
                if (response.data?.isTemporaryPassword === true) {
                  localStorage.setItem('TempPassword', JSON.stringify(true));

                  return;
                }
                
                // Store login data with privileges
                const loginData = {
                  ...response.data,
                  // Ensure privilege arrays are present (default to empty arrays if not provided)
                  userPrevilegeForCache: response.data?.userPrevilegeForCache || [],
                  userFeatureActivityDTOs: response.data?.userFeatureActivityDTOs || []
                };
                
                localStorage.setItem(
                  'loginData',
                  JSON.stringify(loginData)
                );
                
                // Also store privileges separately for easy access
                if (loginData.userPrevilegeForCache && loginData.userPrevilegeForCache.length > 0) {
                  localStorage.setItem('superAdminPrivileges', JSON.stringify({
                    cache: loginData.userPrevilegeForCache,
                    details: loginData.userFeatureActivityDTOs
                  }));
                }
                
                this.store.dispatch(
                  setCurrentSessionAction({ session: 'superAdmin' })
                )
              }

            }
          }
          else if (response?.statusCode === 307) {
            this.router.navigate([`/mfa-authenticator/${this.pageType}`]);
          }
          else {
            this.router.navigate(['verify-email'], {
              queryParams: { email: this.loginForm.get('email')?.value },
            });
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.isButtonLoading = false;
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
    this.router.navigateByUrl('/home')
  }

  onLinkedInLogin(userType: string) {
    const safeUserType = (userType === 'CANDIDATE' || userType === 'INTERVIEWER') ? userType : 'CANDIDATE';
    localStorage.removeItem('loginData');
    localStorage.removeItem('linkedinLoginUserType');
    localStorage.setItem('linkedinLoginUserType', safeUserType);

    const clientId = environment.linkedIn.clientId;
    const redirectUri = `${window.location.origin}/linkedin`;
    const scope = environment.linkedIn.scope;

    window.location.href =
      `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}`;
  }

  switchToSignup() {
    this.router.navigate(['signup', this.pageType]);
  }

  navigateToHome() {
    this.router.navigate(['/home']);
  }

  private navigateToRedirectUrl(redirectUrl: string) {
    if (!sessionStorage.getItem('postLoginNavigation')) {
      return;
    }

    const urlParts = redirectUrl.split('/').filter(part => part);
    if (urlParts.length >= 3 && urlParts[0] === 'jobseeker' && urlParts[1] === 'view-job-details') {
      const jobId = urlParts[2];
      this.router.navigate(['/jobseeker', 'view-job-details', jobId]).then(() => {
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
