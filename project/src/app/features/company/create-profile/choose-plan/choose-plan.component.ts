import { Component, ElementRef, EventEmitter, Inject, OnInit, Output, PLATFORM_ID, Renderer2, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { SubscriptionPlanConstants } from '../../../../shared/constants/shared.constants';
import { PaymentService } from '../../services/payment.service';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';
@Component({
  selector: 'hb-choose-plan',
  templateUrl: './choose-plan.component.html',
  styleUrls: ['./choose-plan.component.scss']
})
export class ChoosePlanComponent implements OnInit {

  @ViewChild('freePackage', { static: true, read: ElementRef }) freePackageRef!: ElementRef;
  @ViewChild('basicPackage', { static: true, read: ElementRef }) basicPackageRef!: ElementRef;
  @ViewChild('premiumPackage', { static: true, read: ElementRef }) premiumPackageRef!: ElementRef;
  @ViewChild('platinumPackage', { static: true, read: ElementRef }) platinumPackageRef!: ElementRef;
  @ViewChild('enterprisePackage', { static: true, read: ElementRef }) enterprisePackageRef!: ElementRef;


  @Output() onStepSelection: EventEmitter<number> = new EventEmitter<number>();


  SubscriptionPlanConstants = SubscriptionPlanConstants
  SubscriptionPlanDetailsConstants: any = {
    FREE: [],
    BASIC: [],
    PLATINUM: [],
    PREMIUM: []
  }
  selectedTab = this.SubscriptionPlanConstants.PREMIUM
  selectedSubscriptionType = 'monthly'
  fromPaymentPlan = false
  loginData: any
  subscriptionId: any

  constructor(private router: Router, private renderer: Renderer2,
    private paymentService: PaymentService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private paypalService: PaymentService,
  ) {

    if (isPlatformBrowser(this.platformId)) {
      this.loginData = localStorage.getItem('loginData')
      if (this.loginData)
        this.loginData = JSON.parse(this.loginData)
      // if(this.loginData?.subscriptionID && this.loginData?.subscriptionExpiryDate && !this.paypalService.hasTimestampPassed(this.loginData?.subscriptionExpiryDate) )
      // {
      //   this.toastService.add({
      //     summary: 'Redirection error',
      //     severity: 'error',
      //     detail: 'Access denied',
      //   });
      //   this.router.navigate(['company/dashboard'])
      // }
    }
  }

  test() {
    this.paymentService.createPaymentIntent({}).subscribe((e: any) => {
      //console.log(e);

    })
  }


  ngOnInit(): void {
    this.fromPaymentPlan = this.router.url.split('/')[2] == 'paymentPlan' ? true : false
    this.loadingService.showLoading();
  }

  ngAfterViewInit() {
    this.paymentService.fetchSubscriptionPlan().subscribe({
      next: (response: any) => {
        //console.log(response)
        let formObject = <any>{}
        for (let i = 0; i < response.data.length; i++) {
          formObject[response.data[i].subscriptionPlanName] = [...response.data[i].subscriptions]
        }

        this.SubscriptionPlanDetailsConstants = { ...formObject }
        Object.keys(formObject).forEach((key: any) => {
          if (key.length == 0) {
            this.SubscriptionPlanDetailsConstants[key] = null
          }
        })
        this.loadingService.hideLoading();
      },
      error: (err: any) => {

        Object.keys(this.SubscriptionPlanDetailsConstants).forEach((key: any) => {
          this.SubscriptionPlanDetailsConstants[key] = null
        })

        this.toastService.add({
          summary: 'Subscription',
          severity: 'error',
          detail: 'Error fetching subscription',
        });
        this.loadingService.hideLoading();
      }

    })
  }

  onBackClick() {
    this.onStepSelection.emit(1);
  }


  submitPayment(payload: any) {

    this.paypalService.createPaymentIntent(payload).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        sessionStorage.removeItem('payment-transaction-detils')
        let temp: any = localStorage.getItem('loginData')
        temp.subscriptionID = this.subscriptionId
        temp.isSubscriptionExpired = false
        localStorage.setItem('loginData', JSON.stringify(temp))
        this.loginData = temp;
        this.router.navigate(['/company/dashboard'])
      },
      error: (error: any) => {
        sessionStorage.setItem('errorPaymentApi', 'true')
        this.loadingService.hideLoading();
        console.error('Error:', error);
      }
    })
  }

  onSave() {
    let temp = this.selectedTab != 'FREE' ? this.selectedSubscriptionType == 'monthly' ? 0 : 1 : 0

    if (this.selectedTab == 'FREE') {
      let formObject = {
        companyCode: this.loginData?.companyCode ? this.loginData?.companyCode : 'scadeaHyperBrains',
        currency: this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.currency,
        amount: this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.amount,
        createdBy: this.loginData?.email,
        subscriptionID: `${this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.subscriptionID}`,
        userID: this.loginData?.userID,
        companyID: this.loginData?.companyID.toString(),
        transactionID: null,
        paymentStatus: 'APPROVED',
        transactionFee: '0.0',
        subscriptionStatus: 'active',
        transactionDate: new Date().toISOString()
      }

      this.submitPayment(formObject)
      return
    }


    if (this.SubscriptionPlanDetailsConstants?.[this.selectedTab]) {
      this.router.navigate([`/company/payment-checkout/${this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.subscriptionID}`])

      // , {
      //   queryParams: {
      //     plan_type: this.selectedTab,
      //     amount: this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.amount,
      //     currency: this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.currency,
      //     subscription_type: this.selectedSubscriptionType,
      //     total_creds: this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.credit,
      //     total_free_creds: this.SubscriptionPlanDetailsConstants?.[this.selectedTab][temp]?.freeCredit,
      //   },
      // }
    }
    else {
      this.toastService.add({
        summary: 'Payment Checkout',
        severity: 'error',
        detail: `Error invalid package`,
      });
    }
  }
  images = {
    credit: `${environment.imageSrc}/credit.png`,
    chat: `${environment.imageSrc}/chat.png`,
    bi: `${environment.imageSrc}/bi.png`,
    oi: `${environment.imageSrc}/oi.png`,
    oi2: `${environment.imageSrc}/oi-2.png`,
    pi: `${environment.imageSrc}/pi.png`,
    pi2: `${environment.imageSrc}/pi-2.png`,
  }

  selectDiv(val: string) {


    let prevSelectedTab = JSON.parse(JSON.stringify(this.selectedTab))
    this.selectedTab = val
    let curentTab: any = this.getSelectedDiv(val)

    const newDiv = this.renderer.createElement('div');
    this.renderer.addClass(newDiv, 'active-grid');
    const svgMarkup = `
       <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
         <path d="M20 6L9 17L4 12" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
       </svg>
     `;
    newDiv.innerHTML = svgMarkup;
    this.renderer.appendChild(curentTab.nativeElement, newDiv);
    this.removeActiveGrid(prevSelectedTab)
  }

  removeActiveGrid(val: any) {
    let curentTab: any = this.getSelectedDiv(val)
    const activeGrid = curentTab.nativeElement.querySelector('.active-grid');
    this.renderer.removeChild(curentTab.nativeElement, activeGrid);

  }

  getSelectedDiv(val: string) {

    let activeDiv: ElementRef | undefined

    switch (val) {
      case SubscriptionPlanConstants.FREE:
        activeDiv = this.freePackageRef;
        break;

      case SubscriptionPlanConstants.BASIC:
        activeDiv = this.basicPackageRef;
        break;

      case SubscriptionPlanConstants.PREMIUM:
        activeDiv = this.premiumPackageRef;
        break;

      case SubscriptionPlanConstants.PLATINUM:
        activeDiv = this.platinumPackageRef;
        break;

      default:
        break;
    }
    return activeDiv

  }
}
