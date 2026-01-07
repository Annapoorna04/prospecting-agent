
import { Component, ElementRef, Inject, OnInit, PLATFORM_ID, Renderer2, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import cardvalidator, { number } from 'card-validator'
import { PaymentService } from '../../services/payment.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
// import html2pdf from 'html2pdf.js';
import { MessageService } from 'primeng/api';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { UserService } from '../../../../shared/services/user.service';
import { ToastrService } from 'ngx-toastr';
import { lastValueFrom } from 'rxjs';
import { CompanyService } from '../../services/company.service';
@Component({
  selector: 'hb-payment-checkout',
  templateUrl: './payment-checkout.component.html',
  styleUrl: './payment-checkout.component.scss'
})
export class PaymentCheckoutComponent implements OnInit {

  @ViewChild('contentToConvert') contentToConvert!: ElementRef;


  paymentDetails: any
  capturedDetails: any
  fetchedDetails: any
  paymentInitiated: boolean = true
  loginDetails: any
  orderId: any
  loginData: any

  @ViewChild('paymentRef', { static: true }) paymentRef!: ElementRef
  @ViewChild('paymentDetailsSection', { static: true }) paymentDetailsSection!: ElementRef
  @ViewChild('fetchedDetailsSection', { static: true }) fetchedDetailsSection!: ElementRef
  @ViewChild('capturedDetailsSection', { static: true }) capturedDetailsSection!: ElementRef
  @ViewChild('loginDetailSection', { static: true }) loginDetailSection!: ElementRef
  @ViewChild('fetchedOrderSection', { static: true }) fetchedOrderSection!: ElementRef
  fetchedOrderDetails: any;


  visible = false
  errorVisible = false
  transactionDetail = {
    transactionDate: new Date(),
    transactionNumber: null,
    paymentStatus: 'paid',
    amountPaid: '20',
    paymentMode: 'credit card',
    purchaseDate: new Date(),
    expiryDate: new Date()
  }

  images = {
    credit: `/assets/app-images/credit.png`,
  }

  routeData: any
  invalidCard: boolean = false;
  cardtype: string = '';
  subscriptionId: number = 0
  count = 0
  currentUser: any
  subscriptionDetail: any
  selectedSubscription: any
  isBrowser = false
  autoRenew: boolean = false
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private paypalService: PaymentService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,
    private toastr: ToastrService,
    private roleService: CompanyService,
    private render: Renderer2) {
    this.isBrowser = isPlatformBrowser(this.platformId)

    if (this.isBrowser) {
      this.currentUser = localStorage.getItem('loginData')
      if (this.currentUser)
        this.currentUser = JSON.parse(this.currentUser)
      this.currentUser = this.currentUser.email

      if (localStorage.getItem(`${this.currentUser}timerDurationInSeconds`) && this.userService.getTimer(this.currentUser) == 'Timer expired') {
        localStorage.removeItem(`${this.currentUser}timerDurationInSeconds`)
        localStorage.removeItem(`${this.currentUser}paymentcount`)
      }

      if (localStorage.getItem(`${this.currentUser}paymentcount`)) {
        let temp: any = localStorage.getItem(`${this.currentUser}paymentcount`)
        if (temp)
          temp = JSON.parse(temp)
        temp = Number(temp)
        this.count = temp
        if (this.count > 10) {
          setTimeout(() => {
            this.toastr.error(`Due to multiple invalid transaction , we have blocked your action. Please try again after ${this.userService.getTimer(this.currentUser)}`, 'Payment Error', {
              timeOut: 8000
            })
            this.toastService.add({
              severity: 'error',
              summary: 'Payment Error',
              detail: `Due to multiple invalid transaction , we have blocked your action. Please try again after ${this.userService.getTimer(this.currentUser)}`,
              life: 3000
            })
            setTimeout(() => {
              this.userService.clearLoginUser()
              this.router.navigateByUrl('/home')
            }, 500)
          })
        }
      }
      this.loginData = localStorage.getItem('loginData')
      if (this.loginData)
        this.loginData = JSON.parse(this.loginData)
    }
  }
  transactionStatus: any
  paymentId: any
  receivedSubriptionId: any
  planType: 'monthly' | 'yearly' = 'yearly'
  ngOnInit(): void {
    if (this.isBrowser) {

      this.route.params.subscribe((params: any) => {
        this.subscriptionId = params.id
        this.planType = params?.planType || 'yearly'
      })

      this.loadingService.showLoading()
      this.paypalService.getsubscriptionpackage().subscribe({
        next: (response: any) => {
          this.route.queryParamMap.subscribe((e: any) => {
            this.routeData = e.params
            this.transactionStatus = this.routeData.payment_status
            if (this.transactionStatus == 'success') {
              this.handleSuccess()
            } else if (this.transactionStatus == 'error') {
              this.handleError()
            }
            if (!this.routeData?.payment_status) {
              alert("We are now proceeding to payment . Please make sure you have stable internet connection.")
            }
          })

          this.subscriptionDetail = response.data
          this.selectedSubscription = this.subscriptionDetail.find((plan: any) => plan.subscriptionID == this.subscriptionId)

          if (!this.routeData?.payment_status) {
            this.loadingService.hideLoading()
          }

        },
        error: (err: any) => {
          this.loadingService.hideLoading()

        }
      })
    }
  }
  fetchedPaymentDetails: any
  handleSuccess() {
    this.paymentId = this.routeData.paymentid
    this.payloadDetails = sessionStorage.getItem('payloadDetails')
    this.payloadDetails = JSON.parse(this.payloadDetails)
    this.loadingService.showLoading()
    let savePyamentData = {
      companyCode: this.loginData?.companyCode,
      transactionID: "",
      currency: "usd",
      paymentStatus: "",
      transactionFee: 0,
      subscriptionStatus: "paid",
      userID: this.loginData?.userID,
      subscriptionID: this.payloadDetails?.subscriptionID,
      transactionDate: "",
      companyID: this.loginData.companyID,
      createdBy: this.loginData?.email,
      paymentCycle: "",
      paymentID: +this.routeData.paymentid
    }

    this.paypalService.savePaymentDetails(savePyamentData).subscribe({
      next: (res: any) => {

      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        })
      }
    })

    this.paypalService.getPaymentDetails(this.paymentId).subscribe({
      next: (data: any) => {
        let loginData: any = this.userService.getLoginData()
        this.fetchedPaymentDetails = data?.data






        if (!this.payloadDetails || loginData?.companyCode != this.fetchedPaymentDetails?.paymentSubscription?.companyCode) {
          this.toastService.add({
            summary: 'Payment error',
            severity: 'error',
            detail: 'Invalid payment id.',
          });
          this.visible = false
          this.resetRoute()
        } else {

          let formObject: any = {}

          formObject.companyName = this.loginData.companyName
          formObject.companyID = Number(this.payloadDetails?.companyID)
          formObject.subscriptionID = this.payloadDetails?.subscriptionID
          formObject.paymentType = ''
          formObject.paymentCycle = this.planType
          formObject.userID = this.payloadDetails?.userID
          formObject.autoRenewal = this.autoRenew
          formObject.amount = this.payloadDetails?.amount
          formObject.transactionID = ''
          formObject.planStartDate = ''
          formObject.planEndDate = ''
          formObject.rate = 0
          formObject.paymentID = +this.paymentId
          formObject.subscriptionStatus = 'Paid'

          // formObject.paymentId = this.paymentId
          // formObject.subscriptionID = this.payloadDetails?.subscriptionID
          // formObject.companyCode = this.payloadDetails?.companyCode
          // formObject.amount = this.payloadDetails?.amount
          // formObject.createdBy = this.payloadDetails?.createdBy
          // formObject.userID = this.payloadDetails?.userID
          // formObject.companyID = this.payloadDetails?.companyID
          // formObject.subscriptionStatus = 'Paid'

          this.paypalService.createsubscriptionplan(formObject).subscribe({
            next: (data: any) => {
              loginData.subscriptionID = this.payloadDetails?.subscriptionID
              loginData.subscriptionExpiryDate = this.payloadDetails?.subscriptionExpiryDate
              loginData.isSubscriptionExpired = false
              localStorage.setItem('loginData', JSON.stringify(loginData))
              sessionStorage.removeItem('payloadDetails')
              this.paypalService.getPaymentDetails(this.paymentId).subscribe({
                next: (res: any) => {
                  this.loadingService.hideLoading()
                  this.fetchedPaymentDetails = res?.data
                  this.visible = true
                }, error: (err: Error) => {
                  this.loadingService.hideLoading()
                }
              })
            }, error: (err: any) => {

              this.toastService.add({
                summary: 'Payment error',
                severity: 'error',
                detail: this.userService.getErrorMassage(),
              });
              this.loadingService.hideLoading()
            }
          })
        }
      },
      error: (err: any) => {
        this.toastService.add({
          summary: 'Payment error',
          severity: 'error',
          detail: 'Invalid payment id.',
        });
        this.resetRoute()
        this.loadingService.hideLoading()
      }
    })
  }

  resetRoute() {
    const currentPath = this.router.url.split('?')[0]; // Strip query params from URL
    this.router.navigate([currentPath], { queryParams: {} });
  }

  handleError() {
    this.errorVisible = true
    this.loadingService.hideLoading()
  }

  getSubName(data: any) {


    if (!data) return ''
    data = data.split('_')
    return data[0]
  }

  renderPaypal() {
    window.paypal.Buttons({

      createOrder: (data: any, actions: any) => {
        // this.loadingService.showLoading()

        ;
        this.count++
        this.userService.setCount(this.currentUser, this.count)
        if (this.count > 10) {
          if (this.userService.getTimer(this.currentUser) == 'Timer expired') {
            this.userService.setTimer(this.currentUser)
          }
          setTimeout(() => {

            this.toastr.error(`Due to multiple invalid transaction , we have blocked your action. Please try again after ${this.userService.getTimer(this.currentUser)}`, 'Payment Error', {
              timeOut: 8000
            })

            this.toastService.add({
              severity: 'error',
              summary: 'Payment Error',
              detail: `Due to multiple invalid transaction , we have blocked your action. Please try again after ${this.userService.getTimer(this.currentUser)}`,
              life: 3000
            })
            setTimeout(() => {
              this.userService.clearLoginUser()
              this.router.navigateByUrl('/home')
            }, 500)
          })
          this.loadingService.hideLoading();
          return
        }

        return actions.order.create({
          purchase_units: [{
            amount: {
              currency_code: this.routeData.currency,
              // value: this.routeData.amount
              value: this.routeData.amount
              // value: 0
            }
          }]
        });
      },
      onApprove: async (data: any, actions: any) => {
        try {
          this.loadingService.showLoading()

          this.paymentDetails = data;
          this.updateSession()

          const fetchedDetails = await actions.order.get();
          this.updateSession()

          this.fetchedDetails = fetchedDetails;
          const captureDetails = await actions.order.capture();
          this.updateSession()

          this.capturedDetails = captureDetails;
          this.loadingService.hideLoading();
          this.generateToken();
        } catch (err) {

          this.loadingService.hideLoading();
          this.handlePaymentError(this.paymentDetails)
        }
      },
      onError: (err: any) => {

        this.loadingService.hideLoading();
      }
    }).render(this.paymentRef.nativeElement);
  }

  handlePaymentError(paymentDetails: any) {
    this.transactionDetail.transactionNumber = paymentDetails.orderID
    this.transactionDetail.paymentMode = this.paymentDetails.paymentSource.toUpperCase()
    this.loadingService.showLoading()

      ;

    this.paypalService.generateAccessToken().subscribe(
      async (response: any) => {
        this.loginDetails = response
        this.paypalService.generateOrderDetails(this.paymentDetails.orderID, this.loginDetails.access_token).subscribe((orderData: any) => {
          let formObject = {
            companyCode: this.loginData?.companyCode ? this.loginData?.companyCode : 'scadeaHyperBrains',
            currency: this.routeData?.currency,
            amount: this.routeData?.amount,
            createdBy: this.loginData?.email,
            subscriptionID: this.subscriptionId,
            userID: this.loginData?.userID,
            companyID: this.loginData?.companyID.toString(),
            transactionID: this.paymentDetails?.orderID,
            paymentStatus: orderData?.status,
            transactionFee: orderData?.purchase_units[0]?.payments?.captures[0] ? orderData?.purchase_units[0]?.payments.captures[0].seller_receivable_breakdown?.paypal_fee.value : '0.0',
            subscriptionStatus: 'active',
            subscriptionExpiryDate: this.transactionDetail.expiryDate,
            transactionDate: new Date(orderData.create_time).toISOString()
          }
          this.updateSession(formObject)
          this.submitPayment(formObject)
          this.loadingService.hideLoading();
        })
      },
      (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error:', error);
      }
    );

  }

  generateToken() {
    this.loadingService.showLoading()

      ;

    this.paypalService.generateAccessToken().subscribe(
      async (response: any) => {
        this.loginDetails = response
        this.updateSession()
        this.getOrderDetails()
      },
      (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error:', error);
      }
    );
  }


  getOrderDetails() {
    this.loadingService.showLoading()

      ;

    this.paypalService.generateOrderDetails(this.paymentDetails.orderID, this.loginDetails.access_token).subscribe(
      (response: any) => {
        this.fetchedOrderDetails = response

        let formObject = {
          companyCode: this.loginData?.companyCode ? this.loginData?.companyCode : 'scadeaHyperBrains',
          currency: this.routeData?.currency,
          amount: this.routeData?.amount,
          createdBy: this.loginData?.email,
          userID: this.loginData?.userID,
          companyID: this.loginData?.companyID.toString(),
          transactionID: this.paymentDetails?.orderID,
          paymentStatus: this.capturedDetails?.status,
          transactionFee: this.fetchedOrderDetails?.purchase_units[0]?.payments?.captures[0]?.seller_receivable_breakdown?.paypal_fee.value,
          subscriptionStatus: 'active',
          subscriptionExpiryDate: this.transactionDetail.expiryDate,
          transactionDate: new Date(this.fetchedDetails.create_time).toISOString()
        }
        this.updateSession()
        this.submitPayment(formObject)
        // let orderTemp: string | null = JSON.stringify(response, null, 2)
        // this.render.setProperty(this.fetchedOrderSection.nativeElement, 'textContent', orderTemp);
      },
      (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error:', error);
      }
    );
  }

  updateSession(data?: any) {
    this.loadingService.showLoading()

      ;

    let formObject = { ...this.loginData }
    formObject.subscriptionID = this.subscriptionId
    formObject.subscriptionExpiryDate = this.transactionDetail.expiryDate
    localStorage.setItem('loginData', JSON.stringify(formObject))
    this.loginData = formObject;

    if (data) {
      localStorage.setItem('payment-transaction-detils', JSON.stringify(data))
    }
    else {
      localStorage.setItem('payment-transaction-detils', JSON.stringify({
        companyCode: this.loginData?.companyCode ? this.loginData?.companyCode : 'scadeaHyperBrains',
        currency: this.routeData?.currency,
        amount: this.routeData?.amount,
        createdBy: this.loginData?.email,
        subscriptionID: this.subscriptionId,
        subscriptionExpiryDate: this.transactionDetail.expiryDate,
        userID: this.loginData?.userID,
        companyID: this.loginData?.companyID.toString(),
        transactionID: this.paymentDetails?.orderID,
        paymentStatus: this.capturedDetails?.status,
        transactionFee: this.fetchedOrderDetails?.purchase_units[0]?.payments?.captures[0]?.seller_receivable_breakdown?.paypal_fee.value,
        subscriptionStatus: 'active',
        transactionDate: new Date(this.fetchedDetails.create_time).toISOString()
      }))
    }
    this.loadingService.hideLoading();

  }



  toTitleCase(str: string) {
    return str.replace(
      /\w\S*/g,
      function (txt) {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
      }
    );
  }


  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.['required'] && fieldControl?.['touched']
      ? true
      : false;
  }

  submitPayment(payload: any) {
    this.loadingService.showLoading()

      ;

    this.paypalService.createPaymentIntent(payload).subscribe({
      next: (data: any) => {
        let temp: any = localStorage.getItem('loginData')
        if (temp)
          temp = JSON.parse(temp)
        let formObject = { ...temp }
        formObject.subscriptionID = this.subscriptionId
        formObject.isSubscriptionExpired = false

        localStorage.setItem('loginData', JSON.stringify(formObject))
        let formObject2 = { ...temp }
        formObject2.subscriptionID = this.subscriptionId
        formObject2.subscriptionExpiryDate = this.transactionDetail.expiryDate
        localStorage.setItem('loginData', JSON.stringify(formObject2))
        this.loginData = formObject2;
        this.visible = true
        this.loadingService.hideLoading();
        // this.downloadAsPDF()
        localStorage.removeItem('payment-transaction-detils')
      },
      error: (error: any) => {
        this.visible = true
        // this.downloadAsPDF()
        this.loadingService.hideLoading();
        this.paypalService.updatePaymentSubject(true)
        alert("Please wait until we update your transaction details in hyperbrain server. You can proceed to other action but please don't close the tab.")
        localStorage.setItem('errorPaymentApi', 'true')
        console.error('Error:', error);
      }
    })
  }
  companyFeature: any
  async goTodashboard() {
    if (isPlatformBrowser(this.platformId)) {
      // let temp: any = localStorage.getItem('loginData')
      // let roleTemp = JSON.parse(temp)
      // let userWisePrivilage: any = await lastValueFrom(this.roleService.getcompanyuserdetails(roleTemp?.userID))
      // let roleWisePrivilage: any = await lastValueFrom(this.roleService.getallrolesandprivilege(roleTemp?.companyID))
      // this.companyFeature = await lastValueFrom(this.roleService.getallcompanyfeatures())
      // let applicableRoleData = roleWisePrivilage.data.filter((e: any) => {
      //   return userWisePrivilage.data.companyUserRoleIDs.some((id: any) => id === e.companyRoleID)
      // })
      // this.getHighestPrivilege(userWisePrivilage.data.companyUserActivities, applicableRoleData)
      this.router.navigate(["/company/dashboard"])
    }

  }

  goToCuponPage() {
    this.router.navigate(["/company/redeem-cupon"])
  }

  onBackClick() {
    this.router.navigate(["/company/paymentPlan"])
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

  validateCard(event: any) {
    let temp = event?.replace(/\s/g, '')
    if (temp?.length < 13) {
      this.cardtype = ''
      this.invalidCard = false
      return
    }
    let object: any = cardvalidator.number(temp)
    this.cardtype = object.card ? object.card.niceType : ''
    if (object.isValid || object.isPotentiallyValid) {
      this.invalidCard = false
    }
    else {
      this.invalidCard = true
    }
  }


  getHighestPrivilege(userWiseData: any, roleWiseData: any) {

    userWiseData = [
      { featureID: 2, activity: 'VIEW' },
      { featureID: 3, activity: 'UPDATE' },
      { featureID: 5, activity: 'VIEW' },
      { featureID: 6, activity: 'NO ACCESS' },
      { featureID: 7, activity: 'NO ACCESS' },
      { featureID: 4, activity: 'UPDATE/DELETE' },
      { featureID: 8, activity: 'NO ACCESS' },
      { featureID: 9, activity: 'NO ACCESS' }
    ]

    let roleList: any[] = []

    if (roleWiseData.length > 0) {
      roleWiseData.forEach((e: any) => {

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

    if (userWiseData.length > 0) {
      userWiseData.forEach((e: any) => {
        let index = roleList.findIndex((daataa: any) => e.featureID == daataa.featureID)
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

  payloadDetails: any

  stripeCheckout() {
    if (isPlatformBrowser(this.platformId)) {

      let loginData: any = this.userService.getLoginData()
      let fo: any = {}
      fo.subscriptionID = this.selectedSubscription?.subscriptionID
      const { protocol, host } = this.document.location;
      let baseurl = `${protocol}//${host}/`;
      fo.Domain = baseurl
      fo.companyCode = loginData?.companyCode
      fo.currency = this.selectedSubscription?.currency ? this.selectedSubscription?.currency : 'usd'
      fo.amount = this.planType == 'monthly' ? this.selectedSubscription?.monthlyCost : this.selectedSubscription?.yearlyCost
      fo.createdBy = loginData?.email
      fo.userID = loginData?.userID
      fo.companyID = loginData?.companyID.toString()
      fo.transactionID = 'Hiperbrain'
      fo.paymentStatus = 'Hiperbrain'
      fo.transactionFee = "0.0"
      fo.subscriptionStatus = 'Hiperbrain'
      fo.subscriptionExpiryDate = this.convertToDateISOString(new Date(this.calculateNewDate(new Date(), this.planType)))
      fo.transactionDate = this.convertToDateISOString(new Date())
      fo.planType = this.planType
      fo.paymentcycle = this.planType
      fo.calledFrom = 'CreateCompanySubscriptionPlan'
      fo.companySubscriptionPlanID = null

      this.payloadDetails = JSON.parse(JSON.stringify(fo))
      sessionStorage.setItem('payloadDetails', JSON.stringify(this.payloadDetails))


      this.loadingService.showLoading()
      this.paypalService.stripeCheckout(fo).subscribe({
        next: (data: any) => {
          this.loadingService.hideLoading()
          if (isPlatformBrowser(this.platformId)) {
            window.location.href = data.message;
          }
        },
        error: (err: any) => {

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

  getPackageName(name: string): string {
    if (name?.toLocaleLowerCase() == 'payasyougo') {
      return 'Pay-as-you-go'
    } else if (name?.toLocaleLowerCase() == 'starter') {
      return 'Starter Talent Hub'
    } else if (name?.toLocaleLowerCase() == 'pro') {
      return 'Pro Talent Hub'
    } else if (name?.toLocaleLowerCase() == 'enterprise') {
      return ' Enterprise Talent Mastery'
    } else return ''
  }

  togglePlanType(type: 'monthly' | 'yearly') {
    this.planType = type;
  }

  calculateTotal(): number {
    if (!this.selectedSubscription) return 0;
    const baseAmount = this.planType == 'monthly' ? this.selectedSubscription?.monthlyCost : this.selectedSubscription?.yearlyCost;
    if (!baseAmount) return 0;
    const taxAmount = baseAmount * 0.18;
    return Math.round(baseAmount + taxAmount);
  }

  formatNumber(num: number): string {
    if (!num) return '0';
    return num.toLocaleString('en-US');
  }

  getPlanHeading(): string {
    if (!this.selectedSubscription) return 'Get Plan';
    const planName = this.getPackageName(this.selectedSubscription?.name);
    return `Get ${planName}`;
  }

  getPlanBenefits(): any[] {
    if (!this.selectedSubscription) return [];

    const subscriptionID = this.selectedSubscription?.subscriptionID;
    const benefits: any[] = [];

    if (subscriptionID == 8) {
      // Pay-as-you-go
      benefits.push({
        text: 'No monthly commitment'
      });
      benefits.push({
        text: '1 Point = $1 (US Dollar or local currency)'
      });
      benefits.push({
        text: 'You can purchase points to your account using a credit card.'
      });
    } else if (subscriptionID == 9 || subscriptionID == 10) {
      // Starter or Pro
      benefits.push({
        text: 'Medium size company'
      });
      const points = this.selectedSubscription?.monthlyPoints;
      benefits.push({
        text: `${points} points per month`
      });
      const discount = this.selectedSubscription?.topupDiscount || 0;
      benefits.push({
        text: `Gives you ${discount}% more points`
      });
      benefits.push({
        text: `Additional points can be purchased with discount of ${discount}%`
      });
    } else if (subscriptionID == 11) {
      // Enterprise
      benefits.push({
        text: 'This is for enterprise customer and reseller'
      });
      benefits.push({
        text: '45% discount on our services'
      });
      benefits.push({
        text: 'Minimum commitment of $2500/month from the client'
      });
    }

    return benefits;
  }

}
