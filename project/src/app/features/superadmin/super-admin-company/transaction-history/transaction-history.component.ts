import { Component, Input } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { response } from 'express';
import { MessageService } from 'primeng/api';
import { debounceTime } from 'rxjs';
import { AvailabilityService } from '../../../../shared/components/weekly-hours/weekly-hour.service';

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
  currentPlanDetails :any;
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
  companyName : any;
  first: number = 0;
  rows: number = 10;
  paymentHistory: any;
  currentPlan:any
  currentPlanExpiryDate: string = '';
  remainingDays: number = 0;
  totalCount: number = 0; 
  obs: any;

  // paymentHistoryPayload!: paymentHistoryPayload;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private superAdminServiceService: SuperAdminServiceService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private activatedRoute: ActivatedRoute,
    private availabilityService: AvailabilityService,
    

  ) {

  }
  ngOnInit(): void {
    
    // this.fetchPaymentHistoryData(this.companyId);
    
    // this.buildFilterPayload();
    this.searchForm = this.fb.group({
      searchParameter: ['']
    });
    this.activatedRoute.queryParams.subscribe((params) => {
      console.log('params', params);
      this.companyID = +params['companyID'];
      this.companyName = params['companyName']
      if (this.companyID) {
        this.buildFilterPayload(this.companyID);
        this.fetchPaymentHistoryData();
      } else {
        console.error('Company ID is missing in query parameters.');
      }
      if (!this.companyName) {
        console.warn('Company Name is missing in query parameters.');
      }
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
    this.currentPlanDetails = {
      totalPoints: 0,
      remainingPoints: 0,
      userPointsInPercentage: 0
  };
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
        this.totalCount = response.data.totalCount
        this.currentPlanExpiryDate = response.data.currentPlanExpiryDate
        this.currentPlanDetails = {
          totalPoints: response.data.totalPoints ?? 0, 
          remainingPoints: response.data.remainingPoints ?? 0,
          userPointsInPercentage: 0
        };
        if (this.currentPlanDetails.totalPoints > 0) {
          let usedPoints = this.currentPlanDetails.totalPoints - this.currentPlanDetails.remainingPoints;
          this.currentPlanDetails.userPointsInPercentage = 
            this.currentPlanDetails.totalPoints > 0 
            ? (usedPoints / this.currentPlanDetails.totalPoints) * 100 
            : 0;
        }
        this.calculateRemainingDays()
        this.transactions = this.transactions.map((data: any) => {
          if (data?.transactionTime
            && data?.time) {
            let utcTime = this.availabilityService.convertToUtc({ 
              date: data.transactionTime, 
              time: data.time 
            });
            return { ...data, localTime: utcTime.time }; 
          }
          return data;
        });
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
    let cleanedTime = timeString.replace(/\s+/g, ' ').trim();
    return cleanedTime; 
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

  onPageChange(event: any) {
    this.first = event.first;
    this.rows = event.rows;
   this.paymentHistoryPayload.pageNumber = event.page + 1;
   this.fetchPaymentHistoryData();
  }
  
  onBack() {
    window.history.back();
  }
}