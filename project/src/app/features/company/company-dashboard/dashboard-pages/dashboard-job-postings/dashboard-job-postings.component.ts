import { Component, OnInit, OnDestroy, Input, ViewChild, ElementRef, OnChanges, SimpleChanges, Output, EventEmitter, Inject, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { PostJobService } from '../../../job-post/post-job.service';
import { Store } from '@ngrx/store';
import { combineLatest } from 'rxjs';
import { map, filter } from 'rxjs/operators';
import { selectLoggedInUser } from '../../../../../core/store/core.selectors';
import { selectCurrentCompany } from '../../../../../core/store/company/company.selectors';
import { ICompany } from '../../../../../core/interfaces/company';
import { ICurrentUser } from '../../../../../core/interfaces/current-user';
import { JobPostService } from '../../../job-post/job-post.service';
import { Router } from '@angular/router';
import { CompanyService } from '../../../services/company.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { UserService } from '../../../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-dashboard-job-postings',
  templateUrl: './dashboard-job-postings.component.html',
  styleUrl: './dashboard-job-postings.component.scss'
})
export class DashboardJobPostingsComponent implements OnInit, OnDestroy, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Input() sharedInterviewData: any = null;
  @Output() onStartLoading = new EventEmitter<void>();
  @Output() onFinishLoading = new EventEmitter<void>();
  interviewData: any[] = [];
  loading = false;
  pageOffSet = 1;
  pageSize = 10;
  sortDirection = 'desc'; 
  currentJobPostID = 0;
  loginData: any = '';
  openMenuIndex: number | null = null;
  closeJobForm: FormGroup | any;
  closeJobPostModal = false;
  isOtherReasons = false;
  showInterviewPopup = false;
  jobInterviewData: any[] = [];
  jobTitle = '';
  private clickOutsideHandler?: (event: Event) => void;
  private isLoadingData = false; // Guard to prevent duplicate calls
  private isInitialLoad = true;

  get isUserProfileCreated(): boolean {
    const loginData: any = this.userService.getLoginData();
    const userProfileId = loginData?.userProfileID ?? loginData?.userDetail?.userProfileID;
    return !!(userProfileId && userProfileId !== 0);
  }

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

  constructor(
    private postJobService: PostJobService,
    private store: Store,
    private jobPostService: JobPostService,
    private router: Router,
    private companyService: CompanyService,
    private confirmationService: ConfirmationService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    // Only reload if inputs changed and not on initial load
    if ((changes['dateFilterParams'] || changes['selectedUser']) && !this.isInitialLoad && !this.isLoadingData) {
      this.loadJobPostings();
    }
    if (changes['sharedInterviewData'] && this.sharedInterviewData) {
      if (this.interviewData && this.interviewData.length > 0) {
        const jobs = this.interviewData.map((item: any) => ({
          jobPostID: item.jobPostID,
          title: item.title,
          companyName: item.companyName,
          jobPostCode: item.jobPostCode,
          postedDate: item.postedDate,
          expiryDate: item.expiryDate,
          modeOfWork: item.modeOfWork,
          jobPostLocations: item.jobPostLocations,
          appliedCount: item.appliedCount,
          shortListedCount: item.shortListedCount,
          interviewCount: item.interviewCount,
          status: item.status,
          postedBY: item.postedBY,
          menuItemList: item.menuItemList
        }));
        this.fetchShortlistedCountsForJobs(jobs);
      }
    }
  }

  loadJobPostings(): void {
    // Prevent duplicate calls
    if (this.isLoadingData) {
      return;
    }
    
    this.isLoadingData = true;
    this.onStartLoading.emit();
    this.loading = true;
    combineLatest([
      this.store.select(selectLoggedInUser),
      this.store.select(selectCurrentCompany)
    ])
      .pipe(
        filter(([user, company]) => !!user && !!company),
        map(([user, company]) => ({ user, company }))
      )
      .subscribe(({ user, company }) => {
        this.loginData = user;
        const payload = {
          searchParameter: '',
          minDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.startDate : '',
          maxDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.endDate : '',
          status: ['ACTIVE'],
          jobTypeID: [],
          jobPostedby: [],
          pageOffSet: this.pageOffSet,
          pageSize: this.pageSize,
          sortByNew: this.sortDirection === 'asc',
          companyID: (company as ICompany).companyID,
          jobPostedByEmail: this.selectedUser?.email || ''
        };
        this.jobPostService.getjobsdashboard(payload).subscribe({
          next: (res: any) => {
            if (res && res.success && res.data && Array.isArray(res.data.companySearchJobDatas)) {
              let jobData = JSON.parse(JSON.stringify(res.data.companySearchJobDatas));
              jobData = jobData.filter((job: any) => String(job.status).toUpperCase() !== 'CLOSED');
              
              
              jobData.forEach((e: any) => {
                let itemList: any = [...this.items[e.status]];
                
                
                const companyClosePrivilage = this.companyService.getRoleManagementPrivilege(2, 'Job Close');
                const companyUpdatePrivilage = this.companyService.getRoleManagementPrivilege(2, 'Job Update');

                if (this.loginData?.userType[0] == 'COMPANY_ADMIN') {
                  e.menuItemList = [...itemList];
                  return;
                }

                if (e?.postedBY != this.loginData?.email) {
                  if (companyClosePrivilage && companyUpdatePrivilage) {
                    e.menuItemList = [...itemList];
                  }
                  else if (companyUpdatePrivilage) {
                    itemList = itemList.filter((item: any) => {
                      return item.label == 'Update' || item.label == 'Clone' || item.label == 'Onhold' || item.label == 'Edit' || item.label == 'Reopen';
                    });
                  }
                  else if (companyClosePrivilage) {
                    itemList = itemList.filter((item: any) => {
                      return item.label == 'Close' || item.label == 'Delete';
                    });
                  }
                }
                e.menuItemList = [...itemList];
              });

              const jobsToProcess = jobData.slice(0, 10);
              
              if (this.sharedInterviewData && this.sharedInterviewData.interviewSearchData) {
                this.fetchShortlistedCountsForJobs(jobsToProcess);
              } else {
                let retryCount = 0;
                const maxRetries = 100;
                const checkInterval = setInterval(() => {
                  retryCount++;
                  if (this.sharedInterviewData && this.sharedInterviewData.interviewSearchData) {
                    clearInterval(checkInterval);
                    this.fetchShortlistedCountsForJobs(jobsToProcess);
                  } else if (retryCount >= maxRetries) {
                    clearInterval(checkInterval);
                    this.setInterviewDataFromJobs(jobsToProcess);
                  }
                }, 100);
              }
              
            } else {
              this.interviewData = [];
              this.loading = false;
              this.isLoadingData = false;
              this.onFinishLoading.emit();
            }
          },
          error: (error: any) => {
            console.error('Error loading job postings:', error);
            this.interviewData = [];
            this.loading = false;
            this.isLoadingData = false;
            this.onFinishLoading.emit();
          }
        });
      });
  }

  candidateAppliedClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=1&jobPosCode=${data?.jobPostCode}`);
  }

  interviewScheduledClick(data: any) {
    this.redirectToInterview(data);
  }

  redirectToInterview(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=2`);
  }

  shortListedClick(data: any) {
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
    this.router.navigateByUrl(`company/jobs/view-jobs/${data?.jobPostID}?activeTab=0`);
  }

  onViewAll() {
    this.router.navigateByUrl('/company/jobs');
  }

  onPostNewJob() {
    this.router.navigateByUrl('/company/jobs/post-job');
  }

  showAiHiringPopup(): void {
    this.router.navigate(['/company/jobs'], { 
      queryParams: { showAiHiringPopup: 'true' } 
    });
  }

  toggleMenu(index: number) {
    
    if (this.openMenuIndex === index) {
      this.openMenuIndex = null;
    } else {
      this.openMenuIndex = index;
    }
  }



  onActionClick(mode: string, data: any) {
    this.openMenuIndex = null;
    this.currentJobPostID = data?.jobPostID;
    sessionStorage.setItem('selectedJobPostedby', data?.postedBY);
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
      header: 'Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.loadingService.showLoading();
        this.jobPostService.deleteJobPost(jobPostID).subscribe({
          next: (response: any) => {
            this.loadingService.hideLoading();
            if (response.success) {
              this.toastService.add({ severity: 'success', summary: 'Success', detail: 'Job deleted successfully' });
              this.ngOnInit(); 
            } else {
              this.toastService.add({ severity: 'error', summary: 'Error', detail: response.message || 'Failed to delete job' });
            }
          },
          error: (error) => {
            this.loadingService.hideLoading();
            this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Failed to delete job' });
          }
        });
      }
    });
  }

  closeJob(title: string) {
    this.jobTitle = title;
    this.jobPostService.getinterviewsforjobpost(this.currentJobPostID).subscribe({
      next: (res: any) => {
        if (res?.data?.anyScheduledInterview) {
          this.showInterviewPopup = true;
          this.jobInterviewData = res.data.interviewsForJobPostDTOs || [];
        } else {
          this.closeJobPostModal = true;
        }
      },
      error: (err: Error) => {
        this.toastService.add({
          summary: 'Close Jobs',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      }
    });
  }

  onCloseJobConfirm() {
    this.jobTitle = '';
    this.showInterviewPopup = false;
    this.closeJobPostModal = true;
  }

  onJobPostUpdateStatus(status: string = 'CLOSED') {
    const payload: any = {
      jobPostID: this.currentJobPostID,
      status,
      modifiedBy: this.userService.getLoginUser(),
      modifiedDate: new Date().toISOString(),
      cancellationReason: '',
    };
    let summary: string;
    let detail: string[];
    if (status === 'CLOSED') {
      payload.cancellationReason = this.closeJobForm?.controls?.reason?.value ?? '';
      summary = 'Close';
      detail = ['closed', 'closing'];
    } else if (status === 'ONHOLD') {
      summary = 'Onhold';
      detail = ['is put on hold', 'placement'];
    } else if (status === 'REOPEN') {
      summary = 'Open';
      detail = ['opened', 'opening'];
    } else {
      summary = 'Job';
      detail = ['updated', 'update'];
    }
    this.loadingService.showLoading();
    this.closeJobPostModal = false;
    this.jobPostService.changeJobStatus(payload).subscribe({
      next: (response: any) => {
        this.loadingService.hideLoading();
        if (response?.statusCode === 200) {
          this.toastService.add({ severity: 'success', summary: summary + ' Job', detail: 'Job ' + detail[0] + ' successfully.' });
          this.loadJobPostings();
        } else {
          this.toastService.add({ severity: 'error', summary: summary + ' Job', detail: 'Job ' + detail[1] + ' failed.' });
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({ severity: 'error', summary: summary + ' Job', detail: 'Job ' + detail[1] + ' failed.' });
      }
    });
  }

  private setupCloseJobForm(): void {
    this.closeJobForm = new FormGroup({
      radio: new FormControl('', [Validators.required]),
      reason: new FormControl(''),
    });
    this.closeJobForm.controls.radio.valueChanges.subscribe((x: string) => {
      if (x === '3') {
        this.isOtherReasons = true;
        this.closeJobForm.controls.reason.setValue('');
      } else if (x === '1') {
        this.closeJobForm.controls.reason.setValue('Positions fulfilled');
        this.isOtherReasons = false;
      } else if (x === '2') {
        this.closeJobForm.controls.reason.setValue('Job no longer needed - cancelling');
        this.isOtherReasons = false;
      }
    });
  }

  formatPostedDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();
    return `${day} ${month}, ${year}`;
  }

  private fetchShortlistedCountsForJobs(jobs: any[]): void {
    if (!jobs || jobs.length === 0) {
      this.interviewData = [];
      this.loading = false;
      this.isLoadingData = false;
      this.onFinishLoading.emit();
      return;
    }

    const jobPostIDs = jobs.map(job => parseInt(job.jobPostID.toString(), 10));
    const shortlistedCountMap = new Map<number, number>();
    
    if (this.sharedInterviewData && this.sharedInterviewData.interviewSearchData) {
      const interviewSearchData = this.sharedInterviewData.interviewSearchData || [];
      const shortlistedCandidatesPerJob = new Map<number, Set<number>>();
      
      interviewSearchData.forEach((interview: any) => {
        const jobPostID = interview.jobPostID;
        const candidateID = interview.candidateID || interview.candidateUserID || interview.userID;
        
        if (jobPostIDs.includes(jobPostID) && candidateID) {
          const status = interview.status?.toLowerCase() || '';
          if (status.includes('shortlisted')) {
            if (!shortlistedCandidatesPerJob.has(jobPostID)) {
              shortlistedCandidatesPerJob.set(jobPostID, new Set<number>());
            }
            shortlistedCandidatesPerJob.get(jobPostID)!.add(candidateID);
          }
        }
      });
      
      shortlistedCandidatesPerJob.forEach((candidateSet, jobPostID) => {
        shortlistedCountMap.set(jobPostID, candidateSet.size);
      });
    }

    this.interviewData = jobs.map((job: any) => {
      const shortlistedCount = shortlistedCountMap.get(job.jobPostID) ?? 0;
      return {
        title: job.title,
        companyName: job.companyName,
        jobPostCode: job.jobPostCode,
        jobPostID: job.jobPostID,
        postedDate: job.postedDate,
        formattedPostedDate: this.formatPostedDate(job.postedDate),
        expiryDate: job.expiryDate,
        formattedExpiryDate: this.formatPostedDate(job.expiryDate),
        modeOfWork: job.modeOfWork,
        jobPostLocations: job.jobPostLocations,
        location: job.modeOfWork === 2 ? 'Remote' : (Array.isArray(job.jobPostLocations) && job.jobPostLocations.length > 0 ? job.jobPostLocations.join(', ') : 'location'),
        appliedCount: job.appliedCount,
        shortListedCount: shortlistedCount,
        interviewCount: job.interviewCount,
        status: job.status,
        postedBY: job.postedBY,
        menuItemList: job.menuItemList || []
      };
    });

    this.loading = false;
    this.isLoadingData = false;
    this.onFinishLoading.emit();
  }

  private setInterviewDataFromJobs(jobs: any[]): void {
    this.interviewData = jobs.map((job: any) => ({
      title: job.title,
      companyName: job.companyName,
      jobPostCode: job.jobPostCode,
      jobPostID: job.jobPostID,
      postedDate: job.postedDate,
      formattedPostedDate: this.formatPostedDate(job.postedDate),
      expiryDate: job.expiryDate,
      formattedExpiryDate: this.formatPostedDate(job.expiryDate),
      modeOfWork: job.modeOfWork,
      jobPostLocations: job.jobPostLocations,
      location: job.modeOfWork === 2 ? 'Remote' : (Array.isArray(job.jobPostLocations) && job.jobPostLocations.length > 0 ? job.jobPostLocations.join(', ') : 'location'),
      appliedCount: job.appliedCount,
      shortListedCount: 0,
      interviewCount: job.interviewCount,
      status: job.status,
      postedBY: job.postedBY,
      menuItemList: job.menuItemList || []
    }));
    this.loading = false;
    this.isLoadingData = false;
    this.onFinishLoading.emit();
  }

  

  ngOnInit(): void {
    this.setupCloseJobForm();
    this.clickOutsideHandler = (event: Event) => {
      const target = event.target as HTMLElement;

      if (!target.closest('.menu-container')) {
        this.openMenuIndex = null;
      }
    };
    if (isPlatformBrowser(this.platformId)) {
      document.addEventListener('click', this.clickOutsideHandler);
    }
    this.loadJobPostings();
    this.isInitialLoad = false;
  }

  ngOnDestroy(): void {
    
    if (this.clickOutsideHandler && isPlatformBrowser(this.platformId)) {
      document.removeEventListener('click', this.clickOutsideHandler);
    }
  }
}
