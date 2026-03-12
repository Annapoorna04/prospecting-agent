import { Component, ElementRef, EventEmitter, Inject, OnInit, Output, PLATFORM_ID, Renderer2, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { SubscriptionPlanConstants } from '../../../../shared/constants/shared.constants';
import { PaymentService } from '../../services/payment.service';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from '../../../../shared/services/user.service';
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
  newSelectedTab: any = 8;
  selectedSubscriptionType = 'monthly'
  fromPaymentPlan = false
  loginData: any
  subscriptionId: any
  subscriptionPlan: any  
  providedServices: any
  hoveredCard: number | null = null;
  currentLang: string = 'en';

  constructor(private router: Router, private renderer: Renderer2,
    private paymentService: PaymentService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private paypalService: PaymentService,
    private userService: UserService
  ) {
    if (isPlatformBrowser(this.platformId)) {
      this.loginData = localStorage.getItem('loginData')
      if (this.loginData)
        this.loginData = JSON.parse(this.loginData)
      this.currentLang = this.getLanguageFromCookie();
    }
  }

  private getLanguageFromCookie(): string {
    try {
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const parts = cookie.trim().split('=');
        if (parts[0] === 'googtrans' && parts[1]) {
          const value = decodeURIComponent(parts[1].trim());
          if (value && value.includes('/')) {
            const target = value.split('/').pop();
            if (target && target !== 'en') return target;
          }
        }
      }
    } catch (e) {}
    return 'en';
  }

  getPeriodLabel(type: string): string {
    const isYearly = type === 'yearly';
    if (this.currentLang === 'ar') return isYearly ? 'سنوياً' : 'شهرياً';
    if (this.currentLang === 'es') return isYearly ? 'año' : 'mes';
    return isYearly ? 'year' : 'month';
  }

  ngOnInit(): void {
    this.fromPaymentPlan = this.router.url.split('/')[2] == 'paymentPlan' ? true : false
    this.loadingService.showLoading();

    this.paymentService.getprovidedservices(false).subscribe({
      next: (res: any) => {
        this.providedServices = res.data;
      }, error: (err: Error) => {

      }
    })
  }

  ngAfterViewInit() {
    this.paymentService.getsubscriptionpackage().subscribe({
      next: (res: any) => {
        this.subscriptionPlan = res.data;
        this.loadingService.hideLoading();
      }, error: (err: Error) => {

      }
    })
  }

  onBackClick() {
    this.onStepSelection.emit(1);
  }


  submitPayment(payload: any) {
    let api: string = ''
    if(this.newSelectedTab==8){
      api = 'Payment/createsubscriptionplan'
    } else if(this.newSelectedTab == 11){
      api = 'Payment/createenterprisesubscriptionplan'
    }

    this.paypalService.post(api, payload).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        sessionStorage.removeItem('payment-transaction-detils')
        let temp: any = this.userService.getLoginData();
        temp.subscriptionID = this.newSelectedTab
        temp.isSubscriptionExpired = false
        temp.subscriptionExpiryDate = data.data.subscriptionEndDate
        localStorage.setItem('loginData', JSON.stringify(temp))
        this.loginData = temp;
        this.router.navigate(['/company/redeem-cupon'], { queryParams: { plan: this.newSelectedTab } });
      },
      error: (error: any) => {
        sessionStorage.setItem('errorPaymentApi', 'true')
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Subscription',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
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
    credit: `/assets/app-images/credit.png`,
    chat: `/assets/app-images/chat.png`,
    bi: `/assets/app-images/bi.png`,
    oi: `/assets/app-images/oi.png`,
    oi2: `/assets/app-images/oi-2.png`,
    pi: `/assets/app-images/pi.png`,
    pi2: `/assets/app-images/pi-2.png`,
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

  getPackageName(name: string): string {
    if (name.toLocaleLowerCase() == 'payasyougo') {
      return 'Pay-as-you-go'
    } else if (name.toLocaleLowerCase() == 'starter') {
      return 'Starter Talent Hub'
    } else if (name.toLocaleLowerCase() == 'pro') {
      return 'Pro Talent Hub'
    } else if (name.toLocaleLowerCase() == 'enterprise') {
      return ' Enterprise Talent Mastery'
    }else if (name.toLocaleLowerCase() == 'free'){
      return  'Free'
    }else if (name.toLocaleLowerCase()== 'basic'){
      return 'Basic'
    }else if (name.toLocaleLowerCase()=='platinum'){
      return 'Platinum' 
    }
     else return ''
  }

  getBackgroundColor(subscriptionID: number) {
    if (subscriptionID == 8) {
      return '#052cca';
    } else if (subscriptionID == 9) {
      return '#22BD52'
    } else if (subscriptionID == 10) {
      return '#ca9905';
    } else if (subscriptionID == 11) {
      return '#A0B5CC';
    } else return '#052cca'
  }

  selectedDiv(id: number) {
    this.newSelectedTab = id;
  }

  onContinue(){
    let selectedSubscription = this.subscriptionPlan.find((plan: any) => plan.subscriptionID == this.newSelectedTab)
    let formObject = {
      companyName: this.loginData?.companyName,
      companyID: Number(this.loginData?.companyID),
      subscriptionID: selectedSubscription?.subscriptionID,
      paymentType: '',
      paymentCycle: this.selectedSubscriptionType,
      userID: this.loginData?.userID,
      autoRenewal: false,
      amount: selectedSubscription?.amount,
      transactionID: '',
      planStartDate: '',
      planEndDate: '',
      rate: 0,
      paymentID: 0,
      subscriptionStatus: 'Paid',
    }
    if(this.newSelectedTab == 8 || this.newSelectedTab == 11) {
      this.submitPayment(formObject)
    } else if(this.newSelectedTab == 9 || this.newSelectedTab == 10){
      this.router.navigate([`/company/payment-checkout/${selectedSubscription.subscriptionID}/${this.selectedSubscriptionType}`])
    }
    else {
      this.toastService.add({
        summary: 'Payment Checkout',
        severity: 'error',
        detail: `Error invalid package`,
      });
    }
  }
  
}
