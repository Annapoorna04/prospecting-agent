import { Component } from '@angular/core';
import { environment } from '../../../../../environments/environment';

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

images = {
  credit: `${environment.imageSrc}/credit.png`,
  chat: `${environment.imageSrc}/chat.png`,
  bi: `${environment.imageSrc}/bi.png`,
  oi: `${environment.imageSrc}/oi.png`,
  oi2: `${environment.imageSrc}/oi-2.png`,
  pi: `${environment.imageSrc}/pi.png`,
  pi2: `${environment.imageSrc}/pi-2.png`,
}
}
