
import { Component, ElementRef, Inject, OnInit, PLATFORM_ID, Renderer2, ViewChild } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import cardvalidator, { number } from 'card-validator'
import { PaymentService } from '../../services/payment.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
// import html2pdf from 'html2pdf.js';
import { MessageService } from 'primeng/api';
import { isPlatformBrowser } from '@angular/common';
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
    credit: `${environment.imageSrc}/credit.png`,
  }

  routeData: any
  invalidCard: boolean = false;
  cardtype: string = '';
  subscriptionId: number = 0
  count = 0
  currentUser: any
  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private paypalService: PaymentService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private toastr: ToastrService,
    private roleService: CompanyService,
    private render: Renderer2) {


    if (isPlatformBrowser(this.platformId)) {
      this.currentUser = localStorage.getItem('loginData')
      if(this.currentUser) 
      this.currentUser = JSON.parse(this.currentUser)
      this.currentUser = this.currentUser.email

      if (localStorage.getItem(`${this.currentUser}timerDurationInSeconds`) && this.userService.getTimer(this.currentUser) == 'Timer expired') {
        localStorage.removeItem(`${this.currentUser}timerDurationInSeconds`)
        localStorage.removeItem(`${this.currentUser}paymentcount`)
      }

      if (localStorage.getItem(`${this.currentUser}paymentcount`)) {
        let temp: any = localStorage.getItem(`${this.currentUser}paymentcount`)
        if(temp)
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
            }, 500)
          })
        }
      }
      this.loginData = localStorage.getItem('loginData')
      if(this.loginData)
      this.loginData = JSON.parse(this.loginData)
    }
  }


  ngOnInit(): void {
    alert("We are now proceeding to payment . Please make sure you have stable internet connection.")
    this.route.params.subscribe((params: any) => {
      this.subscriptionId = +params.id
    })

    this.route.queryParamMap.subscribe((e: any) => {
      this.routeData = e.params
      this.transactionDetail.amountPaid = `${this.routeData.amount}/${this.toTitleCase(this.routeData?.subscription_type)}`
      this.transactionDetail.expiryDate = this.calculateNewDate(this.transactionDetail.purchaseDate, this.routeData.subscription_type)
    })
    this.renderPaypal()
  }

  renderPaypal() {
    window.paypal.Buttons({

      createOrder: (data: any, actions: any) => {
        // this.loadingService.showLoading()
        console.log('aaaa');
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
          console.log('bbbb');
          this.paymentDetails = data;
          await this.updateSession()
          console.log('zzz');
          const fetchedDetails = await actions.order.get();
          await this.updateSession()
          console.log('xxx');
          this.fetchedDetails = fetchedDetails;
          const captureDetails = await actions.order.capture();
          await this.updateSession()
          console.log('yyy');
          this.capturedDetails = captureDetails;
          this.loadingService.hideLoading();
          this.generateToken();
        } catch (err) {
          console.log('www');
          this.loadingService.hideLoading();
          this.handlePaymentError(this.paymentDetails)
        }
      },
      onError: (err: any) => {
        console.log('ppp');
        this.loadingService.hideLoading();
      }
    }).render(this.paymentRef.nativeElement);
  }

  handlePaymentError(paymentDetails: any) {
    this.transactionDetail.transactionNumber = paymentDetails.orderID
    this.transactionDetail.paymentMode = this.paymentDetails.paymentSource.toUpperCase()
    this.loadingService.showLoading()
    console.log('cccc');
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
    console.log('dddd');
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
    console.log('eeee');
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
    console.log('ffff');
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
        userID: this.loginData?.userID,
        companyID: this.loginData?.companyID.toString(),
        transactionID: this.paymentDetails?.orderID,
        paymentStatus: this.capturedDetails?.status,
        transactionFee: this.fetchedOrderDetails?.purchase_units[0]?.payments?.captures[0]?.seller_receivable_breakdown?.paypal_fee.value,
        subscriptionStatus: 'active',
        subscriptionExpiryDate: this.transactionDetail.expiryDate,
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
    console.log('ggg');
    ;

    this.paypalService.createPaymentIntent(payload).subscribe({
      next: (data: any) => {
        let temp: any = localStorage.getItem('loginData')
        if(temp)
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


  downloadAsPDF() {
    if (typeof document !== 'undefined') {
    const content = this.contentToConvert.nativeElement.innerHTML;
    // Create a hidden iframe
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    // Set iframe content if contentDocument is available
    // if (iframe.contentDocument) {
    //   iframe.contentDocument.body.innerHTML = content;
    //   // Generate PDF from iframe content
    //   html2pdf().from(iframe.contentDocument.body).save('document.pdf');
    // } else {
    //   console.error('Failed to create PDF. iframe.contentDocument is null.');
    // }
    // Remove the iframe
    document.body.removeChild(iframe);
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


}
