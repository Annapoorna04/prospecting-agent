import { Component, ElementRef, HostListener, Inject, OnInit, PLATFORM_ID, ViewChild } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { Observable, debounceTime, fromEvent } from 'rxjs';
import { CalendarOptions } from '@fullcalendar/core'; // useful for typechecking
import dayGridPlugin from '@fullcalendar/daygrid';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { ECharts, EChartsOption } from 'echarts';
import { provideEcharts } from 'ngx-echarts';
import { OverlayPanel } from 'primeng/overlaypanel';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../services/company.service';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { collection, doc, Firestore, onSnapshot, updateDoc } from '@angular/fire/firestore';
import { Messaging, onMessage } from '@angular/fire/messaging';
import { inject } from '@angular/core';
import { PostJobService } from '../job-post/post-job.service';

@Component({
  selector: 'hb-company-dashboard',
  templateUrl: './company-dashboard.component.html',
  styleUrls: ['./company-dashboard.component.scss'],
  providers: [provideEcharts()],
})
export class CompanyDashboardComponent implements OnInit {
  isMobileView: boolean = false;
  hasAnyData: boolean = false;

  @ViewChild("mainFilterDiv") mainFilterDiv !: ElementRef;

  images = {
    oi: `/assets/app-images/oi-2.png`,
    pi: `/assets/app-images/pi.png`,
    invitecollegue: `/assets/app-images/invite-colleague.png`,
    iapplication: `/assets/app-images/interview-application.png`,
    ischedule: `/assets/app-images/interview-schedule.png`,
    icompleted: `/assets/app-images/interview-completed.png`,
    icancel: `/assets/app-images/interview-cancel.png`,
    iyettobe: `/assets/app-images/yts.png`,
  }

  startDate: Date | '' = '';
  endDate: Date | '' = '';
  @ViewChild("op") poverlayPanel !: OverlayPanel;

  employeeList = [
    { name: 'Roshan', image: 'assets/images/dummy-user.png' },
    { name: 'Utkrista', image: 'assets/images/dummy-user.png' },
    { name: 'Ravi', image: 'assets/images/dummy-user.png' },
    { name: 'Suresh', image: 'assets/images/dummy-user.png' },
    { name: 'Omit', image: 'assets/images/dummy-user.png' },
  ]

  avgTimeJsonData = [
    { name: 'lessThanWeek', displayValue: 'Less Than a week', value: 90 },
    { name: '12week', displayValue: '1-2 Weeks', value: 80 },
    { name: '23week', displayValue: '2-3 Weeks', value: 70 },
    { name: '34week', displayValue: '3-4 Weeks', value: 60 },
  ]

  totalCredit = 2000
  usedCredit = 400
  totalEmployeeCount = 400
  lowBalanceAlertVisible: boolean = false;
  lowBalanceAlertShown = false;
  remindAdminPopupVisible = false;

  // Search and filter properties
  searchUsers: any[] = [];
  selectedUser: any = null;
  isSearchLoading: boolean = false;
  dateRange: Date[] = [];
  
  // Date filter dropdown properties
  dateFilterOptions: any[] = [
    { label: 'Last 7 days', value: 'last_7_days' },
    { label: 'Last 30 days', value: 'last_30_days' },
    { label: 'Last 3 months', value: 'last_3_months' },
    { label: 'Last 6 months', value: 'last_6_months' },
    { label: 'Last 12 months', value: 'last_12_months' },
    { label: 'Next 6 months', value: 'next_6_months' },
    { label: 'Next 12 months', value: 'next_12_months' }
  ];
  selectedDateFilter: any = null;
  
  // Date filter properties to pass to child components
  dateFilterParams: any = {
    startDate: null,
    endDate: null
  };
  
  // Loading state management for child components
  private childComponentsLoading: number = 0;
  private mainDashboardLoaded: boolean = false;
  
  // Methods to manage child component loading
  onChildComponentStartLoading(): void {
    this.childComponentsLoading++;
  }
  
  onChildComponentFinishLoading(): void {
    this.childComponentsLoading--;
    
    if (this.mainDashboardLoaded && this.childComponentsLoading === 0) {
      this.loaderService.hideLoading();
    }
  }
  
  // Role-based dashboard properties
  currentUserRole: string = '';
  showAdminDashboard: boolean = true;
  showInterviewerDashboard: boolean = false;
  showRecruiterDashboard: boolean = false;
  isCompanyAdmin: boolean = false;

  echartsIntance!: ECharts;
  echartsIntanceAvgTimeOption!: ECharts;
  echartStackedBargraphOption!: ECharts;

  option!: EChartsOption
  drodownSelectedValue: any
  stackedBarAvgTimeOption!: EChartsOption
  stackedLineBarOption!: EChartsOption

  currentUser$: Observable<ICurrentUser | null>;

  interviewStatus = [
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'NotShortlisted', value: 'NotShortlisted' },
    { name: 'CancelledByCandidate', value: 'CancelledByCandidate' },
    { name: 'CancelledByInterviewer', value: 'CancelledByInterviewer' },
    { name: 'CancelledByCompany', value: 'CancelledByCompany' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackRemaining', value: 'FeedbackRemaining' },
    { name: 'Pending', value: 'Pending' },
    { name: 'EmailSent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'OnHold', value: 'OnHold' },
  ]


  interviewCardData = {
    FinalSelection: 0,
    Cancelled: 0,
    InterviewScheduled: 0,
    InterviewCompleted: 0,
  }

  applicantsCardData = {
    InterviewScheduled: 0,
    Applied: 0,
    Shortlisted: 0,
    Rejected: 0
  }

  jobCardData = {
    ACTIVE: 0,
    ONHOLD: 0,
    CLOSED: 0,
    DRAFTED: 0,
    CANCELLED: 0,
  }

  dorpdownValue = [
    { name: '30 Days', value: 30 },
    { name: '90 Days', value: 90 },
    { name: '180 Days', value: 180 },
    { name: '270 Days', value: 270 },
    { name: '365 Days', value: 365 }
  ]
  plan: number = 0;
  isEnterprise: boolean = false;
  notifications: any[] = [];
  notificationData: { [key: string]: any[] } = {};
  private firestore: Firestore = inject(Firestore);
  private msg: Messaging = inject(Messaging);

  constructor(
    private store: Store<IAppState>,
    private toastService: MessageService,
    private loaderService: LoadingSpinnerService,
    public comapnyservice: CompanyService,
    private userSrvc: UserService,
    private router: Router,
    private route: ActivatedRoute,
    public commonService: CommonService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private postJobService: PostJobService
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    if (isPlatformBrowser(this.platformId)) {
      this.resize();
    }
  }
  userID: any
  companyID: any

  ngOnInit(): void {
    this.checkViewport();
    this.updateChartOptions();
    this.updateStackedBarOptions();
    this.updateStackedLineBarOption();
    this.initNotifications();
    this.checkUserType();
  
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        let loginData = JSON.parse(data);
        this.userID = loginData.userID;
        this.companyID = loginData.companyID;
        this.getDashboardSummary();
        this.commonService.GetCompanySubscriptionPlanDetails(this.companyID).subscribe(subscriptionDetails => {
          this.checkAndShowLowBalancePopup();
        });
      }
    } 
    this.userSrvc.getLoginData();
    this.plan = this.route.snapshot.queryParams['plan'];
    if (this.plan == 11) {
      this.isEnterprise = true;
    }
  }
  
  checkAndShowLowBalancePopup(): void {
    const loginData = JSON.parse(localStorage.getItem('loginData') || '{}');
    const isCompanyAdmin = loginData?.userType?.[0] === 'COMPANY_ADMIN';
    const isJobOwner = this.checkIfJobOwner();
  
    this.commonService.getMinimumCreditBalance(9999).subscribe(minBalance => {
      this.commonService.creditBalance$.subscribe(creditData => {
        const availableBalance = creditData?.availableBalance ?? 0;
  
        if (isCompanyAdmin && availableBalance < minBalance && !this.lowBalanceAlertShown) {
          this.lowBalanceAlertVisible = true;
          this.lowBalanceAlertShown = true;
        }
  
        if (isJobOwner && !isCompanyAdmin && availableBalance < minBalance) {
          this.remindAdminPopupVisible = true;
        }
      });
    });
  }

  checkIfJobOwner(): boolean {
    const loginEmail = JSON.parse(localStorage.getItem('loginData') || '{}')?.email;
    const jobPostedBy = sessionStorage.getItem('selectedJobPostedby');
    return loginEmail === jobPostedBy;
  }  

  viewAllEmployee() {
    this.router.navigate(['/company/users'])
  }

  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin]
  };

  resize() {
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(debounceTime(200))
        .subscribe((e) => {
          if (this.echartsIntance) {
            this.echartsIntance.resize({
              animation: {
                duration: 1500,
                easing: 'elasticOut',
              },
            });
          }
        });
    }
  }

  toggleDropdownValue(e: any) {
    if (e && e == -1) {
      // this.poverlayPanel.toggle(e)
      this.mainFilterDiv.nativeElement.click();
      return
    }
    else {
      this.onChangeSelectDate(e)
    }
  }


  applyFilter() {
    this.getDashboardSummary(this.startDate, this.endDate);
    this.poverlayPanel.hide();
  }

  clearFilter() {
    this.startDate = '';
    this.endDate = '';
    this.drodownSelectedValue = '';
    this.getDashboardSummary();
    this.poverlayPanel.hide();
  }

  cardData: any
  graphData: any
  totalApplicantData: any
  interviewActivityData: any


  getDashboardSummary(startDate?: any, endDate?: any) {
    this.loaderService.showLoading();
    this.childComponentsLoading = 0; 
    this.mainDashboardLoaded = false; // Reset main dashboard loaded flag
    
    
    setTimeout(() => {
      if (this.childComponentsLoading > 0 || !this.mainDashboardLoaded) {
        this.loaderService.hideLoading();
        this.childComponentsLoading = 0;
        this.mainDashboardLoaded = true;
      }
    }, 10000);
    
    let fo = <any>{}

    fo.companyAdminID = this.userID
    fo.companyID = this.companyID
    
    
    if (this.selectedUser && this.selectedUser.userID) {
      fo.selectedUserID = this.selectedUser.userID;
    }
    
    if (startDate && endDate) {
      fo.startDate = startDate
      fo.endDate = endDate
    }

    this.comapnyservice.getCompanyDahboardCardData(fo).subscribe({
      next: (cardDate: any) => {
        this.cardData = cardDate.data
        const totalCount = this.cardData?.interviewCompleteTimeCount?.reduce((sum: any, item: { count: any; }) => sum + item.count, 0);
        this.cardData?.interviewCompleteTimeCount?.forEach((item: { percent: string | number; count: number; }) => {
          item.percent = totalCount > 0 ? ((item.count / totalCount) * 100) : 0;
          item.percent = item.percent % 1 === 0 ? item.percent.toFixed(0) : item.percent.toFixed(2);
        });

        // Scheduled count should match the "Scheduled Interviews" tab count
        // This requires date filtering (from today onwards) and specific statuses
        this.fetchScheduledInterviewsCount();

        // Fetch cancelled and completed counts from API (no date filters)
        this.fetchCancelledInterviewsCount();
        this.fetchCompletedInterviewsCount();

        // FinalSelection: Keep existing logic or set to 0 if not needed
        this.interviewCardData.FinalSelection = this.getCountByStatus(this.cardData?.totalInterviewsStatusCount, 'FinalSelection')

        this.jobCardData.ACTIVE = this.getCountByStatus(this.cardData?.totalJobPostStatusCount, 'ACTIVE')
        this.jobCardData.ONHOLD = this.getCountByStatus(this.cardData?.totalJobPostStatusCount, 'ONHOLD')
        this.jobCardData.CLOSED = this.getCountByStatus(this.cardData?.totalJobPostStatusCount, 'CLOSED')
        this.jobCardData.CANCELLED = this.getCountByStatus(this.cardData?.totalJobPostStatusCount, 'CANCELLED')

        this.applicantsCardData.InterviewScheduled = this.getCountByStatus(this.cardData?.totalJobApplicantsStatusCount, 'InterviewScheduled')
        this.applicantsCardData.Applied = this.getCountByStatus(this.cardData?.totalJobApplicantsStatusCount, 'Applied')
        this.applicantsCardData.Shortlisted = this.getCountByStatus(this.cardData?.totalJobApplicantsStatusCount, 'Shortlisted')
        this.applicantsCardData.Rejected = this.getCountByStatus(this.cardData?.totalJobApplicantsStatusCount, 'Rejected')

        this.updateHasAnyData();

        this.comapnyservice.getCompanyDahboardGraphData(fo).subscribe({
          next: (gd: any) => {
            this.graphData = gd.data
            this.mainDashboardLoaded = true; 
           
            
            if (this.childComponentsLoading === 0) {
              this.loaderService.hideLoading();
            }
            
            let ed: any = new Date()
            let dateObject: any = new Date(ed)
            const month = dateObject.getMonth() + 1; 
            const year = dateObject.getFullYear();

            this.totalApplicantData = this.generateMonthlyCounts(this.graphData?.jobApplicantsPerMonth, month, year)
            this.updateChartOptions()
            this.getCompanyUsers()
            this.summarizeInterviewCounts(this.graphData?.interviewTypePerMonth, month, year)
          },
          error: (err: any) => {
            this.loaderService.hideLoading();
            let error: any = sessionStorage.getItem('errorMassage')
            this.toastService.add({
              severity: 'error',
              summary: 'Error fetching dashboard data',
              detail: error,
              life: 3000
            });
          }
        })
      },
      error: (err: any) => {
        this.loaderService.hideLoading();
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error fetching dashboard data',
          detail: error,
          life: 3000
        });
      }
    })
  }

  users: any = []
  imagess = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  totalRecords: any

  getCompanyUsers() {
    this.loaderService.showLoading()

    let formObject = <any>{}
    formObject.companyID = this.companyID
    formObject.pageOffSet = 1
    formObject.pageSize = 5
    this.comapnyservice.getCompanyUsersListWithFilter(formObject).subscribe((response: any) => {
      this.users = response.data.companyUsers
      this.totalRecords = response?.data?.totalRecords
      this.users = this.users.map((e: any) => {
        let formObject = { ...e }
        if (formObject?.profilePhoto) {
          this.commonService.getFiles(formObject.profilePhoto).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                formObject['profilePhoto'] = url
              }

              img.onerror = () => {
                URL.revokeObjectURL(url);
                formObject['profilePhoto'] = this.imagess.dummy;
              }
            },
            error: (err) => {
              formObject['profilePhoto'] = this.imagess.dummy;
            }
          })
        } else {
          formObject['profilePhoto'] = this.imagess.dummy;
        }
        return formObject
      })
      this.loaderService.hideLoading()
    },
      (error: any) => {
        this.loaderService.hideLoading()
      });
  }

  onPayNow() {
    this.lowBalanceAlertVisible = false;
    this.router.navigate(['/company/credit-point'], { queryParams: { openAddCredits: true } });
  }

  onRemindCompanyAdmin() {
    if (!this.companyID) {
      this.toastService.add({ severity: 'error', summary: 'Missing Company ID', detail: 'Company information is not available.' });
      return;
    }
  
    this.commonService.remindCompanyAdmin(this.companyID).subscribe({
      next: () => {
        this.remindAdminPopupVisible = false;
        this.toastService.add({
          severity: 'success',
          summary: 'Reminder Sent',
          detail: 'Company Admin has been notified.'
        });
      },
      error: () => {
        this.toastService.add({
          severity: 'error',
          summary: 'Failed',
          detail: 'Unable to notify the Company Admin.'
        });
      }
    });
  }  

  isImageValid(imageUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = imageUrl;
    });
  }

  generateMonthlyCounts(data: any[], startMonth: number, startYear: number) {
    const result: any[] = [];
    let currentMonth = startMonth;
    let currentYear = startYear;

    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    for (let i = 0; i < 12; i++) {
      const monthName = monthNames[currentMonth - 1];
      const formattedDate = `${monthName} ${currentYear}`;

      result.push({
        month: currentMonth,
        year: currentYear,
        count: 0,
        monthName: monthName,
        formattedDate: formattedDate
      });

      if (currentMonth === 1) {
        currentMonth = 12;
        currentYear--;
      } else {
        currentMonth--;
      }
    }

    data.forEach((item: any) => {
      const index = (startYear - item.year) * 12 + (startMonth - item.month);
      if (index >= 0 && index < result.length) {
        result[index].count = item.count;
      }
    });

    return result.reverse();
  }

  getCountByStatus(data: any[], status: string): number {
    if (!data || !Array.isArray(data)) return 0;
    const item = data.find((item: any) => item.status === status || item.interviewStatus === status);
    return item ? item.count : 0;
  }

  getCountsByStatuses(data: any[], statuses: string[]): number {
    if (!data || !Array.isArray(data) || !statuses || statuses.length === 0) return 0;
    let total = 0;
    statuses.forEach(status => {
      const item = data.find((item: any) => {
        // Check multiple possible field names - prioritize exact match, then case-insensitive
        if (item.status === status || item.interviewStatus === status) {
          return true;
        }
        // Case-insensitive match
        const itemStatus = item.status || item.interviewStatus || '';
        return itemStatus.toLowerCase() === status.toLowerCase();
      });
      if (item) {
        total += item.count || 0;
      }
    });
    return total;
  }

  fetchScheduledInterviewsCount(): void {
    // Get scheduled count matching the "Scheduled Interviews" tab
    // Use the exact same logic as interviews.component.ts fetchTabCountsOnLoad
    const loginData: any = this.userSrvc.getLoginData();
    if (!loginData || !this.companyID) {
      // If companyID not set yet, try again after a short delay
      setTimeout(() => this.fetchScheduledInterviewsCount(), 100);
      return;
    }

    // Build base payload matching interviews component
    const basePayload: any = {
      companyID: this.companyID,
      userID: this.userID || loginData.userID,
      pageOffSet: 1,
      pageSize: 10,
      sortBy: false
    };

    // Remove empty/null values (matching interviews component logic)
    Object.keys(basePayload).forEach((key: string) => {
      const value = basePayload[key];
      if (value === null || value === undefined || 
          (Array.isArray(value) && value.length === 0)) {
        delete basePayload[key];
      }
    });

    // Use same date format as interviews component's getTodayStartDate()
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Scheduled payload: only date filter, NO interviewStatus filter (matches interviews component)
    const scheduledPayload = {
      ...basePayload,
      minDate: today,
      maxDate: null
    };

    // Apply date filter if date range is selected (overrides the "from today" filter)
    if (this.startDate && this.endDate) {
      scheduledPayload.minDate = new Date(this.startDate);
      scheduledPayload.maxDate = new Date(this.endDate);
    }

    // Add selected user filter if applicable
    if (this.selectedUser && this.selectedUser.userID) {
      scheduledPayload.selectedUserID = this.selectedUser.userID;
    }

    // Format dates to UTC (same as interviews component does in fetchAllInterviews)
    if (scheduledPayload.minDate) {
      const startDate = new Date(scheduledPayload.minDate);
      const year = startDate.getFullYear();
      const month = startDate.getMonth();
      const day = startDate.getDate();
      scheduledPayload.minDate = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    }
    if (scheduledPayload.maxDate) {
      const endDate = new Date(scheduledPayload.maxDate);
      const year = endDate.getFullYear();
      const month = endDate.getMonth();
      const day = endDate.getDate();
      scheduledPayload.maxDate = new Date(Date.UTC(year, month, day, 23, 59, 59, 999));
    }

    this.postJobService.getinterviewsforcompany(scheduledPayload).subscribe({
      next: (response: any) => {
        if (response?.success && response?.data) {
          this.interviewCardData.InterviewScheduled = response.data.totalRecords || 0;
        }
      },
      error: (err: any) => {
        // On error, fallback to calculating from status counts
        const scheduledStatuses = ['InterviewScheduled', 'Pending', 'Rescheduled', 'SpecialInterviewScheduled', 'LinkResent', 'RescheduleTriggered'];
        this.interviewCardData.InterviewScheduled = this.getCountsByStatuses(
          this.cardData?.totalInterviewsStatusCount,
          scheduledStatuses
        );
      }
    });
  }

  fetchCancelledInterviewsCount(): void {
    // Get cancelled count from API - no date filter, show all cancelled interviews
    const loginData: any = this.userSrvc.getLoginData();
    if (!loginData || !this.companyID) {
      setTimeout(() => this.fetchCancelledInterviewsCount(), 100);
      return;
    }

    // Build base payload matching interviews component
    const basePayload: any = {
      companyID: this.companyID,
      userID: this.userID || loginData.userID,
      pageOffSet: 1,
      pageSize: 10,
      sortBy: false
    };

    // Remove empty/null values
    Object.keys(basePayload).forEach((key: string) => {
      const value = basePayload[key];
      if (value === null || value === undefined || 
          (Array.isArray(value) && value.length === 0)) {
        delete basePayload[key];
      }
    });

    // Cancelled statuses
    const cancelledStatuses = ['PositionCancelled', 'CancelledByCompany', 'CancelledByCandidate', 'CancelledByInterviewer'];
    
    // Cancelled payload: filter by status, NO date filter
    const cancelledPayload = {
      ...basePayload,
      interviewStatus: cancelledStatuses,
      minDate: null,
      maxDate: null
    };

    // Add selected user filter if applicable
    if (this.selectedUser && this.selectedUser.userID) {
      cancelledPayload.selectedUserID = this.selectedUser.userID;
    }

    this.postJobService.getinterviewsforcompany(cancelledPayload).subscribe({
      next: (response: any) => {
        if (response?.success && response?.data) {
          this.interviewCardData.Cancelled = response.data.totalRecords || 0;
        }
      },
      error: (err: any) => {
        // On error, fallback to calculating from status counts
        this.interviewCardData.Cancelled = this.getCountsByStatuses(
          this.cardData?.totalInterviewsStatusCount,
          cancelledStatuses
        );
      }
    });
  }

  fetchCompletedInterviewsCount(): void {
    // Get completed count from API - no date filter, show all completed interviews
    const loginData: any = this.userSrvc.getLoginData();
    if (!loginData || !this.companyID) {
      setTimeout(() => this.fetchCompletedInterviewsCount(), 100);
      return;
    }

    // Build base payload matching interviews component
    const basePayload: any = {
      companyID: this.companyID,
      userID: this.userID || loginData.userID,
      pageOffSet: 1,
      pageSize: 10,
      sortBy: false
    };

    // Remove empty/null values
    Object.keys(basePayload).forEach((key: string) => {
      const value = basePayload[key];
      if (value === null || value === undefined || 
          (Array.isArray(value) && value.length === 0)) {
        delete basePayload[key];
      }
    });

    // Completed statuses
    const completedStatuses = ['Shortlisted', 'InterviewCompleted', 'FeedbackPending', 'Selected', 'Rejected', 'OnHold', 'FinalReview'];
    
    // Completed payload: filter by status, NO date filter
    const completedPayload = {
      ...basePayload,
      interviewStatus: completedStatuses,
      minDate: null,
      maxDate: null
    };

    // Add selected user filter if applicable
    if (this.selectedUser && this.selectedUser.userID) {
      completedPayload.selectedUserID = this.selectedUser.userID;
    }

    this.postJobService.getinterviewsforcompany(completedPayload).subscribe({
      next: (response: any) => {
        if (response?.success && response?.data) {
          this.interviewCardData.InterviewCompleted = response.data.totalRecords || 0;
        }
      },
      error: (err: any) => {
        // On error, fallback to calculating from status counts
        this.interviewCardData.InterviewCompleted = this.getCountsByStatuses(
          this.cardData?.totalInterviewsStatusCount,
          completedStatuses
        );
      }
    });
  }

  onChangeSelectDate(event: any) {
    const days = parseInt(event);
    if (!isNaN(days)) {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - days);
      this.startDate = minDate;
      this.endDate = new Date();
      this.getDashboardSummary(this.startDate, this.endDate)
    } else {
      this.getDashboardSummary()
    }
  }


  onChartInit(echarts: ECharts) {
    this.echartsIntance = echarts;
  }

  onChartInitAvgTimeStacked(echarts: ECharts) {
    this.echartsIntanceAvgTimeOption = echarts
  }

  updateChartOptions() {
    const dataSource = this.totalApplicantData ? this.transformDataToArray(this.totalApplicantData) : this.getDataSource();
    this.option = {
      dataset: [
        {
          dimensions: this.totalApplicantData ? ['month', 'count'] : ["month", "age", "profession", "score", "date"],
          source: dataSource
        },
        {
          transform: {
            type: 'sort',
            config: { dimension: 'score', order: 'desc' }
          }
        }
      ],
      xAxis: {
        type: 'category',
        axisLabel: { interval: 0, rotate: 75, fontSize: 12, fontStyle: 'italic', fontWeight: 'bold'}
      },
      yAxis: {
        show: false
      },
      series: {
        type: 'bar',
        encode: { x: 'month', y: 'score' },
        datasetIndex: this.totalApplicantData ? 0 : 1,
        itemStyle: {
          color: '#22BD52' 
        },
        label: {
          show: true,
          position: 'top',
          formatter: (params: any) => {
            if(params.value[this.totalApplicantData ? 1 : 3] && params.value[this.totalApplicantData ? 1 : 3] !== 0){
              return params.value[this.totalApplicantData ? 1 : 3].toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
            }else{
              return ''
            }
          },
          fontSize: 10, 
          color: '#02C545', // Optional: Set the text color for better visibility
          fontWeight: 'bold'
        }
      }
    };
  }

  updateStackedBarOptions() {
    const dataSource = this.getDataSourceAvgTime();

    this.stackedBarAvgTimeOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow' 
        }
      },
      legend: {
        show: false
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value'
      },
      yAxis: {
        type: 'category',
        data: ['3-4 weeks', '2-3 weeks', '1-2 weeks', 'Less than a week',]
      },
      series: dataSource.map((data, index) => ({
        name: data.name,
        type: 'bar',
        stack: 'total',
        label: {
          show: true
        },
        emphasis: {
          focus: 'series'
        },
        data: data.values
      }))
    };
  }



  getDataSourceAvgTime() {
    return [
      {
        name: 'Completion Time',
        values: [90, 40, 60, 70]
      },
    ];
  }

  getDataSource() {
    return [
      ["Jan", 30, "Engineer", 320, "2024-01-15"],    // January -> Jan
      ["Feb", 25, "Teacher", 310, "2024-02-20"],     // February -> Feb
      ["Mar", 28, "Musician", 300, "2024-03-10"],    // March -> Mar
      ["Apr", 40, "Teacher", 290, "2024-04-05"],     // April -> Apr
      ["May", 35, "Engineer", 280, "2024-05-25"],    // May -> May
      ["Jun", 32, "Musician", 270, "2024-06-15"],    // June -> Jun
      ["Jul", 45, "Engineer", 260, "2024-07-20"],    // July -> Jul
      ["Aug", 27, "Teacher", 250, "2024-08-10"],     // August -> Aug
      ["Sep", 50, "Musician", 240, "2024-09-05"],    // September -> Sep
      ["Oct", 37, "Engineer", 230, "2024-10-25"],    // October -> Oct
      ["Nov", 29, "Teacher", 220, "2024-11-15"],     // November -> Nov
      ["Dec", 55, "Musician", 210, "2024-12-05"]
    ];
  }

  transformDataToArray(data: any) {
    const transformedArray: any = [];
    data.forEach((item: any) => {
      const formattedDate = `${item.monthName} ${item.year} `;
      transformedArray.push([formattedDate, item.count]);
    });

    return transformedArray;
  }

  updateStackedLineBarOption(data?: any) {
    const dataSource = data ? data : this.getDataSourceStackedBar(); // Get data from function
    const colors = ['#418AF0', '#D47AF8', '#4E4BCC', '#D6E353'];
    const botInterviewData = dataSource.map((item: any) => item[1]);
    const virtualData = dataSource.map((item: any) => item[2]);
    const inPersonData = dataSource.map((item: any) => item[3]);
    // const totalInterview = dataSource.map((item: any) => item[4]);

    // Finding the maximum value among BotInterview, Virtual, and InPerson
    let max = Math.max(...botInterviewData, ...virtualData, ...inPersonData);
    if (max !== 0) {
      max = Math.ceil(max / 5) * 5;
    } else {
      max = max + 3;
    }

    // Constructing the chart options
    this.stackedLineBarOption = {
      color: colors,
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      legend: {
        data: ['BotInterview', 'Virtual']
      },
      xAxis: {
        type: 'category',
        axisTick: {
          alignWithLabel: true
        },
        data: dataSource.map((item: any) => item[0]) // Extracting month from data source
      },
      yAxis: [
        {
          type: 'value',
          name: '',
          show: true,
          max: max
        },
        {
          type: 'value',
          name: 'Virtual',
          show: false,
          position: 'right',
          offset: 80,
          max: max // Set max value for Virtual yAxis
        },
        {
          type: 'value',
          name: 'InPerson',
          show: false,
          max: max // Set max value for InPerson yAxis
        },
        // {
        //   type: 'value',
        //   name: 'TotalInterview',
        //   show: false,
        //   max: max // Set max value for InPerson yAxis
        // },


      ],
      series: [
        {
          name: 'BotInterview',
          type: 'bar',
          data: botInterviewData // Use extracted BotInterview data
        },
        {
          name: 'Virtual',
          type: 'bar',
          yAxisIndex: 1,
          data: virtualData // Use extracted Virtual data
        },
        // {
        //   name: 'InPerson',
        //   type: 'bar',
        //   yAxisIndex: 2,
        //   data: inPersonData // Use extracted InPerson data
        // },
        // {
        //   name: 'TotalInterview',
        //   type: 'line',
        //   yAxisIndex: 3,
        //   data: totalInterview // Extracting age from data source
        // }
      ]
    };

  }

  getDataSourceStackedBar(): any[] {
    return [
      ["January", 23, 48, 9, 13],
      ["February", 5, 37, 42, 1],
      ["March", 16, 14, 19, 28],
      ["April", 30, 7, 24, 35],
    ];
  }
  prepareSeriesData(data: any[]): any[] {
    return data.map((item: any) => ({
      name: item.name,
      type: item.type || 'bar',
      stack: item.stack || 'total',
      data: item.values
    }));
  }

  onCharrtInitStackedBar(echarts: ECharts) {
    this.echartStackedBargraphOption = echarts
  }


  getAvailableCreditWidth() {
    return `${((this.usedCredit / this.totalCredit) * 100)}%`
  }

  getAvailableTotalCreditWidth() {
    return `${100 - ((this.usedCredit / this.totalCredit) * 100)}%`
  }

  summarizeInterviewCounts(data: any[], startMonth: number, startYear: number) {
    data = data.map((e: any) => {
      if (!e?.year) {
        e.year = startYear
      }
      return e
    })
    const result = [];
    let currentMonth = startMonth;
    let currentYear = startYear;

    // Array of month names for formatting
    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    // Initialize result for 4 months, including the start month
    for (let i = 0; i < 4; i++) {
      const monthName = monthNames[currentMonth - 1]; // Adjust index for zero-based array

      // Initialize interviewTypeWithCounts array for each month
      const interviewTypeWithCounts = [
        { interviewType: "botinterview", count: 0 },
        { interviewType: "virtual", count: 0 },
        { interviewType: "InPerson", count: 0 }
      ];

      // Find data for current month from input data
      const monthData = data.find((item: any) => item.month === currentMonth && item.year === currentYear);

      // If monthData exists, update interviewTypeWithCounts
      if (monthData) {
        monthData.interviewTypeWithCounts.forEach((item: any) => {
          const interviewType = item.interviewType.toLowerCase();
          const index = interviewTypeWithCounts.findIndex(obj => obj.interviewType.toLowerCase() === interviewType);
          if (index !== -1) {
            interviewTypeWithCounts[index].count += item.count;
          }
        });
      }

      result.push({
        month: currentMonth,
        interviewTypeWithCounts: interviewTypeWithCounts
      });

      // Move to previous month
      if (currentMonth === 1) {
        currentMonth = 12;
        currentYear--;
      } else {
        currentMonth--;
      }
    }

    // Format output to match the specified structure
    const formattedResult = result.map(monthData => {
      const totalCount = monthData.interviewTypeWithCounts.reduce((total, obj) => total + obj.count, 0);
      return [monthNames[monthData.month - 1].toUpperCase(), monthData.interviewTypeWithCounts[0].count, monthData.interviewTypeWithCounts[1].count, monthData.interviewTypeWithCounts[2].count, totalCount];
    });

    this.updateStackedLineBarOption(formattedResult.reverse())
  }

  navigateToJob(status: any) {
    this.router.navigate([`/company/jobs`], {
      queryParams: {
        jobStatus: status,
        startDate: this.startDate,
        endDate: this.endDate
      }
    })
  }

  getJobSumTotal() {
    const sum = this.jobCardData.ACTIVE + this.jobCardData.CLOSED + this.jobCardData.ONHOLD + this.jobCardData.CANCELLED;
    return sum
  }

  getJobInterviewTotal() {
    // Sum all interview status counts from the API to get the total
    if (this.cardData?.totalInterviewsStatusCount && Array.isArray(this.cardData.totalInterviewsStatusCount)) {
      return this.cardData.totalInterviewsStatusCount.reduce((total: number, item: any) => {
        return total + (item.count || 0);
      }, 0);
    }
    // Fallback to summing individual card data if API data is not available
    return this.interviewCardData.FinalSelection + this.interviewCardData.Cancelled +
      this.interviewCardData.InterviewCompleted + this.interviewCardData.InterviewScheduled;
  }

  getApplicantsTotal() {
    const sum = this.applicantsCardData.InterviewScheduled + this.applicantsCardData.Applied +
      this.applicantsCardData.Shortlisted + this.applicantsCardData.Rejected;
    return sum;
  }

  private updateHasAnyData(): void {
    const total = this.getJobSumTotal() + this.getJobInterviewTotal() + this.getApplicantsTotal();
    this.hasAnyData = total > 0;
  }

  onEmptyImageError(e: Event) {
    const target = e.target as HTMLImageElement;
    target.src = 'assets/images-v2/otp.svg';
  }

  navigateToInterview(status: any) {
    let queryParams: any = {
      startDate: this.startDate,
      endDate: this.endDate
    };

    // Determine tab and status based on what was clicked
    if (status === 'InterviewScheduled' || status === '') {
      // Scheduled interviews or Total Interviews
      if (status === 'InterviewScheduled') {
        // Clicked on Scheduled card - go to Scheduled tab
        // Don't set interviewStatus - the scheduled tab shows all scheduled statuses
        queryParams.tab = 'scheduled';
      } else {
        // Clicked on Total Interviews - go to History tab (show all)
        queryParams.tab = 'history';
        // No status filter - show all interviews
      }
    } else if (status === 'Cancelled') {
      // Clicked on Cancelled card - go to History tab with cancelled statuses pre-selected
      queryParams.tab = 'history';
      queryParams.interviewStatus = 'Cancelled';
      // Pass cancelled statuses array
      queryParams.cancelledStatuses = 'CancelledByCandidate,CancelledByInterviewer,CancelledByCompany,PositionCancelled';
    } else if (status === 'InterviewCompleted') {
      // Clicked on Completed card - go to History tab with completed statuses pre-selected
      queryParams.tab = 'history';
      queryParams.completedStatuses = 'Shortlisted,InterviewCompleted,FeedbackPending,Selected,Rejected,OnHold,FinalReview';
    } else {
      // Default behavior for other statuses
      queryParams.interviewStatus = status;
    }

    this.router.navigate([`/company/interviews`], { queryParams });
  }

  navigateToUserProfile(data: any) {
    let loginData: any = this.userSrvc.getLoginData()
    if (loginData?.userType[0] == 'COMPANY_USER' && data?.roleName == 'COMPANY_ADMIN') {
      return
    }
    this.router.navigate([`/company/view-user`], {
      queryParams: {
        userId: data?.userID
      }
    })
  }

  goToPostJob() {
    this.router.navigate(['/company/jobs/post-job']);
  }

  showAiHiringPopup(): void {
    this.router.navigate(['/company/jobs'], { 
      queryParams: { showAiHiringPopup: 'true' } 
    });
  }

  goToSearchCandidates() {
    this.router.navigate(['/company/search-candidates']);
  }

  isEnterpriseOk() {
    this.isEnterprise = false;
    this.resetRoute();
  }

  resetRoute() {
    const currentPath = this.router.url.split('?')[0]; // Strip query params from URL
    this.router.navigate([currentPath], { queryParams: {} });
  }

  initNotifications() {
    const userService = this.userSrvc;
    const loginData: any = userService.getLoginData();
    const loggedInUserID = loginData?.companyID ? loginData?.userID : loginData?.user?.userID;
    const userProfileCollection = collection(this.firestore, 'notifications');
    onSnapshot(userProfileCollection, (snapshot: { docChanges: () => any[]; }) => {
      this.notifications = [];
      snapshot.docChanges().forEach((change) => {
        if (change.doc.data().UserId == loggedInUserID) {
          let data = change.doc.data();
          data.id = change.doc.id;
          this.notifications.push(data);
        }
      });
      this.groupNotifications();
    });
  }

  groupNotifications() {
    this.notificationData = this.notifications.reduce((acc, item) => {
      if (!acc[item.CategoryId]) {
        acc[item.CategoryId] = [];
      }
      acc[item.CategoryId].push(item);
      return acc;
    }, {} as any);
    const sortByIsSeenAndTime = (a: { IsSeen: number; NotificationTime: { seconds: number; nanoseconds: number; }; }, b: { IsSeen: number; NotificationTime: { seconds: number; nanoseconds: number; }; }) => {
      if (a.IsSeen === b.IsSeen) {
        if (a.NotificationTime.seconds === b.NotificationTime.seconds) {
          return (
            b.NotificationTime.nanoseconds - a.NotificationTime.nanoseconds
          );
        }
        return b.NotificationTime.seconds - a.NotificationTime.seconds;
      }
      return a.IsSeen - b.IsSeen;
    };
    for (let key in this.notificationData) {
      if (this.notificationData.hasOwnProperty(key)) {
        this.notificationData[key].sort(sortByIsSeenAndTime);
      }
    }
  }
  @HostListener('window:resize', [])
  onWindowResize() {
    this.checkViewport();
  }

  private checkViewport() {
    this.isMobileView = window.innerWidth < 1200;
  }

  onDropdownShow(): void {
    if (this.searchUsers.length === 0) {
      this.isSearchLoading = true;
      this.comapnyservice.getCompanyUsersInterviewersRecruiters(this.companyID, '')
        .subscribe({
          next: (response: any) => {
            this.isSearchLoading = false;
            if (response.success && response.data) {
              this.searchUsers = response.data.map((user: any) => ({
                ...user,
                displayName: `${user.firstName} ${user.lastName}`,
              }));
            } else {
              this.searchUsers = [];
            }
          },
          error: (error: any) => {
            this.isSearchLoading = false;
            this.searchUsers = [];
          }
        });
    }
  }

  onSearchUsers(event: any): void {
    const searchText = event.filter || '';
    if (searchText.length >= 2) {      
      this.isSearchLoading = true;
      this.comapnyservice.getCompanyUsersInterviewersRecruiters(this.companyID, searchText)
        .subscribe({
          next: (response: any) => {
            this.isSearchLoading = false;
            if (response.success && response.data) {
              this.searchUsers = response.data.map((user: any) => ({
                ...user,
                displayName: `${user.firstName} ${user.lastName}`,
              }));
            } else {
              this.searchUsers = [];
            }
          },
          error: (error: any) => {
            this.isSearchLoading = false;
            this.searchUsers = [];
          }
        });
    } else {
      
      this.isSearchLoading = true;
      this.comapnyservice.getCompanyUsersInterviewersRecruiters(this.companyID, '')
        .subscribe({
          next: (response: any) => {
            this.isSearchLoading = false;
            if (response.success && response.data) {
              this.searchUsers = response.data.map((user: any) => ({
                ...user,
                displayName: `${user.firstName} ${user.lastName}`,
              }));
            } else {
              this.searchUsers = [];
            }
          },
          error: (error: any) => {
            this.isSearchLoading = false;
            this.searchUsers = [];
          }
        });
    }
  }

  onDateRangeChange(event: any): void {
    if (this.dateRange && this.dateRange.length === 2 && this.dateRange[0] && this.dateRange[1]) {
      
      this.startDate = this.dateRange[0];
      this.endDate = this.dateRange[1];
      this.getDashboardSummary(this.startDate, this.endDate);
      
      this.toastService.add({
        severity: 'success',
        summary: 'Date Filter Applied',
        detail: `Showing data from ${this.dateRange[0].toLocaleDateString()} to ${this.dateRange[1].toLocaleDateString()}`,
        life: 3000
      });
    }
  }

  // New date filter dropdown methods
  onDateFilterChange(selectedOption: any): void {
    if (!selectedOption) {
      this.clearDateFilter();
      return;
    }
    this.selectedDateFilter = selectedOption;
    const today = new Date();
    let startDate: Date;
    let endDate: Date = today;
    switch (selectedOption.value) {
      case 'last_7_days':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
        endDate = today;
        break;
      case 'last_30_days':
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 30);
        endDate = today;
        break;
      case 'last_3_months':
        startDate = new Date(today);
        startDate.setMonth(today.getMonth() - 3);
        endDate = today;
        break;
      case 'last_6_months':
        startDate = new Date(today);
        startDate.setMonth(today.getMonth() - 6);
        endDate = today;
        break;
      case 'last_12_months':
        startDate = new Date(today);
        startDate.setFullYear(today.getFullYear() - 1);
        endDate = today;
        break;
      case 'next_6_months':
        startDate = today;
        endDate = new Date(today);
        endDate.setMonth(today.getMonth() + 6);
        break;
      case 'next_12_months':
        startDate = today;
        endDate = new Date(today);
        endDate.setFullYear(today.getFullYear() + 1);
        break;
      default:
        this.clearDateFilter();
        return;
    }

    this.startDate = startDate;
    this.endDate = endDate;
    
    // Update date filter params for child components
    this.dateFilterParams = {
      startDate: startDate,
      endDate: endDate
    };
    
    this.getDashboardSummary(this.startDate, this.endDate);

    this.toastService.add({
      severity: 'success',
      summary: 'Date Filter Applied',
      detail: `Showing data for ${selectedOption.label}`,
      life: 3000
    });
  }


  clearDateFilter(): void {
    this.selectedDateFilter = null;
    this.startDate = '';
    this.endDate = '';
    
    // Clear date filter params for child components
    this.dateFilterParams = {
      startDate: null,
      endDate: null
    };
    
    this.getDashboardSummary();
    
    this.toastService.add({
      severity: 'info',
      summary: 'Date Filter Cleared',
      detail: 'Showing all data',
      life: 3000
    });
  }

  onUserSelected(user: any): void {
    if (!this.isCompanyAdmin) {
      return;
    }    
    this.selectedUser = user;    
    if (user) {
      this.currentUserRole = user.role;
      this.updateDashboardVisibility();      
      this.toastService.add({
        severity: 'info',
        summary: 'User Selected',
        detail: `Viewing dashboard for ${user.firstName} ${user.lastName} (${user.role})`,
        life: 3000
      });
      this.getDashboardSummary(this.startDate, this.endDate);
    } else {
      this.currentUserRole = '';
      this.updateDashboardVisibility();
      this.getDashboardSummary(this.startDate, this.endDate);
    }
  }

  // Update dashboard visibility based on user role
  updateDashboardVisibility(): void {
    // Reset all flags
    this.showAdminDashboard = false;
    this.showInterviewerDashboard = false;
    this.showRecruiterDashboard = false;
    
    // Set appropriate dashboard based on role
    switch (this.currentUserRole) {
      case 'COMPANY_ADMIN':
      case '':
        this.showAdminDashboard = true;
        break;
      case 'INTERVIEWER':
        this.showInterviewerDashboard = true;
        break;
      case 'RECRUITER':
        this.showRecruiterDashboard = true;
        break;
      default:
        this.showAdminDashboard = true;
        break;
    }
  }

  checkUserType(): void {
    if (isPlatformBrowser(this.platformId)) {
      const loginData = localStorage.getItem('loginData');
      if (loginData) {
        try {
          const parsedData = JSON.parse(loginData);
          this.isCompanyAdmin = parsedData?.userType?.includes('COMPANY_ADMIN') || false;
        } catch (error) {
          this.isCompanyAdmin = false;
        }
      } else {
        this.isCompanyAdmin = false;
      }
    } else {
      this.isCompanyAdmin = false;
    }
  }

  clearAllFilters(): void {
    this.dateRange = [];
    this.startDate = '';
    this.endDate = '';
    this.selectedDateFilter = null;
    this.selectedUser = null;
    this.currentUserRole = '';
    
    // Clear date filter params for child components
    this.dateFilterParams = {
      startDate: null,
      endDate: null
    };
    
    this.updateDashboardVisibility();
    this.getDashboardSummary();
    
    this.toastService.add({
      severity: 'info',
      summary: 'Filters Cleared',
      detail: 'All filters have been reset.',
      life: 3000
    });
  }
}

