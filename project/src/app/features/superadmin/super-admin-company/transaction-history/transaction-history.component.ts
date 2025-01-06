import { Component, Input } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { response } from 'express';
import { MessageService } from 'primeng/api';

interface PageEvent {
  first: number;
  rows: number;
  page: number;
  pageCount: number;
}
export interface paymentHistoryPayload {
  companyId: string | number;
  pageOffset: number | string;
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
    usedPoints: 450, // Points that have been used
    remainingPoints: 2000, // Points remaining
  };
  transactions: any;
  paymentHistoryPayload: paymentHistoryPayload = {
    companyId: 0,
    pageOffset: 0,
    pageSize: 10,
  };
  searchForm!: FormGroup;// Array to hold transaction data
  allStatuses = ['Pending', 'Completed', 'Failed', 'Cancelled']; // Replace with your actual status data
  rowPerpage = 10;
  totalRecord = 0;
  first: number = 0;
  rows: number = 10;
  paymentHistory: any;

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
  }

  buildFilterPayload(companyID: number) {
    const today = new Date()
    this.paymentHistoryPayload = {
      companyId: companyID,
      pageOffset: 1,
      pageSize: 10,
    }
  }

  fetchPaymentHistoryData() {
    this.loadingService.showLoading();
    this.superAdminServiceService.getPaymentHistoryData(this.paymentHistoryPayload).subscribe({
      next: (response) => {
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: 'Payment History Data Fetched Successfully',
        });
        this.transactions = response.data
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
  onPageChange(event: PageEvent) {
    this.first = event.first;
    this.rows = event.rows;
  }
  onBack() {
    window.history.back();
  }
}