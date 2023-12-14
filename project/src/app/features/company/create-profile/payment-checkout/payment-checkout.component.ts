import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../../../environments/environment';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-payment-checkout',
  templateUrl: './payment-checkout.component.html',
  styleUrl: './payment-checkout.component.scss'
})
export class PaymentCheckoutComponent implements OnInit {

  visible = false

  transactionDetail = {
    transactionDate: new Date(),
    transactionNumber: '142hbxgs71n0bdh6',
    paymentStatus: 'paid',
    amountPaid: '20',
    paymentMode: 'credit card',
    purchaseDate: new Date(),
    expiryDate: new Date()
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

  paymentForm: FormGroup = new FormGroup({})
  routeData: any
  constructor(private fb: FormBuilder, private route: ActivatedRoute, private router: Router) {
    this.paymentForm = this.fb.group({
      cardNumber: [null, [Validators.required,Validators.pattern('^4[0-9]{12}(?:[0-9]{3})?$')]],
      expirationDate: [null, Validators.required],
      cvv: [null, [Validators.required, Validators.pattern('^[0-9]{3,4}$')]],
      cardHolderName: [null, Validators.required],
      country: [null, Validators.required],
      state: [null, Validators.required],
      streetAddress: [null, Validators.required],
      pincode: [null, Validators.required],
    })
  }


  ngOnInit(): void {
    this.route.queryParamMap.subscribe((e: any) => {
      this.routeData = e.params
      this.transactionDetail.amountPaid = `${this.routeData.amount}/${this.toTitleCase(this.routeData?.subscription_type)}`
      this.transactionDetail.expiryDate = this.calculateNewDate(this.transactionDetail.purchaseDate, this.routeData.subscription_type)
    })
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

  submitPayment() {
    this.router.navigate(["/company/dashboard"])
    this.paymentForm.markAllAsTouched()
    if (this.paymentForm.invalid) return
    this.visible = true
  }


  onBackClick() {
    window.history.back()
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



}
