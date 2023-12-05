import { Component } from '@angular/core';

@Component({
  selector: 'hb-invoice',
  templateUrl: './invoice.component.html',
  styleUrls: ['./invoice.component.scss']
})
export class InvoiceComponent {
  invoice: any[] = [
    { Date: '01-11-2022', Description: 'Basic', Amount: '10,000'},
    { Date: '15-11-2022', Description: 'Integrated GST', Amount: '75' }
  ];
  startdate: Date | undefined;
  items = [
    {label:'Payments',  routerLink: '/company/payments',icon: 'pi pi-money-bill'},
    {label:'Invoice'}
];
}
