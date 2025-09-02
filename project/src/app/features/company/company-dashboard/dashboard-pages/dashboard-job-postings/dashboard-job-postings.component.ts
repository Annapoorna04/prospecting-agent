import { Component, OnInit, Input } from '@angular/core';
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

@Component({
  selector: 'hb-dashboard-job-postings',
  templateUrl: './dashboard-job-postings.component.html',
  styleUrl: './dashboard-job-postings.component.scss'
})
export class DashboardJobPostingsComponent implements OnInit {
  @Input() selectedUser: any = null;
  interviewData: any[] = [];
  loading = false;
  pageOffSet = 1;
  pageSize = 10;
  sortDirection = 'desc'; // or 'asc' as needed

  constructor(
    private postJobService: PostJobService,
    private store: Store,
    private jobPostService: JobPostService,
    private router: Router
  ) {}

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

  formatPostedDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();
    return `${day} ${month}, ${year}`;
  }

  // No need for formatExpiryTime, use formatPostedDate for both

  ngOnInit(): void {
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
        const payload = {
          searchParameter: '',
          minDate: '',
          maxDate: '',
          status: [],
          jobTypeID: [],
          jobPostedby: [],
          pageOffSet: this.pageOffSet,
          pageSize: this.pageSize,
          sortByNew: this.sortDirection === 'asc',
          companyID: (company as ICompany).companyID,
          jobPostedByEmail: ''
        };
        this.jobPostService.getjobsdashboard(payload).subscribe({
          next: (res: any) => {
            if (res && res.success && res.data && Array.isArray(res.data.companySearchJobDatas)) {
              this.interviewData = res.data.companySearchJobDatas.slice(0, 10).map((job: any) => ({
                jobPostCode: job.jobPostCode || 'N/A',
                jobPostID: job.jobPostID,
                postedDate: job.postedDate,
                formattedPostedDate: this.formatPostedDate(job.postedDate),
                expiryDate: job.expiryDate,
                formattedExpiryDate: this.formatPostedDate(job.expiryDate),
                modeOfWork: job.modeOfWork,
                jobPostLocations: job.jobPostLocations,
                location: job.modeOfWork === 2 ? 'Remote' : (Array.isArray(job.jobPostLocations) && job.jobPostLocations.length > 0 ? job.jobPostLocations.join(', ') : 'location'),
                appliedCount: job.appliedCount,
                shortListedCount: job.shortListedCount,
                interviewCount: job.interviewCount
              }));
            } else {
              this.interviewData = [];
            }
            this.loading = false;
          },
          error: () => {
            this.interviewData = [];
            this.loading = false;
          }
        });
      });
  }
}
