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
      const loginData:any = this.userService.getLoginData();
      // if(loginData.token ) {
      //   sessionStorage.setItem('auth-token',loginData.token)
      // }
      // else {
      //   sessionStorage.removeItem('auth-token')
      // }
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

    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        //console.log('from app init');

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

      //console.log('from app');
      //console.log(loginData);
      //console.log(loginData?.userType[0]);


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

          ////////////////job seeker routes guard /////////////////////////////

          case loginData?.userType?.[0] == 'CANDIDATE':
            switch (true) {

              case !loginData.userDetail:
                //console.log('CANDIDATE case1', true)
                this.navigateTo('/jobseeker/jobseeker-registration/1');
                break;

              case !loginData?.educations || loginData?.educations?.length < 1: //!loginData.userEducation:
                //console.log('CANDIDATE case2', true)

                this.navigateTo('/jobseeker/jobseeker-registration/2');
                break;

              case !loginData.isKYC || loginData.isKYC == false:
                //console.log('CANDIDATE case3', true)
                this.navigateTo('/jobseeker/jobseeker-registration/3');
                break;

              default:
                if (
                  candidateRestrictedRoutes.some((route) => data.startsWith(route))
                ) {
                  //console.log('form default if')
                  this.navigateTo('/jobseeker/candidate-dashboard');
                }
                else {
                  //console.log('form default else')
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

          ////////////////job seeker routes guard /////////////////////////////

          //////////////// EXTERNAL_INTERVIEWER guard /////////////////////////////
          case loginData && loginData?.userType[0] === 'EXTERNAL_INTERVIEWER':
            //console.log('logindata', loginData);
            let interviewerRestrictedRoutes = ['/home', '/jobseeker', '/company', '/interviewer/registration'];


            switch (true) {
              case !loginData?.userDetail:
                //console.log('interviewer case1', true)
                this.navigateTo('/interviewer/registration/1');
                break;

              case !loginData?.userEmployments || loginData?.userEmployments?.length < 1: //!loginData.userEducation:
                //console.log(this.loginData);

                //console.log('CANDIDATE case2', true)
                this.navigateTo('/interviewer/registration/2');

                break;

              case !loginData.isKYC || loginData.isKYC == false:
                //console.log('CANDIDATE case3', true)

                this.navigateTo('/interviewer/registration/3');
                break;

              default:

                if (
                  interviewerRestrictedRoutes.some((route) => data.startsWith(route))
                ) {
                  //console.log('form default if')
                  this.navigateTo('/interviewer/dashboard');
                }
                else {
                  //console.log('form default else')
                  this.navigateTo(data);
                }
            }


            break;
          //////////////// EXTERNAL_INTERVIEWER guard /////////////////////////////


          ////////////////Company routes guard /////////////////////////////

          case this.userService.hasCompanyProfile() == 0:
            this.navigateTo('/company/profile');
            break;

          case !this.userService.isPaymentDone():
            console.log('inside first case');
            if (data.startsWith('/company/payment-checkout')) {
              this.navigateTo(data);
            } else {
              this.navigateTo('/company/paymentPlan');
            }
            break;

          case loginData.userProfileID == 0 &&
            loginData.companyID > 0 &&
            loginData.userType[0] == 'COMPANY_USER':
            console.log('inside second case');

            this.navigateTo('/company/create-user');
            break;

          default:

            // if (!sessionStorage.getItem('rolePrivilage')) {
            // console.log('inside 3rd case if');

            //   this.loadingService.showLoading()
            //   let userWisePrivilage = await lastValueFrom(this.roleService.getcompanyuserdetails(loginData.userID))
            //   let roleWisePrivilage = await lastValueFrom(this.roleService.getallrolesandprivilege(loginData.companyID))
            //   this.companyFeature = await lastValueFrom(this.roleService.getallcompanyfeatures())
            //   let applicableRoleData = roleWisePrivilage.data.filter((e: any) => {
            //     return userWisePrivilage.data.companyUserRoleIDs.some((id: any) => id === e.companyRoleID)
            //   })
            //   await this.getHighestPrivilege(userWisePrivilage.data.companyUserActivities, applicableRoleData)
            //   window.location.reload()
            //   this.loadingService.hideLoading()
            //   return
            // }

            if (
              afterLoginRestictedRoutes.some((route) => data.startsWith(route))
            ) {
              console.log('inside 4th case if');

              this.navigateTo('/company/dashboard');
            } else {
              console.log('inside 4th case else');

              // alert(data);f
              let featureCode = '';
              // if(data.includes('/jobs/edit-jobs'))
              //   featureCode = 'EDITJOB'
              if (data.includes('/jobs/post-job')) featureCode = 'CREATEJOB';
              // else if(data.includes('/jobs/clone-jobs'))
              //   featureCode = 'CLONEJOB'
              // if(['/jobs/post-job','/jobs/clone-jobs','/jobs/edit-jobs'].includes(data.routes))
              if (['/jobs/post-job'].includes(data.routes)) {
                // if (checkCreditRoutes.some((route) => data.startsWith(route))) {
                //   this.loadingService.showLoading();
                //   this.jobPostService
                //     ?.checkCreditSufficient(`${loginData.companyyCode}`, featureCode)
                //     ?.subscribe((res) => {
                //       this.loadingService.hideLoading();
                //       if (res?.data) {
                //         this.navigateTo(data);
                //       } else {
                //         this.navigateTo('/company/jobs?isCreditSufficient=false');
                //       }
                //     });
                // } else {
                //   this.navigateTo(data);
                // }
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
        if (data.startsWith('/company')) {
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
  companyFeature: any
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

    if (+(!!userWiseData?.length) > 0) {
      userWiseData.forEach((e: any) => {
        let index = roleList?.findIndex((daataa: any) => e.featureID == daataa.featureID) || -1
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

  async requestNotificationPermission() {
    Notification.requestPermission().then(
      (notificationPermissions: NotificationPermission) => {
        if (notificationPermissions === "granted") {
          console.log("Granted");
        }
        if (notificationPermissions === "denied") {
          console.log("Denied");
        }
      });

    navigator.serviceWorker
      .register("/firebase-messaging-sw.js", {
        type: "module",
      })
      .then((serviceWorkerRegistration) => {
        getToken(this.msg, {
          vapidKey: `BB2RSX4Ctwb2_rszqfO5TgqfsfKsx8i7Ipkqv3YT2PNf8WDa5TRX1i-FJ-aIQ-7dIiY4X1Rnbh9crwfLEWNtTyg`,
          serviceWorkerRegistration: serviceWorkerRegistration,
        }).then((x: any) => {
          console.log('my fcm token', x);
          sessionStorage.setItem('FCM_TOKEN', x)
        });
      });
      this.message$ = new Observable((sub) => onMessage(this.msg, (msg: any) =>
        sub.next(msg))).pipe(
          tap((msg) => {
            console.log("My Firebase Cloud Message", msg);
          })
        );
    console.log(this.message$)
  }

};


