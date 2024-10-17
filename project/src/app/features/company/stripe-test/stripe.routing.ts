import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { StripePaymentComponent } from "./stripe-payment/stripe-payment.component";


const routes: Routes = [
    { path: '', component: StripePaymentComponent },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class StripeRoutingModule { }