import { ActivatedRoute, Router } from '@angular/router';
import { Component, Inject, PLATFORM_ID, ViewChild, OnDestroy } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PaymentService } from '../services/payment.service';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { CommonService } from '../../../shared/services/common.service';
import { FormControl, Validators } from '@angular/forms';
import { CompanyService } from '../services/company.service';
import { saveAs } from 'file-saver';
import { Calendar } from 'primeng/calendar';

@Component({
  selector: 'hb-credit-point',
  templateUrl: './credit-point.component.html',
  styleUrl: './credit-point.component.scss'
})
export class CreditPointComponent implements OnDestroy {

  addCreditsPopup: boolean = false;
  viewPlanPopup: boolean = false;
  renewPopup: boolean = false;
  topupDropdown: any[] = [{
    label: 10,
    amount: 10,
    value: 1
  }, {
    label: 20,
    amount: 20,
    value: 2
  }, {
    label: 50,
    amount: 50,
    value: 3
  },{
    label: 100,
    amount: 100,
    value: 4
  }
  ]

  loginData: any;
  currentPlanDetails: any;
  plans: any
  allPlansData: any[] = []; // Store all data for client-side pagination
  currentPage: number = 1;
  totalPages: number = 1;
  pageSize: number = 10;
  topUpAmount: number = 0;
  topupQuantity: number = 1
  routeData: any;
  topUpDetails: any;
  providedServices: any;
  paymentDetails: any;
  selectedDateRange: Date[] = [];

  // Add properties for tab switching and filtered data
  activeTab: 'usage' | 'history' = 'usage';
  usageData: any[] = [];
  historyData: any[] = [];
  usageCurrentPage: number = 1;
  historyCurrentPage: number = 1;
  usageTotalPages: number = 1;
  historyTotalPages: number = 1;

  quickSelectOptions = [
    { label: 'Last 7 Days', value: 'last7' },
    { label: 'Last 15 Days', value: 'last15' },
    { label: 'Last 30 Days', value: 'last30' },
    { label: 'Custom Date', value: 'custom' }
  ];

  selectedQuickOption: string | null = null;
  @ViewChild('calendarRef') calendarRef!: Calendar;
  dateRange: [Date, Date] | null = null;
  showDateError = false;

  images = {
    credit: `/assets/app-images/credit.png`,
    chat: `/assets/app-images/chat.png`,
    bi: `/assets/app-images/bi.png`,
    oi: `/assets/app-images/oi.png`,
    oi2: `/assets/app-images/oi-2.png`,
    pi: `/assets/app-images/pi.png`,
    pi2: `/assets/app-images/pi-2.png`,
  }

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private commonService: CommonService,
    private paymentService: PaymentService,
    public companyService: CompanyService,
    private loadingService: LoadingSpinnerService,
    @Inject(DOCUMENT) private document: Document,
    @Inject(PLATFORM_ID) private platformId: Object,
    private confirmationService: ConfirmationService,
  ) {

  }

  ngOnInit() {
    this.loadingService.showLoading();
    this.loginData = this.userService.getLoginData();
    
    // Add window resize listener for responsive calendar positioning
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('resize', () => {
        this.adjustCalendarPosition();
      });
    }
    this.paymentService.GetCompanySubscriptionPlanDetails(this.loginData?.companyID).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.currentPlanDetails = res.data
          this.paymentService.gettopup(this.loginData.companyID, this.currentPlanDetails.companySubscriptionPlan.companySubscriptionPlanID).subscribe({
            next: (result: any) => {
              this.topUpDetails = result.data;
            }
          })
          this.currentPlanDetails.usedPoints = res.data.totalPoints - res.data.remainingPoints
          this.currentPlanDetails.userPointsInPercentage = (this.currentPlanDetails.usedPoints / res.data.totalPoints) * 100
          this.loadingService.hideLoading();
          this.commonService.creditPoints$.next(res.data.remainingPoints)
          this.route.queryParamMap.subscribe((e: any) => {
            this.routeData = e.params
            let transactionStatus = this.routeData.payment_status
            if (transactionStatus == 'success') {
              this.handleSuccess()
            } else if (transactionStatus == 'error') {
            }
          })

          this.paymentService.getprovidedservices(false).subscribe({
            next: (res: any) => {
              this.providedServices = res.data;
            }, error: (err: Error) => {

            }
          })
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        })
      }
    })

    this.route.queryParams.subscribe(params => {
      if (params['openAddCredits']) {
        this.openAddCredits();
      }
    });

    this.loadCreditPointLogs();
  }

  ngOnDestroy() {
    // Clean up event listeners
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('resize', () => {
        this.adjustCalendarPosition();
      });
    }
  }

  addCredits() {
    this.addCreditsPopup = true;
    this.topUpControl.patchValue(1)
  }

  changeSubscription() {
    this.viewPlanPopup = false;
    this.router.navigateByUrl('/company/change-subscription')
  }

  excelExport() {
    if (!this.selectedDateRange || !this.selectedDateRange[0] || !this.selectedDateRange[1]) {
      this.showDateError = true;
      return;
    }
    this.showDateError = false;
    const [startDate, endDate] = this.selectedDateRange;
    let dateToSend: string[];

    if (startDate && endDate) {
        const startString = this.convertToDateISOString(startDate);
        const endString = this.convertToDateISOString(endDate);
        dateToSend = [startString, endString];
    } else {
        const todayString = this.convertToDateISOString(new Date());
        dateToSend = [todayString, todayString];
    }

    this.loadingService.showLoading();
    this.companyService.exportBillingReportExcel(dateToSend).subscribe(
        (data: any) => {
            if (data) {
                saveAs(data, 'Company_Billing_Report.xlsx');
            }
            this.loadingService.hideLoading();
        },
        (error) => {
            console.error('Error exporting Company Billing Report:', error);
            this.loadingService.hideLoading();
            this.toastService.add({
                severity: 'error',
                detail: 'Error processing Company Billing Report export!',
                summary: 'Export Excel',
                life: 3000
            });
        }
    );
  }

  openAddCredits() {
    this.addCredits();
  }

  onDateRangeChange() {
    if (this.selectedDateRange && this.selectedDateRange[0] && this.selectedDateRange[1]) {
      this.showDateError = false;
      this.updateInputClass();
    } else {
      this.updateInputClass();
    }
  }

  private updateInputClass() {
    if (isPlatformBrowser(this.platformId)) {
      const inputElement = this.document.querySelector('.date-picker .p-inputtext') as HTMLElement;
      if (inputElement) {
        if (this.selectedDateRange && this.selectedDateRange[0] && this.selectedDateRange[1]) {
          inputElement.classList.add('has-value');
        } else {
          inputElement.classList.remove('has-value');
        }
      }
    }
  }



  onCalendarShow() {
    // Adjust calendar positioning after it's shown
    setTimeout(() => {
      this.adjustCalendarPosition();
    }, 100);
  }

  private adjustCalendarPosition() {
    if (isPlatformBrowser(this.platformId)) {
      const calendarElement = this.document.querySelector('.p-datepicker') as HTMLElement;
      const inputElement = this.document.querySelector('.date-picker .p-calendar') as HTMLElement;
      
      if (calendarElement && inputElement) {
        const calendarRect = calendarElement.getBoundingClientRect();
        const inputRect = inputElement.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        
        // Check if calendar would overflow to the right
        if (calendarRect.right > viewportWidth) {
          calendarElement.classList.add('p-datepicker-right-aligned');
          calendarElement.classList.remove('p-datepicker-left-aligned');
        }
        // Check if calendar would overflow to the left
        else if (calendarRect.left < 0) {
          calendarElement.classList.add('p-datepicker-left-aligned');
          calendarElement.classList.remove('p-datepicker-right-aligned');
        }
        // Center the calendar if it fits
        else {
          calendarElement.classList.remove('p-datepicker-right-aligned', 'p-datepicker-left-aligned');
        }
      }
    }
  }

  applyQuickSelect() {
    const today = new Date();
    let startDate: Date;
    const endDate = today;
  
    switch (this.selectedQuickOption) {
      case 'last7':
        startDate = new Date();
        startDate.setDate(today.getDate() - 6);
        this.selectedDateRange = [startDate, endDate];
        break;
      case 'last15':
        startDate = new Date();
        startDate.setDate(today.getDate() - 14);
        this.selectedDateRange = [startDate, endDate];
        break;
      case 'last30':
        startDate = new Date();
        startDate.setDate(today.getDate() - 29);
        this.selectedDateRange = [startDate, endDate];
        break;
      case 'custom':
        this.selectedDateRange = [];
        break;
    }
  }
  
  setQuickRange(days: number) {
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - (days - 1));
    this.selectedDateRange = [startDate, today];
    if (this.calendarRef) {
      this.calendarRef.hideOverlay();
    }
    this.onDateRangeChange();
    this.updateInputClass();
  }

  clearRange() {
    this.selectedDateRange = [];
    this.onDateRangeChange();
    this.updateInputClass();
  }
  
  getPackageName(name: string): string {
    if (name?.toLowerCase() == 'payasyougo') {
      return 'Pay as you go'
    } else if (name?.toLowerCase() == 'starter') {
      return 'Starter plan'
    } else if (name?.toLowerCase() == 'pro') {
      return 'Pro plan'
    } else if (name?.toLowerCase() == 'enterprise') {
      return ' Enterprise plan'
    } else return ''
  }

  handleSuccess() {
    this.loadingService.showLoading();
    let topUpData: any = sessionStorage.getItem('dataForSession')
    topUpData = JSON.parse(topUpData)
    let savePyamentData = {
        companyCode: this.loginData?.companyCode,
        transactionID: "",
        currency: "usd",
        paymentStatus: "",
        transactionFee: 0,
        subscriptionStatus: "paid",
        userID: this.loginData?.userID,
        subscriptionID: this.currentPlanDetails.companySubscriptionPlan.subscriptionID,
        transactionDate: "",
        companyID: this.loginData.companyID,
        createdBy: this.loginData?.email,
        paymentCycle: "",
        paymentID: +this.routeData.paymentid
      }

    this.paymentService.savePaymentDetails(savePyamentData).subscribe({
      next: (res: any) => {

      }, error: (err: Error) => {
        // this.toastService.add({
        //   severity: 'error',
        //   summary: 'Error',
        //   detail: this.userService.getErrorMassage()
        // })
      }
    })
    
    if(topUpData.type == 'renew'){
      let payload = {
        companySubscriptionPlanID: this.currentPlanDetails.companySubscriptionPlan.companySubscriptionPlanID,
        companyID: this.loginData.companyID,
        paymentID:  +this.routeData.paymentid,
        subscriptionStatus: '',
        userID: this.loginData?.userID,
        transactionID: ''
      }
      this.paymentService.renewsubscription(payload).subscribe({
        next: (res: any) => {
          if(res.success) {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Subscription successfully renewed.'
            })
            this.resetRoute();
            this.ngOnInit();
          }
        }, error: (err: Error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          })
        }
      })

    } else {
      let payload = {
        companySubscriptionPlanID: this.currentPlanDetails.companySubscriptionPlan.companySubscriptionPlanID,
        topupDiscountID: topUpData.topupID ? +topUpData.topupID : 0,
        paymentID: +this.routeData.paymentid,
        userID: this.loginData?.userID,
        subscriptionStatus: '',
        companyID: this.loginData.companyID,
        amount: topUpData.amount/topUpData.unit,
        unit: topUpData.unit,
        points: topUpData.points
      }
  
      this.paymentService.buytopuprecharge(payload).subscribe({
        next: (res: any) => {
          if (res.success) {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Credits successfully added.'
            })
            this.resetRoute();
            this.ngOnInit();
          }
        }, error: (err: Error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          })
        }
      })
    }
  }

  topupPayment() {
    this.stripeCheckout();
  }

  topUpControl = new FormControl(1, Validators.required);

  stripeCheckout(type?: string) {
    if (isPlatformBrowser(this.platformId)) {
      let loginData: any = this.userService.getLoginData()
      let fo: any = {}
      fo.subscriptionID = this.currentPlanDetails?.companySubscriptionPlan?.subscriptionID
      const { protocol, host } = this.document.location;
      let baseurl = `${protocol}//${host}/`;
      fo.Domain = baseurl
      fo.companyCode = loginData?.companyCode
      fo.currency = 'USD'

      if (this.topUpControl?.value) {
        fo.amount = this.topUpAmount * Number(this.topUpControl.value);
      }

      fo.createdBy = loginData?.email
      fo.userID = loginData?.userID
      fo.companyID = loginData?.companyID.toString()
      fo.transactionID = 'Hiperbrain'
      fo.paymentStatus = 'Hiperbrain'
      fo.transactionFee = "0.0"
      fo.subscriptionStatus = 'Hiperbrain'
      fo.transactionDate = this.convertToDateISOString(new Date())
      fo.planType = this.currentPlanDetails?.companySubscriptionPlan?.paymentCycle
      fo.paymentcycle = this.currentPlanDetails?.companySubscriptionPlan?.paymentCycle
      fo.calledFrom = type == 'renew' ? 'RenewCompanySubscritionPlan' : 'BuyTopupRecharge'
      fo.companySubscriptionPlanID = this.currentPlanDetails.companySubscriptionPlanID
      if(type == 'renew'){
        fo.amount = fo.planType == 'monthly' ? this.currentPlanDetails.companySubscriptionPlan.subscription.monthlyCost : this.currentPlanDetails.companySubscriptionPlan.subscription.yearlyCost
      } else {
        fo.topupID = this.topupDropdown.find((x: any) => x.amount == this.topUpAmount).value;
      }
      let dataForSession = {
        topupID: this.topUpDetails.topupDiscountID,
        amount: fo.amount,
        unit: Number(this.topUpControl.value),
        points: this.creditTopupAmt,
        type: type == 'renew' ? 'renew' : 'topup'

      }
      sessionStorage.setItem('dataForSession', JSON.stringify(dataForSession))

      this.loadingService.showLoading()
      this.paymentService.stripeCheckout(fo).subscribe({
        next: (data: any) => {
          this.loadingService.hideLoading()
          if (isPlatformBrowser(this.platformId)) {
            window.location.href = data.message;
          }
        },
        error: (err: any) => {
          this.loadingService.hideLoading()
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          })
        }
      })

    }

  }

  public convertToDateISOString(dateString: any): string {
    if (typeof dateString == 'object') {
      let dateObj = new Date(dateString);
      dateObj.setDate(dateObj.getDate() + 1);
      dateObj.setUTCHours(0, 0, 0, 0);
      let midnightUTCString = dateObj.toISOString();
      return midnightUTCString;
    } else {

      if (dateString.includes('T')) {
        return `${dateString.split('T')[0]}T00:00:00.000Z` // Return as-is
      } else {
        return `${dateString}T00:00:00.000Z`;
      }
    }
  }

  calculateNewDate(inputDate: Date, frequency: "monthly" | "yearly"): Date {
    let newDate: any = new Date(inputDate);
    if (frequency === "monthly") {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (frequency === "yearly") {
      newDate.setFullYear(newDate.getFullYear() + 1);
    } else {
      throw new Error("Invalid frequency. Use 'monthly' or 'yearly'.");
    }
    newDate = new Date(newDate).getTime()
    return newDate;
  }

  calculatePageSize(dataLength: number): number {
    if (dataLength <= 5) {
      return dataLength; // Show all data in 1 page
    } else if (dataLength <= 10) {
      return dataLength; // Show all data in 1 page
    } else if (dataLength <= 20) {
      return dataLength; // Show all data in 1 page
    } else {
      return 10; // Show 10 per page for data > 20
    }
  }

  resetRoute() {
    const currentPath = this.router.url.split('?')[0]; // Strip query params from URL
    this.router.navigate([currentPath], { queryParams: {} });
  }


  creditTopupAmt: any;


  onTopupChange(e?: any) {
    if(Number(this.topUpControl.value) == 0){
      this.topUpControl.patchValue(1)
    }
    if (!this.topUpAmount || this.topUpControl.invalid) {
      this.creditTopupAmt = 0
    } else {
      let totalAmt = this.topUpAmount * Number(this.topUpControl.value)
      this.creditTopupAmt = totalAmt + (this.topUpDetails.discount / 100) * totalAmt
    }
  }

  renewSubscription(){
    this.confirmationService.confirm({
      header: 'Renew Subscription',
      accept: () => {
          this.stripeCheckout('renew')
      },
      reject: () => {
          
      }
  });
  }

  isOneDayBefore(dateStr: any): boolean {
    const inputDate = new Date(dateStr);
    const currentDate = new Date();
  
    // Normalize both dates to remove time (set time to midnight)
    const normalizedInputDate = new Date(inputDate.getFullYear(), inputDate.getMonth(), inputDate.getDate());
    const normalizedCurrentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  
    // Get the difference in time (in milliseconds)
    const differenceInMilliseconds = normalizedCurrentDate.getTime() - normalizedInputDate.getTime();
  
    // Convert the difference to days
    const differenceInDays = differenceInMilliseconds / (1000 * 60 * 60 * 24);
  
    // Return true if the date is today or one day before
    return differenceInDays >= 0 && differenceInDays <= 1;
  }

  checkIfTodayOrPast(dateStr: string): boolean {
    const inputDate = new Date(dateStr);
    const currentDate = new Date();
  
    // Normalize both dates to remove the time (set time to midnight)
    const normalizedInputDate = new Date(inputDate.getFullYear(), inputDate.getMonth(), inputDate.getDate());
    const normalizedCurrentDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
  
    // Get the difference in time (in milliseconds)
    const differenceInMilliseconds = normalizedCurrentDate.getTime() - normalizedInputDate.getTime();
  
    // Convert the difference to days
    const differenceInDays = differenceInMilliseconds / (1000 * 60 * 60 * 24);
  
    // Return true if the date is today or in the past
    return differenceInDays >= 0;
  }

  loadCreditPointLogs() {
    this.loadingService.showLoading();
    
    // Always fetch all data and implement client-side pagination
    this.paymentService
      .getCompanyPointLogDetail(this.loginData.companyID)
      .subscribe({
        next: (res: any) => {
          const allData = res.data || res;
          this.implementClientSidePagination(allData);
          this.loadingService.hideLoading();
        },
        error: (err: Error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          });
        },
      });
  }

  private implementClientSidePagination(allData: any[]) {
    if (!Array.isArray(allData)) {
      this.plans = [];
      this.totalPages = 1;
      return;
    }

    // Store all data for client-side pagination
    this.allPlansData = allData;
    
    // Filter data for both tables
    this.filterDataForTables(allData);
  }

  // Add new methods for tab functionality
  switchTab(tab: 'usage' | 'history') {
    this.activeTab = tab;
    this.updateTableData();
  }

  filterDataForTables(allData: any[]) {
    // Filter for Usage table (exclude credited amounts - green ones)
    this.usageData = allData.filter(item => !item.isCredit);
    
    // Filter for History table (only credited amounts - green ones)
    this.historyData = allData.filter(item => item.isCredit);
    
    // Calculate pagination for both tables
    const calculatedPageSize = this.calculatePageSize(this.usageData.length);
    this.usageTotalPages = Math.ceil(this.usageData.length / calculatedPageSize);
    
    const historyPageSize = this.calculatePageSize(this.historyData.length);
    this.historyTotalPages = Math.ceil(this.historyData.length / historyPageSize);
    
    // Set initial data based on active tab
    this.updateTableData();
  }

  updateTableData() {
    if (this.activeTab === 'usage') {
      const calculatedPageSize = this.calculatePageSize(this.usageData.length);
      const startIndex = (this.usageCurrentPage - 1) * calculatedPageSize;
      const endIndex = startIndex + calculatedPageSize;
      this.plans = this.usageData.slice(startIndex, endIndex);
      this.totalPages = this.usageTotalPages;
      this.currentPage = this.usageCurrentPage;
    } else {
      const historyPageSize = this.calculatePageSize(this.historyData.length);
      const startIndex = (this.historyCurrentPage - 1) * historyPageSize;
      const endIndex = startIndex + historyPageSize;
      this.plans = this.historyData.slice(startIndex, endIndex);
      this.totalPages = this.historyTotalPages;
      this.currentPage = this.historyCurrentPage;
    }
  }

  onPageChange(page: number) {
    if (page !== this.currentPage) {
      // Update the appropriate tab's current page
      if (this.activeTab === 'usage') {
        this.usageCurrentPage = page;
      } else {
        this.historyCurrentPage = page;
      }
      
      // Update the table data
      this.updateTableData();
    }
  }

  getDuration(plan: any): string {
    // Check if the plan has subscription information from various sources
    let subscriptionName = plan.subscriptionName || 
                          plan.companySubscriptionPlan?.subscriptionName ||
                          plan.subscription?.subscriptionName;
    
    // If no subscription data, try to extract from description
    if (!subscriptionName && plan.description) {
      const firstWord = plan.description.split(' ')[0];
      if (firstWord) {
        subscriptionName = firstWord;
      }
    }
    
    // Return 'n/a' for pay-as-you-go, otherwise show the duration
    if (subscriptionName?.toLowerCase() === 'payasyougo') {
      return 'n/a';
    }
    
    // Try to get duration from different possible locations
    return plan.paymentCycle || 
           plan.companySubscriptionPlan?.paymentCycle || 
           plan.subscription?.paymentCycle || 
           'n/a';
  }

  getSubscriptionPlan(plan: any): string {
    // First try to get from subscription data
    const subscriptionName = plan.subscriptionName || 
                           plan.companySubscriptionPlan?.subscriptionName ||
                           plan.subscription?.subscriptionName;
    
    if (subscriptionName) {
      return this.getPackageName(subscriptionName);
    }
    
    // If no subscription data, try to extract from description
    if (plan.description) {
      // Extract the first word from description (e.g., "PayAsYouGo" from "PayAsYouGo Topup recharge for Amount: $20")
      const firstWord = plan.description.split(' ')[0];
      if (firstWord) {
        return this.getPackageName(firstWord);
      }
    }
    
    return 'n/a';
  }

  // Helper method to check if current plan is Pay-as-you-go
  isPayAsYouGoPlan(): boolean {
    const planName = this.currentPlanDetails?.companySubscriptionPlan?.subscriptionName;
    return planName?.toLowerCase() === 'payasyougo';
  }

  // Helper method to calculate days until renewal
  getDaysUntilRenewal(): number {
    const endDate = this.currentPlanDetails?.companySubscriptionPlan?.subscriptionEndDate;
    if (!endDate) return 0;
    
    const today = new Date();
    const renewalDate = new Date(endDate);
    
    // Normalize both dates to remove time
    const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const normalizedRenewal = new Date(renewalDate.getFullYear(), renewalDate.getMonth(), renewalDate.getDate());
    
    const diffTime = normalizedRenewal.getTime() - normalizedToday.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  }

  // Helper method to format renewal date display
  getRenewalDateDisplay(): { date: string; daysLeft: string; isWarning: boolean } {
    const endDate = this.currentPlanDetails?.companySubscriptionPlan?.subscriptionEndDate;
    if (!endDate) {
      return { date: 'N/A', daysLeft: '', isWarning: false };
    }
    
    const daysUntilRenewal = this.getDaysUntilRenewal();
    const formattedDate = new Date(endDate).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    
    let daysLeft = '';
    let isWarning = false;
    
    if (daysUntilRenewal <= 0) {
      daysLeft = '(Expired)';
      isWarning = true;
    } else if (daysUntilRenewal <= 10) {
      daysLeft = `(${daysUntilRenewal} day${daysUntilRenewal === 1 ? '' : 's'} left)`;
      isWarning = true;
    }
    
    return { date: formattedDate, daysLeft, isWarning };
  }
}
