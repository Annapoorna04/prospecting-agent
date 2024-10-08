import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { MessageService } from 'primeng/api';
import { PaymentService } from '../../services/payment.service';
import { environment } from '../../../../../environments/environment';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { CommonService } from '../../../../shared/services/common.service';
import { UserService } from '../../../../shared/services/user.service';
import { DatePipe, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-upgrade-subscription',
  templateUrl: './upgrade-subscription.component.html',
  styleUrls: ['./upgrade-subscription.component.scss'],
})
export class UpgradeSubscriptionComponent {
  items = [
    {
      label: 'Payments',
      routerLink: '/company/payments',
      icon: 'pi pi-money-bill',
    },
    { label: 'Upgrade Subscription' },
  ];

  images = {
    credit: `${environment.imageSrc}/credit.png`,
    chat: `${environment.imageSrc}/chat.png`,
    bi: `${environment.imageSrc}/bi.png`,
    oi: `${environment.imageSrc}/oi.png`,
    oi2: `${environment.imageSrc}/oi-2.png`,
    pi: `${environment.imageSrc}/pi.png`,
    pi2: `${environment.imageSrc}/pi-2.png`,
  };

  subscriptionPlan: any;
  currentPlan: any
  newSelectedTab: any = 0;
  selectedSubscriptionType: any = 'monthly'
  loginData: any;
  selectedPlan: any;
  currentPlanDetails: any;
  paymentPopup: boolean = false;
  paymentAmountDetails: any;
  routeData: any;
  paymentDetails: any;
  fetchedPaymentDetails: any;
  paymentSuccessPopup: boolean = false;
  isEnterprise: boolean = false;

  constructor(
    private router: Router,
    private datePipe: DatePipe,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private commonService: CommonService,
    private paymentService: PaymentService,
    @Inject(DOCUMENT) private document: Document,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.loadingService.showLoading();
      this.loginData = this.userService.getLoginData();
      this.paymentService.getsubscriptionpackage().subscribe({
        next: (res: any) => {
          if (res.success) {
            this.subscriptionPlan = res.data;
            this.paymentService.GetCompanySubscriptionPlanDetails(this.loginData?.companyID).subscribe({
              next: (res: any) => {
                if (res.success) {
                  this.currentPlanDetails = res.data
                  this.loadingService.hideLoading();
                  this.currentPlan = this.subscriptionPlan.find((x: any) => x.subscriptionID == res.data.companySubscriptionPlan.subscriptionID)
                  this.subscriptionPlan = this.subscriptionPlan.filter((x: any) => x.subscriptionID !== res.data.companySubscriptionPlan.subscriptionID)
                  this.selectedSubscriptionType = res.data.companySubscriptionPlan.paymentCycle

                  this.route.queryParamMap.subscribe((e: any) => {
                    this.routeData = e.params
                    let transactionStatus = this.routeData.payment_status
                    if (transactionStatus == 'success') {
                      this.handleSuccess()
                    } else if (transactionStatus == 'error') {
                      this.handleError()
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

  handleSuccess(){
    this.paymentDetails = sessionStorage.getItem('payloadDetails');
    this.paymentDetails = JSON.parse(this.paymentDetails);

    let savePyamentData = {
      companyCode: this.loginData?.companyCode,
      transactionID: "",
      currency: "usd",
      paymentStatus: "",
      transactionFee: 0,
      subscriptionStatus: "paid",
      userID: this.loginData?.userID,
      subscriptionID: this.currentPlanDetails.companySubscriptionPlan.subscriptionID,
      transactionDate: "",
      companyID: this.loginData.companyID,
      createdBy: this.loginData?.email,
      paymentCycle: "",
      paymentID: +this.routeData.paymentid
    }

  this.paymentService.savePaymentDetails(savePyamentData).subscribe({
    next: (res: any) => {

    }, error: (err: Error) => {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: this.userService.getErrorMassage()
      })
    }
  })

    let payloadDetails = {
      companySubscriptionID: this.paymentDetails.companySubscriptionID,
      currentSubcriptionID: this.paymentDetails.currentSubcriptionID,
      newSubscriptionID: this.paymentDetails.newSubscriptionID,
      userID: this.paymentDetails.userID,
      companyName: this.paymentDetails.companyName,
      paymentCycle: this.paymentDetails.paymentCycle,
      transactionID: this.paymentDetails.transactionID,
      companyID: this.paymentDetails.companyID,
      paymentID: this.routeData.paymentid,
      subscriptionStatus: this.paymentDetails.subscriptionStatus
    }

    if(payloadDetails.newSubscriptionID > payloadDetails.currentSubcriptionID){
      this.upgradeSubscription(payloadDetails);
    } else {
      this.degradeSubscription(payloadDetails);
    }
  }

  handleError(){
    this.toastService.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Error in payment!'
    })
    this.resetRoute();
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

  getBackgroundColor(subscriptionID: number) {
    if (subscriptionID == 8) {
      return '#052cca';
    } else if (subscriptionID == 9) {
      return '#1ba80f'
    } else if (subscriptionID == 10) {
      return '#ca9905';
    } else if (subscriptionID == 11) {
      return '#A0B5CC';
    } else return '#052cca'
  }

  selectedDiv(id: number) {
    const currentDate = new Date();
      const today = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
    if(new Date(this.currentPlanDetails.companySubscriptionPlan.planEndDate) > today && id < this.currentPlan?.subscriptionID ){
      return
    }
    this.newSelectedTab = id;
    this.selectedPlan = this.subscriptionPlan.find((x: any) => x.subscriptionID == this.newSelectedTab)
  }

  onBack() {
    history.back();
  }

  payNow() {
    if (this.newSelectedTab < 1) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please select a plan to proceed!'
      })
      return;
    }

    console.log(this.selectedPlan)
    if (this.currentPlan.subscriptionID > this.selectedPlan.subscriptionID) {
      if (this.selectedPlan.subscriptionID == 8 || this.selectedPlan.subscriptionID == 11) {
        this.degradeSubscription();
      } else {
        if(new Date() < new Date(this.currentPlanDetails.companySubscriptionPlan.planEndDate)){
          let formattedData = this.datePipe.transform(new Date(this.currentPlanDetails.companySubscriptionPlan.planEndDate), 'MM/dd/yyyy')
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: `Subscription plan can only be degraded after ${formattedData}.`
          })
          return
        }
        this.stripeCheckout();
      }
    } else {
      if (this.selectedPlan.subscriptionID == 8 || this.selectedPlan.subscriptionID == 11) {
        this.upgradeSubscription();
      } else {
        if (this.currentPlan.subscriptionID == 9 && this.selectedPlan.subscriptionID == 10) {
          this.calculatePayment();
        } else {
          this.stripeCheckout()
        }
      }
    }

  }

  calculatePayment() {
    this.loadingService.showLoading();
    this.paymentService.calculationforstartertoproupgrade(this.getPayloadForUpdrageOrDegrade()).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.paymentPopup = true;
          this.paymentAmountDetails = res.data;
          this.paymentAmountDetails.planStartDate = this.currentPlanDetails.companySubscriptionPlan.planStartDate
          this.paymentAmountDetails.planEndDate = this.currentPlanDetails.companySubscriptionPlan.planEndDate;
          const endDate = new Date(this.currentPlanDetails.companySubscriptionPlan.planEndDate);

          // Get the current date
          const today = new Date();
          const differenceInMilliseconds: number = endDate.getTime() - today.getTime();
          const millisecondsInADay = 1000 * 60 * 60 * 24;
          this.paymentAmountDetails.remainingDays = Math.ceil(differenceInMilliseconds / millisecondsInADay);

          console.log(this.paymentAmountDetails)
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

  stripeCheckout() {
    if (isPlatformBrowser(this.platformId)) {

      let loginData: any = this.userService.getLoginData()
      let fo: any = {}
      fo.subscriptionID = this.currentPlanDetails.companySubscriptionPlan.subscriptionID
      const { protocol, host } = this.document.location;
      let baseurl = `${protocol}//${host}/`;
      fo.Domain = baseurl
      fo.companyCode = loginData?.companyCode
      fo.currency = this.selectedPlan?.currency
      fo.amount = this.selectedSubscriptionType == 'monthly' ? this.selectedPlan?.monthlyCost : this.selectedPlan?.yearlyCost
      fo.createdBy = loginData?.email
      fo.userID = loginData?.userID
      fo.companyID = loginData?.companyID.toString()
      fo.transactionID = 'Hiperbrain'
      fo.paymentStatus = 'Hiperbrain'
      fo.transactionFee = "0.0"
      fo.subscriptionStatus = 'Hiperbrain'
      fo.subscriptionExpiryDate = this.convertToDateISOString(new Date(this.calculateNewDate(new Date(), this.selectedSubscriptionType.toLowerCase())))
      fo.transactionDate = this.convertToDateISOString(new Date())
      fo.planType = this.selectedSubscriptionType
      fo.paymentcycle = this.selectedSubscriptionType
      fo.calledFrom = 'UpgradeCompanySubscriptionPlan'
      fo.companySubscriptionPlanID = this.currentPlanDetails.companySubscriptionPlanID
      fo.newSubscriptionID = this.selectedPlan.subscriptionID

      if (this.paymentPopup && this.paymentAmountDetails?.amountToBePaid) {
        fo.amount = this.paymentAmountDetails.amountToBePaid
      }

      let paymentDetails = JSON.parse(JSON.stringify(this.getPayloadForUpdrageOrDegrade()))
      paymentDetails.amount = fo.amount
      paymentDetails.transactionDate = fo.transactionDate
      paymentDetails.subscriptionExpiryDate = fo.subscriptionExpiryDate
      sessionStorage.setItem('payloadDetails', JSON.stringify(paymentDetails))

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
          this.loadingService.hideLoading()
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          })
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

  degradeSubscription(payload?: any) {
    let apiPayload: any
    if(payload){
      apiPayload = payload
    } else {
      apiPayload = this.getPayloadForUpdrageOrDegrade()
    }
    this.paymentService.degradesubscription(apiPayload).subscribe({
      next: (res: any) => {
        if(res.success){
          if(payload){
            this.paymentService.getPaymentDetails(this.routeData.paymentid).subscribe({
              next: (res: any) => {
                if(res.success) {
                  this.loadingService.hideLoading();
                  this.paymentSuccessPopup = true;
                  this.fetchedPaymentDetails = res.data;
                  sessionStorage.removeItem('payloadDetails')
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
            this.loadingService.hideLoading();
            this.router.navigateByUrl('/company/credit-point')
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Subscription successfully degraded.'
            })
          }
        }
      }, error: (res: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

  upgradeSubscription(payload?: any) {
    let apiPayload: any
    if(payload){
      apiPayload = payload
    } else {
      apiPayload = this.getPayloadForUpdrageOrDegrade()
    }
    this.loadingService.showLoading();
    this.paymentService.upgradesubscription(apiPayload).subscribe({
      next: (res: any) => {
        if(res.success){
          if(payload){
            this.paymentService.getPaymentDetails(this.routeData.paymentid).subscribe({
              next: (res: any) => {
                if(res.success) {
                  this.loadingService.hideLoading();
                  this.paymentSuccessPopup = true;
                  this.fetchedPaymentDetails = res.data;
                  sessionStorage.removeItem('payloadDetails')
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
            this.loadingService.hideLoading();
            if(apiPayload.newSubscriptionID == 11){
              this.isEnterprise = true;
            } else {
              this.router.navigateByUrl('/company/credit-point')
              this.toastService.add({
                severity: 'success',
                summary: 'Success',
                detail: 'Subscription successfully upgraded.'
              })
            }
          }
        }

      }, error: (res: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

  getPayloadForUpdrageOrDegrade() {
    return {
      companySubscriptionID: this.currentPlanDetails.companySubscriptionPlanID,
      currentSubcriptionID: this.currentPlan.subscriptionID,
      newSubscriptionID: this.selectedPlan.subscriptionID,
      userID: this.loginData.userID,
      companyName: this.loginData.companyName,
      paymentCycle: this.selectedSubscriptionType,
      transactionID: '',
      companyID: this.loginData.companyID,
      paymentID: 0,
      subscriptionStatus: ''
    }
  }

  payNowPopup() {
    this.stripeCheckout();
  }

  paymentSuccessOkay(){
    this.router.navigateByUrl('/company/credit-point')
  }

  resetRoute() {
    const currentPath = this.router.url.split('?')[0]; // Strip query params from URL
    this.router.navigate([currentPath], { queryParams: {} });
  }

  isEnterpriseOk(){
    this.router.navigateByUrl('/company/credit-point')
  }

  getCursor(subData: any){
    if(isPlatformBrowser(this.platformId)){
      const currentDate = new Date();
      const today = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
      if(new Date(this.currentPlanDetails?.companySubscriptionPlan?.planEndDate) > today && subData?.subscriptionID < this.currentPlan?.subscriptionID){
        return 'not-allowed'
      } else return 'pointer'
    } else return 'pointer'
  }
}
