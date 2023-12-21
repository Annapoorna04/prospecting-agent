
import { Component, ElementRef, OnInit, Renderer2, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../../../environments/environment';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import cardvalidator from 'card-validator'
import { ValidateCard } from '../../../../shared/validators/card.validator';
import { PaymentService } from '../../services/payment.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { throwError } from 'rxjs';

@Component({
  selector: 'hb-payment-checkout',
  templateUrl: './payment-checkout.component.html',
  styleUrl: './payment-checkout.component.scss'
})
export class PaymentCheckoutComponent implements OnInit {

  paymentDetails: any
  capturedDetails: any
  fetchedDetails: any
  paymentInitiated: boolean = true
  loginDetails: any
  orderId: any
  loginData: any = localStorage.getItem('loginData')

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

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private paypalService: PaymentService,
    private loadingService: LoadingSpinnerService,
    private render: Renderer2) {
    this.loginData = JSON.parse(this.loginData)
  }


  ngOnInit(): void {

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

        return actions.order.create({
          purchase_units: [{
            amount: {
              currency_code: this.routeData.currency,
              value: this.routeData.amount
            }
          }]
        });
      },
      onApprove: async (data: any, actions: any) => {
        try {
          this.loadingService.showLoading();
          this.paymentDetails = data;


          console.log(this.paymentDetails);
          await this.updateSession()

          const fetchedDetails = await actions.order.get();
          await this.updateSession()

          this.fetchedDetails = fetchedDetails;
          console.log(this.fetchedDetails);

          const captureDetails = await actions.order.capture();
          await this.updateSession()

          this.capturedDetails = captureDetails;
          console.log(this.capturedDetails);

          this.generateToken();
        } catch (err) {
          console.log('here catch');
          // this.loadingService.hideLoading();
          this.handlePaymentError(this.paymentDetails)
        }
      },
      onError: (err: any) => {
        this.loadingService.hideLoading();
        console.log('here error');
        console.error('An error occurred:', err);
      }
    }).render(this.paymentRef.nativeElement);
  }

  handlePaymentError(paymentDetails: any) {
    console.log(paymentDetails)
    this.transactionDetail.transactionNumber = paymentDetails.orderID
    this.transactionDetail.paymentMode = this.paymentDetails.paymentSource.toUpperCase()

    this.paypalService.generateAccessToken().subscribe(
      async (response: any) => {
        this.loginDetails = response
        this.paypalService.generateOrderDetails(this.paymentDetails.orderID, this.loginDetails.access_token).subscribe((orderData: any) => {
          console.log(orderData)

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
            transactionDate: new Date(orderData.create_time).toISOString()
          }
          this.updateSession(formObject)

          this.submitPayment(formObject)

        })
      },
      (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error:', error);
      }
    );

  }

  generateToken() {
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

    if (data) {
      sessionStorage.setItem('payment-transaction-detils', JSON.stringify(data))
    }
    else {
      sessionStorage.setItem('payment-transaction-detils', JSON.stringify({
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
        transactionDate: new Date(this.fetchedDetails.create_time).toISOString()
      }))
    }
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

    this.paypalService.createPaymentIntent(payload).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        let temp: any = localStorage.getItem('loginData')
        temp = JSON.parse(temp)
        let formObject = {...temp}
        formObject.subscriptionID = this.subscriptionId
        formObject.isSubscriptionExpired = false
        localStorage.setItem('loginData', JSON.stringify(formObject))
        console.log(temp)
        this.visible = true
        sessionStorage.removeItem('payment-transaction-detils')
      },
      error: (error: any) => {
        this.visible = true
        sessionStorage.setItem('errorPaymentApi', 'true')
        this.loadingService.hideLoading();
        console.error('Error:', error);
      }
    })
  }

  goTodashboard() {
    this.router.navigate(["/company/dashboard"])
  }

  onBackClick() {
    this.router.navigate(["/company/payment-plan"])
  }

  calculateNewDate(inputDate: Date, frequency: "monthly" | "yearly"): Date {
    const newDate = new Date(inputDate);
    if (frequency === "monthly") {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (frequency === "yearly") {
      newDate.setFullYear(newDate.getFullYear() + 1);
    } else {
      throw new Error("Invalid frequency. Use 'monthly' or 'yearly'.");
    }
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
}
