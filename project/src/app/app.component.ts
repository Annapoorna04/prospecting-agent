import { Component, Inject, OnInit, PLATFORM_ID, AfterViewInit } from '@angular/core';
import { NavigationEnd, NavigationStart, Router, RouterOutlet, UrlTree } from '@angular/router';
import { CoreModule } from './core/core.module';
import { CommonService } from './shared/services/common.service';
import { CompanyService } from './features/company/services/company.service';
import { CandidateSharedService } from './shared/services/candidate.service';
import { PaymentService } from './features/company/services/payment.service';
import { MessageService } from 'primeng/api';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from './shared/services/user.service';
import { JobPostService } from './features/company/job-post/job-post.service';
import { PostJobService } from './features/company/job-post/post-job.service';
import { CandidateService } from './features/candidate/candidate.service';
import { AvailabilityService } from './shared/components/weekly-hours/weekly-hour.service';
import { InterviewerService } from './features/interviewer/interviewer.service';
import { Messaging, getToken, onMessage } from '@angular/fire/messaging';
import { Observable, tap } from 'rxjs';
import { ChatbotModule } from './features/chatbot/chatbot.module';
import { environment } from '../environments/environment';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NgIf, CoreModule, ChatbotModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  providers: [
    CommonService,
    CompanyService,
    CandidateService,
    InterviewerService,
    AvailabilityService,
    CandidateSharedService,
    JobPostService,
    PostJobService,
  ],
  host: { ngSkipHydration: 'true' },
})
export class AppComponent implements OnInit, AfterViewInit {
  title = 'hiperbrains-ui';
  readonly showLanguageDropdown = environment.showLanguageDropdown;
  loginData: any = '';
  companyyID: any;
  companyyCode: string = '';
  isSufficientCreditJobModal = false;
  message$: Observable<any> = new Observable();

  constructor(
    private router: Router,
    private toastService: MessageService,
    private companySerice: CompanyService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private userService: UserService,
    private paymentService: PaymentService,
    private msg: Messaging
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.requestNotificationPermission();
    }
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId) && this.showLanguageDropdown) {
      this.loadGoogleTranslateScript();
    }
  }

  /** Load Google Translate script after our widget container exists so the dropdown initializes. */
  private loadGoogleTranslateScript(): void {
    if ((window as any).__hiperbrainsTranslateScriptLoaded) return;
    (window as any).__hiperbrainsTranslateScriptLoaded = true;
    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const loginData: any = this.userService.getLoginData();
      if (loginData?.token) {
        localStorage.setItem('auth-token', loginData.token);
        localStorage.setItem('user-role', loginData.role);
        sessionStorage.setItem('auth-token', loginData.token);

        const path = window.location.pathname;
        // persona label for chtbot
        if (path.includes('jobseeker')) {
          localStorage.setItem('user-role', 'candidate');
        } else if (path.includes('interviewer')) {
          localStorage.setItem('user-role', 'freelancer');
        } else {
          localStorage.setItem('user-role', 'company');
        }
      }

      let temp = localStorage.getItem('errorPaymentApi');
      let paymentObject: any = localStorage.getItem(
        'payment-transaction-detils'
      );
      if (paymentObject) paymentObject = JSON.parse(paymentObject);
      if (temp == 'true') {
        window.addEventListener('beforeunload', (e) => {
          e.preventDefault();
        });

        this.paymentService
          .retryablePaymentIntent(paymentObject)
          .subscribe((e: any) => {
            window.removeEventListener('beforeunload', function (e) {
              e.preventDefault();
            });

            alert(
              `Successfully saved ${paymentObject.createdBy} transaction detalis in hyperbrain server.`
            );
            localStorage.removeItem('errorPaymentApi');
            localStorage.removeItem('payment-transaction-detils');
          });
      }
    }

    this.paymentService.paymentStatus.subscribe((data: any) => {
      if (data) {
        if (isPlatformBrowser(this.platformId)) {
          window.addEventListener('beforeunload', function (e) {
            e.preventDefault();
          });
        }

        let paymentObject: any = localStorage.getItem(
          'payment-transaction-detils'
        );
        if (paymentObject) paymentObject = JSON.parse(paymentObject);
        this.paymentService
          .retryablePaymentIntent(paymentObject)
          .subscribe((e: any) => {
            window.removeEventListener('beforeunload', function (e) {
              e.preventDefault();
            });

            alert(
              'Successfully saved your transaction detalis in hyperbrain server.'
            );
            localStorage.removeItem('errorPaymentApi');
            localStorage.removeItem('payment-transaction-detils');
          });
      }
    });

    this.router.events.subscribe((event: any) => {
      if (event instanceof NavigationEnd) {
        // Immediately redirect if we ended up on 404 during post-login flow
        if (event.url === '/404' || event.urlAfterRedirects === '/404') {
          const postLoginNavigation = sessionStorage.getItem('postLoginNavigation');
          if (postLoginNavigation === 'true') {
            const redirectUrl = sessionStorage.getItem('redirectLink');
            if (redirectUrl) {
              sessionStorage.removeItem('postLoginNavigation');
              sessionStorage.removeItem('redirectLink');
              // Use setTimeout to ensure this happens after current navigation cycle
              setTimeout(() => {
                this.router.navigateByUrl(redirectUrl).catch(() => {
                  this.router.navigate(['/jobseeker/candidate-dashboard']);
                });
              }, 0);
              return;
            }
            sessionStorage.removeItem('postLoginNavigation');
            setTimeout(() => {
              this.router.navigate(['/jobseeker/candidate-dashboard']);
            }, 0);
            return;

          }
          this.handleRoute(this.router.url);
        }
      }
    });


  }

  private async handleRoute(data: any) {
    // Skip route handling if we're in post-login navigation flow to prevent 404
    const postLoginNavigation = sessionStorage.getItem('postLoginNavigation');
    if (postLoginNavigation === 'true' && data.startsWith('/jobseeker')) {
      // Allow navigation to proceed without interference
      return;
    }

    if (typeof window !== 'undefined' && window.localStorage) {
      const logdata = localStorage.getItem('loginData');
      let loginData: any = {};
      if (logdata) loginData = JSON.parse(logdata);


      let afterLoginRestictedRoutes = [
        '/signup',
        '/jobs',
        '/login',
        '/home',
        '/verify-email',
        '/forgot-password',
        '/company/paymentPlan',
        '/company/profile',
        '/company/payment-checkout',
        '/verified',
        '/pending',
        '/expired',
        '/confirmemail',
        '/resetpassword',
        '/jobseeker',
        '/interviewer',
        '/superAdmin'
      ];

      let candidateRestrictedRoutes = [
        '/home',
        '/jobseeker/jobseeker-registration/1',
        '/jobseeker/jobseeker-registration/2',
        '/jobseeker/jobseeker-registration/3',
        '/company',
        '/interviewer',
        '/superAdmin'
      ];

      if (loginData && Array.isArray(loginData.userType) && loginData.userType.length > 0) {
        switch (true) {
          case loginData.userType[0] === 'CANDIDATE':
            switch (true) {
              case !loginData.userDetail:
                this.navigateTo('/jobseeker/jobseeker-registration/1');
                break;

              case (loginData?.userDetail?.overallExperience > 0 && (!loginData?.employments || loginData?.employments?.length < 1)):
                this.navigateTo('/jobseeker/jobseeker-registration/2');
                break;

              //  case !loginData?.skills || loginData?.skills?.length < 1:
              //    this.navigateTo('/jobseeker/jobseeker-registration/3');
              //    break;

              default:
                if (
                  candidateRestrictedRoutes.some((route) =>
                    data.startsWith(route)
                  )
                ) {
                  this.navigateTo('/jobseeker/candidate-dashboard');
                } else {
                  if (sessionStorage.getItem('redirectLink')) {
                    let temp: any = sessionStorage.getItem('redirectLink');
                    this.navigateTo(temp);
                    sessionStorage.removeItem('redirectLink');
                  } else {
                    this.navigateTo(data);
                  }
                }
                break;
            }
            break;

          case loginData.userType[0] === 'SUPER_ADMIN':
            let superAdminRestrictedRoutes = [
              '/home',
              '/jobseeker',
              '/company',
              '/interviewer',
            ];

            if (
              superAdminRestrictedRoutes.some((route) =>
                data.startsWith(route)
              )
            ) {
              this.navigateTo('/superAdmin/dashboard');
            } else {
              this.navigateTo(data);
            }
            break;

          case loginData.userType[0] === 'EXTERNAL_INTERVIEWER':
            let interviewerRestrictedRoutes = [
              '/home',
              '/jobseeker',
              '/company',
              '/interviewer/registration',
              '/superAdmin'
            ];

            switch (true) {
              case !loginData?.userDetail:
                this.navigateTo('/interviewer/registration/1');
                break;

              case !loginData?.userEmployments ||
                loginData?.userEmployments?.length < 1:
                this.navigateTo('/interviewer/registration/2');
                break;

              case !loginData.isKYC:
                this.navigateTo('/interviewer/registration/3');
                break;

              default:
                if (
                  interviewerRestrictedRoutes.some((route) =>
                    data.startsWith(route)
                  )
                ) {
                  this.navigateTo('/interviewer/dashboard');
                } else {
                  this.navigateTo(data);
                }
            }
            break;

          case this.userService.hasCompanyProfile() == 0:
            this.navigateTo('/company/profile');
            sessionStorage.setItem('isNewCompany', 'true');
            break;

          case !this.userService.isPaymentDone():
            // Allow payment-checkout routes even when payment is not done (for subscription changes)
            if (data.startsWith('/company/payment-checkout')) {
              this.navigateTo(data);
              return; // Exit early to prevent fallthrough to default case
            } else {
              this.navigateTo('/company/paymentPlan');
              return; // Exit early to prevent fallthrough to default case
            }
            break;

          case loginData.userProfileID === 0 &&
            loginData.companyID > 0 &&
            ['COMPANY_USER', 'COMPANY_ADMIN'].includes(loginData.userType[0]):
            const isNewCompany = sessionStorage.getItem('isNewCompany');
            if (!(isNewCompany === 'true' && loginData.userType[0] === 'COMPANY_ADMIN')) {
              this.navigateTo('/company/create-user');
            }
            break;

          default:
            // Special handling for payment-checkout routes
            if (data.startsWith('/company/payment-checkout')) {
              this.navigateTo(data);
              return;
            }

            if (
              afterLoginRestictedRoutes.some((route) => data.startsWith(route))
            ) {
              this.navigateTo('/company/dashboard');
            } else {
              if (!this.checkRoutePrivilage(data)) {
                this.toastService.add({
                  severity: 'error',
                  summary: 'Access denied',
                  detail: `Please contact admin .`,
                  life: 2500,
                });
                this.navigateTo('/company/dashboard');
                return;
              }

              if (['/jobs/post-job'].includes(data.routes)) {
                this.navigateTo(data);
              }

              if (data.includes('/company/create-user')) {
                if (
                  loginData.userProfileID > 0 ||
                  loginData.userType[0] === 'COMPANY_ADMIN'
                ) {
                  this.navigateTo('/company/dashboard');
                }
              } else {
                // Check for stored redirect URL for company users
                const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
                if (redirectUrl) {
                  this.navigateTo(redirectUrl);
                  sessionStorage.removeItem('redirectAfterLogin');
                } else {
                  this.navigateTo(data);
                }
              }
            }
            break;
        }
      } else {
        if (
          data.startsWith('/company') ||
          data.startsWith('/interviewer') ||
          data.startsWith('/jobseeker') ||
          data.startsWith('/superAdmin')
        ) {
          this.navigateTo('/home');
        }
      }
    }
  }
  private navigateTo(url: string) {
    const urlTree: UrlTree = this.router.parseUrl(url);
    this.router.navigateByUrl(urlTree);
  }

  checkRoutePrivilage(data?: any) {
    let loginData: any = {};
    if (typeof window !== 'undefined' && window.localStorage) {
      const logdata = localStorage.getItem('loginData');
      if (logdata) loginData = JSON.parse(logdata);
    }

    if (loginData.userType[0] !== 'COMPANY_ADMIN') {
      let route = this.COMPANY_MAIN_ROUTES.find((route: any) =>
        data.startsWith(route.route)
      );

      if (!route) {
        return true;
      }

      if (route?.giveAccess) {
        return true
      }
      if (route.adminAccessible) {
        return false;
      } else if (route.featureId && !route?.activityId) {
        return this.companySerice.getRoutePrivilage(
          route.featureId,
          'featureId'
        );
      } else if (route.activityId && route?.featureId && !route?.checkMail) {
        return this.companySerice.getRoutePrivilage(
          route.activityId,
          'activityId',
          route?.featureId
        );
      } else if (
        route.activityId &&
        route?.featureId &&
        route?.checkMail &&
        !route?.hasMultipleEntryPoint
      ) {
        return this.companySerice.getRoutePrivilage(
          route.activityId,
          'activityId',
          route?.featureId,
          route?.checkMail
        );
      } else if (
        route.activityId &&
        route?.featureId &&
        route?.checkMail &&
        route?.hasMultipleEntryPoint
      ) {
        return this.companySerice.getRoutePrivilage(
          route.activityId,
          'activityId',
          route?.featureId,
          route?.checkMail,
          route?.hasMultipleEntryPoint
        );
      }
    }
    return true;
  }

  COMPANY_MAIN_ROUTES: any = [
    { route: '/company/view-profile', adminAccessible: true },
    { route: '/company/profile', adminAccessible: true },
    { route: 'role-management', adminAccessible: true },
    { route: '/company/jobs/post-job', activityId: 1, featureId: 2 },
    {
      route: '/company/jobs/clone-jobs',
      activityId: 1,
      featureId: 2,
      checkMail: true,
      giveAccess: true,
    },
    { route: '/company/jobs/schedule-interview', activityId: 5, featureId: 2 },
    {
      route: '/company/jobs/edit-jobs',
      activityId: 2,
      featureId: 2,
      checkMail: true,
      giveAccess: true,
    },
    {
      route: '/company/jobs/view-jobs',
      activityId: 4,
      featureId: 2,
      checkMail: true,
      hasMultipleEntryPoint: [4, 5],
      giveAccess: true,
    },
    { route: '/company/users/add-user', activityId: 6, featureId: 3 },
    { route: '/company/users/update-user', activityId: 10, featureId: 3 },
    { route: '/company/users/view-user', activityId: 10, featureId: 3 },
    { route: '/company/create-user', activityId: 6, featureId: 3 },
    { route: '/company/job-seeker-profile-tab', activityId: 6, featureId: 4, giveAccess: true },
    { route: '/company/job-seeker-profile', activityId: 6, featureId: 4 },
    { route: '/company/job-seeker', activityId: 6, featureId: 4 },
    { route: '/company/interviewer-profile', activityId: 9, featureId: 8 },
    { route: '/company/view-interview', activityId: 6, featureId: 5, giveAccess: true },
    { route: '/company/credit-point', activityId: 6, featureId: 6 },
    {
      route: '/company/view-interview/interviewer-feedback',
      activityId: 6,
      featureId: 5,
    },
    {
      route: '/company/view-interview/candidate-feedback',
      activityId: 6,
      featureId: 5,
    },
    { route: '/company/interviews', featureId: 5, giveAccess: true },
    { route: '/company/interviewers', featureId: 8 },
    { route: '/company/job-seeker', featureId: 4 },
    { route: '/company/payments', featureId: 6 },
    { route: '/company/users', featureId: 3 },
    { route: '/company/view-user' },
    { route: '/company/dashboard' },
    { route: '/company/set-availability' },
    { route: '/company/reschedule-set-availability' },
    { route: '/company/reschedule-slot-selection' },
    // , featureId: 2
    { route: '/company/jobs' },

  ];

  async requestNotificationPermission() {
    Notification.requestPermission().then(
      (notificationPermissions: NotificationPermission) => {

      }
    );

    navigator.serviceWorker
      .register('/firebase-messaging-sw.js', {
        type: 'module',
      })
      .then((serviceWorkerRegistration) => {
        getToken(this.msg, {
          vapidKey: `BEYW7E1o2n280iNK_gmrPjasT9bSKYE-ucDRtMrP167UvBgyz7m-gcCDyYHAyKPAu_q_G0ZFPKC2O1uFuiXF6h0`,
          serviceWorkerRegistration: serviceWorkerRegistration,
        }).then((x: any) => {
          sessionStorage.setItem('FCM_TOKEN', x);
        }).catch((error) => {
          console.error('Error getting FCM token:', error);
        });
      })
      .catch((error) => {
        console.error('Error registering service worker:', error);
      });
    this.message$ = new Observable((sub) =>
      onMessage(this.msg, (msg: any) => sub.next(msg))
    ).pipe(tap((msg) => { }));
  }
}
