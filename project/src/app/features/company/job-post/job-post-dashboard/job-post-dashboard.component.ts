import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  Inject,
  OnInit,
  PLATFORM_ID,
  ViewChild,
} from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { JobPostService } from '../job-post.service';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../../shared/services/user.service';
import { MessageService } from 'primeng/api';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { Store } from '@ngrx/store';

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
}

@Component({
  selector: 'hb-job-post-dashboard',
  templateUrl: './job-post-dashboard.component.html',
  styleUrl: './job-post-dashboard.component.scss',
})
export class JobPostDashboardComponent implements OnInit {
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePanel2') toggleablePanel2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
  closeJobForm: any;
  jobList: any[] = [];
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

  sortByOption: any[] = [
    { name: 'Asc', value: 'asc' },
    { name: 'Desc', value: 'desc' },
  ];
  currentJobPostID = 0;
  currentDate: Date = new Date();
  closeJobPostModal: boolean = false;
  isSufficientCreditJobModal = false;
  filterFormGroup: any;
  loginData: any = '';
  selectDate: string = 'Last 12 months';
  jobStatus: any[] = [];

  jobType: any;
  checkedJobStatus: { [key: string]: boolean } = {};
  checkedJobType: { [key: string]: boolean } = {};
  checkedJobPosted: { [key: string]: boolean } = {};

  jobPostedBy: any[] = [];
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
        label: 'ONHOLD',
        command: () => { },
      },
      {
        label: 'CLOSE',
        command: (data: any) => { console.log('here', data.item.label) },
      },
    ],
    CLOSE: [
      {
        label: 'Clone',
        command: () => { },
      }],
    Drafted: [
      {
        label: 'Edit',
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
        label: 'REOPEN',
        command: () => { }
      },
    ],
    CANCELLED: [
      {
        label: 'Edit',
        command: () => { },
      }
    ],
  };
  options: any;

  filterParams!: FilterParametersJobDashboard;
  pageArray: Array<number> = [1];
  searchPostedBy: string = '';

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    private route: ActivatedRoute,
    private jobPostService: JobPostService,
    private toastService: MessageService,
    private userService: UserService,
    private store: Store<IAppState>
  ) {
    if (isPlatformBrowser(this.platformId)) {
      if (this.route?.snapshot?.queryParams['isCreditSufficient']) {
        this.isSufficientCreditJobModal = true;
      }
    }
  }


  onActionClick(mode: string, jobPostID: number) {
    this.currentJobPostID = jobPostID
    if (mode === 'Edit') {
      this.router.navigate(['company', 'jobs', 'edit-jobs', jobPostID]);
    } else if (mode === 'Clone') {
      this.router.navigate(['company', 'jobs', 'clone-jobs', jobPostID]);
    } else if (mode === 'CLOSE') {
      this.closeJobPostModal = true;
    } else {
      this.onJobPostUpdateStatus(mode)
    }
  }

  ngOnInit(): void {
    this.store.select(selectMasterData).subscribe((masterData) => {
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

    this.resetFilterParams();
    this.getJobs();
    this.setupCloseJobForm();
  }
  private setupCloseJobForm(): void {
    this.closeJobForm = new FormGroup({
      radio: new FormControl('', [Validators.required]),
      reason: new FormControl(''),
    });
    this.closeJobForm.controls.reason.disable();
  }

  resetFilterParams() {
    this.filterParams = {
      searchParameter: '',
      minDate: new Date(),
      maxDate: new Date(),
      status: [],
      jobTypeID: [],
      jobPostedby: [],
      pageOffSet: 1,
      pageSize: 10,
      sortByNew: true,
      companyID: this.loginData.companyID,
    };
    this.filterParams.minDate.setFullYear(
      this.filterParams.minDate.getFullYear() - 1
    );
    this.selectDate = 'Last 12 months';
    this.searchPostedBy = '';
  }

  getJobs() {
    this.loadingService.showLoading();
    this.jobPostService.getjobsdashboard(this.filterParams).subscribe({
      next: (response: any) => {
        console.log('job dashboard', response);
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
          this.jobPostedBy = response.data.createdByCount;
          this.jobList = response.data.companySearchJobDatas;

          // *** Backend sends Open Jobs as Active ***
          // Iterate through the jobList array
          for (let i = 0; i < this.jobList.length; i++) {
            // Check if the status is 'Active'
            if (this.jobList[i].status === 'ACTIVE' || this.jobList[i].status === 'REOPEN') {
              // Change the status to 'Open'
              this.jobList[i].status = 'OPEN';
            } else if (this.jobList[i].status === 'Inactive') {
              // Change the status to 'Onhold'
              this.jobList[i].status = 'ONHOLD';
            }

            // For displaying in UI
            if (this.jobStatus[i]?.jobStatus === 'Active' || this.jobStatus[i]?.jobStatus === 'REOPEN') {
              this.jobStatus[i].jobstatus = 'OPEN';
            } else if (this.jobStatus[i]?.jobStatus === 'Inactive') {
              this.jobStatus[i].jobStatus = 'ONHOLD';
            }

          }





          this.pageArray = Array.from(
            { length: response?.data?.totalPages },
            (_, i) => i + 1
          );
        } else {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Error - Jobs Dashboard',
            severity: 'error',
            detail: response.message,
          });
        }
      },
      error: (response: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - Jobs Dashboard',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      },
    });
  }

  ngAfterViewInit(): void {
    this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel1.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel1.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel2.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel2.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
  }

  onApplyFilterClick() {
    this.getJobs();
  }

  getColorBasedOnStatus(status: string): string {
    switch (status) {
      case 'OPEN':
        return '#5cb85c'; // Green
      case 'CLOSE':
        return '#d9534f'; // Red
      case 'CANCELLED':
        return '#d9534f'; // Red
      case 'ONHOLD':
        return '#f0ad4e'; // Orange
      case 'Drafted':
        return '#5bc0de'; // Blue
      default:
        return '#000'; // Default
    }
  }

  // Discontinued
  getColorBasedOnJobStatus(value: any): string {
    switch (value) {
      case 'Reopen':
        return '#1BA80F';
      case 'New':
        return '';
      case 'Repost':
        return '#17A1FA';
      default:
        return ''; // Default color if status doesn't match any condition
    }
  }

  public postJob(): void {
    // this.router.navigate(['/company/jobs/post-job']);
    const companyCode = this.loginData?.companyCode;
    this.loadingService.showLoading();
    this.jobPostService
      ?.checkCreditSufficient(companyCode, 'CREATEJOB')
      ?.subscribe(
        (res) => {
          this.loadingService.hideLoading();
          if (res?.data) {
            this.router.navigate(['/company/jobs/post-job']);
          } else {
            this.isSufficientCreditJobModal = true;
            // this.toastService.add({
            //   summary: 'POST JOB',
            //   severity: 'error',
            //   detail: `You don't have sufficient balance for proceeding to post a Job. Please check your subscription or plan.`,
            // });
          }
        },
        (err) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Create Profile',
            severity: 'error',
            detail: `Error ${this.userService.getErrorMassage()}`,
          });
        }
      );
  }

  onChangeJobStatus(jobStatus: any, event: Event) {
    this.checkedJobStatus[jobStatus.jobStatus] = (event.target as HTMLInputElement).checked;
    if ((event.target as HTMLInputElement).checked) {
      this.filterParams.status.push(jobStatus.jobStatus);
    } else {
      this.filterParams.status = this.filterParams.status.filter(
        (status) => status !== jobStatus.jobStatus
      );
    }
  }

  onChangeJobType(jobType: any, event: Event) {
    this.checkedJobType[jobType.jobTypeID] = (event.target as HTMLInputElement).checked;
    if ((event.target as HTMLInputElement).checked) {
      this.filterParams.jobTypeID.push(jobType.jobTypeID);
    } else {
      this.filterParams.jobTypeID = this.filterParams.jobTypeID.filter(
        (type) => type !== jobType.jobTypeID
      );
    }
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
    console.log('filter', this.filterParams);
  }

  onJobTitleClick(jobPostID: number) {
    this.router.navigate(['company', 'jobs', 'view-jobs', jobPostID]);
  }

  candidateAppliedClick(jobPostID: number) {
    this.router.navigateByUrl(`company/jobs/view-jobs/${jobPostID}?activeTab=1`)
  }



  onPageSizeChange(event: any) {
    this.filterParams.pageSize = event.value;
    this.getJobs();
  }

  onChangeSelectDate(event: any) {
    this.filterParams.maxDate = new Date();
    this.filterParams.minDate = new Date();
    if (event.value === 'Last 7 days') {
      this.filterParams.minDate.setDate(new Date().getDate() - 6);
    } else if (event.value === 'Last 30 days') {
      this.filterParams.minDate.setMonth(new Date().getMonth() - 1);
    } else if (event.value === 'Last 3 months') {
      this.filterParams.minDate.setMonth(new Date().getMonth() - 3);
    } else if (event.value === 'Last 6 months') {
      this.filterParams.minDate.setMonth(new Date().getMonth() - 6);
    } else if (event.value === 'Last 12 months') {
      this.filterParams.minDate.setFullYear(new Date().getFullYear() - 1);
    }
  }

  onChangeDate() {
    this.selectDate = '';
  }

  newPage(i: number) {
    if (i !== this.filterParams.pageOffSet) {
      this.filterParams.pageOffSet = i;
      this.getJobs();
    }
  }

  onJobPostUpdateStatus(status = 'CLOSE'): void {
    const payload = {
      jobPostID: this.currentJobPostID,
      status: status,
      modifiedBy: this.userService.getLoginUser(),
      modifiedDate: new Date().toISOString(),
      cancellationReason: '',
    };
    let summary: string;
    let detail: Array<string>
    if (status === 'CLOSE') {
      payload.cancellationReason = 'TEST'
      summary = 'Close';
      detail = ['closed', 'closing'];
    } else if (status === 'ONHOLD') {
      summary = 'Onhold';
      detail = ['is put on hold', 'placement'];
    } else if (status === 'Drafted') {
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
            this.getJobs();
            this.toastService.add({
              summary: summary + ' JobPost',
              severity: 'success',
              detail: 'Jobpost ' + detail[0] + ' successfully..'
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: summary + ' JobPost',
              severity: 'error',
              detail: 'Jobpost ' + detail[1] + ' failed..'
            });
          }
          this.closeJobPostModal = false;
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: summary + ' JobPost',
            severity: 'error',
            detail: 'Jobpost ' + detail[1] + ' failed..'
          });
          this.closeJobPostModal = false;
        }
      });
  }

  onClearFilterClick() {
    this.loadingService.showLoading();
    for (const jobType of this.jobType) {
      this.checkedJobType[jobType.jobTypeID] = false;
    }
    for (const jobPostedBy of this.jobPostedBy) {
      this.checkedJobPosted[jobPostedBy.createdBy] = false;
    }
    for (const jobStatus of this.jobStatus) {
      this.checkedJobStatus[jobStatus.jobStatus] = false;
    }
    this.resetFilterParams();
    this.getJobs();
  }

  onChangeSortBy(event: any) {
    this.filterParams.sortByNew = event.value == 'asc' ? false : true;
    this.getJobs();
  }
}
