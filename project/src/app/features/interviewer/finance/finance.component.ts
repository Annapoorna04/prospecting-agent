import { AfterViewInit, Component, Inject, OnDestroy, PLATFORM_ID, QueryList, ViewChildren } from '@angular/core';
import { Subscription } from 'rxjs';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Location } from '@angular/common';
import { UserService } from '../../../shared/services/user.service';
import { InterviewerService } from '../interviewer.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PaymentService } from '../../company/services/payment.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { Calendar } from 'primeng/calendar';

@Component({
  selector: 'hb-finance',
  templateUrl: './finance.component.html',
  styleUrl: './finance.component.scss'
})
export class FinanceComponent implements AfterViewInit, OnDestroy {

  @ViewChildren(Calendar) calendars!: QueryList<Calendar>;
  private calendarsChangesSubscription?: Subscription;

  filterForm: FormGroup = new FormGroup({})

  selectDate: string = '';
  
  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
  ];

  loginData: any;
  showAmtPopup: boolean = false;
  amount: number = 0;
  avilableBalance: number = 0;
  interviewResponse: any[] = [];
  transactionDetails: any[] = [];
  totalInterviews: number = 0;
  bankDetails: any;
  selectedBank: any;
  activeIndex: number = 0;

  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]

  sortByList = [
    { name: 'Interview date asc', value: true },
    { name: 'Interview date desc', value: false },
  ]

  first: number = 1;
  rows: number = 10;
  totalRecords: number = 0;
  
  
  earningLogCurrentPage: number = 1;
  earningLogTotalPages: number = 1;
  withdrawalCurrentPage: number = 1;
  withdrawalTotalPages: number = 1;
  
  
  earningLogSearch: string = '';
  withdrawalSearch: string = '';
  
  
  earningLogStartDate: any = null;
  earningLogEndDate: any = null;
  withdrawalStartDate: any = null;
  withdrawalEndDate: any = null;
  
  
  earningLogDateRange: any = null;
  withdrawalDateRange: any = null;

  constructor(
    private fb: FormBuilder,
    private location: Location,
    private userService: UserService,
    private toastService: MessageService,
    private paymentService: PaymentService,
    private loadingService: LoadingSpinnerService,
    private interviewerService: InterviewerService,
    private confirmationService: ConfirmationService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private availabilityService: AvailabilityService,
  ){

  }

  ngOnInit(){
    this.loginData = this.userService.getLoginData();
    this.buildForm()
    
    
    this.fetchEarningLogData();
    this.fetchWithdrawalData();
  }

  buildForm() {
    this.filterForm = this.fb.group({
      pageOffSet: [1],
      pageSize: [10],
      startDate: [],
      endDate: [],
      interviewerUserID: [Number(this.loginData.user.userID)],
      searchParameter: [''],
      sortBy: []
    })
  }

  ngAfterViewInit(): void {
    this.enableMonthYearGridForCalendars();
    this.calendarsChangesSubscription = this.calendars.changes.subscribe(() =>
      this.enableMonthYearGridForCalendars()
    );
  }

  ngOnDestroy(): void {
    this.calendarsChangesSubscription?.unsubscribe();
  }

  private enableMonthYearGridForCalendars(): void {
    this.calendars?.forEach((calendar) => {
      if (calendar && !(calendar as any)._monthYearGridPatched) {
        (calendar as any).switchViewButtonDisabled = () => !!calendar.disabled;
        (calendar as any)._monthYearGridPatched = true;
      }
    });
  }

  changePageSize(){
    this.rows = this.filterForm.value.pageSize;
    this.fetchAllData();
  }

  fetchAllData() {
    this.loadingService.showLoading();
    let searchParameter = this.filterForm?.controls?.['searchParameter']?.value.trim();
    this.filterForm?.controls?.['searchParameter']?.setValue(searchParameter);
  
    this.interviewerService.getPlatformFee().subscribe({
      next: (feeRes: any) => {
        const platformFeePercent = feeRes.data;  
  
        this.interviewerService.getcompletedinterviews(this.filterForm.value).subscribe({
          next: (res: any) => {
            this.loadingService.hideLoading();
            this.avilableBalance = res.data.avilableBalance;
            this.interviewResponse = res.data.interviewResponse;
            this.totalInterviews = res.data.totalCount;
            
            
            this.earningLogTotalPages = Math.ceil(this.totalInterviews / this.rows);
  
            this.interviewResponse.forEach((x: any) => {
              const utcStartTime = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.startTime });
              const utcEndTime = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.endTime });
              x.localDate = utcStartTime?.date;
              x.localTime = utcStartTime?.time;
              x.startTime = utcStartTime?.time;
              x.endTime = utcEndTime?.time;
  
              const start = this.parseTimeToDate(x.startTime);
              const end = this.parseTimeToDate(x.endTime);
              let diff = (end.getTime() - start.getTime()) / (1000 * 60);
              if (diff < 0) diff += 24 * 60;
              x.interviewDuration = diff;
  
              x.interviewEarnings = +(x.rate * (x.interviewDuration / 60)).toFixed(2);
              x.platformFeeAmount = +(x.interviewEarnings * (platformFeePercent / 100)).toFixed(2);
              x.netEarnings = +(x.interviewEarnings - x.platformFeeAmount).toFixed(2);
              x.platformFeePercent = platformFeePercent;  
            });
          },
          error: (err: Error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
        });
  
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  parseTimeToDate(timeStr: string): Date {
    const [time, modifier] = timeStr.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
  
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
  
    return new Date(0, 0, 0, hours, minutes, 0);
  }
  

  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.fetchAllData()
  }

  onClearFilterClick() {
    this.selectDate = '';
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
  }

  onChangeDate() {
    this.selectDate = '';
  }

  onChangeSelectDate(event: any) {
    if (event.value === 'Last 7 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 7); 
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 30 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30); 
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 3 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3); 
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 6 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6); 
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 12 months') {
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1); 
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    }
  }

  collectPayment() {
    this.loadingService.showLoading()
    this.paymentService.checkstripeaccountexists(this.loginData.user.userID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        if(res.data.status === 'NotCreated') {
          this.createStripeAccount();
        } else if(res.data.status === 'InComplete') {
          this.getStripLink();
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
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  createStripeAccount() {
    this.confirmationService.confirm({
      message: 'You have not created stripe account yet. Do you want to create now?',
      accept: () => {
        this.loadingService.showLoading();
        let payload = {
          email: this.loginData.user.email,
          countryCode: this.loginData.countryShortCode,
          userID: this.loginData.user.userID,
          createdBy: this.loginData.user.email
        }
        this.paymentService.createstripeconnectaccount(payload).subscribe({
          next: (res: any) => {
            this.loadingService.hideLoading();
            if (isPlatformBrowser(this.platformId)) {
              window.location.href = res.data.url;
            }
          }, error: (err: any) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
        })
      },
      reject: () => { }
    });
  }

  getStripLink() {
    this.confirmationService.confirm({
      message: 'Your stripe account is not completed yet. Do you want to complete it now?',
      accept: () => {
        this.loadingService.showLoading();
        this.paymentService.getupdateonboardinglink(this.loginData.user.userID).subscribe({
          next: (res: any) => {
            this.loadingService.hideLoading();
            if (isPlatformBrowser(this.platformId)) {
              window.location.href = res.data.url;
            }
          }, error: (err: Error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
        })
      },
      reject: () => { }
    });
  }

  payout(){
    
    if(this.amount < 1){
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please enter amount to proceed.'
      });
    } 
    if((Number(this.amount) - 1) < 1){
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Total receivable amount should be more than 0.'
      });
      return
    } 
    this.loadingService.showLoading();
    let payload = {
      amount: this.amount,
      currency: 'usd',
      userID: this.loginData.user.userID,
      createdBy: this.loginData.user.email
    }
    this.paymentService.payout(payload).subscribe({
      next: (res: any) => {
        this.showAmtPopup = false;
        this.loadingService.hideLoading();
        this.activeIndex = 1;
        this.ngOnInit();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: res.message
        });
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  cancelCollect(){
    this.amount = 0;
    this.showAmtPopup = false;
  }

  onAmtChange(){
    if(this.amount > this.avilableBalance){
      setTimeout(() => {
        this.amount = 0;
      })
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Entered amount should be less or equal to the available balance.'
      });
    }
  }

  onPageChange(page: number){
    console.log('Page changed to:', page)
    if (this.activeIndex === 0) {
      
      if (page !== this.earningLogCurrentPage) {
        this.earningLogCurrentPage = page;
        this.filterForm.get('pageOffSet')?.setValue(page);
        this.fetchEarningLogData();
      }
    } else {
      
      if (page !== this.withdrawalCurrentPage) {
        this.withdrawalCurrentPage = page;
        this.fetchWithdrawalData();
      }
    }
  }

  goBack() {
    this.location.back();
  }

  
  formatDateForAPI(date: any): string | null {
    if (!date) return null;
    
    let dateObj: Date;
    
    
    if (date instanceof Date) {
      dateObj = date;
    } else if (typeof date === 'string') {
      
      dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) {
        return null;
      }
    } else {
      return null;
    }
    
    
    
    const utcDate = new Date(Date.UTC(
      dateObj.getFullYear(),
      dateObj.getMonth(),
      dateObj.getDate(),
      0, 0, 0, 0
    ));
    
    
    const year = utcDate.getUTCFullYear();
    const month = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(utcDate.getUTCDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  }

  
  fetchEarningLogData() {
    this.loadingService.showLoading();
    let searchParameter = this.earningLogSearch.trim();
    
    
    let formattedStartDate: string | null = null;
    let formattedEndDate: string | null = null;
    
    if (this.earningLogStartDate) {
      formattedStartDate = this.formatDateForAPI(this.earningLogStartDate);
    }
    
    if (this.earningLogEndDate) {
      formattedEndDate = this.formatDateForAPI(this.earningLogEndDate);
    }
    
    const formData = {
      ...this.filterForm.value,
      searchParameter: searchParameter,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
      pageOffSet: this.earningLogCurrentPage
    };

    this.interviewerService.getPlatformFee().subscribe({
      next: (feeRes: any) => {
        const platformFeePercent = feeRes.data;
        
        this.interviewerService.getcompletedinterviews(formData).subscribe({
          next: (res: any) => {
            this.loadingService.hideLoading();
            this.avilableBalance = res.data.avilableBalance;
            this.interviewResponse = res.data.interviewResponse;
            this.totalInterviews = res.data.totalCount;
            
            this.earningLogTotalPages = Math.ceil(this.totalInterviews / this.rows);
            
            this.interviewResponse.forEach((x: any) => {
              const utcStartTime = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.startTime });
              const utcEndTime = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.endTime });
              x.localDate = utcStartTime?.date;
              x.localTime = utcStartTime?.time;
              x.startTime = utcStartTime?.time;
              x.endTime = utcEndTime?.time;

              const start = this.parseTimeToDate(x.startTime);
              const end = this.parseTimeToDate(x.endTime);
              let diff = (end.getTime() - start.getTime()) / (1000 * 60);
              if (diff < 0) diff += 24 * 60;
              x.interviewDuration = diff;
              
              x.interviewEarnings = +(x.rate * (x.interviewDuration / 60)).toFixed(2);
              x.platformFeeAmount = +(x.interviewEarnings * (platformFeePercent / 100)).toFixed(2);
              x.netEarnings = +(x.interviewEarnings - x.platformFeeAmount).toFixed(2);
              x.platformFeePercent = platformFeePercent;
            });
          },
          error: (err: Error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
        });
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
      }
    });
  }

  fetchWithdrawalData() {
    this.loadingService.showLoading();
    
    
    let formattedStartDate: string | null = null;
    let formattedEndDate: string | null = null;
    
    if (this.withdrawalStartDate) {
      formattedStartDate = this.formatDateForAPI(this.withdrawalStartDate);
    }
    
    if (this.withdrawalEndDate) {
      formattedEndDate = this.formatDateForAPI(this.withdrawalEndDate);
    }
    
    
    
    this.paymentService.transactionhistory(this.loginData.user.userID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        let filteredData = res.data;
        
        
        if (formattedStartDate || formattedEndDate) {
          filteredData = this.filterTransactionsByDate(res.data, formattedStartDate, formattedEndDate);
        }
        
        
        if (this.withdrawalSearch.trim()) {
          filteredData = this.filterTransactionsBySearch(filteredData, this.withdrawalSearch.trim());
        }
        
        this.transactionDetails = filteredData;
        this.withdrawalTotalPages = Math.ceil(this.transactionDetails.length / this.rows);
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  
  onEarningLogSearch(searchValue: string) {
    this.earningLogSearch = searchValue;
    this.earningLogCurrentPage = 1;
    this.fetchEarningLogData();
  }

  onWithdrawalSearch(searchValue: string) {
    this.withdrawalSearch = searchValue;
    this.withdrawalCurrentPage = 1;
    this.fetchWithdrawalData();
  }

  
  onEarningLogDateChange() {
    this.earningLogCurrentPage = 1;
    this.fetchEarningLogData();
  }

  onWithdrawalDateChange() {
    this.withdrawalCurrentPage = 1;
    this.fetchWithdrawalData();
  }

  
  onEarningLogDateRangeChange(dateRange: any) {
    if (dateRange && Array.isArray(dateRange) && dateRange.length === 2) {
      this.earningLogStartDate = dateRange[0];
      this.earningLogEndDate = dateRange[1];
    } else {
      this.earningLogStartDate = null;
      this.earningLogEndDate = null;
    }
    this.earningLogCurrentPage = 1;
    this.fetchEarningLogData();
  }

  
  onWithdrawalDateRangeChange(dateRange: any) {
    if (dateRange && Array.isArray(dateRange) && dateRange.length === 2) {
      this.withdrawalStartDate = dateRange[0];
      this.withdrawalEndDate = dateRange[1];
    } else {
      this.withdrawalStartDate = null;
      this.withdrawalEndDate = null;
    }
    this.withdrawalCurrentPage = 1;
    this.fetchWithdrawalData();
  }

  
  filterTransactionsByDate(transactions: any[], startDate: string | null, endDate: string | null): any[] {
    if (!startDate && !endDate) return transactions;
    
    return transactions.filter(transaction => {
      const transactionDate = new Date(transaction.createdDate);
      const transactionDateStr = transactionDate.toISOString().split('T')[0];
      
      if (startDate && endDate) {
        return transactionDateStr >= startDate && transactionDateStr <= endDate;
      } else if (startDate) {
        return transactionDateStr >= startDate;
      } else if (endDate) {
        return transactionDateStr <= endDate;
      }
      
      return true;
    });
  }

  filterTransactionsBySearch(transactions: any[], searchTerm: string): any[] {
    if (!searchTerm.trim()) return transactions;
    
    return transactions.filter(transaction => {
      return transaction.transactionID?.toLowerCase().includes(searchTerm.toLowerCase()) ||
             transaction.amount?.toString().includes(searchTerm);
    });
  }
}
