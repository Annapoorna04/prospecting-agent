import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { JobPostService } from '../job-post.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { UserService } from '../../../../shared/services/user.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { CompanyService } from '../../services/company.service';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { RemoteLocationId } from '../job-post-constants';
interface FilterParametersJobDashboard {
  searchParameter: string;
  minDate: Date | any;
  maxDate: Date | any;
  status: string[];
  jobTypeID: string[];
  jobPostedby: string[];
  pageOffSet: number;
  pageSize: number;
  sortByNew: boolean;
  companyID: number;
  jobPostedByEmail?: string
}
@Component({
  selector: 'hb-job-post-dashboard',
  templateUrl: './job-post-dashboard.component.html',
  styleUrl: './job-post-dashboard.component.scss',
})
export class JobPostDashboardComponent implements OnInit, OnDestroy {
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel2') toggleablePanel2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
  private destroy$: Subject<void> = new Subject<void>();
  closeJobForm: any;
  today = new Date();
  jobList: any[] = [];
  isLoading: boolean = false;
  pageSizeOption: any[] = [
    { name: 10, value: 10 },
    { name: 20, value: 20 },
    { name: 30, value: 30 },
    { name: 40, value: 40 },
  ];
  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
  ];
  public dateMode: 'single' | 'range' = 'single';
  sortByOption: any[] = [
    { name: 'Ascending by date', value: 'asc' },
    { name: 'Descending by date', value: 'desc' },
  ];
  currentJobPostID = 0;
  currentDate: Date = new Date();
  closeJobPostModal: boolean = false;
  isSufficientCreditJobModal = false;
  showShareModal: boolean = false;
  shareEmail: string = '';
  showAiHiringAssistantPopup: boolean = false;
  filterFormGroup: any;
  loginData: any = '';
  selectDate: string | null | undefined = '';
  jobStatus: any[] = [];
  allJobStatusCounts: any[] = [];
  private statusCountsLoaded: boolean = false;
  private translationVisibleHandler: (() => void) | null = null;
  private translationRefreshTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private getJobsInFlight: boolean = false;
  private dashboardInitTime: number = 0;
  private initialDashboardFetched: boolean = false;
  isOtherReasons: boolean = false;
  jobType: any;
  selectedJobTypes: string[] = [];
  checkedJobStatus: { [key: string]: boolean } = {};
  checkedJobPosted: { [key: string]: boolean } = {};
  jobPostedBy: any[] = [];
  originalJobPostedBy: any[] = [];
  jobDashboardResponse: any;
  items: any = {
    OPEN: [
      {
        label: 'Edit',
        command: (data: any) => { },
      },
      {
        label: 'Clone',
        command: (data: any) => { },
      },
      {
        label: 'Onhold',
        command: () => { },
      },
      {
        label: 'Close',
        command: (data: any) => {
        },
      },
    ],
    ACTIVE: [
      {
        label: 'Edit',
        command: (data: any) => { },
      },
      {
        label: 'Clone',
        command: (data: any) => { },
      },
      {
        label: 'Onhold',
        command: () => { },
      },
      {
        label: 'Close',
        command: (data: any) => {
        },
      },
    ],
    CLOSED: [
      {
        label: 'Clone',
        command: () => { },
      }
    ],
    DRAFTED: [
      {
        label: 'Edit',
        command: () => { },
      },
      {
        label: 'Delete',
        command: () => { },
      }
    ],
    ONHOLD: [
      {
        label: 'Clone',
        command: () => { }
      },
      {
        label: 'Edit',
        command: () => { }
      },
      {
        label: 'Reopen',
        command: () => { }
      },
    ],
    CANCELLED: [
      {
        label: 'Clone',
        command: () => { },
      }
    ],
  };
  options: any;
  jobTitle: string = '';
  jobInterviewData: any;
  showInterviewPopup: boolean = false;
  filterParams!: FilterParametersJobDashboard;
  pageArray: Array<number> = [1];
  searchPostedBy: string = '';
  fethedJobStatus: any
  startDate: any;
  endDate: any;
  public routerSubscription: Subscription | undefined;
  searchControl: FormControl = new FormControl('');
  searchPostedByControl: FormControl = new FormControl('');
  showDropdown = true;
  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    public companySerice: CompanyService,
    private route: ActivatedRoute,
    private jobPostService: JobPostService,
    private toastService: MessageService,
    private userService: UserService,
    private store: Store<IAppState>,
    private confirmationService: ConfirmationService,
  ) {
    this.currentDate = this.formatDate(new Date())
    this.route.queryParams.subscribe((params: any) => {
      if (params?.jobStatus) {
        this.fethedJobStatus = params?.jobStatus
        this.checkedJobStatus[this.fethedJobStatus] = true
      }
      this.startDate = params?.startDate
      this.endDate = params?.endDate
      if (params?.showAiHiringPopup === 'true') {
        this.showAiHiringPopup();
      }
    })
  }
  isExpired(date: Date | null | undefined): boolean {
    return !!date && new Date(date) < this.today;
  }
  onMenuClick(event: Event, data: any) {
    // This is called when user has no access
    event.stopPropagation();
    this.showNoAccessMessage();
  }
  showNoAccessMessage() {
    this.toastService.add({
      summary: 'No Access',
      severity: 'error',
      detail: "You don't have access to job posting actions. Please contact administrator.",
    });
  }
  onActionClick(mode: string, data: any) {
    this.currentJobPostID = data?.jobPostID
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY)
    if (mode === 'Edit') {
      this.router.navigate(['company', 'jobs', 'view-jobs', data?.jobPostID], {
        queryParams: { showEditJobs: 'true' }
      });
    } else if (mode === 'Clone') {
      this.loadingService.showLoading();
      setTimeout(() => {
        this.router.navigate(['company', 'jobs', 'clone-jobs', data?.jobPostID]).then(() => {
          this.loadingService.hideLoading();
        }).catch((error) => {
          this.loadingService.hideLoading();
        });
      }, 10);
    } else if (mode === 'Close') {
      this.closeJob(data.title);
    } else if (mode === 'Delete') {
      this.deleteJobPost(data?.jobPostID);
    } else if (mode === 'Onhold') {
      this.confirmationService.confirm({
        message: 'Are you sure you want to put this job on hold?',
        header: 'Put Job on Hold',
        accept: () => {
          this.onJobPostUpdateStatus('ONHOLD');
        },
        reject: () => {},
      });
    } else {
      if (mode === 'Reopen') mode = 'REOPEN';
      this.onJobPostUpdateStatus(mode);
    }
  }
  deleteJobPost(jobPostID: number) {
    this.confirmationService.confirm({
      message: "Are you sure you want to delete this Job?",
      accept: () => {
        this.loadingService.showLoading();
        this.jobPostService.deleteJobPost(jobPostID).subscribe(data => {
          if (data.success) {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Jobs Dashboard',
              severity: 'success',
              detail: 'Job deleted successfully.',
            });
          }
          this.refreshDashboard();
        }, error => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Jobs Dashboard',
            severity: 'error',
            detail: this.userService.getErrorMassage(),
          });
        })
      },
      reject: () => {
      }
    })
  }
  ngOnInit(): void {
    this.store.select(selectMasterData).pipe(takeUntil(this.destroy$)).subscribe((masterData) => {
      this.jobType = JSON.parse(JSON.stringify(masterData?.jobTypes));
      this.jobType.forEach((job: any) => {
        job.count = 0;
      });
    });
    this.filterFormGroup = new FormGroup({
      pageSize: new FormControl(10),
      sortBy: new FormControl('desc'),
    });
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
    }
    let filterData;
    if (isPlatformBrowser(this.platformId)) {
      filterData = localStorage.getItem("job-filter");
    }
    if (filterData) {
      this.filterParams = JSON.parse(filterData);
      this.currentDate;
      if (!this.filterParams.status || this.filterParams.status.length === 0) {
        this.filterParams.status = ['OPEN'];
      }
    } else {
      this.resetFilterParams();
      this.filterParams.status = ['OPEN'];
    }

    if (this.fethedJobStatus !== undefined && this.fethedJobStatus !== null) {
      if (this.fethedJobStatus === '') {
        this.filterParams.status = [];
      } else {
        this.filterParams.status = [this.fethedJobStatus];
      }
    }
    if (this.endDate && this.endDate != "") {
      this.filterParams.maxDate = new Date(this.endDate)
    }
    if (this.startDate && this.startDate != "") {
      this.filterParams.minDate = new Date(this.startDate)
    }
    if (!this.initialDashboardFetched) {
      this.initialDashboardFetched = true;
      this.dashboardInitTime = Date.now();
      this.getAllStatusCounts();
      this.getJobs();
    }
    if (isPlatformBrowser(this.platformId)) {
      this.translationVisibleHandler = this.debounceTranslationRefresh();
      window.addEventListener('translationContentVisible', this.translationVisibleHandler);
    }
    this.setupCloseJobForm();
    this.closeJobForm.controls.radio.valueChanges.pipe(
      takeUntil(this.destroy$)
    ).subscribe((x: any) => {
      if (x === "3") {
        this.isOtherReasons = true;
        this.closeJobForm.controls.reason.setValue('');
      } else if (x === '1') {
        this.closeJobForm.controls.reason.setValue('Positions fulfilled');
      } else if (x === '2') {
        this.closeJobForm.controls.reason.setValue('Job no longer needed - cancelling');
      }
    });
    this.searchControl.setValue(this.filterParams?.searchParameter || '', { emitEvent: false });
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe((search: string) => {
        this.filterParams.searchParameter = search;
        this.filterParams.pageOffSet = 1;
        this.getJobs();
      });
    this.searchPostedByControl.setValue(this.filterParams?.jobPostedByEmail || '', { emitEvent: false });
    this.searchPostedByControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe((email: string) => {
        this.filterParams.jobPostedByEmail = email;
        this.filterParams.pageOffSet = 1;
        this.getJobs();
      });
    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
  }
  private setupCloseJobForm(): void {
    this.closeJobForm = new FormGroup({
      radio: new FormControl('', [Validators.required]),
      reason: new FormControl(''),
    });
  }
  resetFilterParams() {
    this.filterParams = {
      searchParameter: '',
      minDate: '',
      maxDate: '',
      status: ['OPEN'],
      jobTypeID: [],
      jobPostedby: [],
      pageOffSet: 1,
      pageSize: 10,
      sortByNew: false,
      companyID: this.loginData.companyID,
      jobPostedByEmail: ''
    };
    this.selectDate = undefined;
    this.searchPostedBy = '';
  }
  refreshDashboard(): void {
    this.statusCountsLoaded = false;
    this.getAllStatusCounts();
    this.getJobs();
  }
  private debounceTranslationRefresh(): () => void {
    return () => {
      const elapsedAtEvent = Date.now() - this.dashboardInitTime;
      if (elapsedAtEvent < 8000) {
        return;
      }
      if (this.translationRefreshTimeoutId != null) {
        clearTimeout(this.translationRefreshTimeoutId);
      }
      this.translationRefreshTimeoutId = setTimeout(() => {
        this.translationRefreshTimeoutId = null;
        this.statusCountsLoaded = false;
        this.getAllStatusCounts();
        this.getJobs();
      }, 300);
    };
  }
  getJobs() {
    if (this.getJobsInFlight) {
      return;
    }
    this.getJobsInFlight = true;
    this.isLoading = true;
    this.loadingService.showLoading();
    let ind: any = this.filterParams.status.findIndex((e: any) => e == 'OPEN')
    if (ind != -1 && !this.filterParams.status.includes("ACTIVE")) {
      this.filterParams.status[ind] = 'ACTIVE'
    }
    let filterData;
    let isMinDateFromLocalStorage: boolean = false;
    let isMaxDateFromLocalStorage: boolean = false;
    if (isPlatformBrowser(this.platformId)) {
      filterData = localStorage.getItem("job-filter");
    }
    if (filterData) {
      const filterParams = JSON.parse(filterData);
      if (filterParams.minDate) {
        isMinDateFromLocalStorage = true;
      }
      if (filterParams.minDate) {
        isMaxDateFromLocalStorage = true;
      }
    }
    if (isMinDateFromLocalStorage) {
      this.filterParams.minDate = new Date(this.filterParams.minDate);
    } else {
      this.filterParams.minDate = this.filterParams.minDate ? this.formatDate(this.filterParams.minDate) : ''
    }
    if (isMaxDateFromLocalStorage) {
      this.filterParams.maxDate = new Date(this.filterParams.maxDate);
    } else {
      this.filterParams.maxDate = this.filterParams.maxDate ? this.formatDate(this.filterParams.maxDate) : ''
    }
    const trimmedSearch = (this.filterParams?.searchParameter || '').trim();
    this.filterParams.searchParameter = trimmedSearch.startsWith('#')
      ? trimmedSearch.substring(1)
      : trimmedSearch;
    this.setFilterValue();
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-filter", JSON.stringify(this.filterParams));
    }
    this.jobPostService.getjobsdashboard(this.filterParams).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.jobDashboardResponse = response.data;
          this.loadingService.hideLoading();
          this.jobType.forEach((job: any) => {
            let selectedJob = response.data.jobTypeCount.find(
              (jobs: any) => jobs.jobType === job.jobTypeID
            );
            if (selectedJob) {
              job.count = selectedJob.count;
            }
          });
          this.jobStatus = response.data.jobStatusCount;
          this.jobStatus.forEach(item => {
            if (item.jobStatus === "ACTIVE") {
              item.jobStatus = "OPEN";
            }
          });
          this.jobPostedBy = response.data.createdByCount;
          if (this.originalJobPostedBy.length === 0) {
            this.originalJobPostedBy = JSON.parse(JSON.stringify(response.data.createdByCount));
          }
          this.jobList = response.data.companySearchJobDatas;
          this.jobList.forEach(job => {
            if (job.status === "ACTIVE") {
              job.status = "OPEN";
            }
          });
          this.pageArray = Array.from(
            { length: response?.data?.totalPages },
            (_, i) => i + 1
          );
          const companyClosePrivilage = this.companySerice.getRoleManagementPrivilege(2, 'Job Close');
          const comapnyUpdatePrivilage = this.companySerice.getRoleManagementPrivilege(2, 'Job Update');
          let jobData = JSON.parse(JSON.stringify(response.data.companySearchJobDatas))
          jobData.forEach((e: any) => {
            let itemList: any = [...this.items[e.status]]
            if (this.loginData?.userType[0] == 'COMPANY_ADMIN') {
              e.menuItemList = [...itemList]
              e.hasJobPostingAccess = true;
              return
            }
            if (e?.postedBY != this.loginData?.email) {
              if (companyClosePrivilage && comapnyUpdatePrivilage) {
                e.menuItemList = [...itemList]
                e.hasJobPostingAccess = true;
              }
              else if (comapnyUpdatePrivilage) {
                itemList = itemList.filter((item: any) => {
                  return item.label == 'Update' || item.label == 'Clone' || item.label == 'Onhold' || item.label == 'Edit' || item.label == 'Reopen';
                });
                e.menuItemList = [...itemList];
                e.hasJobPostingAccess = true;
              }
              else if (companyClosePrivilage) {
                itemList = itemList.filter((item: any) => {
                  return item.label == 'Close' || item.label == 'Delete';
                });
                e.menuItemList = [...itemList];
                e.hasJobPostingAccess = true;
              }
              else {
                // User has no job posting access
                e.menuItemList = [];
                e.hasJobPostingAccess = false;
              }
            } else {
              // User posted the job, they have access
              e.menuItemList = [...itemList]
              e.hasJobPostingAccess = true;
            }
          })
          jobData.forEach((job: any) => {
            if (job.status === "ACTIVE") {
              job.status = "OPEN";
            }
          });
          this.jobList = jobData
          this.isLoading = false;
          this.getJobsInFlight = false;
        } else {
          this.isLoading = false;
          this.getJobsInFlight = false;
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Error - Jobs Dashboard',
            severity: 'error',
            detail: response.message,
          });
        }
      },
      error: (response: any) => {
        this.isLoading = false;
        this.getJobsInFlight = false;
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - Jobs Dashboard',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      },
    });
  }
  setFilterValue(): void {
    this.filterParams.status.forEach((jobStaus) => {
      if (jobStaus == 'ACTIVE') {
        jobStaus = 'OPEN';
      }
      this.checkedJobStatus[jobStaus] = true;
    });
    this.filterParams.jobTypeID.forEach((jobType) => {
      this.checkedJobStatus[jobType] = true;
    });
    this.filterParams.jobPostedby.forEach((jobPosted) => {
      this.checkedJobPosted[jobPosted] = true;
    });
  }
  ngAfterViewInit(): void {
    this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel2.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel2.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
  }
  onApplyFilterClick() {
    this.filterParams.pageOffSet = 1
    this.getJobs();
  }
  getColorBasedOnStatus(status: string): string {
    switch (status) {
      case 'OPEN':
        return '#5cb85c';
      case 'ACTIVE':
        return '#5cb85c';
      case 'CLOSED':
        return '#d9534f';
      case 'CANCELLED':
        return '#d9534f';
      case 'ONHOLD':
        return '#f0ad4e';
      case 'DRAFTED':
        return '#5bc0de';
      default:
        return '#000';
    }
  }
  getColorBasedOnJobStatus(value: any): string {
    switch (value) {
      case 'Reopen':
        return '#22BD52';
      case 'New':
        return '';
      case 'Repost':
        return '#17A1FA';
      default:
        return '';
    }
  }
  public postJob(): void {
    this.loadingService.showLoading();
    setTimeout(() => {
      this.router.navigate(['/company/jobs/post-job']).then(() => {
        this.loadingService.hideLoading();
      }).catch((error) => {
        this.loadingService.hideLoading();
      });
    }, 10);
  }
  showAiHiringPopup(): void {
    this.showAiHiringAssistantPopup = true;
  }
  onContinueWithAI(data: any): void {
    if (data.type === 'structured') {
      sessionStorage.setItem('aiJobData', JSON.stringify(data.data));
    } else if (data.type === 'prompt') {
      sessionStorage.setItem('aiJobPrompt', data.data);
    }
    this.loadingService.showLoading();
    setTimeout(() => {
      this.router.navigate(['/company/jobs/post-job'], {
        queryParams: { aiMode: 'true' }
      }).then(() => {
        this.loadingService.hideLoading();
      }).catch((error) => {
        this.loadingService.hideLoading();
      });
    }, 10);
  }
  onAddJobManually(): void {
    this.postJob();
  }
  onChangeJobStatus(jobStatus: any, event: Event) {
    this.checkedJobStatus[jobStatus.jobStatus] = (event.target as HTMLInputElement).checked;
    if (jobStatus.jobStatus === 'OPEN') {
      this.checkedJobStatus['ACTIVE'] = (event.target as HTMLInputElement).checked;
    }
    if ((event.target as HTMLInputElement).checked) {
      this.filterParams.status.push(jobStatus.jobStatus);
    } else {
      this.filterParams.status = this.filterParams.status.filter(
        (status) => status !== jobStatus.jobStatus
      );
      this.removeStatus(jobStatus.jobStatus);
    }
  }
  removeStatus(paramStatus: string): void {
    let tempStack: string[] = [];
    if (paramStatus === 'OPEN') {
      paramStatus = 'ACTIVE';
    }
    while (this.filterParams.status.length > 0) {
      const item = this.filterParams.status.pop();
      if (item === paramStatus) {
        break;
      }
      if (item !== undefined) {
        tempStack.push(item);
      }
    }
    while (tempStack.length > 0) {
      this.filterParams.status.push(tempStack.pop()!);
    }
  }
  onToggleJobType(jobTypeID: string) {
    const idx = this.selectedJobTypes.indexOf(jobTypeID);
    if (idx > -1) {
      this.selectedJobTypes.splice(idx, 1);
    } else {
      this.selectedJobTypes.push(jobTypeID);
    }
    this.filterParams.jobTypeID = [...this.selectedJobTypes];
    this.getJobs();
  }
  onChangeJobPostedBy(jobPostedBy: any, event: Event) {
    this.checkedJobPosted[jobPostedBy.createdBy] = (event.target as HTMLInputElement).checked;
    if ((event.target as HTMLInputElement).checked) {
      this.filterParams.jobPostedby.push(jobPostedBy.createdBy);
    } else {
      this.filterParams.jobPostedby = this.filterParams.jobPostedby.filter(
        (postedBy) => postedBy !== jobPostedBy.createdBy
      );
    }
    this.filterParams.pageOffSet = 1;
    this.getJobs();
  }
  onJobTitleClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY)
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=0`)
  }
  candidateAppliedClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY)
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=1&jobPosCode=${data?.jobPostCode}`)
  }
  interviewScheduledClick(data: any) {
    this.redirectToInterview(data);
  }
  redirectToInterview(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY)
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=2`)
  }
  onPageSizeChange(event: any) {
    this.filterParams.pageSize = event.value;
    this.getJobs();
  }
  onChangeSelectDate(selected: any) {
    const selectedValue = typeof selected === 'string' ? selected : selected?.label;
    const now = new Date();
    let minDate = new Date(now);
    let maxDate = new Date(now);
    switch (selectedValue) {
      case 'Last 7 days':
        minDate.setDate(now.getDate() - 6);
        break;
      case 'Last 30 days':
        minDate.setDate(now.getDate() - 29);
        break;
      case 'Last 3 months':
        minDate.setMonth(now.getMonth() - 3);
        break;
      case 'Last 6 months':
        minDate.setMonth(now.getMonth() - 6);
        break;
      case 'Last 12 months':
        minDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        break;
    }
    this.filterParams.minDate = minDate;
    this.filterParams.maxDate = maxDate;
    this.getJobs();
  }
  onChangeDate() {
    if (this.dateMode === 'range' && this.filterParams.maxDate) {
      this.getJobs();
    }
  }
  newPage(i: number) {
    if (i !== this.filterParams.pageOffSet) {
      this.filterParams.pageOffSet = i;
      this.getJobs();
    }
  }
  onJobPostUpdateStatus(status = 'CLOSED'): void {
    const payload = {
      jobPostID: this.currentJobPostID,
      status: status,
      modifiedBy: this.userService.getLoginUser(),
      modifiedDate: new Date().toISOString(),
      cancellationReason: '',
    };
    let summary: string;
    let detail: Array<string>
    if (status === 'CLOSED') {
      payload.cancellationReason = this.closeJobForm.controls.reason.value;
      summary = 'Close';
      detail = ['closed', 'closing'];
    } else if (status === 'ONHOLD') {
      summary = 'Onhold';
      detail = ['is put on hold', 'placement'];
    } else if (status === 'DRAFTED') {
      summary = 'Draft';
      detail = ['drafted', 'drafting'];
    } else if (status === 'REOPEN') {
      summary = 'Open';
      detail = ['opened', 'opening'];
    }
    this.loadingService.showLoading();
    this.closeJobPostModal = false;
    this.jobPostService.changeJobStatus(payload)
      .subscribe({
        next: (response: any) => {
          if (response.statusCode === 200) {
            this.loadingService.hideLoading();
            this.statusCountsLoaded = false;
            this.getAllStatusCounts();
            this.getJobs();
            this.toastService.add({
              summary: summary + ' Job',
              severity: 'success',
              detail: 'Job ' + detail[0] + ' successfully.'
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: summary + ' Job',
              severity: 'error',
              detail: 'Job ' + detail[1] + ' failed.'
            });
          }
          this.closeJobPostModal = false;
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: summary + ' Job',
            severity: 'error',
            detail: 'Jobp ' + detail[1] + ' failed.'
          });
          this.closeJobPostModal = false;
        }
      });
  }
  onClearFilterClick() {
    this.resetFilterParams();
    this.showDropdown = false;
    setTimeout(() => {
      this.selectDate = undefined;
      this.showDropdown = true;
    });
    if (this.filterFormGroup) {
      this.filterFormGroup.reset({
        pageSize: 10,
        sortBy: 'desc',
      });
    }
    this.searchControl.setValue('');
    this.searchPostedByControl.setValue('');
    this.selectedJobTypes = [];
    this.checkedJobStatus = {};
    this.checkedJobPosted = {};
    this.selectDate = '';
    this.dateMode = 'single';
    this.filterParams.jobPostedby = [];
    this.originalJobPostedBy = [];
    this.getJobs();
  }
  onChangeSortBy(event: any) {
    this.filterParams.sortByNew = event.value == 'asc' ? true : false;
    this.getJobs();
  }
  getDisplayLocation(job: any): string {
    if (job.modeOfWork === RemoteLocationId) {
      return 'Remote';
    }
    if (job.jobPostLocations && Array.isArray(job.jobPostLocations) && job.jobPostLocations.length > 0) {
      return job.jobPostLocations[0];
    }
    return 'Remote';
  }
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.translationRefreshTimeoutId != null) {
      clearTimeout(this.translationRefreshTimeoutId);
      this.translationRefreshTimeoutId = null;
    }
    if (isPlatformBrowser(this.platformId) && this.translationVisibleHandler) {
      window.removeEventListener('translationContentVisible', this.translationVisibleHandler);
      this.translationVisibleHandler = null;
    }
  }
  showUnauthorized() {
    this.toastService.add({
      summary: 'Unauthorized access',
      severity: 'error',
      detail: "You don't have permission. Please contact administrator.",
    });
  }
  first: number = 1;
  rows: number = 10;
  onPageChange(event: any) {
    if (event.page + 1 !== this.filterParams.pageOffSet || event.rows != this.filterParams.pageSize) {
      this.filterParams.pageOffSet = event.page + 1;
      this.filterParams.pageSize = event.rows;
      this.getJobs();
    }
  }
  closeJob(jobTitle: string) {
    this.jobPostService.getinterviewsforjobpost(this.currentJobPostID).subscribe({
      next: (res: any) => {
        if (res.data.anyScheduledInterview) {
          this.showInterviewPopup = true;
          this.jobInterviewData = res.data.interviewsForJobPostDTOs;
          this.jobTitle = jobTitle;
        } else {
          this.closeJobPostModal = true;
        }
      }, error: (err: Error) => {
        this.toastService.add({
          summary: 'Close Jobs',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      }
    })
  }
  onCloseJobConfirm() {
    this.jobTitle = '';
    this.showInterviewPopup = false;
    this.closeJobPostModal = true;
  }
  formatDate(date: Date): Date {
    return new Date(new Date(date).getTime() -
      new Date(date).getTimezoneOffset() * 60000
    )
  }
  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/job-seeker-profile',
      '/company/jobs/view-jobs',
      '/company/jobs',
    ];
    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );
    if (!isAllowed) {
      localStorage.removeItem('job-filter');
      localStorage.removeItem('job-seekers-applied-filter');
      localStorage.removeItem('job-summary-filter');
    }
  }
  copyLink() {
    this.showShareModal = true;
  }
  copyJobBoardLink() {
    const jobURL = window.location.origin + '/jobs/career' + `/${this.loginData.companyCode}`;
    navigator.clipboard
      .writeText(jobURL)
      .then(() => {
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: `Public url: ${jobURL} copied to clipboard.`,
        });
      })
      .catch((err) => {
        this.toastService.add({
          summary: 'Failed',
          severity: 'error',
          detail: 'Failed to copy',
        });
      });
  }
  sendJobBoardEmail() {
    const email = (this.shareEmail || '').trim();
    if (!email) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Please enter a valid email address.'
      });
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Please enter a valid email address.'
      });
      return;
    }
    const jobBoardUrl = `${window.location.origin}/jobs/career/${this.loginData?.companyCode}`;
    this.loadingService.showLoading();
    this.companySerice
      .sendJobBoardShareEmail(
        this.loginData?.companyID,
        email,
        jobBoardUrl,
        this.loginData?.companyName || '',
        this.loginData?.firstName || ''
      )
      .subscribe({
        next: (res) => {
          this.loadingService.hideLoading();
          if (res?.success) {
            this.toastService.add({
              summary: 'Success',
              severity: 'success',
              detail: `Sent to ${email}.`
            });
            this.shareEmail = '';
          } else {
            this.toastService.add({
              summary: 'Error',
              severity: 'error',
              detail: res?.message || 'Failed to send email.'
            });
          }
        },
        error: () => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Error',
            severity: 'error',
            detail: this.userService.getErrorMassage()
          });
        }
      });
  }
  shareOnSocial(platform: string) {
    const jobURL = `${window.location.origin}/jobs/career/${this.loginData.companyCode}`;
    let shareUrl = '';
    switch (platform) {
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/feed/?shareActive=true&shareUrl=${encodeURIComponent(jobURL)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(jobURL)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(jobURL)}&text=Check out our job opportunities!`;
        break;
    }
    if (shareUrl) {
      window.open(shareUrl, '_blank');
    }
  }
  shareJobOnPlatform(platform: string, jobId: string) {
    const jobURL = `${window.location.origin}/jobs/career/${this.loginData.companyCode}/${jobId}`;
    let shareUrl = '';
    switch (platform) {
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/feed/?shareActive=true&shareUrl=${jobURL}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${jobURL}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${jobURL}&text=Check out this job opportunity!`;
        break;
    }
    window.open(shareUrl, '_blank');
  }
  onStatusTabClick(tab: string) {
    this.filterParams.status = [tab];
    this.filterParams.pageOffSet = 1;
    this.getJobs();
  }
  getStatusCount(status: string): number {
    if (!this.allJobStatusCounts || !Array.isArray(this.allJobStatusCounts)) {
      return 0;
    }
    const statusItem = this.allJobStatusCounts.find(item => item.jobStatus === status);
    return statusItem ? statusItem.count : 0;
  }
  getAllStatusCounts() {
    if (this.statusCountsLoaded) {
      return;
    }
    const allStatusFilterParams = {
      ...this.filterParams,
      status: []
    };
    this.jobPostService.getjobsdashboard(allStatusFilterParams).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.allJobStatusCounts = response.data.jobStatusCount;
          this.allJobStatusCounts.forEach(item => {
            if (item.jobStatus === "ACTIVE") {
              item.jobStatus = "OPEN";
            }
          });
          this.statusCountsLoaded = true;
        }
      },
      error: (error: any) => {
        console.error('Error fetching all status counts:', error);
      }
    });
  }
  getInitials(name: string): string {
    if (!name) return '';
    const nameParts = name.trim().split(' ');
    if (nameParts.length === 1) {
      return nameParts[0].charAt(0).toUpperCase();
    } else {
      return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
    }
  }
  getInitialsColor(data: any): string {
    const colors = ['#F2D4D4', '#F6EFC6', '#C5EFE9', '#D4D9F2'];
    if (data?.name) {
      let hash = 0;
      for (let i = 0; i < data.name.length; i++) {
        hash = data.name.charCodeAt(i) + ((hash << 5) - hash);
      }
      const index = Math.abs(hash) % colors.length;
      return colors[index];
    }
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[index];
  }
}
