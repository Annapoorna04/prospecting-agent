import { Component } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';

interface PageEvent {
  first: number;
  rows: number;
  page: number;
  pageCount: number;
}
@Component({
  selector: 'hb-transaction-history',
  templateUrl: './transaction-history.component.html',
  styleUrl: './transaction-history.component.scss'
})
export class TransactionHistoryComponent {
  currentPlanDetails = {
    currentPlan: "Starter Hub",
    userPointsInPercentage: 18, // Percentage of used points out of total
    usedPoints: 450, // Points that have been used
    remainingPoints: 2000, // Points remaining
  };
  transactions = [
    {
        planName: 'Pay As You Go',
        activity: 'Background Check',
        time: '00:12:00 P.M.',
        planStartDate: '6-20-2024',
        planEndDate: '6-20-2024',
        amount: 400,
        transactionId: 'SR1234',
        createdBy: 'Sambhav Sharma',
        status: 'Success'
    },
    {
        planName: 'Starter Hub',
        activity: 'Top Up',
        time: '00:10:00 P.M.',
        planStartDate: '6-25-2024',
        planEndDate: '6-25-2024',
        amount: 400,
        transactionId: 'SR3456',
        createdBy: 'Dev Yadav',
        status: 'Failed'
    }
];
  searchForm!: FormGroup;// Array to hold transaction data
  allStatuses = ['Pending', 'Completed', 'Failed', 'Cancelled']; // Replace with your actual status data
  rowPerpage = 10;
  totalRecord = 0;
  first: number = 0;
  rows: number = 10;

  constructor(
    private router: Router,
    private fb: FormBuilder,

  ) {

  }
  getpaymentHistory() {

  }
  onPageChange(event: PageEvent) {
    this.first = event.first;
    this.rows = event.rows;
  }
  onBack(){
    window.history.back();
  }

}
