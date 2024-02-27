import { Component, OnInit, inject } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { Subscription, map } from 'rxjs';
import { SearchJobDataList } from '../candidate';
import { ActivatedRoute } from '@angular/router';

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
  private routeSubscription!: Subscription;
  ngOnInit(){
    let jobId: number;
    let allJobIds: Array<number>;
    this.routeSubscription = this.route.paramMap.subscribe(params => {
      console.log(params);
      const jobIdParam = params.get('jobpost_id') || '0';
      jobId = parseInt(jobIdParam, 10);
    });
    this.candidateService.initializeVariables();
    this.candidateService.getAppliedJobs(this.candidateService.getUserID(),1,100).pipe(
      map(res=>res.data.searchJobDataList)
    ).subscribe(
      (res) => {
        this.allAppliedJobs = res;
        allJobIds = this.allAppliedJobs.map(job => job.jobPostID);
        this.isApplied = this.isJobIdIncluded(allJobIds, jobId);
      }
    )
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
