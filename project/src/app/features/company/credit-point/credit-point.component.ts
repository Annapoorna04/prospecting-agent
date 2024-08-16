import { ActivatedRoute, Router } from '@angular/router';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { MessageService } from 'primeng/api';
import { PaymentService } from '../services/payment.service';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { CommonService } from '../../../shared/services/common.service';

@Component({
  selector: 'hb-credit-point',
  templateUrl: './credit-point.component.html',
  styleUrl: './credit-point.component.scss'
})
export class CreditPointComponent {

  addCreditsPopup: boolean = false;
  viewPlanPopup: boolean = false;
  topupDropdown: any[] = [{
    label: 100,
    value: 1
  },{
    label: 200,
    value: 2
  },{
    label: 300,
    value: 3
  }]

  loginData: any;
  currentPlanDetails: any;
  plans = [{
    date: '11-12-2023',
    activity: 'BOT interview with 10 questions',
    pointsUsed: 20
  },{
    date: '05-12-2023',
    activity: 'BOT interview with 5 questions',
    pointsUsed: 10
  }]
  topUpAmount: number = 0;
  routeData: any;

  images = {
    credit: `${environment.imageSrc}/credit.png`,
    chat: `${environment.imageSrc}/chat.png`,
    bi: `${environment.imageSrc}/bi.png`,
    oi: `${environment.imageSrc}/oi.png`,
    oi2: `${environment.imageSrc}/oi-2.png`,
    pi: `${environment.imageSrc}/pi.png`,
    pi2: `${environment.imageSrc}/pi-2.png`,
  }

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private commonService: CommonService,
    private paymentService: PaymentService,
    private loadingService: LoadingSpinnerService,
    @Inject(DOCUMENT) private document: Document,
    @Inject(PLATFORM_ID) private platformId: Object,
  ){

  }

  ngOnInit(){
    this.loadingService.showLoading();
    this.loginData = this.userService.getLoginData();
    this.paymentService.GetCompanySubscriptionPlanDetails(this.loginData?.companyID).subscribe({
      next: (res: any) => {
        if(res.success){
          this.currentPlanDetails = res.data
          this.currentPlanDetails.usedPoints = res.data.totalPoints - res.data.remainingPoints
          this.currentPlanDetails.userPointsInPercentage = (this.currentPlanDetails.usedPoints / res.data.totalPoints) * 100
          this.loadingService.hideLoading();
          this.commonService.creditPoints$.next(res.data.remainingPoints)
          this.route.queryParamMap.subscribe((e: any) => {
            this.routeData = e.params
            let transactionStatus = this.routeData.payment_status
            if (transactionStatus == 'success') {
              this.handleSuccess()
            } else if (transactionStatus == 'error') {
              // this.handleError()
            }
          })
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        })
      }
    })

    this.paymentService.gettopup().subscribe({
      next: (res:any) => {
        this.topupDropdown = res.data
      }
    })

    
  }

  addCredits(){
    this.addCreditsPopup = true;
  }

  changeSubscription(){
    this.viewPlanPopup = false;
    this.router.navigateByUrl('/company/change-subscription')
  }

  getPackageName(name: string): string {
    if (name?.toLowerCase() == 'payasyougo') {
      return 'Pay-as-you-go'
    } else if (name?.toLowerCase() == 'starter') {
      return 'Starter Talent Hub'
    } else if (name?.toLowerCase() == 'pro') {
      return 'Pro Talent Hub'
    } else if (name?.toLowerCase() == 'enterprise') {
      return ' Enterprise Talent Mastery'
    } else return ''
  }

  handleSuccess(){
    let topupID = sessionStorage.getItem('topupID')
    let payload = {
      companySubscriptionPlanID: this.currentPlanDetails.companySubscriptionPlan.companySubscriptionPlanID,  
      topupID: topupID ? +topupID : 0,  
      paymentID: +this.routeData.paymentid,  
      userID: this.loginData?.userID,  
      subscriptionStatus: ''
    }
    this.loadingService.showLoading();

    this.paymentService.buytopuprecharge(payload).subscribe({
      next: (res: any) => {
        if(res.success){
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Credits successfully added.'
          })
          this.resetRoute();
          this.ngOnInit();
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

  topupPayment(){
    console.log(this.topUpAmount)
    this.stripeCheckout();
  }

  stripeCheckout() {
    if (isPlatformBrowser(this.platformId)) {

      let loginData: any = this.userService.getLoginData()
      let fo: any = {}
      fo.subscriptionID = this.currentPlanDetails?.companySubscriptionPlan?.subscriptionID
      const { protocol, host } = this.document.location;
      let baseurl = `${protocol}//${host}/`;
      fo.Domain = baseurl
      fo.companyCode = loginData?.companyCode
      fo.currency = 'USD'
      fo.amount = this.topupDropdown.find((x: any) => x.topupID == this.topUpAmount).amount
      fo.createdBy = loginData?.email
      fo.userID = loginData?.userID
      fo.companyID = loginData?.companyID.toString()
      fo.transactionID = 'Hiperbrain'
      fo.paymentStatus = 'Hiperbrain'
      fo.transactionFee = "0.0"
      fo.subscriptionStatus = 'Hiperbrain'
      fo.transactionDate = this.convertToDateISOString(new Date())
      fo.planType = this.currentPlanDetails?.companySubscriptionPlan?.paymentCycle
      fo.calledFrom = 'BuyTopupRecharge'
      fo.topupID = this.topUpAmount

      // this.payloadDetails = JSON.parse(JSON.stringify(fo))
      sessionStorage.setItem('topupID', JSON.stringify(this.topUpAmount))

      console.log(fo);
      this.loadingService.showLoading()
      this.paymentService.stripeCheckout(fo).subscribe({
        next: (data: any) => {
          this.loadingService.hideLoading()
          if (isPlatformBrowser(this.platformId)) {
            window.location.href = data.message;
          }
        },
        error: (err: any) => {
          console.log(err);
          this.loadingService.hideLoading()
        }
      })

    }

  }

  convertToDateISOString(dateString: any): string {
    if (typeof dateString == 'object') {
      let dateObj = new Date(dateString);
      dateObj.setDate(dateObj.getDate() + 1);
      dateObj.setUTCHours(0, 0, 0, 0);
      let midnightUTCString = dateObj.toISOString();
      return midnightUTCString;
    } else {

      if (dateString.includes('T')) {
        return `${dateString.split('T')[0]}T00:00:00.000Z` // Return as-is
      } else {
        return `${dateString}T00:00:00.000Z`;
      }
    }
  }

  calculateNewDate(inputDate: Date, frequency: "monthly" | "yearly"): Date {
    let newDate: any = new Date(inputDate);
    if (frequency === "monthly") {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (frequency === "yearly") {
      newDate.setFullYear(newDate.getFullYear() + 1);
    } else {
      throw new Error("Invalid frequency. Use 'monthly' or 'yearly'.");
    }
    newDate = new Date(newDate).getTime()
    return newDate;
  }

  resetRoute() {
    const currentPath = this.router.url.split('?')[0]; // Strip query params from URL
    this.router.navigate([currentPath], { queryParams: {} });
  }
  creditTopupAmt: any;
  onTopupChange() {
    let dis: number = 0
    let amount = this.topupDropdown.find((x: any) => x.topupID == this.topUpAmount).amount
    if(this.currentPlanDetails.companySubscriptionPlan.subscriptionID == 9){
      dis = 20
    } else if(this.currentPlanDetails.companySubscriptionPlan.subscriptionID == 10){
      dis = 35
    } else if(this.currentPlanDetails.companySubscriptionPlan.subscriptionID == 11){
      dis = 45
    }
    this.creditTopupAmt = ( amount * dis/100) + amount
  }
}
