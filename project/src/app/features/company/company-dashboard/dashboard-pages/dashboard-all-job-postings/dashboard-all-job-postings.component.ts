import { Component, OnInit } from '@angular/core';
import { JobPostService } from '../../../job-post/job-post.service';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-dashboard-all-job-postings',
  templateUrl: './dashboard-all-job-postings.component.html',
  styleUrl: './dashboard-all-job-postings.component.scss'
})
export class DashboardAllJobPostingsComponent implements OnInit {
  jobPostings: any[] = [];
  totalPages: number = 0;
  totalRecords: number = 0;
  pageOffSet: number = 1;
  pageSize: number = 10;
  sortDirection: 'asc' | 'desc' | '' = '';

  constructor(private jobPostService: JobPostService, private router: Router) {}

  onViewAll() {
    this.router.navigateByUrl('/company/jobs');
  }

  ngOnInit() {
    this.getJobPostings();
  }

  toggleSortJobPost() {
    if (this.sortDirection === '') {
      this.sortDirection = 'desc';
    } else if (this.sortDirection === 'desc') {
      this.sortDirection = 'asc';
    } else {
      this.sortDirection = 'desc';
    }
    this.getJobPostings();
  }

  getJobPostings() {
    const currentCompany = this.jobPostService.getCurrentCompany();
    const resolvedCompanyID = currentCompany?.companyID ?? this.jobPostService.getCompanyId();
    if (!resolvedCompanyID) {
      return;
    }

    const payload = {
      searchParameter: '',
      minDate: '',
      maxDate: '',
      status: [],
      jobTypeID: [],
      jobPostedby: [],
      pageOffSet: this.pageOffSet,
      pageSize: this.pageSize,
      sortByNew: this.sortDirection === 'desc',
      companyID: resolvedCompanyID,
      jobPostedByEmail: ''
    };
    this.jobPostService.getjobsdashboard(payload).subscribe((res: any) => {
      if (res && res.success && res.data) {
        this.jobPostings = res.data.companySearchJobDatas || [];
        this.totalPages = res.data.totalPages;
        this.totalRecords = res.data.totalRecords;
      }
    });
  }

  getRecruiterInitials(name: string): string {
    if (!name) return '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  }

  getStatusClass(status: string): string {
    switch (status?.toUpperCase()) {
      case 'CLOSED':
        return 'status-closed';
      case 'ACTIVE':
        return 'status-active';
      case 'CANCELLED':
        return 'status-cancelled';
      case 'ONHOLD':
        return 'status-onhold';
      case 'OPEN':
        return 'status-open';
      case 'DRAFTED':
        return 'status-drafted';
      default:
        return '';
    }
  }

  formatStatus(status: string): string {
    if (!status) return '';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(1, this.pageOffSet - 2);
    let endPage = Math.min(this.totalPages, startPage + maxPagesToShow - 1);
    if (endPage - startPage < maxPagesToShow - 1) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages || page === this.pageOffSet) return;
    this.pageOffSet = page;
    this.getJobPostings();
  }

  nextPage() {
    if (this.pageOffSet < this.totalPages) {
      this.pageOffSet++;
      this.getJobPostings();
    }
  }

  prevPage() {
    if (this.pageOffSet > 1) {
      this.pageOffSet--;
      this.getJobPostings();
    }
  }

  onPageChange(page: number) {
    this.pageOffSet = page;
    this.getJobPostings();
  }
}
