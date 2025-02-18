import { NgModule } from "@angular/core";
import { StripePaymentComponent } from "./stripe-payment/stripe-payment.component";
import { StripeRoutingModule } from "./stripe.routing";



@NgModule({
    declarations: [
        StripePaymentComponent
    ],
    imports: [
        StripeRoutingModule
    ]
})
export class StripeModule { }  