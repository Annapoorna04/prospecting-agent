import { ActivatedRoute, Router } from '@angular/router';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PaymentService } from '../services/payment.service';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { CommonService } from '../../../shared/services/common.service';
import { FormControl, Validators } from '@angular/forms';

@Component({
  selector: 'hb-credit-point',
  templateUrl: './credit-point.component.html',
  styleUrl: './credit-point.component.scss'
})
export class CreditPointComponent {

  addCreditsPopup: boolean = false;
  viewPlanPopup: boolean = false;
  renewPopup: boolean = false;
  topupDropdown: any[] = [{
    label: 100,
    amount: 100,
    value: 1
  }, {
    label: 500,
    amount: 500,
    value: 2
  }, {
    label: 1000,
    amount: 1000,
    value: 3
  }
  ]

  loginData: any;
  currentPlanDetails: any;
  plans: any
  topUpAmount: number = 0;
  topupQuantity: number = 1
  routeData: any;
  topUpDetails: any;
  providedServices: any;
  paymentDetails: any;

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
    private confirmationService: ConfirmationService,
  ) {

  }

  ngOnInit() {
    this.loadingService.showLoading();
    this.loginData = this.userService.getLoginData();
    this.paymentService.GetCompanySubscriptionPlanDetails(this.loginData?.companyID).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.currentPlanDetails = res.data
          this.paymentService.gettopup(this.loginData.companyID, this.currentPlanDetails.companySubscriptionPlan.companySubscriptionPlanID).subscribe({
            next: (result: any) => {
              this.topUpDetails = result.data;
            }
          })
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

          this.paymentService.getprovidedservices(false).subscribe({
            next: (res: any) => {
              this.providedServices = res.data;
            }, error: (err: Error) => {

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

    this.paymentService
      .getCompanyPointLogDetail(this.loginData.companyID)
      .subscribe({
        next: (res: any) => {
          this.plans = res.data;
        },
        error: (err: Error) => {},
      });
  
  }

  addCredits() {
    this.addCreditsPopup = true;
    this.topUpControl.patchValue(1)
  }

  changeSubscription() {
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

  handleSuccess() {
    this.loadingService.showLoading();
    let topUpData: any = sessionStorage.getItem('dataForSession')
    topUpData = JSON.parse(topUpData)
    
    if(topUpData.type == 'renew'){
      let payload = {
        companySubscriptionPlanID: this.currentPlanDetails.companySubscriptionPlan.companySubscriptionPlanID,
        companyID: this.loginData.companyID,
        paymentID:  +this.routeData.paymentid,
        subscriptionStatus: '',
        userID: this.loginData?.userID,
        transactionID: ''
      }
      this.paymentService.renewsubscription(payload).subscribe({
        next: (res: any) => {
          if(res.success) {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Subscription successfully renewed.'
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

    } else {
      let payload = {
        companySubscriptionPlanID: this.currentPlanDetails.companySubscriptionPlan.companySubscriptionPlanID,
        topupDiscountID: topUpData.topupID ? +topUpData.topupID : 0,
        paymentID: +this.routeData.paymentid,
        userID: this.loginData?.userID,
        subscriptionStatus: '',
        companyID: this.loginData.companyID,
        amount: topUpData.amount/topUpData.unit,
        unit: topUpData.unit,
        points: topUpData.points
      }
  
      this.paymentService.buytopuprecharge(payload).subscribe({
        next: (res: any) => {
          if (res.success) {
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
  }

  topupPayment() {
    console.log(this.topUpAmount)
    this.stripeCheckout();
  }

  topUpControl = new FormControl(1, Validators.required);

  stripeCheckout(type?: string) {
    if (isPlatformBrowser(this.platformId)) {

      let loginData: any = this.userService.getLoginData()
      let fo: any = {}
      fo.subscriptionID = this.currentPlanDetails?.companySubscriptionPlan?.subscriptionID
      const { protocol, host } = this.document.location;
      let baseurl = `${protocol}//${host}/`;
      fo.Domain = baseurl
      fo.companyCode = loginData?.companyCode
      fo.currency = 'USD'
      // fo.amount = this.topupDropdown.find((x: any) => x.topupID == this.topUpAmount).amount

      if (this.topUpControl?.value) {
        fo.amount = this.topUpAmount * Number(this.topUpControl.value);
      }

      fo.createdBy = loginData?.email
      fo.userID = loginData?.userID
      fo.companyID = loginData?.companyID.toString()
      fo.transactionID = 'Hiperbrain'
      fo.paymentStatus = 'Hiperbrain'
      fo.transactionFee = "0.0"
      fo.subscriptionStatus = 'Hiperbrain'
      fo.transactionDate = this.convertToDateISOString(new Date())
      fo.planType = this.currentPlanDetails?.companySubscriptionPlan?.paymentCycle
      fo.paymentcycle = this.currentPlanDetails?.companySubscriptionPlan?.paymentCycle
      fo.calledFrom = type == 'renew' ? 'RenewCompanySubscritionPlan' : 'BuyTopupRecharge'
      fo.companySubscriptionPlanID = this.currentPlanDetails.companySubscriptionPlanID
      // this.payloadDetails = JSON.parse(JSON.stringify(fo))
      if(type == 'renew'){
        fo.amount = fo.planType == 'monthly' ? this.currentPlanDetails.companySubscriptionPlan.subscription.monthlyCost : this.currentPlanDetails.companySubscriptionPlan.subscription.yearlyCost
      } else {
        fo.topupID = this.topupDropdown.find((x: any) => x.amount == this.topUpAmount).value;
      }
      let dataForSession = {
        topupID: this.topUpDetails.topupDiscountID,
        amount: fo.amount,
        unit: Number(this.topUpControl.value),
        points: this.creditTopupAmt,
        type: type == 'renew' ? 'renew' : 'topup'

      }
      sessionStorage.setItem('dataForSession', JSON.stringify(dataForSession))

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


  onTopupChange(e?: any) {
    // console.log(e);
    if(Number(this.topUpControl.value) == 0){
      this.topUpControl.patchValue(1)
    }
    if (!this.topUpAmount || this.topUpControl.invalid) {
      this.creditTopupAmt = 0
    } else {
      let totalAmt = this.topUpAmount * Number(this.topUpControl.value)
      this.creditTopupAmt = totalAmt + (this.topUpDetails.discount / 100) * totalAmt
    }
  }

  renewSubscription(){
    this.confirmationService.confirm({
      header: 'Renew Subscription',
      accept: () => {
          this.stripeCheckout('renew')
      },
      reject: () => {
          
      }
  });
  }

  // isOneDayBefore(date: any) {
  //   // Parse the given date
  //   const givenDate = new Date(date);
  
  //   // Get today's date
  //   const today = new Date();
    
  //   // Normalize both dates to start of the day (to ignore time differences)
  //   const startOfToday: any = new Date(today.setHours(0, 0, 0, 0));
  //   const startOfGivenDate: any = new Date(givenDate.setHours(0, 0, 0, 0));
  
  //   // Calculate the difference in milliseconds
  //   const differenceInMillis = startOfGivenDate - startOfToday;
  
  //   // Define one day in milliseconds
  //   const oneDayInMillis = 24 * 60 * 60 * 1000;
  
  //   // Check if the difference is exactly one day
  //   return differenceInMillis === oneDayInMillis;
  // }

  isOneDayBefore(dateStr: any): boolean {
    const inputDate = new Date(dateStr);
    const currentDate = new Date();
  
    // Normalize both dates to remove time (set time to midnight)
    const normalizedInputDate = new Date(inputDate.getFullYear(), inputDate.getMonth(), inputDate.getDate());
    const normalizedCurrentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  
    // Get the difference in time (in milliseconds)
    const differenceInMilliseconds = normalizedCurrentDate.getTime() - normalizedInputDate.getTime();
  
    // Convert the difference to days
    const differenceInDays = differenceInMilliseconds / (1000 * 60 * 60 * 24);
  
    // Return true if the date is today or one day before
    return differenceInDays >= 0 && differenceInDays <= 1;
  }

  checkIfTodayOrPast(dateStr: string): boolean {
    const inputDate = new Date(dateStr);
    const currentDate = new Date();
  
    // Normalize both dates to remove the time (set time to midnight)
    const normalizedInputDate = new Date(inputDate.getFullYear(), inputDate.getMonth(), inputDate.getDate());
    const normalizedCurrentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  
    // Get the difference in time (in milliseconds)
    const differenceInMilliseconds = normalizedCurrentDate.getTime() - normalizedInputDate.getTime();
  
    // Convert the difference to days
    const differenceInDays = differenceInMilliseconds / (1000 * 60 * 60 * 24);
  
    // Return true if the date is today or in the past
    return differenceInDays >= 0;
  }

}
