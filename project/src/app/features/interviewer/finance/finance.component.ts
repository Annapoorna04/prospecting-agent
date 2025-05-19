import { Component, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { UserService } from '../../../shared/services/user.service';
import { InterviewerService } from '../interviewer.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PaymentService } from '../../company/services/payment.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { isPlatformBrowser } from '@angular/common';
import { Panel } from 'primeng/panel';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';

@Component({
  selector: 'hb-finance',
  templateUrl: './finance.component.html',
  styleUrl: './finance.component.scss'
})
export class FinanceComponent {

  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;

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

  constructor(
    private fb: FormBuilder,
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
    this.paymentService.transactionhistory(this.loginData.user.userID).subscribe({
      next: (res: any) => {
        this.transactionDetails = res.data;
      }, error: (err: Error) => {

      }
    })

    this.fetchAllData()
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
    this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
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
        const platformFeePercent = feeRes.data;  // API gives percentage
  
        this.interviewerService.getcompletedinterviews(this.filterForm.value).subscribe({
          next: (res: any) => {
            this.loadingService.hideLoading();
            this.avilableBalance = res.data.avilableBalance;
            this.interviewResponse = res.data.interviewResponse;
            this.totalInterviews = res.data.totalCount;
  
            this.interviewResponse.forEach((x: any) => {
              let utcStartTime = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.startTime });
              x.startTime = utcStartTime.time;
  
              let utcEndTime = this.availabilityService.convertToUtc({ date: x?.interviewDate, time: x?.endTime });
              x.endTime = utcEndTime.time;
  
              const start = this.parseTimeToDate(x.startTime);
              const end = this.parseTimeToDate(x.endTime);
              let diff = (end.getTime() - start.getTime()) / (1000 * 60);
              if (diff < 0) diff += 24 * 60;
              x.interviewDuration = diff;
  
              x.interviewEarnings = +(x.rate * (x.interviewDuration / 60)).toFixed(2);
              x.platformFeeAmount = +(x.interviewEarnings * (platformFeePercent / 100)).toFixed(2);
              x.netEarnings = +(x.interviewEarnings - x.platformFeeAmount).toFixed(2);
              x.platformFeePercent = platformFeePercent;  // store for tooltip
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
      minDate.setDate(minDate.getDate() - 7); // Set minDate to 7 days ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 30 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30); // Set minDate to 30 days ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 3 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3); // Set minDate to 3 months ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 6 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6); // Set minDate to 6 months ago
      this.filterForm.patchValue({ startDate: minDate, endDate: new Date() });
    } else if (event.value === 'Last 12 months') {
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1); // Set minDate to 1 year ago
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

  onPageChange(event: any){
    console.log(event)
    if ( event.page + 1 !== this.filterForm.value.pageOffSet || event.rows != this.filterForm.value.pageSize) {
      this.filterForm.get('pageOffSet')?.setValue(event.page + 1);
      this.filterForm.get('pageSize')?.setValue(event.rows);
      this.fetchAllData();
    }
  }
}
