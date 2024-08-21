import { Component, inject, Inject, OnInit, PLATFORM_ID, Renderer2 } from '@angular/core';
import { ActivatedRoute, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet, UrlTree } from '@angular/router';
import { CoreModule } from './core/core.module';
import { CommonService } from './shared/services/common.service';
// import { UserService } from './shared/services/user.service';
import { CompanyService } from './features/company/services/company.service';
import { CandidateSharedService } from './shared/services/candidate.service';
import { AuthGuard } from './core/guards/auth.guard';
import { PaymentService } from './features/company/services/payment.service';
import { MessageService } from 'primeng/api';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { UserService } from './shared/services/user.service';
import { JobPostService } from './features/company/job-post/job-post.service';
import { environment } from '../environments/environment';
import { PostJobService } from './features/company/job-post/post-job.service';
import { LoadingSpinnerService } from './shared/services/loading-spinner.service';
import { CandidateService } from './features/candidate/candidate.service';
import { AvailabilityService } from './shared/components/weekly-hours/weekly-hour.service';
import { InterviewerService } from './features/interviewer/interviewer.service';
import { lastValueFrom } from 'rxjs';
// import { getMessaging, getToken } from '@angular/fire/messaging';
import { Messaging, getToken, onMessage, deleteToken } from "@angular/fire/messaging";
import { Observable, tap } from "rxjs";
// import { authInterceptorProviders } from './core/helpers/auth.interceptor';
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CoreModule],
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
    // authInterceptorProviders
  ],
  host: { ngSkipHydration: 'true' },
})
export class AppComponent implements OnInit {
  private messaging = inject(Messaging);
  title = 'hiperbrains-ui';
  private script!: HTMLScriptElement;
  loginData: any = '';
  companyyID: any;
  companyyCode: string = '';
  isSufficientCreditJobModal = false;
  message$: Observable<any> = new Observable();

  constructor(
    private router: Router,
    private toastService: MessageService,
    private route: ActivatedRoute,
    private companySerice: CompanyService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private userService: UserService,
    private paymentService: PaymentService,
    private jobPostService: JobPostService,
    private loadingService: LoadingSpinnerService,
    private roleService: CompanyService,
    private msg: Messaging
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.requestNotificationPermission();
    }
  }


  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const loginData: any = this.userService.getLoginData();
      if (loginData.token) {
        sessionStorage.setItem('auth-token', loginData.token)
      }
      else {
        sessionStorage.removeItem('auth-token')
      }
      let temp = localStorage.getItem('errorPaymentApi')
      let paymentObject: any = localStorage.getItem('payment-transaction-detils')
      if (paymentObject)
        paymentObject = JSON.parse(paymentObject)
      if (temp == 'true') {
        window.addEventListener('beforeunload', function (e) {
          e.preventDefault();
          e.returnValue = '';
        });

        this.paymentService
          .retryablePaymentIntent(paymentObject)
          .subscribe((e: any) => {
            window.removeEventListener('beforeunload', function (e) {
              e.preventDefault();
              e.returnValue = '';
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
      if (data == true) {
        if (isPlatformBrowser(this.platformId)) {
          window.addEventListener('beforeunload', function (e) {
            e.preventDefault();
            e.returnValue = '';
          });
        }

        let paymentObject: any = localStorage.getItem(
          'payment-transaction-detils'
        );
        if (paymentObject)
          paymentObject = JSON.parse(paymentObject);
        this.paymentService
          .retryablePaymentIntent(paymentObject)
          .subscribe((e: any) => {
            window.removeEventListener('beforeunload', function (e) {
              e.preventDefault();
              e.returnValue = '';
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

        this.handleRoute(this.router.url);
      }
    });
  }

  private async handleRoute(data: any) {
    if (typeof window !== 'undefined' && window.localStorage) {
      const logdata = localStorage.getItem('loginData');
      let loginData: any = {}
      if (logdata)
        loginData = JSON.parse(logdata)

      let afterLoginRestictedRoutes = ['/signup', '/jobs', '/login', '/home', '/verify-email', '/forgot-password', '/company/paymentPlan', '/company/profile', '/company/payment-checkout',
        '/verified', '/pending', '/expired', '/confirmemail', '/resetpassword', '/jobseeker']
      let checkCreditRoutes = [
        '/company/jobs/post-job',
        '/company/jobs/edit-jobs',
        '/company/jobs/clone-jobs',
      ];

      let candidateRestrictedRoutes = ['/home', '/jobseeker/jobseeker-registration/1', '/jobseeker/jobseeker-registration/2', '/jobseeker/jobseeker-registration/3', '/company', '/interviewer']

      if (loginData) {

        switch (true) {


          case loginData?.userType?.[0] == 'CANDIDATE':
            switch (true) {

              case !loginData.userDetail:
                this.navigateTo('/jobseeker/jobseeker-registration/1');
                break;

              case !loginData?.educations || loginData?.educations?.length < 1:
                this.navigateTo('/jobseeker/jobseeker-registration/2');
                break;

              case !loginData.isKYC || loginData.isKYC == false:
                this.navigateTo('/jobseeker/jobseeker-registration/3');
                break;

              default:
                if (
                  candidateRestrictedRoutes.some((route) => data.startsWith(route))
                ) {
                  this.navigateTo('/jobseeker/candidate-dashboard');
                }
                else {
                  if (sessionStorage.getItem('redirectLink')) {
                    let temp: any = sessionStorage.getItem('redirectLink')
                    this.navigateTo(temp)
                    sessionStorage.removeItem('redirectLink')
                  } else {
                    this.navigateTo(data);
                  }
                }
                break;
            }
            break;

          case loginData && loginData?.userType[0] === 'EXTERNAL_INTERVIEWER':
            let interviewerRestrictedRoutes = ['/home', '/jobseeker', '/company', '/interviewer/registration'];


            switch (true) {
              case !loginData?.userDetail:
                this.navigateTo('/interviewer/registration/1');
                break;

              case !loginData?.userEmployments || loginData?.userEmployments?.length < 1:
                this.navigateTo('/interviewer/registration/2');

                break;

              case !loginData.isKYC || loginData.isKYC == false:
                this.navigateTo('/interviewer/registration/3');
                break;

              default:

                if (
                  interviewerRestrictedRoutes.some((route) => data.startsWith(route))
                ) {
                  this.navigateTo('/interviewer/dashboard');
                }
                else {
                  this.navigateTo(data);
                }
            }  


            break;

          case this.userService.hasCompanyProfile() == 0:
            this.navigateTo('/company/profile');
            break;

          case !this.userService.isPaymentDone():
            if (data.startsWith('/company/payment-checkout')) {
              this.navigateTo(data);
            } else {
              this.navigateTo('/company/paymentPlan');
            }
            break;

          case loginData.userProfileID == 0 &&
            loginData.companyID > 0 &&
            loginData.userType[0] == 'COMPANY_USER':

            this.navigateTo('/company/create-user');
            break;

          default:
            if (
              afterLoginRestictedRoutes.some((route) => data.startsWith(route))
            ) {
              this.navigateTo('/company/dashboard');
            }
            else {
              if (!this.checkRoutePrivilage(data)) {
                this.toastService.add({
                  severity: 'error',
                  summary: 'Access denied',
                  detail: `Please contact admin .`,
                  life: 2500
                });
                this.navigateTo('/company/dashboard');
                return
              }

              let featureCode = '';

              if (data.includes('/jobs/post-job')) featureCode = 'CREATEJOB';

              if (['/jobs/post-job'].includes(data.routes)) {

                this.navigateTo(data);
              }

              if (data.includes('/company/create-user')) {
                if (loginData.userProfileID > 0 || loginData.userType[0] == 'COMPANY_ADMIN') {
                  this.navigateTo('/company/dashboard');
                }
              }
            }
            break;
        }
      } else {
        if (data.startsWith('/company') || data.startsWith('/interviewer') || data.startsWith('/jobseeker')) {
          this.navigateTo('/home');
        } else {
          this.navigateTo(data);
        }
      }
    }
  }
  private navigateTo(url: string) {
    const urlTree: UrlTree = this.router.parseUrl(url);
    this.router.navigateByUrl(urlTree);
  }


  checkRoutePrivilage(data?: any) {
    let loginData: any = {}
    if (typeof window !== 'undefined' && window.localStorage) {
      const logdata = localStorage.getItem('loginData');
      if (logdata) loginData = JSON.parse(logdata)
    }

    if (loginData.userType[0] !== 'COMPANY_ADMIN') {
      let route = this.COMPANY_MAIN_ROUTES.find((route: any) => data.startsWith(route.route));
      console.log(route);

      if (!route) {
        return false;
      }
      if (route.adminAccessible) {
        return false;
      } else if (route.featureId && !route?.activityId) {
        return this.companySerice.getRoutePrivilage(route.featureId, 'featureId');
      } else if (route.activityId && route?.featureId && !route?.checkMail) {
        return this.companySerice.getRoutePrivilage(route.activityId, 'activityId', route?.featureId);
      } else if (route.activityId && route?.featureId && route?.checkMail && !route?.hasMultipleEntryPoint) {
        return this.companySerice.getRoutePrivilage(route.activityId, 'activityId', route?.featureId, route?.checkMail);
      } else if (route.activityId && route?.featureId && route?.checkMail && route?.hasMultipleEntryPoint) {
        return this.companySerice.getRoutePrivilage(route.activityId, 'activityId', route?.featureId, route?.checkMail, route?.hasMultipleEntryPoint);
      }

    }
    return true;
  }


  COMPANY_MAIN_ROUTES: any = [
    { route: '/company/view-profile', adminAccessible: true },
    { route: '/company/profile', adminAccessible: true },
    { route: 'role-management', adminAccessible: true },
    { route: '/company/jobs/post-job', activityId: 1, featureId: 2 },
    { route: '/company/jobs/clone-jobs', activityId: 1, featureId: 2, checkMail: true },
    { route: '/company/jobs/schedule-interview', activityId: 5, featureId: 2 },
    { route: '/company/jobs/edit-jobs', activityId: 2, featureId: 2, checkMail: true },
    { route: '/company/jobs/view-jobs', activityId: 4, featureId: 2, checkMail: true, hasMultipleEntryPoint: [4, 5] },
    { route: '/company/users/add-user', activityId: 6, featureId: 3 },
    { route: '/company/users/update-user', activityId: 10, featureId: 3 },
    { route: '/company/users/view-user', activityId: 10, featureId: 3 },
    { route: '/company/create-user', activityId: 6, featureId: 3 },
    { route: '/company/job-seeker', activityId: 6, featureId: 4 },
    { route: '/company/job-seeker-profile', activityId: 6, featureId: 4 },
    { route: '/company/interviewer-profile', activityId: 9, featureId: 8 },
    { route: '/company/view-interview', activityId: 6, featureId: 5 },
    { route: '/company/view-interview/interviewer-feedback', activityId: 6, featureId: 5 },
    { route: '/company/view-interview/candidate-feedback', activityId: 6, featureId: 5 },
    { route: '/company/interviews', featureId: 5 },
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
    { route: '/company/jobs'},
  ]


  async requestNotificationPermission() {
    Notification.requestPermission().then(
      (notificationPermissions: NotificationPermission) => {
        if (notificationPermissions === "granted") {
        }
        if (notificationPermissions === "denied") {
        }
      });

    navigator.serviceWorker
      .register("/firebase-messaging-sw.js", {
        type: "module",
      })
      .then((serviceWorkerRegistration) => {
        getToken(this.msg, {
          vapidKey: `BEYW7E1o2n280iNK_gmrPjasT9bSKYE-ucDRtMrP167UvBgyz7m-gcCDyYHAyKPAu_q_G0ZFPKC2O1uFuiXF6h0`,
          serviceWorkerRegistration: serviceWorkerRegistration,
        }).then((x: any) => {
          sessionStorage.setItem('FCM_TOKEN', x)
        });
      });
    this.message$ = new Observable((sub) => onMessage(this.msg, (msg: any) =>
      sub.next(msg))).pipe(
        tap((msg) => {
        })
      );
  }

};


