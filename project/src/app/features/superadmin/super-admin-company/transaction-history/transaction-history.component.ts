import { Component, Input } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { response } from 'express';
import { MessageService } from 'primeng/api';
import { debounceTime } from 'rxjs';
import { AvailabilityService } from '../../../../shared/components/weekly-hours/weekly-hour.service';
import * as XLSX from 'xlsx';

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
                // Reset pagination when search changes
                this.paymentHistoryPayload.pageNumber = 1;
                this.first = 0;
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
    // Trim and set search parameter
    const trimmedSearch = searchParameter ? searchParameter.trim() : '';
    this.paymentHistoryPayload.searchParameter = trimmedSearch
      ? trimmedSearch.toLowerCase()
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
          life: 5000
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
  
  getCurrentPage(): number {
    const pageNumber = this.paymentHistoryPayload.pageNumber;
    return typeof pageNumber === 'number' ? pageNumber : (typeof pageNumber === 'string' ? parseInt(pageNumber, 10) : 1);
  }

  getTotalPages(): number {
    return Math.ceil(this.totalCount / (this.paymentHistoryPayload.pageSize as number));
  }

  onCustomPageChange(page: number) {
    this.paymentHistoryPayload.pageNumber = page;
    this.first = (page - 1) * (this.paymentHistoryPayload.pageSize as number);
    this.fetchPaymentHistoryData();
  }
  
  getStatusClass(status: string): string {
    if (!status) return 'status-pending';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('success') || statusLower.includes('completed') || statusLower === 'sucess') {
      return 'status-success';
    } else if (statusLower.includes('pending')) {
      return 'status-pending';
    } else if (statusLower.includes('failed') || statusLower.includes('fail')) {
      return 'status-failed';
    } else if (statusLower.includes('cancel')) {
      return 'status-cancelled';
    }
    return 'status-pending';
  }
  
  formatStatus(status: string): string {
    if (!status) return 'N/A';
    // Fix common typos
    if (status.toLowerCase() === 'sucess') {
      return 'Success';
    }
    // Capitalize first letter
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  }
  
  onBack() {
    window.history.back();
  }

  exportExcel() {
    if (!this.transactions || this.transactions.length === 0) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Export Excel',
        detail: 'No data available to export',
        life: 5000
      });
      return;
    }

    this.loadingService.showLoading();
    
    // Create export payload to fetch all records
    const exportPayload: paymentHistoryPayload = {
      searchParameter: this.paymentHistoryPayload.searchParameter || '',
      companyId: this.paymentHistoryPayload.companyId,
      pageNumber: 1,
      pageSize: 10000 // Large page size to get all records
    };

    this.superAdminServiceService.getPaymentHistoryData(exportPayload).subscribe({
      next: (response) => {
        try {
          const allTransactions = response.data.transactionDatas || [];
          
          if (allTransactions.length === 0) {
            this.toastService.add({
              severity: 'warn',
              summary: 'Export Excel',
              detail: 'No data available to export',
              life: 5000
            });
            this.loadingService.hideLoading();
            return;
          }

          // Format data for Excel
          const excelData = allTransactions.map((transaction: any, index: number) => {
            // Format time if available
            let formattedTime = 'N/A';
            if (transaction.localTime || transaction.time) {
              if (transaction.localTime) {
                formattedTime = this.formatTransactionTime(transaction.localTime);
              } else if (transaction.transactionTime && transaction.time) {
                const utcTime = this.availabilityService.convertToUtc({ 
                  date: transaction.transactionTime, 
                  time: transaction.time 
                });
                formattedTime = this.formatTransactionTime(utcTime.time);
              } else {
                formattedTime = transaction.time || 'N/A';
              }
            }

            // Format dates
            const planStartDate = transaction.planStartDate 
              ? new Date(transaction.planStartDate).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'short', 
                  day: 'numeric' 
                })
              : 'N/A';
            
            const planEndDate = transaction.planEndDate 
              ? new Date(transaction.planEndDate).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'short', 
                  day: 'numeric' 
                })
              : 'N/A';

            // Format status
            let status = transaction.paymentStatus || 'N/A';
            if (status.toLowerCase() === 'sucess') {
              status = 'Success';
            } else {
              status = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
            }

            return {
              'SN': index + 1,
              'Plan Name': transaction.planName || 'N/A',
              'Activity': transaction.activity || 'N/A',
              'Time': formattedTime,
              'Plan Start Date': planStartDate,
              'Plan End Date': planEndDate,
              'Amount ($)': transaction.amount || 0,
              'Transaction ID': transaction.transactionID || 'N/A',
              'Created By': transaction.createdBy || 'N/A',
              'Status': status
            };
          });

          // Create workbook and worksheet
          const worksheet = XLSX.utils.json_to_sheet(excelData);
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, 'Transaction History');

          // Generate filename with company name and current date
          const currentDate = new Date().toISOString().split('T')[0];
          const filename = `Transaction_History_${this.companyName || 'Company'}_${currentDate}.xlsx`;

          // Write and download file
          XLSX.writeFile(workbook, filename);

          this.toastService.add({
            severity: 'success',
            summary: 'Export Excel',
            detail: 'Transaction history exported successfully',
            life: 5000
          });

          this.loadingService.hideLoading();
        } catch (error) {
          console.error('Error exporting Excel:', error);
          this.toastService.add({
            severity: 'error',
            summary: 'Export Excel',
            detail: 'Failed to export transaction history',
            life: 5000
          });
          this.loadingService.hideLoading();
        }
      },
      error: (error) => {
        console.error('Error fetching data for export:', error);
        this.toastService.add({
          severity: 'error',
          summary: 'Export Excel',
          detail: 'Failed to fetch transaction data for export',
          life: 5000
        });
        this.loadingService.hideLoading();
      }
    });
  }
}