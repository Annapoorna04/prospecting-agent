import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from '../../shared/services/user.service';
import { ConfirmationService, MessageService } from 'primeng/api';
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
    private spinnerService: LoadingSpinnerService,
    private confirmationService: ConfirmationService,
    
    @Inject(PLATFORM_ID) private platformId: Object
  ) {

  }

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData();
    if (isPlatformBrowser(this.platformId)) {
      this.spinnerService.hideLoading();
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
      this.router.navigate(['/jobseeker/view-profile'])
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
    const payload = {
      paymentID: this.paymentId,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin
    }
  
    this.paymentService.sucessIdVerificationPayment(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: res.message
          });
          this.checkPayment(); 
        }
      },
      error: () => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
        this.loadingService.hideLoading();
      }
    });
  }
  

  handleError() {
    this.loadingService.hideLoading()
  }
  goToPayment(){
    this.spinnerService.showLoading();
    let payload = {
      paymentID: 0,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin,
      returnURL: window.location.origin + '/jobseeker/view-profile'
  }
    this.paymentService.idVerificationPayment(payload).subscribe({
        next: (res: any) => {
          this.spinnerService.hideLoading();
            window.location.href = res.data;
        }, error: (err: Error) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: this.userService.getErrorMassage()
            });
        }
    })
  }

  getPlaidURL(){
       const userProfileID = this.loginData?.userDetail?.userProfileID || 
                         this.loginData?.user?.userProfileID || 
                         this.loginData?.userProfileID;
    
    this.commonService.checkKYCVerification(userProfileID).subscribe({
      next: (kycData: any) => {
        let selfieImage = '';
        let documentImage = '';
        
        
        if (kycData?.data?.kycDetails?.photo) {
          const photoPath = kycData.data.kycDetails.photo;
          this.commonService.getFiles(photoPath).subscribe({
            next: (blob: Blob) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const base64String = reader.result as string;
                const base64Data = base64String.includes(',') ? base64String.split(',')[1] : base64String;
                
                selfieImage = base64Data;
                documentImage = base64Data;
                this.callPlaidVerificationLink(selfieImage, documentImage);
              };
              reader.onerror = () => {
                this.callPlaidVerificationLink('', '');
              };
              reader.readAsDataURL(blob);
            },
            error: () => {
              this.callPlaidVerificationLink('', '');
            }
          });
        } else {
          this.callPlaidVerificationLink('', '');
        }
      },
      error: () => {
        this.callPlaidVerificationLink('', '');
      }
    });
  }

  private callPlaidVerificationLink(selfieImage: string, documentImage: string) {
    let payload = {
      userID: this.loginData?.user?.userID,
      selfieImage: selfieImage,
      documentImage: documentImage,
      createdBy: this.loginData?.user.email,
      userReferences: '',
    };
    this.commonService.getPlaidVerificationLink(payload).subscribe({
      next: (response: any) => {
          this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'KYC verification',
          detail: response?.message,
          life: 3000
        });
        let userDetailObject = { ...this.loginData }
        localStorage.setItem('loginData', JSON.stringify(userDetailObject))
        this.loginData = userDetailObject
        window.location.href = response.data.shareable_url
      }, error: (err: any) => {
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'KYC verification error',
          detail: error,
          life: 3000
        });
        this.spinnerService.hideLoading()
      }
    })
  }

  checkPayment(){
    this.commonService.getPaymentStatus(this.loginData.user.userID).subscribe({
      next: (data: any) => {
        if(!data.data.allowForIDVerification){
          this.spinnerService.hideLoading();
          this.confirmationService.confirm({
            message: 'If your ID is verified, you will be added to the preferred list of all companies and receive priority consideration. To proceed with ID Verification, a fee of $5 will be charged. Do you want to proceed?',
            header: 'ID Verification',
            icon: 'pi pi-info-circle',
            accept: () => {
              this.goToPayment()
             
            },
            reject: () => {}
            })
        } else {
          this.spinnerService.hideLoading();
          this.getPlaidURL();
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error verifying profile',
          detail: error.error.message,
          life: 2500
        });
      }
    })
  }

  // resetRoute() {
  //     const currentPath = this.router.url.split('?')[0]; // Strip query params from URL
  //     console.log('alu bhyanta kobhi', currentPath)
  //     this.router.navigate([currentPath], { queryParams: {} });
  // }
}
