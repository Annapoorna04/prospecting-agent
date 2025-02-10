import { Component, Input } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { response } from 'express';
import { MessageService } from 'primeng/api';
import { debounceTime } from 'rxjs';

interface PageEvent {
  first: number;
  rows: number;
  page: number;
  pageCount: number;
}
export interface paymentHistoryPayload {
  searchParameter: string,
  companyId: string | number;
  pageNumber: number | string;
  pageSize: number | string;
}
@Component({
  selector: 'hb-transaction-history',
  templateUrl: './transaction-history.component.html',
  styleUrl: './transaction-history.component.scss'
})
export class TransactionHistoryComponent {
  companyID?: number;
  currentPlanDetails = {
    currentPlan: "Starter Hub",
    userPointsInPercentage: 18, // Percentage of used points out of total
    totalPoints: 450, // Points that have been used
    remainingPoints: 2000, // Points remaining
  };
  transactions: any;
  paymentHistoryPayload: paymentHistoryPayload = {
    searchParameter: '',
    companyId: 0,
    pageNumber: 0,
    pageSize: 10,
  };
  searchForm!: FormGroup;// Array to hold transaction data
  allStatuses = ['Pending', 'Completed', 'Failed', 'Cancelled']; // Replace with your actual status data
  rowPerpage = 10;
  totalRecord = 0;
  first: number = 0;
  rows: number = 10;
  paymentHistory: any;
  currentPlan:any
  currentPlanExpiryDate: string = '';
  remainingDays: number = 0;
  obs: any;

  // paymentHistoryPayload!: paymentHistoryPayload;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private superAdminServiceService: SuperAdminServiceService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private activatedRoute: ActivatedRoute,
    

  ) {

  }
  ngOnInit(): void {
    // this.fetchPaymentHistoryData(this.companyId);
    this.searchForm = this.fb.group({
      searchParameter: ['']
    });
    this.activatedRoute.queryParams.subscribe((params) => {
      console.log('params', params);
      this.companyID = +params['companyID'];
      if (this.companyID) {
        this.buildFilterPayload(this.companyID);
        this.fetchPaymentHistoryData();
      } else {
        console.error('Company ID is missing in query parameters.');
      }
      // this.buildFilterPayload();
    });
    this.obs = this.searchForm.controls['searchParameter'].valueChanges
              .pipe(debounceTime(500))
              .subscribe((data: any) => {
                this.fetchPaymentHistoryData()
              });
  }

  buildFilterPayload(companyID: number) {
    const today = new Date()
    this.paymentHistoryPayload = {
      searchParameter: '',
      companyId: companyID,
      pageNumber: 1,
      pageSize: 10,
    }
  }

  fetchPaymentHistoryData() {
    this.loadingService.showLoading();
    let searchParameter = this.searchForm.controls['searchParameter'].value;

    this.paymentHistoryPayload.searchParameter = searchParameter
      ? searchParameter.toLowerCase()
      : null;
    this.superAdminServiceService.getPaymentHistoryData(this.paymentHistoryPayload).subscribe({
      next: (response) => {
        // this.toastService.add({
        //   summary: 'Success',
        //   severity: 'success',
        //   detail: 'Payment History Data Fetched Successfully',
        // });
        this.transactions = response.data.transactionDatas
        this.currentPlan = response.data.currentPlan
        this.currentPlanExpiryDate = response.data.currentPlanExpiryDate
        this.currentPlanDetails.userPointsInPercentage = (this.currentPlanDetails.totalPoints / (this.currentPlanDetails.totalPoints - this.currentPlanDetails.remainingPoints)) * 100;
        this.calculateRemainingDays()
        this.loadingService.hideLoading();

      },
      error: (error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to fetch Payment History Data',
        });
        this.loadingService.hideLoading();
      },
    });
  }
  formatTransactionTime(timeString: string): string {
    if (!timeString) return 'Invalid Time';
  
    // Remove extra spaces and ensure format consistency
    let cleanedTime = timeString.replace(/\s+/g, ' ').trim();
  
    return cleanedTime; // Returns cleaned-up time string (e.g., "11:00 AM")
  }
  calculateRemainingDays() {
    if (this.currentPlanExpiryDate) {
      const expiryDate = new Date(this.currentPlanExpiryDate);
      const currentDate = new Date();
      const diffTime = expiryDate.getTime() - currentDate.getTime();
      this.remainingDays = Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 0);
    }
    console.log("check",this.currentPlanExpiryDate)
  }
  onPageChange(event: PageEvent) {
    this.first = event.first;
    this.rows = event.rows;
  }
  onBack() {
    window.history.back();
  }
}