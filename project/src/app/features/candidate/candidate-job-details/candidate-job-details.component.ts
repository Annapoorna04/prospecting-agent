import { Component, OnInit, inject } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { Subscription, map } from 'rxjs';
import { SearchJobDataList } from '../candidate';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-candidate-job-details',
  templateUrl: './candidate-job-details.component.html',
  styleUrl: './candidate-job-details.component.scss'
})
export class CandidateJobDetailsComponent implements OnInit {

  isApplied: boolean = false;
  allAppliedJobs!: SearchJobDataList[];
  private candidateService = inject(CandidateService)
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private routeSubscription!: Subscription;
  currentUrl: any
  clientPage: any
  ngOnInit() {
    this.currentUrl = this.router.url
    this.clientPage = this.router.url.startsWith('/jobs/view-job-details') || this.router.url.startsWith('/jobs/career') ? true : false
    let jobId: number;
    let allJobIds: Array<number>;
    this.routeSubscription = this.route.paramMap.subscribe(params => {
      const jobIdParam = params.get('jobpost_id') || '0';
      jobId = parseInt(jobIdParam, 10);
    });
    if (!this.clientPage) {
      let payload: any = {
        userId: this.candidateService.getUserID(),
        pageSize: 100,
        pageNumber: 1,
        startDate: null,
        endDate: null
    }
      this.candidateService.getAppliedJobs(payload).pipe(
        map(res => res.data.searchJobDataList)
      ).subscribe(
        (res) => {
          this.allAppliedJobs = res;
          allJobIds = this.allAppliedJobs.map(job => job.jobPostID);
          this.isApplied = this.isJobIdIncluded(allJobIds, jobId);
        }
      )
    }

  }
  isJobIdIncluded(allJobIds: number[], jobId: number): boolean {
    return allJobIds.includes(jobId);
  }
  ngOnDestroy(): void {
    if (this.routeSubscription) {
      this.routeSubscription.unsubscribe();
    }
  }
}
