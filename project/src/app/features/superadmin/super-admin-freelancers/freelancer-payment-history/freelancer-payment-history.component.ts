import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup } from '@angular/forms';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { AvailabilityService } from '../../../../shared/components/weekly-hours/weekly-hour.service';
import { debounceTime, Subject, Subscription } from 'rxjs';
import { MessageService } from 'primeng/api';
import { PaymentService } from '../../../company/services/payment.service';
import { UserService } from '../../../../shared/services/user.service';

export interface IFilterPayload {
  searchParameter: string,
  userID: number,
  startDate: Date | null,
  endDate: Date | null,
  pageOffSet: number,
  pageSize: number
}

@Component({
  selector: 'hb-freelancer-payment-history',
  templateUrl: './freelancer-payment-history.component.html',
  styleUrl: './freelancer-payment-history.component.scss'
})

export class FreelancerPaymentHistoryComponent {

  currentPlanDetails = {
    currentPlan: "Starter Hub",
    userPointsInPercentage: 0, // Percentage of used points out of total
    usedPoints: 0, // Points that have been used
    remainingPoints: 0, // Points remaining
  };

  private readonly searchSubject = new Subject<string>();
  private searchSubscription!: Subscription;

  activeIndex: number = 0;
  interviewDetails: any[] = [];
  paymentDetails: any[] = [];
  searchForm!: FormGroup;
  filterPayloadForInterview!: IFilterPayload;
  filterPayloadForPayment!: IFilterPayload;
  totalRecords: number = 0;
  totalPaymentRecords: number = 0;
  rowPerpage: number = 10;
  searchStr: string = '';
  searchStrPayment: string = '';
  showAmtPopup: boolean= false;
  bankDetails: any;
  selectedBank: any;
  amount: number = 0;
  userEmail: string = '';
  payoutRemarks: string = '';

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private toastService: MessageService,
    private paymentService: PaymentService,
    private activatedRoute: ActivatedRoute,
    private loadingService: LoadingSpinnerService,
    private availabilityService: AvailabilityService,
    private superAdminService: SuperAdminServiceService
  ) {
    this.initializeSearch();
  }

  buildPayloadForInterview() {
    this.filterPayloadForInterview = {
      searchParameter: '',
      userID: Number(this.activatedRoute.snapshot.queryParams['userID']),
      startDate: null,
      endDate: null,
      pageOffSet: 1,
      pageSize: 10
    }
  }

  buildPayloadForPayment() {
    this.filterPayloadForPayment = {
      searchParameter: '',
      userID: Number(this.activatedRoute.snapshot.queryParams['userID']),
      startDate: null,
      endDate: null,
      pageOffSet: 1,
      pageSize: 10
    }
  }

  ngOnInit() {
    this.userEmail = this.activatedRoute.snapshot.queryParams['email']
    this.buildPayloadForInterview();
    this.buildPayloadForPayment();
    this.getInterviewDetails();
    this.getPaymentDetails();
  }

  getInterviewDetails() {
    this.loadingService.showLoading();
    this.superAdminService.getfreelancerinterviewsuperadmin(this.filterPayloadForInterview).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.interviewDetails = res.data.interviews;
          this.totalRecords = res.data.totalCount;
          this.interviewDetails.forEach((data: any) => {
            let utcTime = this.availabilityService.convertToUtc({ date: data?.interviewDate, time: data?.startTime })
            data.localTime = utcTime.time
          })
        } else {
          this.loadingService.hideLoading()
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading()

      }
    })
  }

  getPaymentDetails() {
    this.loadingService.showLoading();
    this.superAdminService.getfreelancerpaymenthistoryforsuperadmin(this.filterPayloadForPayment).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.paymentDetails = res.data.paymentHistory;
          this.totalPaymentRecords = res.data.totalRecord;
          this.currentPlanDetails.usedPoints = res.data.totalWithdrawl;
          this.currentPlanDetails.remainingPoints = res.data.avilableBalance;
          this.currentPlanDetails.userPointsInPercentage = (this.currentPlanDetails.usedPoints / (this.currentPlanDetails.usedPoints + this.currentPlanDetails.remainingPoints)) * 100;
          this.paymentDetails.forEach((data: any) => {
            let utcTime = this.availabilityService.convertToUtc({ date: data?.interviewDate, time: data?.startTime })
            data.localTime = utcTime.time
          })
        } else {
          this.loadingService.hideLoading()
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading()

      }
    })
  }

  pageChange(event: any) {
    console.log(event)
    this.filterPayloadForInterview.pageOffSet = event.page + 1;
    this.filterPayloadForInterview.pageSize = event.rows;
    this.getInterviewDetails()
  }

  getCurrentPageInterview(): number {
    return this.filterPayloadForInterview.pageOffSet || 1;
  }

  getTotalPagesInterview(): number {
    return Math.ceil(this.totalRecords / this.filterPayloadForInterview.pageSize);
  }

  onCustomPageChangeInterview(page: number) {
    this.filterPayloadForInterview.pageOffSet = page;
    this.getInterviewDetails();
  }

  getCurrentPagePayment(): number {
    return this.filterPayloadForPayment.pageOffSet || 1;
  }

  getTotalPagesPayment(): number {
    return Math.ceil(this.totalPaymentRecords / this.filterPayloadForPayment.pageSize);
  }

  onCustomPageChangePayment(page: number) {
    this.filterPayloadForPayment.pageOffSet = page;
    this.getPaymentDetails();
  }

  getInterviewStatusClass(status: string): string {
    if (!status) return 'status-pending';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('completed') || statusLower.includes('selected')) {
      return 'status-completed';
    } else if (statusLower.includes('scheduled')) {
      return 'status-scheduled';
    } else if (statusLower.includes('pending') || statusLower.includes('remaining')) {
      return 'status-pending';
    } else if (statusLower.includes('cancelled')) {
      return 'status-cancelled';
    } else if (statusLower.includes('rejected') || statusLower.includes('notshortlisted')) {
      return 'status-failed';
    }
    return 'status-pending';
  }

  getPaymentStatusClass(status: string): string {
    if (!status) return 'status-pending';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('success') || statusLower.includes('completed')) {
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

  formatPaymentStatus(status: string): string {
    if (!status) return 'N/A';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  }

  onBack() {
    window.history.back();
  }

  getStatusDisplayName(statusName: any): string {
    switch (statusName) {
      case 'Shortlisted':
        return 'Shortlisted';
      case 'NotShortlisted':
        return 'Not Shortlisted';
      case 'CancelledByCandidate':
        return 'Cancelled By Candidate';
      case 'CancelledByInterviewer':
        return 'Cancelled By Interviewer';
      case 'CancelledByCompany':
        return 'Cancelled By Company';
      case 'InterviewScheduled':
        return 'Interview Scheduled';
      case 'SpecialInterviewScheduled':
        return 'Special Interview Scheduled';
      case 'InterviewCompleted':
        return 'Interview Completed';
      case 'FeedbackRemaining':
        return 'Feedback Remaining';
      case 'Pending':
        return 'Pending';
      case 'EmailSent':
        return 'Email Sent';
      case 'Selected':
        return 'Selected';
      case 'Rejected':
        return 'Rejected';
      case 'OnHold':
        return 'On Hold';
      default:
        return statusName;
    }
  }

  onSearch(event: any) {
    this.searchSubject.next(event);
  }

  private initializeSearch(): void {
    this.searchSubject
      .pipe(debounceTime(500))
      .subscribe((searchParameter: string) => {
        if (this.activeIndex == 0) {
          this.filterPayloadForInterview.searchParameter = searchParameter;
          this.getInterviewDetails();
        } else {
          this.filterPayloadForPayment.searchParameter = searchParameter;
          this.getPaymentDetails();
        }
      });
  }

  payNow() {
    this.loadingService.showLoading();
    this.paymentService.checkstripeaccountexists(this.filterPayloadForInterview.userID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        if(res.data.status === 'NotCreated' || res.data.status === 'InComplete') {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: "The user's stripe account has not been created!",
            life: 5000
          });
          return;
        } else if(res.data.status === 'Completed'){
          this.bankDetails = res.data;
          this.selectedBank = this.bankDetails.bankDetails.data[0]
          this.showAmtPopup = true;
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    })
  }

  onAmtChange(){
    if(this.amount > this.currentPlanDetails.remainingPoints){
      setTimeout(() => {
        this.amount = 0;
      })
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Entered amount should be less or equal to the available balance.',
        life: 5000
      });
    }
  }

  cancelCollect(){
    this.amount = 0;
    this.payoutRemarks = '';
    this.showAmtPopup = false;
  }

  payout(){
    
    if(this.amount < 1){
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please enter amount to proceed.',
        life: 5000
      });
    } 
    if((Number(this.amount) - 1) < 1){
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Total receivable amount should be more than 0.',
        life: 5000
      });
      return
    } 
    this.loadingService.showLoading();
    let payload = {
      amount: this.amount,
      currency: 'usd',
      userID: this.filterPayloadForPayment.userID,
      createdBy: this.userEmail,
      remarks: this.payoutRemarks
    }
    this.paymentService.payout(payload).subscribe({
      next: (res: any) => {
        this.showAmtPopup = false;
        this.amount = 0;
        this.payoutRemarks = '';
        this.loadingService.hideLoading();
        this.ngOnInit();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: res.message,
          life: 5000
        });
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    })
  }

}
