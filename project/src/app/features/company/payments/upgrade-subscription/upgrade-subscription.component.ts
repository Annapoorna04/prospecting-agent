import { Component } from '@angular/core';

@Component({
  selector: 'hb-upgrade-subscription',
  templateUrl: './upgrade-subscription.component.html',
  styleUrls: ['./upgrade-subscription.component.scss']
})
export class UpgradeSubscriptionComponent {
  items = [
    {label:'Payments',  routerLink: '/company/payments',icon: 'pi pi-money-bill'},
    {label:'Upgrade Subscription'}
];
}
