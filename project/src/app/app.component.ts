import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet, UrlTree } from '@angular/router';
import { CoreModule } from './core/core.module';
import { CommonService } from './shared/services/common.service';
// import { UserService } from './shared/services/user.service';
import { CompanyService } from './features/company/services/company.service';
import { CandidateSharedService } from './shared/services/candidate.service';
import { AuthGuard } from './core/guards/auth.guard';
import { PaymentService } from './features/company/services/payment.service';
import { MessageService } from 'primeng/api';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from './shared/services/user.service';
import { JobPostService } from './features/company/job-post/job-post.service';
import { PostJobService } from './features/company/job-post/post-job.service';
// import { BrowserModule } from '@angular/platform-browser';
// import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CoreModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  providers: [CommonService, CompanyService, CandidateSharedService, JobPostService, PostJobService],
  host: { ngSkipHydration: 'true' }
})
export class AppComponent implements OnInit {
  title = 'hiperbrains-ui';

  constructor(private router: Router,
    private toastService: MessageService,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object,
    private userService: UserService,
    private paymentService: PaymentService) {

  }
  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      let temp = localStorage.getItem('errorPaymentApi')
      let paymentObject: any = localStorage.getItem('payment-transaction-detils')
      paymentObject = JSON.parse(paymentObject)
      if (temp == 'true') {

        window.addEventListener('beforeunload', function (e) {
          e.preventDefault();
          e.returnValue = "";
        });

        this.paymentService.retryablePaymentIntent(paymentObject).subscribe((e: any) => {

          window.removeEventListener('beforeunload', function (e) {
            e.preventDefault();
            e.returnValue = "";
          });

          alert("Successfully saved your transaction detalis in hyperbrain server.")
          localStorage.removeItem('errorPaymentApi')
          localStorage.removeItem('payment-transaction-detils')
        })
      }
    }

    this.paymentService.paymentStatus.subscribe((data: any) => {
      if (data == true) {
        if (isPlatformBrowser(this.platformId)) {
          window.addEventListener('beforeunload', function (e) {
            e.preventDefault();
            e.returnValue = "";
          });
        }

        let paymentObject: any = localStorage.getItem('payment-transaction-detils')
        paymentObject = JSON.parse(paymentObject)
        this.paymentService.retryablePaymentIntent(paymentObject).subscribe((e: any) => {

          window.removeEventListener('beforeunload', function (e) {
            e.preventDefault();
            e.returnValue = "";
          });

          alert("Successfully saved your transaction detalis in hyperbrain server.")
          localStorage.removeItem('errorPaymentApi')
          localStorage.removeItem('payment-transaction-detils')
        })
      }
    })

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.handleRoute(this.router.url);
      }
    });
  }

  private handleRoute(data: any) {
    let loginData: any = localStorage.getItem('loginData');

    let afterLoginRestictedRoutes = ['/signup', '/login', '/home', '/verify-email', '/forgot-password', '/company/paymentPlan', '/company/profile','/company/payment-checkout',
      '/verified', '/pending', '/expired', '/confirmemail', '/resetpassword']


    if (loginData) {

      switch (true) {

        case this.userService.hasCompanyProfile() == 0:
          this.navigateTo('/company/profile');
          break;

        case !this.userService.isPaymentDone():
          if (data.startsWith('/company/payment-checkout')) {
            this.navigateTo(data);
          }
          else {
            this.navigateTo('/company/paymentPlan');
          }
          break;

        default:
          if (afterLoginRestictedRoutes.some(route => data.startsWith(route))) {
            this.navigateTo('/company/dashboard');
          }
          else {
            this.navigateTo(data);
          }
          break;

      }
    } else {

      if (data.startsWith('/company')) {
        this.navigateTo('/home');
      }
      else {
        this.navigateTo(data);
      }

    }
  }

  private navigateTo(url: string) {
    const urlTree: UrlTree = this.router.parseUrl(url);
    this.router.navigateByUrl(urlTree);
  }

}
