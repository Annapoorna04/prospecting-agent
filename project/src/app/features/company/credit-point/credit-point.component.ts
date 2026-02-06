import { ActivatedRoute, Router } from '@angular/router';
import { Component, Inject, PLATFORM_ID, ViewChild, OnDestroy, OnInit } from '@angular/core';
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
import { SafeResourceUrl } from '@angular/platform-browser';
import * as XLSX from 'xlsx';

@Component({
  selector: 'hb-credit-point',
  templateUrl: './credit-point.component.html',
  styleUrl: './credit-point.component.scss'
})
export class CreditPointComponent implements OnInit, OnDestroy {

  addCreditsPopup: boolean = false;
  viewPlanPopup: boolean = false;
  changeSubscriptionPopup: boolean = false;
  renewPopup: boolean = false;
  stripeDialogVisible = false;
  checkoutUrl: SafeResourceUrl = '';
  isRenewal: boolean = false;
  // Route tracking
  isCreditPointRoute: boolean = false;
  
  // Subscription plan selector properties
  selectedSubscriptionType = 'monthly';
  subscriptionPlan: any[] = [];
  newSelectedTab: any = 0; // No default selection

  /** Plans excluding the current user's plan; used to show/hide and render Other Plans section */
  getOtherPlans(): any[] {
    if (!this.subscriptionPlan?.length || this.loginData?.subscriptionID == null) return [];
    return this.subscriptionPlan.filter((p: any) => p.subscriptionID !== this.loginData?.subscriptionID);
  }
  hoveredCard: number | null = null;
  topupDropdown: any[] = [{
    label: 100,
    amount: 100,
    value: 1
  }, {
    label: 500,
    amount: 500,
    value: 2
  }, {
    label: 1000,
    amount: 1000,
    value: 3
  },{
    label: 1500,
    amount: 1500,
    value: 4
  }, {
    label: 2000,
    amount: 2000,
    value: 5
  }
  ]

  loginData: any;
  currentPlanDetails: any;
  plans: any
  allPlansData: any[] = []; // Store all data for client-side pagination
  currentPage: number = 1;
  totalPages: number = 1;
  pageSize: number = 10;
  topUpAmount: number | null = null;
  topupQuantity: number = 1
  routeData: any;
  topUpDetails: any;
  providedServices: any;
  paymentDetails: any;
  selectedDateRange: Date[] = [];
  lastCreditAdditionDate: string | null = null; 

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
  maxDate: Date = new Date();

  images = {
    credit: `/assets/app-images/credit.png`,
    chat: `/assets/app-images/chat.png`,
    bi: `/assets/app-images/bi.png`,
    oi: `/assets/app-images/oi.png`,
    oi2: `/assets/app-images/oi-2.png`,
    pi: `/assets/app-images/pi.png`,
    pi2: `/assets/app-images/pi-2.png`,
  }

  // Configurable feature cards for credit guide
  creditGuideFeatures: any[] = [];

  // Tips for efficient credit usage
  creditUsageTips = [
    'Start with coding tests for technical roles (most cost-effective)',
    'Combine eBot interviews with facial tracking for comprehensive AI assessment',
    'Use freelance interviewers for final-round candidates',
    'Monitor your credit balance regularly',
    'Plan your interview pipeline to optimize credit usage',
    'Consider bulk packages for high-volume recruiting'
  ];

  // Method to get configurable points for features
  getFeaturePoints(featureId: string | number): number {
    // This method is now deprecated as points come directly from backend
    // Keeping for backward compatibility
    return 3;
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
    // Ensure topUpControl is properly initialized
    this.ensureTopUpControl();
    
    this.loadingService.showLoading();
    this.loginData = this.userService.getLoginData();
    
    // Check if we're on the credit-point route
    this.checkCurrentRoute();
    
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
              this.processCreditGuideFeatures();
            }, error: (err: Error) => {

            }
          })
          this.loadCreditPointLogs();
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
    const control = this.ensureTopUpControl();
    control.patchValue(1);
  }

  changeSubscription() {
    this.changeSubscriptionPopup = true;
    this.loadSubscriptionPlans();
  }

  onCloseChangeSubscriptionDialog() {
    this.changeSubscriptionPopup = false;
  }

  onSubscriptionChanged(subscriptionData: any) {
    // Handle subscription change logic here
    console.log('Subscription changed:', subscriptionData);
    this.toastService.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Subscription plan updated successfully!',
      life: 3000
    });
    this.changeSubscriptionPopup = false;
  }

  // Subscription plan selector methods
  selectedDiv(id: number) {
    // Single selection - only one plan can be selected at a time
    this.newSelectedTab = id;
    console.log('Plan selected:', id);
  }

  onChoosePlan(id: number) {
    // Same logic as ChoosePlanComponent onContinue() method
    console.log('=== onChoosePlan Debug ===');
    console.log('Input id:', id);
    this.newSelectedTab = id;
    console.log('newSelectedTab set to:', this.newSelectedTab);
    
    let selectedSubscription = this.subscriptionPlan.find((plan: any) => plan.subscriptionID == this.newSelectedTab);
    console.log('Found selectedSubscription:', selectedSubscription);
    console.log('selectedSubscriptionType:', this.selectedSubscriptionType);
    
    let formObject = {
      companyName: this.loginData?.companyName,
      companyID: Number(this.loginData?.companyID),
      subscriptionID: selectedSubscription?.subscriptionID,
      paymentType: '',
      paymentCycle: this.selectedSubscriptionType,
      userID: this.loginData?.userID,
      autoRenewal: false,
      amount: selectedSubscription?.amount,
      transactionID: '',
      planStartDate: '',
      planEndDate: '',
      rate: 0,
      paymentID: 0,
      subscriptionStatus: 'Paid',
    };
    
    if (this.newSelectedTab == 8) {
      // Pay as you go - add credits
      console.log('Pay as you go plan selected');
      this.onAddNewCredit();
    } else if (this.newSelectedTab == 11) {
      // Enterprise - contact us
      console.log('Enterprise plan selected - contact us');
      this.toastService.add({
        summary: 'Enterprise Plan',
        severity: 'info',
        detail: 'Please contact our sales team for enterprise pricing.',
      });
      this.changeSubscriptionPopup = false;
    } else if (this.newSelectedTab == 9 || this.newSelectedTab == 10) {
      // Starter or Pro - navigate to payment checkout
      console.log('Calling submitPayment for plan:', this.newSelectedTab);
      
      // Clear payment count to prevent redirect
      const currentUser = this.loginData?.email;
      if (currentUser) {
        localStorage.removeItem(`${currentUser}paymentcount`);
        localStorage.removeItem(`${currentUser}timerDurationInSeconds`);
      }
      
      const navigationPath = `/company/payment-checkout/${selectedSubscription.subscriptionID}/${this.selectedSubscriptionType}`;
      console.log('Attempting navigation to:', navigationPath);
      console.log('Current URL before navigation:', this.router.url);
      
      this.router.navigate([`/company/payment-checkout/${selectedSubscription.subscriptionID}/${this.selectedSubscriptionType}`]).then(
        (success) => {
          console.log('Navigation successful:', success);
          console.log('New URL after navigation:', this.router.url);
          this.changeSubscriptionPopup = false;
        },
        (error) => {
          console.error('Navigation failed:', error);
          this.toastService.add({
            summary: 'Navigation Error',
            severity: 'error',
            detail: 'Failed to navigate to payment checkout',
          });
        }
      );
    } else {
      console.log('Invalid package:', this.newSelectedTab);
      this.toastService.add({
        summary: 'Payment Checkout',
        severity: 'error',
        detail: `Error invalid package`,
      });
    }
  }

  submitPayment(payload: any) {
    let api: string = '';
    if (this.newSelectedTab == 8) {
      api = 'Payment/createsubscriptionplan';
    } else if (this.newSelectedTab == 11) {
      api = 'Payment/createenterprisesubscriptionplan';
    }

    this.loadingService.showLoading();
    this.paymentService.post(api, payload).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        sessionStorage.removeItem('payment-transaction-detils');
        let temp: any = this.userService.getLoginData();
        temp.subscriptionID = this.newSelectedTab;
        temp.isSubscriptionExpired = false;
        temp.subscriptionExpiryDate = data.data.subscriptionEndDate;
        localStorage.setItem('loginData', JSON.stringify(temp));
        this.loginData = temp;
        this.changeSubscriptionPopup = false;
        this.router.navigate(['/company/redeem-cupon'], { queryParams: { plan: this.newSelectedTab } });
      },
      error: (error: any) => {
        sessionStorage.setItem('errorPaymentApi', 'true');
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Subscription',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      }
    });
  }



  onSubscriptionContinue() {
    this.onSubscriptionChanged({
      subscriptionId: this.newSelectedTab,
      subscriptionType: this.selectedSubscriptionType
    });
  }

  onAddNewCredit() {
    this.changeSubscriptionPopup = false;
    this.addCreditsPopup = true;
  }

  loadSubscriptionPlans() {
    this.loadingService.showLoading();
    this.paymentService.getsubscriptionpackage().subscribe({
      next: (res: any) => {
        this.subscriptionPlan = res.data;
        this.loadingService.hideLoading();
      }, 
      error: (err: Error) => {
        console.error('Error loading subscription plans:', err);
        this.loadingService.hideLoading();
      }
    });
  }

  excelExport() {
    if (!this.selectedDateRange || !this.selectedDateRange[0] || !this.selectedDateRange[1]) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Date Range Required',
        detail: 'Please select a date range before exporting.',
        life: 3000
      });
      return;
    }
    const [startDate, endDate] = this.selectedDateRange;
    if (this.activeTab === 'history') {
      this.exportHistoryDataClientSide(startDate, endDate);
      return;
    }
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
    this.companyService.exportBillingReportExcel(dateToSend, this.loginData?.companyCode).subscribe(
        (data: any) => {
            if (data) {
                saveAs(data, 'Credit_Point_Usage_Report.xlsx');
                this.toastService.add({
                    severity: 'success',
                    summary: 'Export Successful',
                    detail: 'Report exported successfully.',
                    life: 3000
                });
            }
            this.loadingService.hideLoading();
        },
        (error) => {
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

  exportHistoryDataClientSide(startDate: Date, endDate: Date) {
    try {
      const filteredData = this.historyData.filter(item => {
        if (!item.createdDate) return false;
        const itemDate = new Date(item.createdDate);
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        return itemDate >= start && itemDate <= end;
      });
      if (filteredData.length === 0) {
        this.toastService.add({
          severity: 'info',
          summary: 'No Data',
          detail: 'No data found for the selected date range.',
          life: 3000
        });
        return;
      }
      const exportData = filteredData.map(item => ({
        'Subscription plan': this.getSubscriptionPlan(item),
        'Date': item.createdDate ? new Date(item.createdDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '',
        'Duration': this.getDuration(item),
        'Points credited': item.point || 0,
        'Credited by': item.createdByName || ''
      }));
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Subscription History');
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });    
      saveAs(blob, 'Subscription_Credit_History_Report.xlsx');    
      this.toastService.add({
        severity: 'success',
        summary: 'Export Successful',
        detail: 'Report exported successfully.',
        life: 3000
      });
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        detail: 'Error processing export. Please try again.',
        summary: 'Export Excel',
        life: 3000
      });
    }
  }
  openAddCredits() {
    // Ensure topUpControl is initialized before proceeding
    this.ensureTopUpControl();
    this.addCredits();
  }

  onDateRangeChange() {
    if (this.selectedDateRange && this.selectedDateRange.length > 0) {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      
      const hasFutureDate = this.selectedDateRange.some(date => {
        if (!date) return false;
        return date > today;
      });
      
      if (hasFutureDate) {
        this.selectedDateRange = [];
        this.toastService.add({
          severity: 'warn',
          summary: 'Invalid Date',
          detail: 'Future dates cannot be selected.',
          life: 3000
        });
        return;
      }
    }
    this.updateInputClass();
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
    this.updateInputClass();
  }

  clearRange() {
    this.selectedDateRange = [];
    this.onDateRangeChange();
    this.updateInputClass();
    this.updateInputClass();
  }
  
  getPackageName(name: string): string {
    if (name?.toLowerCase() == 'payasyougo') {
      return 'Pay as you go'
      return 'Pay as you go'
    } else if (name?.toLowerCase() == 'starter') {
      return 'Starter plan'
      return 'Starter plan'
    } else if (name?.toLowerCase() == 'pro') {
      return 'Pro plan'
      return 'Pro plan'
    } else if (name?.toLowerCase() == 'enterprise') {
      return ' Enterprise plan'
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
            // Refresh both subscription plan details and credit point data
            this.refreshSubscriptionPlanDetails();
            this.refreshCreditPointData();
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
            // Update the last credit addition date to current date
            this.lastCreditAdditionDate = new Date().toISOString();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Credits successfully added.'
            })
            this.resetRoute();
            // Refresh both subscription plan details and credit point data
            this.refreshSubscriptionPlanDetails();
            this.refreshCreditPointData();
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
    // Ensure topUpControl is initialized before proceeding
    this.ensureTopUpControl();
    this.stripeCheckout();
  }

  topUpControl: FormControl = new FormControl(1, Validators.required);

  private ensureTopUpControl(): FormControl {
    if (!this.topUpControl) {
      this.topUpControl = new FormControl(1, Validators.required);
    }
    return this.topUpControl;
  }

  stripeCheckout(type?: string) {
    try {
      if (isPlatformBrowser(this.platformId)) {
      let loginData: any = this.userService.getLoginData()
      let fo: any = {}
      fo.subscriptionID = this.currentPlanDetails?.companySubscriptionPlan?.subscriptionID || 0
      const { protocol, host } = this.document.location;
      let baseurl = `${protocol}//${host}/`;
      fo.Domain = baseurl
      fo.companyCode = loginData?.companyCode
      fo.currency = 'USD'

      // Ensure topUpControl is available before accessing its value
      const amountControl = this.ensureTopUpControl();
      if (amountControl && amountControl.value && this.topUpAmount) {
        fo.amount = this.topUpAmount * Number(amountControl.value);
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
      fo.companySubscriptionPlanID = this.currentPlanDetails?.companySubscriptionPlanID || 0
      if(type == 'renew'){
        const monthlyCost = this.currentPlanDetails?.companySubscriptionPlan?.subscription?.monthlyCost || 0;
        const yearlyCost = this.currentPlanDetails?.companySubscriptionPlan?.subscription?.yearlyCost || 0;
        fo.amount = fo.planType == 'monthly' ? monthlyCost : yearlyCost;
      } else {
        const topupItem = this.topupDropdown.find((x: any) => x.amount == this.topUpAmount);
        fo.topupID = topupItem ? topupItem.value : 1;
      }
      // Ensure topUpControl is available before accessing its value
      const unitControl = this.ensureTopUpControl();
      let dataForSession = {
        topupID: this.topUpDetails?.topupDiscountID || 0,
        amount: fo.amount || 0,
        unit: unitControl ? Number(unitControl.value) : 1,
        points: this.creditTopupAmt || 0,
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
    } catch (error) {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'An error occurred while processing the payment. Please try again.'
      });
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
    if (dataLength <= 0) {
      return 10; // default page size, will result in 0 items sliced
    } else if (dataLength <= 5) {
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
    // For the new design, we don't need multiplication since we're using direct amounts
    if (!this.topUpAmount || this.topUpAmount === null) {
      this.creditTopupAmt = 0;
    } else {
      // Calculate with discount if available
      let totalAmt = this.topUpAmount;
      if (this.topUpDetails && this.topUpDetails.discount) {
        totalAmt = totalAmt + (this.topUpDetails.discount / 100) * totalAmt;
      }
      this.creditTopupAmt = totalAmt;
    }
  }

  selectAmount(amount: number) {
    this.topUpAmount = amount;
    this.onTopupChange();
  }

  cancelAddCredits() {
    this.topUpAmount = null;
    this.creditTopupAmt = 0;
    this.addCreditsPopup = false;
  }

  checkCurrentRoute() {
    const currentUrl = this.router.url;
    this.isCreditPointRoute = currentUrl.includes('/company/credit-point');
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

  // Method to refresh credit point data
  refreshCreditPointData() {
    this.loadCreditPointLogs();
  }

  // Method to refresh subscription plan details
  refreshSubscriptionPlanDetails() {
    this.paymentService.GetCompanySubscriptionPlanDetails(this.loginData?.companyID).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.currentPlanDetails = res.data;
          this.currentPlanDetails.usedPoints = res.data.totalPoints - res.data.remainingPoints;
          this.currentPlanDetails.userPointsInPercentage = (this.currentPlanDetails.usedPoints / res.data.totalPoints) * 100;
          this.commonService.creditPoints$.next(res.data.remainingPoints);
        }
      }, error: (err: Error) => {
        console.error('Error refreshing subscription plan details:', err);
      }
    });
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
          
          // Find the most recent credit addition date for pay-as-you-go plans
          if (this.isPayAsYouGoPlan() && allData && Array.isArray(allData)) {
            const creditAdditions = allData.filter(item => item.isCredit);
            if (creditAdditions.length > 0) {
              // Sort by createdDate to find the most recent
              const sortedCredits = creditAdditions.sort((a, b) => 
                new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime()
              );
              this.lastCreditAdditionDate = sortedCredits[0].createdDate;
            }
          }
          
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
    this.usageTotalPages = this.usageData.length === 0 ? 1 : Math.ceil(this.usageData.length / calculatedPageSize);
    
    const historyPageSize = this.calculatePageSize(this.historyData.length);
    this.historyTotalPages = this.historyData.length === 0 ? 1 : Math.ceil(this.historyData.length / historyPageSize);
    
    // Set initial data based on active tab
    this.updateTableData();
  }

  updateTableData() {
    if (this.activeTab === 'usage') {
      if (this.usageData.length === 0) {
        this.plans = [];
        this.totalPages = 1;
        this.currentPage = 1;
      } else {
        const calculatedPageSize = this.calculatePageSize(this.usageData.length);
        const startIndex = (this.usageCurrentPage - 1) * calculatedPageSize;
        const endIndex = startIndex + calculatedPageSize;
        this.plans = this.usageData.slice(startIndex, endIndex);
        this.totalPages = this.usageTotalPages;
        this.currentPage = this.usageCurrentPage;
      }
    } else {
      if (this.historyData.length === 0) {
        this.plans = [];
        this.totalPages = 1;
        this.currentPage = 1;
      } else {
        const historyPageSize = this.calculatePageSize(this.historyData.length);
        const startIndex = (this.historyCurrentPage - 1) * historyPageSize;
        const endIndex = startIndex + historyPageSize;
        this.plans = this.historyData.slice(startIndex, endIndex);
        this.totalPages = this.historyTotalPages;
        this.currentPage = this.historyCurrentPage;
      }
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

  processCreditGuideFeatures() {
    // Clear existing features
    this.creditGuideFeatures = [];

    // Process backend services if available
    if (this.providedServices && this.providedServices.length > 0) {
      this.providedServices.forEach((service: any) => {
        // Map service codes to icons and create feature object
        let iconPath = '';
        let serviceName = service.providedServiceName || service.serviceName || 'Unknown Service';
        let description = this.getServiceDescription(service.serviceCode || service.providedServiceID);
        let points = service.deductionPoints || service.points || 3;

        // Map service codes to specific icons
        iconPath = this.getServiceIcon(service.serviceCode || service.providedServiceID);

        const featureObject = {
          id: service.providedServiceID || service.serviceID,
          title: serviceName,
          description: description,
          icon: iconPath,
          points: points, // Use points directly from backend
          dependency: service.dependency || null,
          dependencyType: service.dependencyType || null,
        };

        // Add feature to the array
        this.creditGuideFeatures.push(featureObject);
      });
    }

    // If no backend services, show empty state
    // Points should always come from backend, no hardcoded fallbacks
    if (this.creditGuideFeatures.length === 0) {
      // No features to display - backend should always provide data
      console.log('No provided services found from backend');
    }
  }

  // Helper method to get service icon based on service code
  getServiceIcon(serviceCode: string | number): string {
    const iconMapping: { [key: string]: string } = {
      'VIRTUALINTERVIEW': 'assets/images-v2/Virtual_group.svg',
      'EBOTINTERVIEW': 'assets/images-v2/Ebot_group.svg',
      'VIRTUALEXTERNALINTERVIEW': 'assets/images-v2/Freelancer_group.svg',
      'FACIALEXPRESSIONTRACKING': 'assets/images-v2/Eyetracking.svg',
      'CODINGTEST': 'assets/images-v2/Coding_vector.svg',
      'AIASSISTENCE': 'assets/images-v2/Group_credit.svg', // Default icon for new service
      // Add more mappings as needed
    };

    return iconMapping[serviceCode.toString().toUpperCase()] || 'assets/images-v2/Group_credit.svg';
  }

  // Helper method to get service description based on service code
  getServiceDescription(serviceCode: string | number): string {
    const descriptionMapping: { [key: string]: string } = {
      'VIRTUALINTERVIEW': 'Real time video interview with recording and feedback feature',
      'EBOTINTERVIEW': 'AI-powered automated interview system with intelligent questioning',
      'VIRTUALEXTERNALINTERVIEW': 'Professional interviewers with domain expertise for candidate evaluation',
      'FACIALEXPRESSIONTRACKING': 'Advanced movement and behavior tracking during eBot interview',
      'CODINGTEST': 'Technical assessment with multiple programming language support',
      'AIASSISTENCE': 'AI-powered assistance for interview analysis and candidate evaluation',
      // Add more mappings as needed
    };

    return descriptionMapping[serviceCode.toString().toUpperCase()] || 'Service description not available';
  }
}
