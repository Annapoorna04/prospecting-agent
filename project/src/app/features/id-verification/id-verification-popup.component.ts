import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from '../../shared/services/user.service';
import { MessageService } from 'primeng/api';
import { CommonService } from '../../shared/services/common.service';
import { PaymentService } from '../company/services/payment.service';
import { LoadingSpinnerService } from '../../shared/services/loading-spinner.service';


@Component({
  selector: 'app-id-verification',
  templateUrl: './id-verification-popup.component.html',
  styleUrl: './id-verification-popup.component.scss'
})
export class IdVerificationComponent implements OnInit {
  loginData: any;
  allowForIDVerification: any;
  openDialog: boolean = false;
  routeData: any
  transactionStatus: any
  paymentId: any;
  error: boolean = false;
  errorMessage: string | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private commonService: CommonService,
    private toastService: MessageService,
    private paymentService: PaymentService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {

  }

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData();
    if (isPlatformBrowser(this.platformId)) {
      this.openDialog = true;

      this.route.queryParamMap.subscribe((e: any) => {
        this.transactionStatus = e.params.payment_status;
        this.paymentId = e.params.paymentid;
        if (this.transactionStatus == 'success') {
          this.openDialog = false;
          let userDetailObject = { ...this.loginData }
          userDetailObject.isPaymentDoneForIDVerification = true;
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject;
          this.handleSuccess()
        } else if (this.transactionStatus == 'error') {
          this.openDialog = false;
          this.handleError()
        }
      })
    }

  }

  navigateToDashboard() {
    let userDetailObject = { ...this.loginData }
    userDetailObject.user.isIDVerified = true;
    userDetailObject.isPaymentDoneForIDVerification = true;
    userDetailObject.isKYC = true;
    localStorage.setItem('loginData', JSON.stringify(userDetailObject))
    this.loginData = userDetailObject;
    if (this.loginData?.userType[0] === 'CANDIDATE') {
      this.router.navigate(['/jobseeker/candidate-dashboard'])
    } else {
      this.router.navigate(['/interviewer/dashboard'])
    }
  }

  goToStripePayment() {
    this.loadingService.showLoading();
    if (isPlatformBrowser(this.platformId)) {
      let payload = {
        paymentID: 0,
        userID: this.loginData?.user.userID,
        currency: 'usd',
        createdBy: this.loginData?.user.email,
        domain: window.location.origin,
        returnURL: window.location.origin + '/id-verification'
      }
      this.paymentService.idVerificationPayment(payload).subscribe({
        next: (res: any) => {
          this.loadingService.hideLoading();
          window.location.href = res.data;
        }, error: (err: Error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          });
        }
      })

    }
  }

  handleSuccess() {
    console.log('success', this.paymentId)
    this.loadingService.showLoading();
    let payload = {
      paymentID: this.paymentId,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin
    }
    this.paymentService.sucessIdVerificationPayment(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          setTimeout(() => {
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: res.message
            });
          })
          let payload = {
            userID: this.loginData?.user?.userID,
            selfieImage: '',
            documentImage: '',
            createdBy: this.loginData?.user.email,
            userReferences: '',
          };
          this.commonService.getPlaidVerificationLink(payload).subscribe({
            next: (response: any) => {
              this.loadingService.hideLoading();
              this.toastService.add({
                severity: 'success',
                summary: 'KYC verification',
                detail: response?.message,
                life: 3000
              });
              let userDetailObject = { ...this.loginData }
              localStorage.setItem('loginData', JSON.stringify(userDetailObject))
              this.loginData = userDetailObject
              this.navigateToDashboard();
              window.open(response.data.shareable_url, '_blank');
              this.loadingService.hideLoading()
            }, error: (err: any) => {
              this.error = true;
              let error: any = sessionStorage.getItem('errorMassage')
              this.errorMessage = error;
              this.toastService.add({
                severity: 'error',
                summary: 'KYC verification error',
                detail: error,
                life: 3000
              });
              this.loadingService.hideLoading()
            }
          })
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
        this.loadingService.hideLoading();
      }
    })
  }

  handleError() {
    this.loadingService.hideLoading()
  }

  // resetRoute() {
  //     const currentPath = this.router.url.split('?')[0]; // Strip query params from URL
  //     console.log('alu bhyanta kobhi', currentPath)
  //     this.router.navigate([currentPath], { queryParams: {} });
  // }
}
