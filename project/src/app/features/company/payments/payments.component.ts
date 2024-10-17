import { Component } from '@angular/core';

@Component({
  selector: 'hb-payments',
  templateUrl: './payments.component.html',
  styleUrls: ['./payments.component.scss']
})
export class PaymentsComponent {
  payment: any[] = [
    { name: 'Basic', AmountPaid: '10,000', AvailableCredits: '75', UsedCredits: '40', PurchaseDate: '20-03-20232', ExpiryDate: '20-03-2023' },
    { name: 'Premium', AmountPaid: '10,000', AvailableCredits: '75', UsedCredits: '50', PurchaseDate: '20-03-2022', ExpiryDate: '20-03-2023' }
  ];
}
