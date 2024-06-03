import { Component } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { PaginatorState } from 'primeng/paginator';
import { PaymentService } from '../services/payment.service';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'hb-payment',
    templateUrl: './payment.component.html',
    styleUrl: './payment.component.scss',
   
})
export class PaymentComponent {
  visible: boolean = false;
  searchForm: FormGroup = new FormGroup({})
roleList: any = [{
  name: 'test',
  value: 'test'
}];
product: any =[{
  date: 'Nov 1-16,2022',
  description:'basic',
  amount :'50000',
  
  

}];
showDialog() {
  this.visible = true;
}

  users: any[] =[{
    planName: 'Basic',
    status: 'Active',
    amount: '$100',
    totalCredit:'100',
    usedCredits:'50',
    balanceCredits:'50',
    purchaseDate:'01-11-2021',
    modeOfPayment:'Paypal',
    actions:'Buy Again'

  }];
  paymentData: any
  
  getCompanyUsers(){

  }

  // loadingService: any;

  constructor ( public paymentService :PaymentService,){
  //  this.loadingService.showLoading();
   this.paymentService.getDataForPayment().subscribe((response:any)=>{
      
      this.paymentData= response.data;
      
   })

  }

  }

